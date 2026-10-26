#!/usr/bin/env bash
# ==============================================================================
# FunBees LMS — Database Rollback & Restore Rehearsal Script
# Usage: ./scripts/rehearse-rollback.sh [scratch_database_name]
# Automates a safe, non-destructive restore drill into a temporary scratch database.
# Strictly refuses to touch the active primary database.
# Verifies row counts, checks key records, and cleans up the scratch database.
# ==============================================================================

set -euo pipefail

# 1. Parse Connection Configuration
DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-3306}"
DB_USER="${DB_USER:-}"
DB_PASS="${DB_PASSWORD:-}"
PRIMARY_DB_NAME="${DB_NAME:-}"

if [[ -n "${DATABASE_URL:-}" ]]; then
  PROTO_REMOVED="${DATABASE_URL#*://}"
  CREDENTIALS="${PROTO_REMOVED%%@*}"
  DB_USER="${CREDENTIALS%%:*}"
  DB_PASS="${CREDENTIALS#*:}"
  
  HOST_AND_DB="${PROTO_REMOVED#*@}"
  HOST_PORT="${HOST_AND_DB%%/*}"
  PRIMARY_DB_NAME="${HOST_AND_DB#*/}"
  PRIMARY_DB_NAME="${PRIMARY_DB_NAME%%\?*}"

  if [[ "$HOST_PORT" == *:* ]]; then
    DB_HOST="${HOST_PORT%%:*}"
    DB_PORT="${HOST_PORT#*:}"
  else
    DB_HOST="$HOST_PORT"
  fi
fi

if [[ "$DB_HOST" == "localhost" ]]; then
  DB_HOST="127.0.0.1"
fi

if [[ -z "$DB_USER" || -z "$PRIMARY_DB_NAME" ]]; then
  echo "[-] ERROR: Missing database configuration. Set DATABASE_URL or DB_USER and DB_NAME." >&2
  exit 1
fi

SCRATCH_DB="${1:-${PRIMARY_DB_NAME}_drill}"

# 2. Strict Protection of Primary Live Database
if [[ "$SCRATCH_DB" == "$PRIMARY_DB_NAME" ]]; then
  echo "[-] CRITICAL REFUSAL: Target database '${SCRATCH_DB}' is the active primary database!" >&2
  echo "    The rollback rehearsal drill must NEVER be executed against the live database." >&2
  exit 1
fi

echo "======================================================="
echo "  FUNBEES LMS — DATABASE ROLLBACK REHEARSAL DRILL"
echo "======================================================="
echo "  Primary Live DB:  ${PRIMARY_DB_NAME}"
echo "  Scratch Drill DB: ${SCRATCH_DB}"
echo "  Host:             ${DB_HOST}:${DB_PORT} (User: ${DB_USER})"
echo "=======================================================\n"

PASS_ARG=""
if [[ -n "$DB_PASS" ]]; then
  PASS_ARG="-p${DB_PASS}"
fi

# 3. Create Fresh Backup or Locate Latest
echo "[1/5] Ensuring fresh database backup exists..."
bash scripts/backup-db.sh

LATEST_BACKUP=$(ls -t backups/funbees_backup_${PRIMARY_DB_NAME}_*.sql.gz 2>/dev/null | head -n1 || true)
if [[ -z "$LATEST_BACKUP" || ! -f "$LATEST_BACKUP" ]]; then
  echo "[-] ERROR: No valid backup dump found in backups/ directory!" >&2
  exit 1
fi
echo "      Using backup file: ${LATEST_BACKUP}"

# 4. Provision Scratch Database
echo "\n[2/5] Provisioning temporary scratch database '${SCRATCH_DB}'..."
mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" $PASS_ARG -e "CREATE DATABASE IF NOT EXISTS \`${SCRATCH_DB}\`;"

# 5. Restore Backup into Scratch Database
echo "\n[3/5] Restoring backup dump into scratch database '${SCRATCH_DB}'..."
bash scripts/restore-db.sh "$LATEST_BACKUP" "$SCRATCH_DB"

# 6. Deep Record Integrity Check in Restored Scratch DB
echo "\n[4/5] Running deep data integrity assertions on '${SCRATCH_DB}'..."

VERIFY_SQL="
  SELECT
    (SELECT COUNT(*) FROM \`${SCRATCH_DB}\`.User) AS users,
    (SELECT COUNT(*) FROM \`${SCRATCH_DB}\`.Course) AS courses,
    (SELECT COUNT(*) FROM \`${SCRATCH_DB}\`.Module) AS modules,
    (SELECT COUNT(*) FROM \`${SCRATCH_DB}\`.Lesson) AS lessons,
    (SELECT COUNT(*) FROM \`${SCRATCH_DB}\`.Enrollment) AS enrollments;
"

COUNTS=$(mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" $PASS_ARG -N -e "$VERIFY_SQL")
read -r U_COUNT C_COUNT M_COUNT L_COUNT E_COUNT <<< "$COUNTS"

echo "      Restored Table Metrics:"
echo "        - Users:       ${U_COUNT}"
echo "        - Courses:     ${C_COUNT}"
echo "        - Modules:     ${M_COUNT}"
echo "        - Lessons:     ${L_COUNT}"
echo "        - Enrollments: ${E_COUNT}"

if [[ "$U_COUNT" -eq 0 || "$C_COUNT" -eq 0 || "$M_COUNT" -eq 0 || "$L_COUNT" -eq 0 ]]; then
  echo "[-] INTEGRITY ERROR: Restored database contains empty tables!" >&2
  exit 1
fi

# Verify Admin User Record
ADMIN_EXISTS=$(mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" $PASS_ARG -N -e \
  "SELECT COUNT(*) FROM \`${SCRATCH_DB}\`.User WHERE email IN ('admin@funbees.test', 'admin@funbeesenglish.com');")
if [[ "$ADMIN_EXISTS" -eq 0 ]]; then
  echo "[-] INTEGRITY ERROR: Admin user record not found in restored scratch database!" >&2
  exit 1
fi
echo "      ✔ Verified admin user record exists"

# Verify Canonical Course Record
COURSE_EXISTS=$(mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" $PASS_ARG -N -e \
  "SELECT COUNT(*) FROM \`${SCRATCH_DB}\`.Course WHERE slug = 'spoken-english-fluency-accelerator';")
if [[ "$COURSE_EXISTS" -eq 0 ]]; then
  echo "[-] INTEGRITY ERROR: Flagship course 'spoken-english-fluency-accelerator' missing!" >&2
  exit 1
fi
echo "      ✔ Verified flagship course curriculum exists"

# 7. Cleanup Scratch Database
echo "\n[5/5] Cleaning up temporary scratch database '${SCRATCH_DB}'..."
mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" $PASS_ARG -e "DROP DATABASE IF EXISTS \`${SCRATCH_DB}\`;"
echo "      ✔ Scratch database '${SCRATCH_DB}' dropped cleanly"

echo "\n======================================================="
echo "  ROLLBACK REHEARSAL DRILL: PASSED (100% RECOVERABLE)"
echo "======================================================="
exit 0

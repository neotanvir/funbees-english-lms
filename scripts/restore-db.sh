#!/usr/bin/env bash
# ==============================================================================
# FunBees LMS — Database Restore & Recovery Script
# Usage: ./scripts/restore-db.sh <backup_file.sql.gz|backup_file.sql> [target_database] [--confirm-live-restore]
# Reads connection from DATABASE_URL or DB_* environment variables.
# Strictly binds to 127.0.0.1 (never localhost to avoid IPv6 resolution traps).
# Refuses to restore over the primary live database without --confirm-live-restore.
# ==============================================================================

set -euo pipefail

# 1. Parse Arguments
if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <backup_file> [target_database] [--confirm-live-restore]" >&2
  exit 1
fi

BACKUP_FILE="$1"
shift

TARGET_DB=""
CONFIRM_LIVE=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --confirm-live-restore)
      CONFIRM_LIVE=true
      shift
      ;;
    *)
      if [[ -z "$TARGET_DB" ]]; then
        TARGET_DB="$1"
      fi
      shift
      ;;
  esac
done

# 2. Parse Connection Configuration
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

# If target DB wasn't specified, default to primary DB name
if [[ -z "$TARGET_DB" ]]; then
  TARGET_DB="$PRIMARY_DB_NAME"
fi

if [[ -z "$DB_USER" || -z "$TARGET_DB" ]]; then
  echo "[-] ERROR: Missing database configuration. Set DATABASE_URL or DB_USER and target DB." >&2
  exit 1
fi

# 3. Guard Against Inadvertent Overwrite of Live Database
if [[ "$TARGET_DB" == "$PRIMARY_DB_NAME" && "$CONFIRM_LIVE" != "true" ]]; then
  echo "[-] CRITICAL SAFETY GUARD: Target database '${TARGET_DB}' matches the active primary database!" >&2
  echo "    Restoring directly over the live database requires explicit confirmation." >&2
  echo "    To restore drill into a separate test database, run:" >&2
  echo "      $0 ${BACKUP_FILE} funbees_drill_db" >&2
  echo "    To force restore over the active database, re-run with:" >&2
  echo "      $0 ${BACKUP_FILE} ${TARGET_DB} --confirm-live-restore" >&2
  exit 1
fi

# 4. Verify Backup File Exists & Is Non-Empty
if [[ ! -f "$BACKUP_FILE" ]]; then
  echo "[-] ERROR: Backup file not found: ${BACKUP_FILE}" >&2
  exit 1
fi

if [[ ! -s "$BACKUP_FILE" ]]; then
  echo "[-] ERROR: Backup file is empty (0 bytes): ${BACKUP_FILE}" >&2
  exit 1
fi

echo "[+] Starting FunBees LMS database restore..."
echo "    Source File:     ${BACKUP_FILE}"
echo "    Target Database: ${TARGET_DB} on ${DB_HOST}:${DB_PORT} (User: ${DB_USER})"

PASS_ARG=""
if [[ -n "$DB_PASS" ]]; then
  PASS_ARG="-p${DB_PASS}"
fi

# 5. Execute Restore Pipeline
if [[ "$BACKUP_FILE" == *.gz ]]; then
  echo "[+] Decompressing and piping SQL to mysql..."
  if ! gzip -dc "$BACKUP_FILE" | mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" $PASS_ARG "$TARGET_DB"; then
    echo "[-] ERROR: Database restore pipeline failed!" >&2
    exit 1
  fi
else
  echo "[+] Piping SQL to mysql..."
  if ! mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" $PASS_ARG "$TARGET_DB" < "$BACKUP_FILE"; then
    echo "[-] ERROR: Database restore pipeline failed!" >&2
    exit 1
  fi
fi

# 6. Post-Restore Verification (Assert table data integrity)
echo "[+] Verifying restored table counts in ${TARGET_DB}..."
VERIFY_QUERY="
  SELECT 
    (SELECT COUNT(*) FROM User) AS user_count,
    (SELECT COUNT(*) FROM Course) AS course_count,
    (SELECT COUNT(*) FROM Lesson) AS lesson_count,
    (SELECT COUNT(*) FROM Enrollment) AS enrollment_count;
"

set +e
COUNTS=$(mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" $PASS_ARG -N -e "$VERIFY_QUERY" "$TARGET_DB" 2>/dev/null)
QUERY_STATUS=$?
set -e

if [[ $QUERY_STATUS -ne 0 || -z "$COUNTS" ]]; then
  echo "[-] WARNING: Could not query table counts. Check if tables exist in ${TARGET_DB}." >&2
  exit 1
fi

read -r U_COUNT C_COUNT L_COUNT E_COUNT <<< "$COUNTS"
echo "======================================================="
echo "  RESTORE RECOVERY VERIFICATION SUMMARY"
echo "======================================================="
echo "  Users:       ${U_COUNT}"
echo "  Courses:     ${C_COUNT}"
echo "  Lessons:     ${L_COUNT}"
echo "  Enrollments: ${E_COUNT}"
echo "======================================================="

if [[ "$U_COUNT" -eq 0 || "$C_COUNT" -eq 0 || "$L_COUNT" -eq 0 ]]; then
  echo "[-] ERROR: Restored database contains empty tables (Users: ${U_COUNT}, Courses: ${C_COUNT}, Lessons: ${L_COUNT})!" >&2
  exit 1
fi

echo "[+] SUCCESS: Database restored and verified successfully."
exit 0

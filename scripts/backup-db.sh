#!/usr/bin/env bash
# ==============================================================================
# FunBees LMS — Automated Database Backup Script
# Usage: ./scripts/backup-db.sh [backup_directory]
# Reads connection from DATABASE_URL or DB_* environment variables.
# Strictly binds to 127.0.0.1 (never localhost to avoid IPv6 resolution traps).
# ==============================================================================

set -euo pipefail

# 1. Parse Connection Configuration
DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-3306}"
DB_USER="${DB_USER:-}"
DB_PASS="${DB_PASSWORD:-}"
DB_NAME="${DB_NAME:-}"

if [[ -n "${DATABASE_URL:-}" ]]; then
  # Parse mysql://user:pass@host:port/dbname
  # Strip protocol
  PROTO_REMOVED="${DATABASE_URL#*://}"
  # Extract user and password
  CREDENTIALS="${PROTO_REMOVED%%@*}"
  DB_USER="${CREDENTIALS%%:*}"
  DB_PASS="${CREDENTIALS#*:}"
  
  # Extract host, port, db
  HOST_AND_DB="${PROTO_REMOVED#*@}"
  HOST_PORT="${HOST_AND_DB%%/*}"
  DB_NAME="${HOST_AND_DB#*/}"
  # Remove query parameters from db name if present
  DB_NAME="${DB_NAME%%\?*}"

  if [[ "$HOST_PORT" == *:* ]]; then
    DB_HOST="${HOST_PORT%%:*}"
    DB_PORT="${HOST_PORT#*:}"
  else
    DB_HOST="$HOST_PORT"
  fi
fi

# Ensure 127.0.0.1 is used rather than localhost
if [[ "$DB_HOST" == "localhost" ]]; then
  DB_HOST="127.0.0.1"
fi

if [[ -z "$DB_USER" || -z "$DB_NAME" ]]; then
  echo "[-] ERROR: Missing database configuration. Set DATABASE_URL or DB_USER and DB_NAME." >&2
  exit 1
fi

# 2. Setup Backup Directory & Output Filename
BACKUP_DIR="${1:-${BACKUP_DIR:-backups}}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-7}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
mkdir -p "$BACKUP_DIR"

OUTPUT_FILE="${BACKUP_DIR}/funbees_backup_${DB_NAME}_${TIMESTAMP}.sql.gz"

echo "[+] Starting FunBees LMS database backup..."
echo "    Target Database: ${DB_NAME} on ${DB_HOST}:${DB_PORT} (User: ${DB_USER})"
echo "    Destination:     ${OUTPUT_FILE}"

# 3. Perform Dump using mysqldump with gzip compression
PASS_ARG=""
if [[ -n "$DB_PASS" ]]; then
  PASS_ARG="-p${DB_PASS}"
fi

# Use --single-transaction for transactional tables, --quick to avoid buffering, --routines, --triggers
# Note: --no-tablespaces avoids requiring PROCESS privilege on restricted cPanel hosting
if ! mysqldump -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" $PASS_ARG \
  --single-transaction \
  --quick \
  --routines \
  --triggers \
  --no-tablespaces \
  "$DB_NAME" | gzip -c > "$OUTPUT_FILE"; then
  echo "[-] ERROR: mysqldump command failed!" >&2
  rm -f "$OUTPUT_FILE"
  exit 1
fi

# 4. Verify Backup Integrity
if [[ ! -s "$OUTPUT_FILE" ]]; then
  echo "[-] ERROR: Backup file was created but is empty (0 bytes)!" >&2
  rm -f "$OUTPUT_FILE"
  exit 1
fi

if ! gzip -t "$OUTPUT_FILE" 2>/dev/null; then
  echo "[-] ERROR: Gzip integrity check failed for ${OUTPUT_FILE}!" >&2
  rm -f "$OUTPUT_FILE"
  exit 1
fi

FILE_SIZE=$(du -h "$OUTPUT_FILE" | cut -f1)
echo "[+] SUCCESS: Backup completed and verified."
echo "    File: ${OUTPUT_FILE} (Size: ${FILE_SIZE})"

# 5. Prune Expired Dumps (Older than RETENTION_DAYS)
echo "[+] Pruning backups older than ${RETENTION_DAYS} days in ${BACKUP_DIR}..."
find "$BACKUP_DIR" -type f \( -name "funbees_backup_*.sql.gz" -o -name "funbees_backup_*.sql" \) -mtime +"$RETENTION_DAYS" -exec rm -v {} \; || true
echo "[+] Retention check complete."

exit 0

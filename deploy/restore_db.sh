#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: $0 <path-to-backup.sql.gz>"
  exit 1
fi

BACKUP_FILE="$1"
DB_NAME="${DB_NAME:-agrimarket_db}"
DB_USER="${DB_USER:-agrimarket_user}"

gunzip -c "${BACKUP_FILE}" | mysql -u "${DB_USER}" -p "${DB_NAME}"
echo "Database ${DB_NAME} restored from ${BACKUP_FILE}"

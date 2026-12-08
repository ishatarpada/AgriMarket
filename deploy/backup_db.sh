#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${1:-./backups}"
DB_NAME="${DB_NAME:-agrimarket_db}"
DB_USER="${DB_USER:-agrimarket_user}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"

mkdir -p "${BACKUP_DIR}"
mysqldump -u "${DB_USER}" -p --single-transaction --routines --triggers "${DB_NAME}" | gzip > "${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.sql.gz"
echo "Backup saved to ${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.sql.gz"

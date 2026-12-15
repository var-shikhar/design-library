#!/usr/bin/env bash
# Backs up the database and the stored screenshots into one new folder. Changes nothing it reads.
#   DATABASE_URL=postgres://... DIL_STORAGE_DIR=data/storage scripts/backup.sh [backups]
set -euo pipefail
: "${DATABASE_URL:?Set DATABASE_URL}"
# Neon and other pooled hosts: pg_dump and psql need a direct session, so DATABASE_DIRECT_URL wins when set.
DB_URL="${DATABASE_DIRECT_URL:-$DATABASE_URL}"
STORAGE_DIR="${DIL_STORAGE_DIR:-data/storage}"
OUT_ROOT="${1:-backups}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="$OUT_ROOT/adl-$STAMP"
if [ -e "$OUT" ]; then echo "$OUT already exists; not overwriting" >&2; exit 1; fi
mkdir -p "$OUT"
pg_dump --format=custom --no-owner --no-privileges --file "$OUT/database.dump" "$DB_URL"
DRIVER="${DIL_STORAGE_DRIVER:-local}"
if [ "$DRIVER" != "local" ]; then
  echo "Storage driver is $DRIVER: objects stay in the bucket; back them up with the provider's own tools" > "$OUT/storage.txt"
elif [ -d "$STORAGE_DIR" ]; then
  tar -C "$STORAGE_DIR" -czf "$OUT/storage.tar.gz" .
else
  echo "No storage folder at $STORAGE_DIR " > "$OUT/storage.txt"
fi
( cd "$OUT" && sha256sum database.dump storage.tar.gz 2>/dev/null > SHA256SUMS || sha256sum database.dump > SHA256SUMS )
echo "Backup written to $OUT"

#!/usr/bin/env bash
# Restores a backup made by backup.sh into an EMPTY database and an empty (or missing) storage folder.
# It refuses to write over existing data, so nothing is lost by running it against the wrong place.
#   DATABASE_URL=postgres://.../new_db DIL_STORAGE_DIR=data/storage-restored scripts/restore.sh backups/adl-2026...
set -euo pipefail
: "${DATABASE_URL:?Set DATABASE_URL to an empty database}"
SRC="${1:?Give the backup folder}"
STORAGE_DIR="${DIL_STORAGE_DIR:-data/storage}"
[ -f "$SRC/database.dump" ] || { echo "No database.dump in $SRC" >&2; exit 1; }
( cd "$SRC" && sha256sum --check --quiet SHA256SUMS ) || { echo "Checksums do not match; the backup may be damaged" >&2; exit 1; }
TABLES="$(psql "$DATABASE_URL" -Atc "SELECT count(*) FROM information_schema.tables WHERE table_schema NOT IN ('pg_catalog','information_schema')")"
if [ "$TABLES" != "0" ]; then echo "The target database already has $TABLES tables. Restore only into an empty database." >&2; exit 1; fi
if [ -f "$SRC/storage.tar.gz" ] && [ -d "$STORAGE_DIR" ] && [ -n "$(ls -A "$STORAGE_DIR")" ]; then
  echo "The storage folder $STORAGE_DIR is not empty. Choose an empty folder." >&2; exit 1
fi
pg_restore --no-owner --no-privileges --exit-on-error --dbname "$DATABASE_URL" "$SRC/database.dump"
if [ -f "$SRC/storage.tar.gz" ]; then mkdir -p "$STORAGE_DIR" && tar -C "$STORAGE_DIR" -xzf "$SRC/storage.tar.gz"; fi
echo "Restored $SRC"

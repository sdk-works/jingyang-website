#!/bin/sh
# Run as root; briefly stops the service for a matching database/media snapshot.
set -eu
app_root=${1:-/opt/jingyang-greenhouse}
backup_root=${2:-/var/backups/jingyang-greenhouse}
service_name=${3:-greenhouse}

if [ "$(id -u)" -ne 0 ]; then
    echo 'Run with sudo: bash deployment/backup.sh [app_root] [backup_root] [service_name]' >&2
    exit 1
fi
command -v python3 >/dev/null
test -f "$app_root/greenhouse.db"
test -f "$app_root/.env"
# The supplied deployment keeps the database at this path; refuse a different one.
if ! python3 - "$app_root/.env" <<'PY'
import sys
from pathlib import Path
values = dict(line.strip().split('=', 1) for line in Path(sys.argv[1]).read_text().splitlines()
              if line.strip() and not line.lstrip().startswith('#') and '=' in line)
uri = values.get('DATABASE_URI', 'file:./greenhouse.db').strip().strip('"\'')
if uri != 'file:./greenhouse.db':
    raise SystemExit('DATABASE_URI differs from the supplied deployment; back up the configured database instead.')
PY
then
    exit 1
fi
umask 077
mkdir -p "$backup_root"
stamp=$(date -u +%Y%m%dT%H%M%SZ)
archive="$backup_root/jingyang-greenhouse-$stamp.tar.gz"
test ! -e "$archive"
scratch=$(mktemp -d "$backup_root/.snapshot.XXXXXX")
was_active=0
cleanup() {
    rm -rf "$scratch"
    if [ "$was_active" -eq 1 ]; then
        systemctl start "$service_name"
    fi
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
if systemctl is-active --quiet "$service_name"; then
    was_active=1
    systemctl stop "$service_name"
fi
python3 - "$app_root/greenhouse.db" "$scratch/greenhouse.db" <<'PY'
import sqlite3, sys
from pathlib import Path
source = sqlite3.connect(Path(sys.argv[1]).resolve().as_uri() + '?mode=ro', uri=True)
target = sqlite3.connect(sys.argv[2])
source.backup(target)
assert target.execute('PRAGMA quick_check').fetchone()[0] == 'ok'
target.close()
source.close()
PY
cp -p "$app_root/.env" "$scratch/.env"
cp -Rp "$app_root/media" "$scratch/media"
cp -Rp "$app_root/public" "$scratch/public"
tar -czf "$archive" -C "$scratch" .
sha256sum "$archive" > "$archive.sha256"
echo "Backup saved: $archive"

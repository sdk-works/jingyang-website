"""Preserve existing inquiries while making email, country and message optional.
Run against a stopped local SQLite instance before starting the updated website.
"""
import re
import sqlite3
import sys
from datetime import datetime
from pathlib import Path

path = Path(sys.argv[1] if len(sys.argv) > 1 else 'greenhouse.db')
if not path.exists():
    raise SystemExit(f'Database not found: {path}')
with sqlite3.connect(path) as db:
    schema = db.execute("SELECT sql FROM sqlite_master WHERE type='table' AND name='inquiries'").fetchone()[0]
    columns = [row[1] for row in db.execute('PRAGMA table_info(inquiries)')]
    if 'phone_key' in columns and not re.search(r'`(?:email|country|message)` text NOT NULL', schema):
        print('Inquiry schema is already updated.')
        raise SystemExit(0)
    backup = path.parent / 'backups' / f'before-simple-inquiry-{datetime.now():%Y%m%d-%H%M%S}.db'
    backup.parent.mkdir(exist_ok=True)
    with sqlite3.connect(backup) as target:
        db.backup(target)
    indexes = db.execute("SELECT sql FROM sqlite_master WHERE type='index' AND tbl_name='inquiries' AND sql IS NOT NULL").fetchall()
    count = db.execute('SELECT count(*) FROM inquiries').fetchone()[0]
    db.execute('PRAGMA foreign_keys=OFF')
    with db:
        # Remove only an empty table left by an interrupted schema sync.
        if db.execute("SELECT name FROM sqlite_master WHERE name='__new_inquiries'").fetchone():
            if db.execute('SELECT count(*) FROM __new_inquiries').fetchone()[0]:
                raise RuntimeError('Unexpected records in temporary migration table')
            db.execute('DROP TABLE __new_inquiries')
        new_schema = schema.replace('`inquiries`', '`__simple_inquiries`', 1)
        new_schema = re.sub(r'(`(?:email|country|message)` text) NOT NULL', r'\1', new_schema)
        new_schema = re.sub(r'`phone` text(?: NOT NULL)?', '`phone` text NOT NULL', new_schema)
        if 'phone_key' not in columns:
            new_schema = new_schema.replace('`phone` text NOT NULL,', '`phone` text NOT NULL,\n `phone_key` text,')
        db.execute(new_schema)
        names = ','.join(f'`{name}`' for name in columns)
        values = ','.join("COALESCE(`phone`, '')" if name == 'phone' else f'`{name}`' for name in columns)
        db.execute(f'INSERT INTO __simple_inquiries ({names}) SELECT {values} FROM inquiries')
        if db.execute('SELECT count(*) FROM __simple_inquiries').fetchone()[0] != count:
            raise RuntimeError('Inquiry count mismatch')
        db.execute('DROP TABLE inquiries')
        db.execute('ALTER TABLE __simple_inquiries RENAME TO inquiries')
        for (sql,) in indexes:
            db.execute(sql)
        for record_id, phone in db.execute('SELECT id,phone FROM inquiries').fetchall():
            db.execute('UPDATE inquiries SET phone_key=? WHERE id=?', (re.sub(r'\D', '', phone), record_id))
    if db.execute('PRAGMA foreign_key_check').fetchall():
        raise RuntimeError('Foreign-key check failed; restore the backup')
    print(f'Updated inquiry schema; preserved {count} existing records. Backup: {backup}')

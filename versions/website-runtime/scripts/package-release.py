#!/usr/bin/env python3
"""Package portable sources, media and a consistent SQLite snapshot, without secrets."""
import hashlib
import json
import shutil
import sqlite3
import tempfile
import zipfile
from datetime import datetime, timezone
from pathlib import Path

root = Path(__file__).resolve().parents[1]
stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
output = root / 'releases' / stamp
output.mkdir(parents=True, exist_ok=False)
archive = output / f'jingyang-greenhouse-{stamp}.zip'
directories = ['src', 'scripts', 'public', 'media', 'docs', 'research', 'deployment', 'tests']
files = ['package.json', 'package-lock.json', 'next.config.mjs', 'next-env.d.ts',
         'tsconfig.json', '.gitignore', '.env.example', 'AGENTS.md', 'README.md']

def digest(path):
    result = hashlib.sha256()
    with path.open('rb') as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b''):
            result.update(chunk)
    return result.hexdigest()

with tempfile.TemporaryDirectory(prefix='jingyang-release-') as temporary:
    stage = Path(temporary) / 'jingyang-greenhouse'
    stage.mkdir()
    for name in directories:
        shutil.copytree(root / name, stage / name,
                        ignore=shutil.ignore_patterns('.DS_Store', '__pycache__', '*.pyc'))
    for name in files:
        shutil.copy2(root / name, stage / name)
    source = sqlite3.connect((root / 'greenhouse.db').as_uri() + '?mode=ro', uri=True)
    target = sqlite3.connect(stage / 'greenhouse.db')
    source.backup(target)
    assert target.execute('PRAGMA quick_check').fetchone()[0] == 'ok'
    counts = {table: target.execute(f'SELECT COUNT(*) FROM {table}').fetchone()[0]
              for table in ['users', 'inquiries', 'products', 'projects', 'media']}
    published = {table: target.execute(f"SELECT COUNT(*) FROM {table} WHERE status = 'published'").fetchone()[0]
                 for table in ['products', 'projects']}
    target.close()
    source.close()
    metadata = {'createdAtUTC': stamp, 'format': 'source-and-current-data',
                'backendPath': '/super', 'locales': ['zh', 'en', 'es', 'fr', 'ar', 'ru'],
                'databaseCounts': counts, 'publishedCounts': published,
                'includes': 'Current content, uploaded media, existing accounts and inquiries',
                'excludes': ['.env', '.env.local', 'node_modules', '.next', '.git', 'historical database backups'],
                'deploymentGuide': '服务器部署说明.md'}
    (stage / 'PACKAGE-INFO.json').write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + '\n')
    shutil.copy2(root / 'docs/服务器部署说明.md', stage / '服务器部署说明.md')
    manifest = ''.join(f'{digest(path)}  {path.relative_to(stage).as_posix()}\n'
                       for path in sorted(stage.rglob('*')) if path.is_file())
    (stage / 'SHA256SUMS').write_text(manifest)
    with zipfile.ZipFile(archive, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as bundle:
        for path in sorted(stage.rglob('*')):
            if path.is_file():
                bundle.write(path, path.relative_to(stage.parent))
    with zipfile.ZipFile(archive) as bundle:
        assert bundle.testzip() is None

shutil.copy2(root / 'docs/服务器部署说明.md', output / '服务器部署说明.md')
(output / f'{archive.name}.sha256').write_text(f'{digest(archive)}  {archive.name}\n')
print(json.dumps({'archive': str(archive), 'bytes': archive.stat().st_size,
                  'guide': str(output / '服务器部署说明.md'), 'counts': counts,
                  'published': published}, ensure_ascii=False, indent=2))

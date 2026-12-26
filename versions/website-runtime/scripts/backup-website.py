"""Online SQLite backup and media snapshot. No automatic deletion of backups."""
import argparse,datetime,json,pathlib,sqlite3,tarfile,os
p=argparse.ArgumentParser();p.add_argument('--root',required=True);p.add_argument('--output',required=True);a=p.parse_args()
root=pathlib.Path(a.root).resolve();base=pathlib.Path(a.output).resolve()
if base==root or root in base.parents:raise SystemExit('Backup directory must be outside the website root')
os.umask(0o077);base.mkdir(parents=True,exist_ok=True,mode=0o700)
dst=base/datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ');dst.mkdir(mode=0o700)
src=sqlite3.connect('file:'+str(root/'greenhouse.db')+'?mode=ro',uri=True)
with sqlite3.connect(str(dst/'greenhouse.db')) as db:
 src.backup(db)
 if db.execute('pragma integrity_check').fetchone()[0]!='ok':raise RuntimeError('Backup integrity check failed')
src.close()
with tarfile.open(dst/'media.tar.gz','w:gz') as archive:
 if (root/'media').is_dir():archive.add(root/'media',arcname='media')
 if (root/'public').is_dir():archive.add(root/'public',arcname='public')
# Configuration is retained privately on the server, never printed in reports.
if (root/'.env').is_file():(dst/'.env').write_bytes((root/'.env').read_bytes())
(dst/'manifest.json').write_text(json.dumps({'source':str(root),'database_integrity':'ok','media_included':(root/'media').is_dir(),'public_assets_included':(root/'public').is_dir(),'created_at':datetime.datetime.now(datetime.timezone.utc).isoformat()},indent=2))
print(json.dumps({'backup':str(dst),'database_integrity':'ok'}))

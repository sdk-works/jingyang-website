from pathlib import Path
from zipfile import ZipFile
import xml.etree.ElementTree as ET
import sqlite3,json,hashlib
from datetime import datetime
root=Path('research/company-update-20261217')
ref=json.loads(Path('/tmp/greenhouse-audit-reference.json').read_text())
ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
files={}
for name in ['棚型介绍','温室配套系统介绍','案例']:
 p=root/'sources'/(name+'.docx')
 with ZipFile(p) as z:
  tree=ET.fromstring(z.read('word/document.xml'))
  paragraphs=[''.join(el.itertext()) for el in []]
  paragraphs=[''.join(t.text or '' for t in el.findall('.//w:t',ns)) for el in tree.findall('./w:body/w:p',ns)]
 paragraphs=[p for p in paragraphs if p.strip()]
 assert paragraphs==[r['text'] for r in json.loads((root/(name+'.json')).read_text())],name
 files[name]={'paragraphs':paragraphs,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
c=sqlite3.connect('file:greenhouse.db?mode=ro',uri=True);c.row_factory=sqlite3.Row
report={'checkedAt':datetime.now().isoformat(),'sourceHashes':{k:v['sha256'] for k,v in files.items()},'items':[]}
for collection in ['products','projects']:
 source=ref[collection]
 for item in source:
  name='案例' if collection=='projects' else '棚型介绍' if item['category']=='structure' else '温室配套系统介绍'
  rows=files[name]['paragraphs'];headings={p['title'][0] for p in source}|{'冬暖式日光温室','拱棚温室','温室配套系统','京阳案例'}
  i=rows.index(item['title'][0]);paragraphs=[]
  for text in rows[i+1:]:
   if text in headings:break
   paragraphs.append(text)
  body='\n\n'.join(paragraphs)
  versions={}
  for index,locale in enumerate(ref['languages']):
   row=c.execute(f'SELECT l.title,l.summary,l.body FROM {collection} d JOIN {collection}_locales l ON l._parent_id=d.id WHERE d.slug=? AND l._locale=? AND d.status="published" AND l.translated=1',(item['slug'],locale)).fetchone()
   assert row,(collection,item['slug'],locale)
   versions[locale]=dict(row)
   if locale=='zh': versions[locale]['verbatimBody']=row['body']==body
   else: versions[locale]['usesInitialCondensedCopy']=row['body'].startswith(item['summary'][index]+'\n\n'+item['detail'][index])
  report['items'].append({'collection':collection,'category':item.get('category'),'slug':item['slug'],'title':item['title'][0],'sourceDocument':name,'sourceBody':body,'versions':versions})
report['counts']={'sourceEntries':len(report['items']),'chineseVerbatimBodies':sum(i['versions']['zh']['verbatimBody'] for i in report['items']),'chineseRewrittenBodies':sum(not i['versions']['zh']['verbatimBody'] for i in report['items']),'foreignCondensedBodies':sum(v.get('usesInitialCondensedCopy',False) for i in report['items'] for lang,v in i['versions'].items() if lang!='zh')}
(root/'copy-audit.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps(report['counts'],ensure_ascii=False))

from pathlib import Path
from zipfile import ZipFile
from lxml import etree
import json
root=Path('/Users/apple/Library/Containers/com.tencent.xinWeChat/Data/Documents/xwechat_files/wxid_1av0y5yytv7522_1e2c/temp/RWTemp/2026-12/21d0c93460ff72426c3166721d07d0f5')
out=Path('research/company-update-20261217')
ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main','a':'http://schemas.openxmlformats.org/drawingml/2006/main','r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
for name in ['棚型介绍','温室配套系统介绍','案例']:
 with ZipFile(root/(name+'.docx')) as z:
  tree=etree.fromstring(z.read('word/document.xml'))
  rels=etree.fromstring(z.read('word/_rels/document.xml.rels'))
  refs={r.get('Id'):r.get('Target') for r in rels}
  rows=[]
  for el in tree.findall('.//w:body/w:p',ns)+tree.findall('.//w:body/w:tbl',ns):
   text=''.join(el.itertext()) if False else '\n'.join(''.join(p.xpath('.//w:t/text()',namespaces=ns)) for p in ([el] if el.tag.endswith('}p') else el.findall('.//w:p',ns)))
   images=[refs.get(b.get('{'+ns['r']+'}embed')) for b in el.findall('.//a:blip',ns)]
   if text.strip() or images:rows.append({'text':text,'images':images})
  folder=out/name;folder.mkdir(exist_ok=True)
  for item in z.namelist():
   if item.startswith('word/media/'):(folder/Path(item).name).write_bytes(z.read(item))
  (out/(name+'.json')).write_text(json.dumps(rows,ensure_ascii=False,indent=2))
  print('\n'+name+'\n'+json.dumps(rows,ensure_ascii=False,indent=2))

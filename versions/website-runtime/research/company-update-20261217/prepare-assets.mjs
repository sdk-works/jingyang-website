import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const photos=JSON.parse(await fs.readFile('research/company-update-20261217/photos.json','utf8'));
const groups=[['wenlo-glass',[0,1,2],0],['solar-room',[3,4,5,6],3],['adobe-wall-solar',[7,8,9],8],['backfilled-solar',[10,11,12,13,14,15,16,17],14],['c-steel-solar',[18,19,20],18],['double-layer-solar',[21,22,23],21],['brick-wall-solar',[24,25,26],25],['film-multispan',[27,28,29],28],['sawtooth-multispan',[30,31,32],31],['double-layer-multispan',[33,34,35],34],['single-arch',[36,37],36],['winter-arch',[38,39,40,41],39],['mushroom-greenhouse',[42,43,44],42]];
await fs.mkdir('public/images/company',{recursive:true});const manifest=[];
for(const [slug,ids,cover] of groups){for(const [i,id] of ids.entries()){
 const photo=photos[id];const filename=`${slug}-${String(i+1).padStart(2,'0')}.webp`;
 const source=await fs.readFile(photo.file);await sharp(source).rotate().resize({width:1600,height:1200,fit:'inside',withoutEnlargement:true}).webp({quality:82}).toFile(`public/images/company/${filename}`);
 const stat=await fs.stat(`public/images/company/${filename}`);
 manifest.push({slug,index:i+1,cover:id===cover,source:photo.relative,sourceSHA256:createHash('sha256').update(source).digest('hex'),path:`/images/company/${filename}`,bytes:stat.size});
}}
await fs.writeFile('research/company-update-20261217/assets.json',JSON.stringify(manifest,null,2));
console.log(`${manifest.length} images prepared; ${Math.round(manifest.reduce((n,a)=>n+a.bytes,0)/1024)} KB total`);

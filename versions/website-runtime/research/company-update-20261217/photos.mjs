import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
const root='/Users/apple/Desktop/云帆材料工程有限公司/温室大棚棚型';
async function walk(dir){const out=[];for(const e of await fs.readdir(dir,{withFileTypes:true})){if(e.isDirectory())out.push(...await walk(path.join(dir,e.name)));else if(/\.(jpg|jpeg|png|webp|jfif)$/i.test(e.name))out.push(path.join(dir,e.name));}return out;}
const files=(await walk(root)).sort();
const entries=[];const tiles=[];
for(const [i,file] of files.entries()){
 const meta=await sharp(file).metadata();entries.push({index:i,file,relative:path.relative(root,file),width:meta.width,height:meta.height});
 const thumb=await sharp(file).rotate().resize(270,170,{fit:'contain',background:'#edf1ec'}).jpeg().toBuffer();
 const label=Buffer.from(`<svg width="290" height="28"><rect width="290" height="28" fill="white"/><text x="10" y="20" font-size="17">${i} | ${meta.width} × ${meta.height}</text></svg>`);
 tiles.push({input:thumb,left:(i%5)*290+10,top:Math.floor(i/5)*208+4},{input:label,left:(i%5)*290,top:Math.floor(i/5)*208+176});
}
await sharp({create:{width:1450,height:Math.ceil(files.length/5)*208,channels:3,background:'#e3e9e1'}}).composite(tiles).jpeg({quality:85}).toFile('research/company-update-20261217/contact-sheet.jpg');
await fs.writeFile('research/company-update-20261217/photos.json',JSON.stringify(entries,null,2));
console.log(entries.map(e=>`${e.index}: ${e.relative}`).join('\n'));

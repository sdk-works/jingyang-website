import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { greenhouseGroup } from '../src/lib/catalogue'
import { originalLocalizedCopy } from './company-original'
import { products, projects, languages, companyAbout } from '../research/company-update-20261217/catalogue'

// Explicit replacement import: back up first, preserve inquiries/users and archive named legacy entries.
const stamp = new Date().toISOString().replace(/[:.]/g, '-')
await mkdir('backups', { recursive: true })
const backup = `backups/before-materials-import-${stamp}.db`
const python = process.env.PYTHON_BIN || 'python3'
const result = spawnSync(python, ['-c', 'import sqlite3,sys;s=sqlite3.connect("greenhouse.db");d=sqlite3.connect(sys.argv[1]);s.backup(d);d.close();s.close()', backup], { encoding: 'utf8' })
if (result.status !== 0) throw new Error(`Backup failed: ${result.stderr}`)
const assets: {slug:string;index:number;cover:boolean;path:string}[] = JSON.parse(await readFile('research/company-update-20261217/assets.json','utf8'))
const payload = await getPayload({ config })
const inquiryCount = (await payload.count({collection:'inquiries'})).totalDocs
try {
  const media = new Map<string,number>()
  for (const asset of assets) {
    const filename = path.basename(asset.path)
    const old = await payload.find({collection:'media',where:{filename:{equals:filename}},limit:1})
    const product = products.find(p=>p.slug===asset.slug)!
    const doc = old.docs[0] || await payload.create({collection:'media',locale:'zh',filePath:path.resolve(`public${asset.path}`),data:{alt:`${product.title[0]} · ${asset.index}`}})
    media.set(asset.path,doc.id)
    for(const [i,locale] of languages.entries()) await payload.update({collection:'media',id:doc.id,locale,data:{alt:`${product.title[i]} · ${asset.index}`}})
  }
  for (const collection of ['products','projects'] as const) {
    const source = collection === 'products' ? products : projects
    for(const material of source) {
      const old = await payload.find({collection,where:{slug:{equals:material.slug}},limit:1})
      const images = assets.filter(a=>a.slug===material.slug)
      const cover = images.find(a=>a.cover)
      const base = {slug:material.slug,status:'published' as const,demo:false,image:cover ? media.get(cover.path)! : null,imagePath:cover?.path || null,
        ...(collection==='products' ? {category:material.category!,series:greenhouseGroup(material.slug) || null,gallery:images.map(a=>({photo:media.get(a.path)!})),specs:[]} : {area:null,crop:null})}
      const localized = (i:number) => ({...originalLocalizedCopy(material.slug,languages[i]),translated:true,...(material.location ? {location:material.location[i]} : {})})
      const data={...base,...localized(0)}
      const doc=old.docs[0] ? await payload.update({collection,id:old.docs[0].id,locale:'zh',data}) : await payload.create({collection,locale:'zh',data})
      for(const [i,locale] of languages.entries()) if(i>0) await payload.update({collection,id:doc.id,locale,data:localized(i)})
    }
  }
  // Retain previous material in the CMS as drafts, so the replacement is reversible.
  for(const [collection,slugs] of [['products',['pc-panel']],['projects',['shandong-sunrise-seed','liaocheng-ruitai']]] as const) {
    for(const slug of slugs) {
      const docs=await payload.find({collection,where:{slug:{equals:slug}},limit:1})
      if(docs.docs[0]) await payload.update({collection,id:docs.docs[0].id,data:{status:'draft'}})
    }
  }
  const heroTitles=[
    '因地制宜，构建种植未来\n温室结构与环境系统',
    'Designed For Your Climate\nGreenhouses & Growing Systems',
    'Diseñados Para Tu Clima\nInvernaderos y Sistemas de Cultivo',
    'Conçus Pour Votre Climat\nSerres et Systèmes de Culture',
    'مصممة لمناخك\nبيوت محمية وأنظمة زراعة',
    'С учётом вашего климата\nТеплицы и системы выращивания'
  ]
  const descriptions=[
    '从玻璃、日光、连栋到拱棚与菌类温室，结合当地气候和作物需求，提供结构设计、材料设备、建设与技术服务。',
    'Glass, solar, multi-span, tunnel and mushroom greenhouses, with design, materials, equipment, construction and technical services for your climate and crops.',
    'Invernaderos de vidrio, solares, multitúneles, túneles y hongos, con diseño, materiales, equipos, construcción y asistencia para tu clima y cultivos.',
    'Serres en verre, solaires, multichapelles, tunnels et champignonnières : conception, matériaux, équipements, construction et assistance selon votre climat et vos cultures.',
    'بيوت زجاجية وشمسية ومتعددة البحور وأنفاق وبيوت فطر، مع التصميم والمواد والمعدات والبناء والخدمات الفنية وفق المناخ والمحاصيل.',
    'Стеклянные, солнечные, многопролётные, арочные и грибные теплицы: проектирование, материалы, оборудование, строительство и сопровождение для вашего климата и культур.'
  ]
  for(const [i,locale] of languages.entries()) await payload.updateGlobal({slug:'site-settings',locale,data:{about:companyAbout[i],heroTitle:heroTitles[i],heroDescription:descriptions[i],seo:{title:locale==='zh'?'京阳温室科技｜温室大棚设计、建设与配套系统':`JINGYANG | ${heroTitles[i].replace('\n',' · ')}`,description:descriptions[i]}}})
  if((await payload.count({collection:'inquiries'})).totalDocs!==inquiryCount) throw new Error('Inquiry count changed unexpectedly')
  const report={date:stamp,backup,products:products.length,structures:products.filter(p=>p.category==='structure').length,systems:products.filter(p=>p.category==='system').length,projects:projects.length,images:assets.length,languages:[...languages],inquiriesPreserved:true,archived:['pc-panel','shandong-sunrise-seed','liaocheng-ruitai']}
  await writeFile('research/company-update-20261217/import-report.json',JSON.stringify(report,null,2))
  console.log(report)
} finally { await payload.destroy() }

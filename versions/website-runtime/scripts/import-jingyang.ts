import { readFile } from 'node:fs/promises'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const payload = await getPayload({ config })
const sourceProducts = JSON.parse(await readFile(new URL('../research/jingyang-products.json', import.meta.url), 'utf8')) as { slug: string; title: string; paragraphs: string[] }[]
const names: Record<string, string> = { 'wenlo-glass': 'Venlo glass greenhouse', 'pc-panel': 'Polycarbonate greenhouse', 'solar-room': 'Solar greenhouse', 'film-multispan': 'Multi-span film greenhouse', 'single-arch': 'Single-span arched greenhouse' }
const images: Record<string, string> = { 'wenlo-glass': 'glass', 'pc-panel': 'pc', 'solar-room': 'solar', 'film-multispan': 'film', 'single-arch': 'film' }
const descriptions: Record<string, [string, string]> = {
  'wenlo-glass': ['采用热镀锌钢骨架与玻璃覆盖，可结合项目需求配置环境控制系统。', 'A hot-dip galvanized steel structure with glass covering, configured with environmental systems for the project.'],
  'pc-panel': ['以热镀锌骨架和聚碳酸酯中空板，结合项目需求规划采光与保温。', 'A galvanized structure with hollow polycarbonate panels, planned around light and insulation requirements.'],
  'solar-room': ['面向保温与季节生产需求，可配置卷帘、遮阳和灌溉系统。', 'Designed around thermal insulation and seasonal growing, with options for screens and irrigation.'],
  'film-multispan': ['多跨连栋结构与薄膜覆盖，适用于蔬菜瓜果等规模化种植。', 'A multi-span structure with film covering for commercial vegetable and fruit production.'],
  'single-arch': ['结构简洁、布局灵活，按实际作物与使用场景规划。', 'A straightforward, flexible structure planned around crops and intended use.'],
}
for (const collection of ['products', 'projects'] as const) {
  const samples = await payload.find({ collection, where: { demo: { equals: true } }, limit: 100 })
  for (const sample of samples.docs) await payload.delete({ collection, id: sample.id })
}
for (const product of sourceProducts) {
  const existing = await payload.find({ collection: 'products', where: { slug: { equals: product.slug } }, limit: 1 })
  const [zh, en] = descriptions[product.slug]
  const data = { title: product.title, slug: product.slug, status: 'published' as const, translated: true, demo: false, category: 'structure' as const, imagePath: `/images/jingyang/${images[product.slug]}.jpg`, summary: zh, body: `${zh}\n\n具体结构、覆盖材料、配套系统与报价，需要结合项目所在地、种植作物和设计条件确认。请联系我们沟通项目需求。` }
  const doc = existing.docs[0] ? await payload.update({ collection: 'products', id: existing.docs[0].id, locale: 'zh', data }) : await payload.create({ collection: 'products', locale: 'zh', data })
  await payload.update({ collection: 'products', id: doc.id, locale: 'en', data: { title: names[product.slug], summary: en, body: `${en}\n\nThe final structure, covering, supporting systems and quotation depend on the site, crop and design requirements. Contact us to discuss your project.`, translated: true } })
}
const projects = [
  { slug: 'shandong-sunrise-seed', zh: '山东旭日种业有限公司', en: 'Shandong Xuri Seed project', z: '8,000 ㎡薄膜连栋温室，服务于蔬菜育种。', e: 'An 8,000 m² multi-span film greenhouse for vegetable breeding.', image: 'project-1', area: '8,000 ㎡', location: ['山东省', 'Shandong, China'], crop: ['蔬菜育种', 'Vegetable breeding'], body: ['采用热镀锌骨架与 PO 膜覆盖，配置降温、补光和喷灌系统。项目资料来自京阳现有官网。', 'A galvanized frame with PO film covering, equipped with cooling, supplementary lighting and sprinkler irrigation. Project information is from the existing Jingyang website.'] },
  { slug: 'liaocheng-ruitai', zh: '聊城市瑞泰农产品有限公司基地', en: 'Liaocheng Ruitai growing facility', z: '6,000 ㎡文洛型玻璃温室，用于花卉和蔬菜种植。', e: 'A 6,000 m² Venlo glass greenhouse for flowers and vegetables.', image: 'project-2', area: '6,000 ㎡', location: ['山东聊城', 'Liaocheng, Shandong, China'], crop: ['花卉与蔬菜', 'Flowers and vegetables'], body: ['配置内外遮阳、湿帘降温与水肥一体化系统。项目资料来自京阳现有官网。', 'Configured with internal and external screening, pad cooling and fertigation systems. Project information is from the existing Jingyang website.'] },
]
for (const project of projects) {
  const existing = await payload.find({ collection: 'projects', where: { slug: { equals: project.slug } }, limit: 1 })
  const data = { title: project.zh, slug: project.slug, summary: project.z, body: project.body[0], status: 'published' as const, translated: true, demo: false, imagePath: `/images/jingyang/${project.image}.jpg`, area: project.area, location: project.location[0], crop: project.crop[0] }
  const doc = existing.docs[0] ? await payload.update({ collection: 'projects', id: existing.docs[0].id, locale: 'zh', data }) : await payload.create({ collection: 'projects', locale: 'zh', data })
  await payload.update({ collection: 'projects', id: doc.id, locale: 'en', data: { title: project.en, summary: project.e, body: project.body[1], location: project.location[1], crop: project.crop[1], translated: true } })
}
for (const locale of ['zh', 'en'] as const) await payload.updateGlobal({ slug: 'site-settings', locale, data: {
  brand: locale === 'zh' ? '京阳温室科技' : 'JINGYANG', companyName: locale === 'zh' ? '山东京阳温室科技有限公司' : 'Shandong Jingyang Greenhouse Technology Co., Ltd.',
  email: 'jingyangwenshikeji@163.com', phone: '+86 15275898666', whatsapp: '8615275898666', icp: '鲁ICP备2026069637号',
  address: locale === 'zh' ? '山东省聊城市莘县工业园区鸿图街8号' : 'No. 8 Hongtu Street, Industrial Park, Shen County, Liaocheng, Shandong, China',
  heroDescription: locale === 'zh' ? '京阳温室集研发、设计、建造与配套设施服务于一体，围绕你的作物、气候与种植目标，规划适合的温室方案。' : 'Jingyang brings together greenhouse research, design, construction and supporting systems, planned around your crops, climate and growing ambitions.',
  about: locale === 'zh' ? '山东京阳温室科技有限公司位于山东省聊城市莘县，集温室研发、设计、搭建、配件配套设施销售及服务于一体。\n\n公司秉承“质量第一，用户至上”的经营宗旨，提供温室设计建造、配套系统、骨架配件及售后服务。现有官网展示的业务覆盖山东、河南、河北、东北、山西、陕西、江苏、安徽等地区。' : 'Shandong Jingyang Greenhouse Technology Co., Ltd. is based in Shen County, Liaocheng, Shandong, China. The company provides greenhouse research, design, construction, supporting systems, components and related services.\n\nJingyang focuses on quality and customer service, with projects presented on its existing website across Shandong, Henan, Hebei, northeastern China, Shanxi, Shaanxi, Jiangsu and Anhui.',
  seo: { title: locale === 'zh' ? '京阳温室科技｜玻璃温室、薄膜温室与温室工程' : 'Jingyang Greenhouse | Greenhouse Structures & Growing Systems', description: locale === 'zh' ? '山东京阳温室科技有限公司，提供玻璃温室、PC板温室、日光温室、薄膜连栋温室及配套系统的设计建造与服务。' : 'Explore glass, polycarbonate, solar and multi-span film greenhouses, with design, construction and supporting systems from Jingyang Greenhouse.' }, demoMode: true,
} })
console.log('已从京阳现有官网资料初始化品牌、联系方式、5 类产品与 2 个案例。英文公司名与译文待企业最终确认。')
await payload.destroy()

import { getPayload } from 'payload'
import config from '../src/payload.config'

const payload = await getPayload({ config })
const sampleBody = {
  zh: '此页面是网站内容管理方式的演示，正式参数需要由公司技术团队根据项目所在地、风雪荷载、作物和运营目标确认。\n\n完整方案应包含结构形式、覆盖材料、通风遮阳、供暖降温与灌溉施肥系统。具体配置以双方确认的设计文件和报价范围为准。\n\n如果你正在规划项目，请在咨询表单中告诉我们项目地区、计划面积和种植作物，以便进一步沟通。',
  en: 'This page demonstrates the website content structure. Actual specifications must be confirmed by the company engineering team based on site conditions, wind and snow loads, crops and operating requirements.\n\nA complete brief considers the structure, covering material, ventilation, shading, heating, cooling and irrigation systems. Final specifications depend on the agreed design and quotation.\n\nShare your location, planned area and crops through the project inquiry form to start a more detailed conversation.',
}
const products = [
  { slug: 'venlo-glass-greenhouse', zh: '文洛式玻璃温室', en: 'Venlo glass greenhouse', z: '以通透的种植空间，承载更精细的环境控制。', e: 'Light-filled growing space with integrated environmental control.', category: 'structure', imagePath: '/images/greenhouse.jpg' },
  { slug: 'multi-span-film-greenhouse', zh: '连栋薄膜温室', en: 'Multi-span film greenhouse', z: '兼顾种植规模、场地布局与项目投入的灵活选择。', e: 'A flexible approach to scale, site layout and your investment.', category: 'structure', imagePath: '/images/greenhouse.jpg' },
  { slug: 'polycarbonate-greenhouse', zh: 'PC 板温室', en: 'Polycarbonate greenhouse', z: '结合覆盖材料与温控系统，营造适合生长的空间。', e: 'Considered coverings and climate systems for your growing space.', category: 'structure', imagePath: '/images/growing.jpg' },
  { slug: 'climate-control-systems', zh: '通风与气候控制系统', en: 'Climate control systems', z: '围绕作物需求，协调通风、遮阳、供暖和降温。', e: 'Ventilation, screening, heating and cooling around your crop.', category: 'system', imagePath: '/images/greenhouse.jpg' },
  { slug: 'irrigation-fertigation', zh: '灌溉与水肥一体化', en: 'Irrigation & fertigation', z: '按种植方式规划水与养分的输送。', e: 'Water and nutrient delivery planned around your growing system.', category: 'system', imagePath: '/images/growing.jpg' },
]

async function seedCollection(collection: 'products' | 'projects' | 'articles', items: Record<string, unknown>[]) {
  for (const item of items) {
    const existing = await payload.find({ collection, where: { slug: { equals: item.slug } }, limit: 1 })
    if (existing.totalDocs) continue
    const { zh, en, z, e, ...fields } = item
    const common = { ...fields, demo: true, translated: true, status: 'published' as const }
    const doc = await payload.create({ collection, locale: 'zh', data: { ...common, title: zh, slug: item.slug, summary: z, body: sampleBody.zh } as never })
    await payload.update({ collection, id: doc.id, locale: 'en', data: { ...common, title: en, summary: e, body: sampleBody.en } as never })
  }
}
await seedCollection('products', products)
await seedCollection('projects', [
  { slug: 'tomato-growing-concept', zh: '番茄种植温室 · 方案示例', en: 'A greenhouse for tomatoes · Concept', z: '以番茄种植需求为起点，展示结构、通风和水肥系统的组合方式。', e: 'An illustrative combination of structure, ventilation and fertigation for tomato growing.', imagePath: '/images/greenhouse.jpg', location: '—', area: '—' },
  { slug: 'nursery-growing-concept', zh: '育苗温室 · 方案示例', en: 'Space for young plants · Concept', z: '围绕育苗作业，展示苗床布局与环境控制的规划思路。', e: 'An illustrative layout exploring nursery benches and environmental control.', imagePath: '/images/growing.jpg', location: '—', area: '—' },
])
await seedCollection('articles', [
  { slug: 'how-to-choose-greenhouse', zh: '建设温室，应该先确定哪些需求？', en: 'Where does a greenhouse project begin?', z: '从项目所在地、种植作物与生产目标，整理第一份项目需求。', e: 'Start with your location, crops and production ambitions to create a useful brief.', topic: 'PROJECT PLANNING', imagePath: '/images/greenhouse.jpg' },
  { slug: 'greenhouse-covering-materials', zh: '玻璃、薄膜和 PC 板，怎么选？', en: 'Glass, film or polycarbonate?', z: '了解覆盖材料的差异，再结合当地气候与维护条件作选择。', e: 'Compare coverings in the context of your climate and maintenance requirements.', topic: 'MATERIALS & STRUCTURES', imagePath: '/images/greenhouse.jpg' },
  { slug: 'greenhouse-investment-guide', zh: '温室预算，除了骨架还要考虑什么？', en: 'What belongs in your greenhouse budget?', z: '把基础、配套系统、安装与后续运营一起纳入项目规划。', e: 'Consider foundations, systems, installation and ongoing operation in your plan.', topic: 'BUYING GUIDE', imagePath: '/images/growing.jpg' },
])
for (const locale of ['zh', 'en'] as const) {
  const current = await payload.findGlobal({ slug: 'site-settings', locale })
  if (!current.tagline) await payload.updateGlobal({ slug: 'site-settings', locale, data: { brand: 'GREENHOUSE', tagline: locale === 'zh' ? '为生长，创造更好的环境' : 'A better environment for growth', demoMode: true } })
}
console.log('中英双语演示内容已准备。首次打开 /super 创建管理员；未创建默认密码。')
await payload.destroy()

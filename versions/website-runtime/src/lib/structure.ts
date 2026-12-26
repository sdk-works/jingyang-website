import { localizeTree } from './translate'
import type { Locale } from './locales'
import { catalogueCopy, greenhouseGroups } from './catalogue'

function structureBase(locale: Locale) {
  const zh = locale === 'zh'
  return {
    solutions: zh ? '解决方案' : 'Solutions', services: zh ? '服务支持' : 'Services', dealer: zh ? '合作伙伴' : 'Partners', resources: zh ? '资源中心' : 'Resources',
    productTitle: zh ? '京阳温室产品系列' : 'Jingyang Greenhouse Product Series',
    serviceTitle: zh ? '从设计到交付，一站式温室服务' : 'One-Stop Service For Your Greenhouse Project',
    serviceDesc: zh ? '围绕项目地点、种植目标与预算，衔接方案设计、材料配套、建设安装与后续支持。' : 'Connect planning, materials, construction and support around your location, crop and investment.',
    servicesList: zh ? [
      ['design', '温室方案设计', '了解场地、气候与作物需求，沟通棚型、结构布局及配套系统。'],
      ['manufacturing', '材料与设备配套', '根据确认的方案协调温室骨架、覆盖材料、配件及环境控制设备。'],
      ['construction', '温室建设安装', '围绕项目施工条件安排建设衔接、安装指导与系统调试。'],
      ['support', '技术与售后支持', '提供温室使用沟通及维护支持，具体服务范围在项目合同中确认。'],
    ] : [
      ['design', 'Greenhouse Design', 'Discuss your site, climate and crops to plan structures, layouts and supporting systems.'],
      ['manufacturing', 'Materials & Equipment', 'Coordinate frames, covering materials, components and environmental systems for the agreed design.'],
      ['construction', 'Construction & Installation', 'Plan construction coordination, installation guidance and commissioning around site conditions.'],
      ['support', 'Technical & After-Sales Support', 'Discuss operation and maintenance support, with the scope agreed in the project contract.'],
    ],
    solutionTitle: zh ? '适应不同种植需求的温室应用方案' : 'Greenhouse Applications For Different Growing Needs',
    solutionDesc: zh ? '从种什么开始，再确定温室结构与环境配置。具体配置需结合当地气候、作物品种及生产计划设计。' : 'Start with the crop, then select the structure and environment. Final configurations depend on climate, varieties and production plans.',
    applications: zh ? [
      ['vegetables', '蔬菜种植', '围绕番茄、黄瓜、叶菜等作物，规划通风、遮阳和灌溉。', 'film'],
      ['fruit', '瓜果种植', '结合生长周期、采光需求与当地气候，沟通棚型和栽培空间。', 'solar'],
      ['flowers', '花卉园艺', '协调采光、温湿度与作业空间，匹配花卉园艺生产需求。', 'glass'],
      ['seedlings', '育苗繁育', '围绕育苗密度、喷灌与环境调控，设计连栋温室及配套。', 'project-1'],
    ] : [
      ['vegetables', 'Vegetable Cultivation', 'Plan ventilation, screening and irrigation for tomatoes, cucumbers and leafy greens.', 'film'],
      ['fruit', 'Fruit Cultivation', 'Discuss greenhouse type and growing space around light, climate and crop cycles.', 'solar'],
      ['flowers', 'Flowers & Horticulture', 'Coordinate light, temperature, humidity and working space for horticultural production.', 'glass'],
      ['seedlings', 'Seedling & Nursery', 'Plan multi-span structures and systems around nursery density, irrigation and climate.', 'project-1'],
    ],
    whoTitle: zh ? '专注温室设计、建造与配套服务' : 'Greenhouse Design, Construction & Supporting Systems',
    culture: zh ? '企业理念' : 'Our Philosophy', cultureTitle: zh ? '质量第一，用户至上' : 'Quality First. Customers At The Centre.',
    cultureBody: zh ? '这是京阳现有官网中明确提出的经营宗旨。围绕温室设计建造、配套设施与售后服务，理解客户的实际种植需求。' : 'This principle is stated on Jingyang’s existing website. Our work connects greenhouse design, construction, supporting equipment and service with practical growing requirements.',
    capabilities: zh ? ['设计与建设衔接', '主体与配套协同', '面向实际种植需求', '使用与维护沟通'] : ['Design & construction coordination', 'Structures & supporting systems', 'Practical growing requirements', 'Operation & maintenance communication'],
    market: zh ? '服务地区' : 'Service Regions', marketTitle: zh ? '立足山东，服务各地种植项目' : 'Based In Shandong. Connected To Growing Projects.',
    marketBody: catalogueCopy(locale).marketBody,
    dealerTitle: zh ? '与京阳一起，连接更多温室项目' : 'Connect More Greenhouse Projects With Jingyang',
    dealerDesc: zh ? '如果你是工程承包商、农业项目运营方或设备渠道商，欢迎沟通项目合作。供货方式、技术配合和区域服务范围按实际项目确认。' : 'Contractors, agricultural project operators and equipment distributors are welcome to discuss cooperation. Supply, technical coordination and regional service are agreed for each project.',
    cooperation: zh ? ['项目需求对接', '产品与配置沟通', '建设交付协作', '后续技术联系'] : ['Project requirements', 'Product & system planning', 'Delivery coordination', 'Ongoing technical contact'],
    faqTitle: zh ? '温室项目常见问题' : 'Greenhouse Project FAQ',
    faqs: zh ? [
      ['怎样选择温室类型？', '先明确项目地点、计划作物、种植周期与预算，再结合风雪荷载、保温和通风条件选择玻璃、PC板、薄膜或日光温室。'],
      ['咨询时需要提供哪些资料？', '请提供项目国家或地区、场地面积、计划种植作物、期望棚型和建设时间；如有地形资料或初步图纸，也可在沟通时补充。'],
      ['能否给出统一的每平方米报价？', '温室价格受结构、荷载、覆盖材料、配套设备及施工条件影响，需要确认项目配置后报价。'],
      ['海外项目可以合作吗？', '可以先提交需求沟通；供货、运输、安装方式与当地规范需结合目的地逐项确认。'],
    ] : [
      ['How do I choose a greenhouse type?', 'Start with location, crops, production cycles and budget. Compare wind and snow loads, insulation and ventilation before choosing glass, PC, film or solar structures.'],
      ['What information should I provide?', 'Share your country or region, site area, crops, preferred greenhouse and timeline. Site surveys or initial drawings can be discussed with the team.'],
      ['Is there a standard price per square metre?', 'Cost depends on structural loads, covering materials, equipment and construction conditions. A quotation requires an agreed project configuration.'],
      ['Can we discuss an overseas project?', 'Yes. Supply, shipping, installation arrangements and local requirements need to be confirmed for the destination.'],
    ],
    contactTitle: zh ? '一起规划你的温室项目' : 'Let’s Build Your Greenhouse Project Together',
    contactDesc: zh ? '告诉我们项目地点、计划面积与种植作物，让沟通从具体需求开始。' : 'Share your project location, growing area and crops so we can start with your requirements.',
    history: zh ? '发展历程' : 'Development History', team: zh ? '团队与资质' : 'Team & Credentials',
    historyPending: zh ? '此栏目已预留。待公司提供成立年份及发展节点后，补充正式时间轴。' : 'This section is reserved for verified founding dates and company milestones.',
    teamPending: zh ? '此栏目已预留。待公司提供真实团队照片、工厂设备与有效资质文件后展示。' : 'This section is reserved for actual team photographs, factory equipment and valid company credentials.',
  }
}
function navigationBase(locale: Locale) {
  const s = structure(locale), zh = locale === 'zh'
  return [
    { label: zh ? '首页' : 'Home', path: '' },
    { label: zh ? '温室产品' : 'Products', path: '/products', children: [
      ...greenhouseGroups.map(group => [catalogueCopy(locale)[group.id], `/products?group=${group.id}`]),
      [catalogueCopy(locale).systems, '/products?category=system'],
    ] },
    { label: s.solutions, path: '/solutions', children: s.applications.map(a => [a[1], `/solutions#${a[0]}`]) },
    { label: s.services, path: '/services', children: s.servicesList.map(a => [a[1], `/services#${a[0]}`]) },
    { label: zh ? '工程案例' : 'Projects', path: '/projects' },
    { label: zh ? '关于我们' : 'About Us', path: '/about', children: [[zh ? '公司介绍' : 'Company Profile', '/about#profile'], [s.culture, '/about#culture'], [s.market, '/about#market']] },
    { label: s.dealer, path: '/dealer' },
    { label: s.resources, path: '/resources', children: [[zh ? '温室原理动画' : 'How Greenhouses Work', '/technology'], [zh ? '技术文章' : 'Articles', '/articles'], [s.faqTitle, '/resources#faq']] },
    { label: zh ? '联系我们' : 'Contact Us', path: '/contact' },
  ]
}

export const structure = (locale: Locale) => localizeTree(structureBase(locale), locale)
export const navigation = (locale: Locale) => localizeTree(navigationBase(locale), locale)

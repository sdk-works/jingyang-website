import { locales, type Locale } from './locales'
type Six = readonly [string,string,string,string,string,string]
export const catalogueWords = {
 glass: ['玻璃温室','Glass greenhouses','Invernaderos de vidrio','Serres en verre','بيوت زجاجية','Стеклянные теплицы'],
 solar: ['冬暖式日光温室','Solar greenhouses','Invernaderos solares','Serres solaires','بيوت شمسية','Солнечные теплицы'],
 multispan: ['连栋温室','Multi-span greenhouses','Invernaderos multitúnel','Serres multichapelles','بيوت متعددة البحور','Многопролётные теплицы'],
 arch: ['拱棚温室','Tunnel greenhouses','Invernaderos túnel','Serres tunnels','أنفاق زراعية','Арочные теплицы'],
 mushroom: ['菌类温室','Mushroom greenhouses','Invernaderos para hongos','Serres pour champignons','بيوت للفطر','Теплицы для грибов'],
 systems: ['配套系统','Supporting systems','Sistemas complementarios','Systèmes complémentaires','الأنظمة المساندة','Инженерные системы'],
 systemsIntro: ['让温、光、水、气、肥协同运行，为不同棚型匹配合适的环境配置。','Coordinate climate, light, water, air and nutrients with systems selected for your greenhouse.','Coordina clima, luz, agua, aire y nutrientes con sistemas adaptados a tu invernadero.','Coordonnez climat, lumière, eau, air et nutriments avec des systèmes adaptés à votre serre.','نسّق المناخ والضوء والماء والهواء والمغذيات بأنظمة تناسب بيتك المحمي.','Согласуйте климат, свет, воду, воздух и питание с помощью систем для вашей теплицы.'],
 gallery: ['棚型图集','Greenhouse gallery','Galería del invernadero','Galerie de la serre','صور نوع البيت المحمي','Галерея теплицы'],
 galleryNote: ['棚型参考图片，具体结构与设备以项目设计为准。','Reference images of this greenhouse type. The final structure and equipment follow the project design.','Imágenes de referencia del tipo de invernadero. La estructura y los equipos finales dependen del proyecto.','Images de référence du modèle. La structure et les équipements définitifs suivent le projet.','صور مرجعية لهذا النوع. يتحدد الهيكل والتجهيز النهائيان حسب تصميم المشروع.','Иллюстрации данного типа теплицы. Окончательные конструкция и оборудование определяются проектом.'],
 projectNote: ['项目概况','Project overview','Descripción del proyecto','Présentation du projet','نظرة عامة على المشروع','Описание проекта'],
 configuration: ['系统配置','System configuration','Configuración del sistema','Configuration du système','تجهيز النظام','Комплектация системы'],
 marketBody: ['项目涉及山东、新疆、西藏、湖北、宁夏、江西、河南等地，并包含加拿大日光温室和土库曼斯坦材料出口。海外供货、运输与现场技术服务按项目确认。','Project materials cover Shandong, Xinjiang, Tibet, Hubei, Ningxia, Jiangxi and Henan, a solar greenhouse in Canada and materials exports to Turkmenistan. Overseas supply, shipping and on-site support are agreed per project.','La documentación recoge proyectos en Shandong, Xinjiang, Tíbet, Hubei, Ningxia, Jiangxi y Henan, un invernadero solar en Canadá y exportaciones a Turkmenistán. Suministro, transporte y asistencia se acuerdan por proyecto.','Les dossiers couvrent le Shandong, le Xinjiang, le Tibet, le Hubei, le Ningxia, le Jiangxi et le Henan, une serre solaire au Canada et des exportations au Turkménistan. Fourniture, transport et assistance sont convenus par projet.','تشمل الملفات شاندونغ وشينجيانغ والتبت وهوبي ونينغشيا وجيانغشي وخنان، وبيتاً شمسياً بكندا وتصدير مواد لتركمانستان. يُتفق على التوريد والنقل والدعم الموقعي لكل مشروع.','Материалы охватывают Шаньдун, Синьцзян, Тибет, Хубэй, Нинся, Цзянси и Хэнань, солнечную теплицу в Канаде и экспорт в Туркменистан. Поставки, перевозка и поддержка согласуются по проекту.'],
} satisfies Record<string,Six>
export const catalogueCopy = (locale: Locale) => Object.fromEntries(Object.entries(catalogueWords).map(([key,text])=>[key,text[locales.indexOf(locale)]])) as Record<keyof typeof catalogueWords,string>
export const greenhouseGroups = [
 {id:'glass',slugs:['wenlo-glass'],image:'/images/company/wenlo-glass-01.webp'},
 {id:'solar',slugs:['solar-room','adobe-wall-solar','backfilled-solar','c-steel-solar','double-layer-solar','brick-wall-solar'],image:'/images/company/solar-room-01.webp'},
 {id:'multispan',slugs:['film-multispan','sawtooth-multispan','double-layer-multispan'],image:'/images/company/double-layer-multispan-02.webp'},
 {id:'arch',slugs:['single-arch','winter-arch'],image:'/images/company/single-arch-01.webp'},
 {id:'mushroom',slugs:['mushroom-greenhouse'],image:'/images/company/mushroom-greenhouse-01.webp'},
] as const
export type GroupID = typeof greenhouseGroups[number]['id']
export function greenhouseGroup(slug:string,series?:string|null) { return greenhouseGroups.find(group=>group.id===series)?.id || greenhouseGroups.find(group=>(group.slugs as readonly string[]).includes(slug))?.id }
export const systemSlugs = ['iot-control','pad-fan-cooling','shading-system','thermal-screen','water-source-heating','high-pressure-fogging','fertigation','natural-ventilation'] as const
export const marketNames: Six[] = [
 ['山东','Shandong','Shandong','Shandong','شاندونغ','Шаньдун'],
 ['新疆','Xinjiang','Xinjiang','Xinjiang','شينجيانغ','Синьцзян'],
 ['西藏','Tibet','Tíbet','Tibet','التبت','Тибет'],
 ['湖北','Hubei','Hubei','Hubei','هوبي','Хубэй'],
 ['宁夏','Ningxia','Ningxia','Ningxia','نينغشيا','Нинся'],
 ['江西','Jiangxi','Jiangxi','Jiangxi','جيانغشي','Цзянси'],
 ['河南','Henan','Henan','Henan','خنان','Хэнань'],
 ['加拿大','Canada','Canadá','Canada','كندا','Канада'],
 ['土库曼斯坦','Turkmenistan','Turkmenistán','Turkménistan','تركمانستان','Туркменистан'],
]
export const companyRegions = (locale:Locale)=>marketNames.map(names=>names[locales.indexOf(locale)])

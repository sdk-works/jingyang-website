import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildConfig, type Access, type CollectionConfig, type Field, type Where } from 'payload'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { zh } from '@payloadcms/translations/languages/zh'
import { en } from '@payloadcms/translations/languages/en'
import sharp from 'sharp'
import { lexicalEditor, FixedToolbarFeature, EXPERIMENTAL_TableFeature } from '@payloadcms/richtext-lexical'
import { normalizeEditorial } from './lib/editorial'
import {nodemailerAdapter} from '@payloadcms/email-nodemailer'
import {customerNotifications,recordNewInquiry,inquiryDashboard} from './lib/customer-notifications'
import { auditCollection, recordAudit, auditHooks } from './lib/audit'
import { translationJobs, queueTranslations } from './lib/translation'
import { usersCollection } from './lib/users'
import { hasPermission } from './lib/permissions'
import { locales, localeInfo } from './lib/locales'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const contentAccess: Access = ({ req }) => hasPermission(req.user, 'content')
const inquiriesAccess: Access = ({ req }) => hasPermission(req.user, 'inquiries')
const settingsAccess: Access = ({ req }) => hasPermission(req.user, 'settings')
const published: Access = ({ req }) => req.user ? hasPermission(req.user, 'content') : {status:{equals:'published'},_status:{equals:'published'},translated:{equals:true}} as Where
const seo: Field = {
  name: 'seo', label: 'SEO 设置', type: 'group', fields: [
    { name: 'title', label: '搜索标题', type: 'text', localized: true },
    { name: 'description', label: '搜索描述', type: 'textarea', localized: true },
  ],
}
const contentFields: Field[] = [
  { name: 'title', label: '标题', type: 'text', required: true, localized: true },
  { name: 'slug', label: '网址标识', type: 'text', required: true, unique: true, index: true, validate: (value: unknown) => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) || '请使用小写英文字母、数字和连字符', admin: { description: '发布后保持稳定；例如 venlo-glass-greenhouse。' } },
  { name: 'status', label: '发布状态（兼容）', type: 'select', defaultValue: 'draft', required: true, options: [{ label: '草稿', value: 'draft' }, { label: '已发布', value: 'published' }], admin: { hidden:true } },
  { name: 'translated', label: '当前语言已审核，可在前台展示', type: 'checkbox', localized: true, defaultValue: false, admin: { position: 'sidebar', description: '请先完善当前语言的标题、摘要和正文，再勾选。' } },
  { name: 'demo', label: '演示内容', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
  { name: 'image', label: '展示图片', type: 'upload', relationTo: 'media' },
  { name: 'imagePath', label: '本地图片路径', type: 'text', admin: { hidden: true } },
  { name: 'summary', label: '摘要', type: 'textarea', required: true, localized: true },
  { name: 'body', label: '原正文（兼容）', type: 'textarea', localized: true, admin: { hidden:true } },
  { name: 'bodyRich', label: '详细内容', type: 'richText', localized: true, editor:lexicalEditor({features:({defaultFeatures})=>[...defaultFeatures,FixedToolbarFeature(),EXPERIMENTAL_TableFeature()]}), admin:{description:'支持标题、图片、列表、链接及表格。先保存草稿，再预览，确认后发布。'} },
  seo,
]

function collection(slug: string, label: string, extra: Field[] = []): CollectionConfig {
  return {
    slug, labels: { singular: label, plural: label },
    versions:{drafts:true,maxPerDoc:30},
    admin: { useAsTitle: 'title', group: '网站内容', defaultColumns: ['title', '_status', 'translated', 'updatedAt'],preview:(doc,{locale})=>`/preview/${slug}/${doc.id}?locale=${locale||'zh'}` },
    access: { read: published, readVersions:contentAccess, create: contentAccess, update: contentAccess, delete: contentAccess },
    hooks: { afterChange: [async ({req,doc,previousDoc,operation}) => { await recordAudit(req, operation, slug, doc, previousDoc); if(!req.context?.editorialMigration)await queueTranslations(req, slug, doc); return doc }], afterDelete: [async ({req,doc}) => { await recordAudit(req, 'delete', slug, doc); return doc }], beforeValidate: [normalizeEditorial] },
    fields: [{ type: 'tabs', tabs: [{ label: '基本信息', fields: contentFields.slice(0, 7) }, { label: '正文与搜索', fields: contentFields.slice(7) }, ...(extra.length ? [{ label: '参数与详情', fields: extra }] : [])] }],
  }
}

export default buildConfig({
  ...(process.env.SMTP_HOST&&process.env.SMTP_FROM?{email:nodemailerAdapter({defaultFromAddress:process.env.SMTP_FROM,defaultFromName:'京阳温室',transportOptions:{host:process.env.SMTP_HOST,port:Number(process.env.SMTP_PORT||587),secure:process.env.SMTP_PORT==='465',requireTLS:true,...(process.env.SMTP_USER?{auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD}}:{})}})}:{}),
  secret: process.env.PAYLOAD_SECRET || (() => { throw new Error('请先配置 PAYLOAD_SECRET（参见 .env.example）') })(),
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000',
  routes: { admin: '/super' },
  admin: { components: { beforeDashboard: ['/components/AdminStart#default'] }, user: 'users', importMap: { baseDir: path.resolve(dirname) }, meta: { titleSuffix: ' · 京阳温室内容管理' } },
  i18n: { supportedLanguages: { zh, en }, fallbackLanguage: 'zh' },
  localization: { locales: locales.map(code => ({ label: localeInfo[code].name, code })), defaultLocale: 'zh', fallback: false },
  db: sqliteAdapter({transactionOptions:{behavior:'immediate'}, push: process.env.PAYLOAD_SCHEMA_PUSH === 'true', client: { url: process.env.DATABASE_URI || 'file:./greenhouse.db' } }),
  sharp,
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  collections: [
    auditCollection, translationJobs, customerNotifications,
    usersCollection,
    { slug: 'media', hooks: auditHooks('media'), labels: { singular: '媒体', plural: '媒体库' }, upload: { staticDir: path.resolve(dirname, '../media'), mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'], imageSizes: [{ name: 'card', width: 960, height: 720, position: 'centre' }] }, admin: { group: '网站内容' }, access: { read: () => true, create: contentAccess, update: contentAccess, delete: contentAccess }, fields: [{ name: 'alt', label: '图片说明', type: 'text', required: true, localized: true }] },
    collection('products', '产品', [{ name: 'category', label: '分类', type: 'select', required: true, defaultValue: 'structure', options: [{ label: '温室结构', value: 'structure' }, { label: '配套系统', value: 'system' }] }, { name: 'series', label: '棚型系列', type: 'select', options: [{label:'玻璃温室',value:'glass'},{label:'日光温室',value:'solar'},{label:'连栋温室',value:'multispan'},{label:'拱棚温室',value:'arch'},{label:'菌类温室',value:'mushroom'}], admin: { condition: (_,siblingData) => siblingData.category !== 'system' } }, { name: 'gallery', label: '棚型图集', type: 'array', admin: { description: '选择媒体库中的图片。图片说明可在媒体库按语言编辑。' }, fields: [{ name: 'photo', label: '图片', type: 'upload', relationTo: 'media', required: true }] }, { name: 'specs', label: '规格参数', type: 'array', fields: [{ name: 'label', label: '参数名称', type: 'text', required: true, localized: true }, { name: 'value', label: '参数值', type: 'text', required: true, localized: true }] }]),
    collection('projects', '工程案例', [{ name: 'location', label: '项目地点', type: 'text', localized: true }, { name: 'area', label: '面积', type: 'text' }, { name: 'crop', label: '作物', type: 'text', localized: true }]),
    collection('articles', '技术文章', [{ name: 'topic', label: '主题', type: 'text', localized: true }, { name: 'publishedAt', label: '发布日期', type: 'date', defaultValue: () => new Date().toISOString() }]),
    { slug: 'inquiries', hooks: {...auditHooks('inquiries'),afterChange:[...(auditHooks('inquiries')?.afterChange||[]),recordNewInquiry]},endpoints:[{path:'/dashboard',method:'get',handler:inquiryDashboard}], labels: { singular: '询盘', plural: '客户询盘' }, admin: { useAsTitle: 'name', group: '客户管理', defaultColumns: ['name', 'owner', 'stage', 'nextContactAt', 'createdAt'] }, access: { read: inquiriesAccess, create: () => false, update: inquiriesAccess, delete: inquiriesAccess }, fields: [
      { name: 'name', label: '客户姓名', type: 'text', required: true }, { name: 'email', label: '邮箱', type: 'email' }, { name: 'company', label: '公司', type: 'text' }, { name: 'country', label: '国家 / 地区', type: 'text' }, { name: 'phone', label: '电话 / WhatsApp', type: 'text', required: true }, { name: 'phoneKey', type: 'text', admin: { hidden: true } }, { name: 'area', label: '计划面积', type: 'text' }, { name: 'crop', label: '种植作物', type: 'text' }, { name: 'message', label: '项目需求', type: 'textarea' }, { name: 'locale', label: '来源语言', type: 'text' }, { name: 'stage', label: '跟进状态', type: 'select', defaultValue: 'new', options: [{ label: '待联系', value: 'new' }, { label: '跟进中', value: 'contacted' }, { label: '已报价', value: 'quoted' }, { label: '已结束', value: 'closed' }] }, { name: 'notes', label: '内部备注', type: 'textarea' },
      {name:'owner',label:'负责人',type:'text',admin:{description:'填写公司同事姓名；待办可按负责人过滤。'}},
      {name:'nextContactAt',label:'下次联系时间',type:'date',admin:{date:{pickerAppearance:'dayAndTime'}}},
      {name:'followUps',label:'跟进记录（按时间追加）',type:'array',fields:[{name:'at',label:'联系时间',type:'date',required:true,defaultValue:()=>new Date().toISOString()},{name:'staff',label:'经办人',type:'text',required:true},{name:'channel',label:'方式',type:'select',options:['电话','邮件','WhatsApp','其他']},{name:'note',label:'沟通结果与下一步',type:'textarea',required:true}]},
    ] },
  ],
  globals: [{ slug: 'site-settings', hooks: { afterChange: [async ({req,doc,previousDoc}) => {await recordAudit(req, 'update', 'site-settings', doc, previousDoc);return doc}] }, label: '网站设置', admin: { group: '系统管理' }, access: { read: () => true, update: settingsAccess }, fields: [
    { name: 'brand', label: '品牌名称', type: 'text', localized: true, required: true, defaultValue: '京阳温室科技' },
    { name: 'companyName', label: '公司全称', type: 'text', localized: true },
    { name: 'icp', label: 'ICP备案号', type: 'text' },
    { name: 'tagline', label: '品牌说明', type: 'text', localized: true },
    { name: 'email', label: '联系邮箱', type: 'email' }, { name: 'phone', label: '联系电话', type: 'text' }, { name: 'whatsapp', label: 'WhatsApp（国际号码，仅数字）', type: 'text' }, { name: 'address', label: '公司地址', type: 'textarea', localized: true },
    { name: 'heroTitle', label: '首页主标题', type: 'textarea', localized: true }, { name: 'heroDescription', label: '首页介绍', type: 'textarea', localized: true },
    { name: 'about', label: '公司介绍', type: 'textarea', localized: true },
    {name:'privacyBody',label:'隐私说明正文',type:'textarea',localized:true,admin:{description:'为空时沿用原说明；修改后各语言分别核对，不自动编造保存期限。'}},
    { name: 'demoMode', label: '展示演示内容提示', type: 'checkbox', defaultValue: false, admin: { readOnly: true, description: '预览仅由 WEBSITE_PREVIEW=true 显式启用；生产默认隐藏预览提示。' } }, seo,
  ] }],
})

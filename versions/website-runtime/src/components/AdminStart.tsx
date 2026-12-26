import TranslationReview from './TranslationReview'
import InquiryInbox from './InquiryInbox'
import {hasPermission,type WebsitePermission} from '../lib/permissions'
export default function AdminStart({user}:any) {
  const links = [
    ['写技术文章', '/super/collections/articles/create', '先写中文并保存草稿，检查后发布。','content'],
    ['管理温室产品', '/super/collections/products', '维护图片、参数和各语言内容。','content'],
    ['管理工程案例', '/super/collections/projects', '补充真实项目地点、作物及现场照片。','content'],
    ['处理客户咨询', '/super/collections/inquiries', '查看需求，更新跟进状态和内部备注。','inquiries'],
    ['操作记录', '/super/collections/audit-events', '按账号、模块和时间筛选操作。','audit'],
    ['网站资料', '/super/globals/site-settings', '统一维护联系方式、公司介绍和首页内容。','settings'],
    ['账号与权限','/super/collections/users','新增账号、分配权限及重置密码。','users'],
  ]
  return <section style={{padding:'24px 0'}}><h2>京阳官网工作台</h2><p>按分配的权限选择工作入口。内容先保存草稿，审核后发布。</p><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))',gap:16}}>{links.filter(([, , ,permission])=>hasPermission(user,permission as WebsitePermission)).map(([title,href,note])=><a key={href} href={href} style={{padding:20,border:'1px solid var(--theme-elevation-150)',borderRadius:8,textDecoration:'none'}}><h3>{title}</h3><p>{note}</p></a>)}</div><p><a href="/zh" target="_blank" rel="noopener noreferrer">查看中文官网 ↗</a>　<a href="/super/account">修改个人密码</a></p>{hasPermission(user,'audit')&&<p><a href="/api/audit-events/export">导出最近操作日志 CSV（最多10000条）</a></p>}{hasPermission(user,'inquiries')&&<InquiryInbox/>}{hasPermission(user,'content')&&<TranslationReview />}</section>
}

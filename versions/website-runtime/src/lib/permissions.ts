export const rootAccount = 'admin@jyaigreenhouse.com'
export const permissionOptions = [
  {label:'编辑网站内容、图片及审核翻译',value:'content'},
  {label:'查看及处理客户咨询',value:'inquiries'},
  {label:'维护网站设置',value:'settings'},
  {label:'查看及导出操作日志',value:'audit'},
  {label:'管理账号、权限及重置密码',value:'users'},
] as const
export type WebsitePermission = typeof permissionOptions[number]['value']
export const allPermissions = permissionOptions.map(option=>option.value)
export function isRoot(user:any):boolean {return Boolean(user?.email && user.email.toLowerCase()===rootAccount)}
export function hasPermission(user:any, permission:WebsitePermission):boolean {
  return Boolean(user && (isRoot(user) || (Array.isArray(user.permissions) && user.permissions.includes(permission))))
}

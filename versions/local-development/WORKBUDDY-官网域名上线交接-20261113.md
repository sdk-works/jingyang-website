# WorkBuddy新窗口：京阳官网正式域名上线

## 任务与边界

用户要求：配合将现有官网解析到公司已通过ICP备案的 jyaigreenhouse.com。本交接由Codex于2026-11-13只读核对形成，未修改DNS、Nginx、证书、服务或数据库。

推荐主地址 `https://www.jyaigreenhouse.com`；裸域 `https://jyaigreenhouse.com` 301到www并保留路径和查询参数。用户尚未特别指定主域偏好，此处作为明确默认方案。AI独立 `https://ai.jyaigreenhouse.com`，保持现有服务；test-ai/iot/robot预留，不在本任务接管范围。

新窗口负责官网DNS/TLS/反向代理及必要域名适配，不重新搭站、不重新初始化数据库、不发布AI或小车程序。用户本任务已要求上线准备和配合；例行可逆检查无需反复索要同意，缺DNS账号权限/准确备案号码等才请求必要信息，不伪造。

## 找到的真实项目

| 对象 | 位置/状态 |
|---|---|
| 本地Git源码 | `D:/CompanyProjects/jingyang-website` |
| Git远端 | `git@github.com:sdk-works/jingyang-website.git` |
| 本地HEAD | `d35bb384063e55908e518f7466881082cba6c165`；交接生成前工作树干净 |
| 云服务器 | `ssh jycloud`，ubuntu@42.193.104.148，主机VM-0-6-ubuntu |
| 实际运行目录 | `/var/www/jingyang-website/frontend` 与 `/var/www/jingyang-website/backend`，由/proc进程cwd实查 |
| 云端Git HEAD | 同本地d35bb38；有未跟踪 `ecosystem.deploy.config.js`、`update.sh`，必须保留并核对实际用途 |
| 素材目录 | `G:/京阳温室/项目/网站`：公司介绍、图片、案例、产品技术、计算器等，是素材，不是新部署源 |
| 历史开发目录 | 文档写虚拟机 `/home/user/projects/website/jingyang-website`，本轮未连接；不是当前云端运行目录 |

架构：Next.js14（package约束^14.2.35）+ React18 + Tailwind，Pages Router，多语言zh/en/ru/ar；Node Express API + pg/PostgreSQL依赖，PM2部署配置。实际前端next start监听127.0.0.1:3000，后端4001（本轮ss显示0.0.0.0绑定，需核查公网可达性/安全组，不能直接改而影响调用）。无须为上线换框架或升级全局Node。

## 当前访问与端口：最重要

现有官网Nginx：`/etc/nginx/sites-enabled/jingyang-website`（修改前用readlink确认目标），监听8081，server_name _。
- `/` → 127.0.0.1:3000
- `/api/` → 127.0.0.1:4001
- `/_next/static/` → frontend/.next/static
- `/images/` → frontend/public/images
- `/uploads/` → backend/uploads
- 后台路径/manage888，不得误以为隐藏路径就是权限控制。

本轮前端首页/about/products/robots.txt/sitemap.xml均HTTP200；只证明页面入口响应，不证明后台登录、询盘邮件等业务。

**共享公网443不是普通结构，禁止照旧教程直接占443！**

今天AI窗口已配置：公网443经iptables PREROUTING REDIRECT到Nginx8087 TLS；443底层仍由frps监听。8087已有默认裸IP站点及精确 `server_name ai.jyaigreenhouse.com`。AI回源https://127.0.0.1:8443。服务 `agri-443-redirect.service` 开机恢复规则。

优先最小方案：在同一nginx8087 TLS监听上新增官网www/裸域**精确server_name**及独立证书，不设default_server，不覆盖AI站点，不重启frpc/frps，不删除现有NAT。后续正规化443另开维护窗口，本次不做。

官网可沿用现有8081作为回源，但必须处理双层proxy头：现有8081把X-Forwarded-Proto设为$scheme；外层TLS→内层HTTP会把https覆盖为http。选择直接在新TLS站点复用官网静态/API/Next locations，或给内层建立仅信任本机入口的协议传递方案。不能任意信任公网传入X-Forwarded-Proto。

## DNS实查

云端向223.5.5.5查询（2026-11-13交接时）：
- 裸域A：NOERROR但无A答案。
- www：NXDOMAIN。
- ai：A=42.193.104.148。

本机Clash可能返回198.18.x.x Fake-IP；不能当公网DNS结果。执行时再查权威/独立公共DNS，并检查CNAME/AAAA已有记录。

预期新增：@ A→42.193.104.148；www A→42.193.104.148（或统一采用CNAME至裸域，二选一，不同时冲突）。只改这两项，保留MX/TXT/CAA/AI及其他记录，初始TTL可600。域名解析商根据今日AI上线文档是阿里云；接入腾讯云。不能输出DNS令牌。

## 按这个顺序做完

1. 重新只读核对线上服务、Git dirty、Nginx有效配置、80/443/8087/8081归属，记录AI健康与指纹基线。AI窗口今天仍在更新APK，不冻结或覆盖它的文件；reload前再检查共享配置漂移。
2. 备份官网站点配置及将改的文件，保存DNS旧值；用户数据库与uploads不改。先读取真实ecosystem.deploy.config.js/update.sh，旧deploy.sh及DEPLOYMENT.md是通用安装教程，不直接执行。
3. 准备独立官网HTTP80站点，精确主机名，仅ACME路径直接服务，其余跳HTTPS。不要覆盖既有acme-80/greenhouse/default站点。
4. 配置DNS后申请覆盖www和裸域的公共TLS证书；检查现有certbot.timer与续期hook，复用机制不重复建冲突任务；验证续期。
5. 新增官网8087 TLS站点，www展示官网，裸域301规范化。先nginx -t，再reload（不restart）。原8081保持可回退。
6. 外网带正确SNI验DNS/证书/跳转/首页/静态资源/API/多语言/SEO；核AI入口、APK下载和原官网8081均未受影响。不能用curl -k作为TLS通过证据。
7. 产出部署记录：实际配置路径、文件哈希、DNS、证书到期、命令结果、变更前后差异、回滚方法、明确未验项目。回写本交接旁的结果文档。

## SEO与内容：需要随域名检查，不重写网站

已有Layout title/description、部分页面getStaticProps，robots与sitemap动态路由。不是没有SEO基础。

- 当前robots/sitemap由Host及X-Forwarded-Proto拼URL；本轮本机8081请求显示http://127.0.0.1是该请求上下文结果，不是证明外网也一定如此。正式访问必须全部输出https://www.jyaigreenhouse.com。
- sitemap当前固定栏目×四语言，没有自动列出产品/新闻/案例详情。域名首发先保证正确规范域，动态详情收录作为明确后续项，不能宣称SEO全部完成。
- 检查canonical、hreflang、分享链接、站内绝对地址、图片及后台API，无localhost/内网IP/旧测试域泄漏，无HTTP混合内容。
- 联系表单源码存在info@jingyang-greenhouse.com，不能据此自动改成新域邮箱；用户未建立邮箱前不编造可投递地址。
- 页脚使用真实已获批ICP备案号并正确链接；公安联网备案按当前实际进度展示，未获编号不伪造。缺号码先找备案凭证再向用户索取。
- robots禁止/manage888和/api不等于后台鉴权。后台登录只用授权测试账号，不改生产管理员账号。
- 询盘提交/邮件会产生业务记录和外发，先准备测试方法，取得明确测试收件目标后执行；不把HTTP200首页当询盘已验。

## 验收表

必须：www HTTPS证书可信；裸域HTTPS→www单跳保路径查询；HTTP跳转正确且ACME可用；手机首页和产品/案例/新闻/计算器页面可打开；/_next资源和/uploads正常；同源API路径正确；多语言跳转正常；robots/sitemap是正式HTTPS域；后台仍有鉴权；AI与既有业务回归正常；nginx -t通过；续期验证；回滚可操作。

DNS/TLS上线无需默认重新构建。只有确需改前端环境变量/域名源码才在隔离目录构建，通过后原子替换产物并保留旧资源，不能在运行中的.next直接build。不能以“只改域名”为由跳过新域登录cookie/CORS/表单检查。

回滚：恢复官网独立站点及官网相关改动，nginx -t后reload，恢复@/www先前DNS值；保留原8081，禁止撤销AI的443重定向或证书配置。

## 参考资料

- 本地README.md、VERSION_STATUS.md、docs/PROJECT_MANAGEMENT.md、docs/RELEASE_QA_FIXES_20260826.md、docs/BACKUP_AND_RECOVERY.md。
- `G:/workbuddy/WorkBuddy/2026-10-30-16-38-03/域名上线-ai.jyaigreenhouse.com.md`：共享入口今日事实；APK后续版本变化不影响官网独立范围。
- 云上实际Nginx与进程配置优先于旧DEPLOYMENT.md示例（旧教程含全机升级、建库和旧端口，不可照抄）。

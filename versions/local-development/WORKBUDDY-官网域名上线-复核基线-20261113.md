# 官网域名上线 · 接手复核基线

复核时间：2026-11-13 10:40–10:55（CST）
复核人：WorkBuddy 新窗口
复核方式：全程只读（读配置、查进程、curl 本机与公网、dig 公共 DNS）
本轮**未修改** DNS、Nginx、证书、PM2、数据库、`.env`。

结论先行：**交接文档事实准确，可以按原方案推进。复核中发现 4 项交接未覆盖的问题，其中 1 项为硬阻断（CORS），必须先决。**

---

## 一、交接事实逐条复核结果

| 交接结论 | 复核结果 | 证据 |
|---|---|---|
| 本地 HEAD = `d35bb38` | ✅ 一致 | `git log -1` = d35bb384063e55908e518f7466881082cba6c165 |
| 云端 HEAD 同本地 | ✅ 一致 | 云端 `git log -1` 同 hash，分支 main |
| 工作树干净（仅未跟踪 2 文件） | ✅ 一致 | 仅 `ecosystem.deploy.config.js`、`update.sh` 未跟踪 |
| 运行目录 `/var/www/jingyang-website` | ✅ 一致 | 前后端子目录、PM2 cwd 均指向 |
| 前端 3000 / 后端 4001 | ✅ 一致 | 3000 绑 127.0.0.1，4001 绑 0.0.0.0（见问题 3） |
| 官网 Nginx 在 8081 | ✅ 一致 | sites-enabled/jingyang-website → sites-available，`server_name _` |
| 443 经 iptables 转发到 8087 | ✅ 一致 | `-A PREROUTING -p tcp --dport 443 -j REDIRECT --to-ports 8087` |
| agri-443-redirect.service 开机恢复 | ✅ 一致 | enabled + active |
| 8087 上 AI 精确 server_name，AI 回源 8443 | ✅ 一致 | 配置实读，`proxy_pass https://127.0.0.1:8443` |
| 裸域无 A 记录、www 未解析、ai 已上线 | ✅ 一致 | 见第二节 DNS 实查 |
| 解析商为阿里云 | ✅ 一致 | NS = dns9/dns10.hichina.com |

补充：`ecosystem.deploy.config.js` 与 `update.sh` 均为**本机部署专用**，含真实路径与端口，必须保留。注意 `update.sh` 第 4 步是 `rm -rf .next` 后重建，**本任务期间不得执行该脚本**。

---

## 二、DNS 实查（三公共 DNS 交叉，避开本机 Fake-IP）

查询点：223.5.5.5、119.29.29.29、1.1.1.1，结论一致。

| 名称 | 状态 | 结果 |
|---|---|---|
| `jyaigreenhouse.com` A | NOERROR / 无答案（NODATA） | 无 A、无 AAAA |
| `www.jyaigreenhouse.com` | **NXDOMAIN** | 无 A / 无 CNAME |
| `ai.jyaigreenhouse.com` A | 正常 | 42.193.104.148 |
| MX / TXT / CAA / AAAA | 均无 | 空 |
| 通配符 `*` | 无 | 随机子域无响应 |

关键判断：**域名下目前只有 `ai` 一条 A 记录，没有 MX/TXT/CAA，也没有泛解析**。这意味着新增 `@` 与 `www` 两条 A 记录不会与任何现有记录冲突，风险极低，TTL 600 起即可。

---

## 三、公网入口现状（从本机实测，非推测）

| 端口 | 公网可达 | 行为 |
|---|---|---|
| 80 | ✅ 200 | 落到 greenhouse（Smart Greenhouse Platform）default_server |
| 443 | ✅ 200（SNI=ai） | NAT → 8087；证书 CN=ai.jyaigreenhouse.com，LE 签发，到期 2027-02-10 |
| 8081 | ⚠️ **✅ 200 公网可直连** | 官网当前对外形态就是 `http://42.193.104.148:8081` |
| 8087 | ❌ 不可达（安全组未开） | 仅经 443 的 NAT 重定向进入 |
| 4001 | ❌ 不可达（安全组已挡） | 后端未暴露公网，符合预期 |

云防火墙（安全组）承担隔离，服务器内 UFW 为 inactive。

**结论：新增 www 站点后，公网入口天然就是 443 → 8087**，无需再动 frps、无需碰 443 监听、无需重启隧道。交接文档的"最小方案"成立。

---

## 四、复核中新发现的问题（交接未覆盖）

### 问题 1｜CORS 白名单缺新域名 —— **硬阻断，必须改**

后端 `server.js` 的 CORS 是**拒绝式白名单**，不在名单内直接抛错：

```js
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',').map(v => v.trim()).filter(Boolean);
app.use(cors({ origin(origin, cb) {
  if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
  return cb(new Error('CORS origin not allowed'));   // ← 未命中即报错
}, credentials: true }));
```

当前值：`CORS_ORIGIN=http://42.193.104.148:8081,http://127.0.0.1:3000,http://localhost:3000`

实测（带 Origin 头的只读 GET）：

```
GET /api/settings  Origin: https://www.jyaigreenhouse.com   → 403 {"error":"CORS origin not allowed"}
GET /api/settings  Origin: http://42.193.104.148:8081       → 200
```

影响面：新域名上线后，**后台登录（POST /api/admin/login）、联系表单（POST /api/contact）、计算器（POST /api/calculator）全部 403**。浏览器对同源 POST 也会带 Origin 头，所以"同源就没事"的假设不成立。

处理：`CORS_ORIGIN` 追加 `https://www.jyaigreenhouse.com,https://jyaigreenhouse.com`，重启 `jingyang-website-backend`。**这是本任务唯一需要改动应用层配置的地方。**

### 问题 2｜robots / sitemap 的 https 会被 8081 覆盖 —— 已实证

`sitemap.xml.js` 取 `req.headers['x-forwarded-proto'] || 'http'`，逻辑本身正确。但 8081 站点里有 `proxy_set_header X-Forwarded-Proto $scheme;`，**外层 https 会被内层重写为 http**。

实测对比：

| 请求路径 | robots 输出的 Sitemap 行 |
|---|---|
| 经 8081 + `X-Forwarded-Proto: https` | `http://www.jyaigreenhouse.com/sitemap.xml` ❌ 被覆盖 |
| 直连 3000 + `X-Forwarded-Proto: https` | `https://www.jyaigreenhouse.com/sitemap.xml` ✅ |

**结论：新 8087 TLS 站点必须直连 3000/4001，不要串联到 8081。** 串联方案无论如何配都会被 8081 覆盖，除非反过来改 8081（会影响回退路径）。交接文档给出的第一选项（"直接在新 TLS 站点复用 locations"）经实测是唯一正确解，已确认可行。

顺带：`app.set('trust proxy', 1)` 只信任一层代理。直连 3000 刚好一层，客户端真实 IP 正确；若串两层则 IP 会取错。这也佐证直连方案。

### 问题 3｜ICP 备案号仍是占位符，且未加链接

页脚通过 `t('footer.icp')` 渲染，zh 语言包实际值：

```
"icp": "鲁ICP备XXXXXXXX号"     ← 三处语言包均为占位符
```

并且 `components/common/Footer.js:150` 是纯文本 `<p>`，**没有指向 `https://beian.miit.gov.cn` 的链接**。

域名已备案但页面没写真实号，上线即属展示不合规。需用户提供真实备案号；同时建议补 MIIT 链接（小改，但属改源码，需单独确认）。

### 问题 4｜8081 长期公网可访问，会与正式域名形成重复内容

`http://42.193.104.148:8081` 目前公网 200 可直连，robots 允许抓取 `/`。正式域名上线后，这构成同内容双入口。

建议：切流验收通过后，在腾讯云安全组关闭 8081 入站（内网回源不受影响，回退路径仍保留）。**不删站点配置、不改监听**，仅关公网入站，回退时再开。

### 附：SEO 现状与交接描述的偏差

- title / description：✅ 存在（首页 title「专注温室全链路」，description 完整）。
- canonical：❌ **全站无 `<link rel="canonical">`**（源码全仓 grep 为 0 命中）。
- hreflang：❌ **全站无 `hreflang` alternates**，只有 `_document.js` 设了 `<html lang>`。
- 内网地址泄漏：✅ 首页 HTML 未扫到 127.0.0.1 / localhost / 42.193.104.148。

交接说"已有 SEO 基础"在 title/description/robots/sitemap 上成立，但 canonical 与 hreflang 确实**完全缺失**，不属于"检查即可通过"，属需补的后续项。本轮不重写站，仅记录。

---

## 五、现状基线快照（回滚对照用）

配置哈希（`sha256sum`）：

```
4869cddc…320522  /etc/nginx/nginx.conf
d7ec342f…c4d88b  /etc/nginx/sites-available/jingyang-website
8f97f6f4…8b78b3  /etc/nginx/sites-available/ai-jyaigreenhouse
e867b624…b505840c  /etc/nginx/sites-available/acme-80
2926275f…9d96336  /etc/nginx/sites-enabled/greenhouse
```

服务与证书：

| 项 | 值 |
|---|---|
| PM2 | `jingyang-website-backend`(4001) / `jingyang-website-frontend`(3000)，均 online，uptime 22D，重启次数 0 |
| nginx | 1.18.0，master 43492 已运行 26D，`nginx -t` ✅ 通过 |
| 证书 | `ai.jyaigreenhouse.com`，到期 2027-02-10（余 89 天） |
| 续期 | `certbot.timer` active，下次 2026-11-13 15:12；authenticator=webroot，webroot=`/var/www/acme`；deploy hook `reload-nginx.sh` → `systemctl reload nginx`；certbot 1.21.0 |
| 磁盘 | / 使用 30%，余 47G |

健康基线（改动后须逐项复测一致）：

```
AI   /healthz           200  (8087, SNI=ai)
AI   /apk/              403  ← 正常：目录禁列；APK 目录今日 10:11 仍在更新
官网 /                    200
官网 /about /products    200
官网 /robots.txt         200
官网 /sitemap.xml        200
官网 /api/settings       200（无 Origin）
后台 /api/admin/*        401（无 token / 伪造 token 均 401，鉴权有效）
后台 /manage888          200（前端页；鉴权在 API 层，已验 401）
```

---

## 六、待用户决断的 3 件事

1. **阿里云 DNS 解析权限**。服务器上没有 aliyun CLI，也没有任何阿里云凭据，我无法操作解析。需要二选一：
   - 你给一个可操作阿里云 DNS 的途径（子账号 AK 仅授权该域名的解析读写），或
   - 你手动在控制台加两条 A 记录，我给出精确值。
   精确值：`@` → A → `42.193.104.148`；`www` → A → `42.193.104.148`；TTL 600。只加这两条，其余记录不动。

2. **真实 ICP 备案号**。页面现在是 `鲁ICP备XXXXXXXX号` 占位。请提供备案凭证上的完整编号，否则页脚上线即不合规。同时确认是否允许我把它改成带 `beian.miit.gov.cn` 链接（属改源码，需重新构建前端）。

3. **CORS 改动窗口**。追加两个新域名到 `CORS_ORIGIN` 需重启后端（约 1 秒中断，仅影响官网 API，不碰 AI）。是否同意在 DNS 生效后一并执行？

---

## 七、DNS 一到即可执行的动作序列（已按实测校正）

| # | 动作 | 影响面 | 可回退 |
|---|---|---|---|
| 1 | 备份 `/etc/nginx/sites-available/*` 与 backend `.env`，记录 DNS 旧值（两条记录为空） | 无 | — |
| 2 | 新建 `sites-available/jingyang-website-80`：精确 `server_name www.jyaigreenhouse.com jyaigreenhouse.com`，`/.well-known/acme-challenge/` → `/var/www/acme` 直出，其余 `return 301 https://www.jyaigreenhouse.com$request_uri` | 仅这两个域名，不动 greenhouse/acme-80 | 删 symlink + reload |
| 3 | `certbot certonly --webroot -w /var/www/acme -d jyaigreenhouse.com -d www.jyaigreenhouse.com`，单证书双 SAN | 新增证书目录 | 删证书 |
| 4 | 新建 `sites-available/jingyang-website-tls`：`listen 8087 ssl http2; server_name www.jyaigreenhouse.com;` **直连 3000/4001**，`X-Forwarded-Proto https`，复用 `/_next/`、`/images/`、`/uploads/`、`/favicon.ico` 四个 alias | 不设 default_server，不碰 AI 块 | 删 symlink + reload |
| 5 | 同文件裸域块：`server_name jyaigreenhouse.com` → `return 301 https://www.jyaigreenhouse.com$request_uri` | 同上 | 同上 |
| 6 | `backend/.env` 追加 `CORS_ORIGIN` 两个 https 域名，`pm2 restart jingyang-website-backend` | 官网 API 约 1s | 还原 `.env` + restart |
| 7 | `nginx -t` → `systemctl reload nginx`（不 restart，避免动 frps 与 AI 连接） | reload 平滑 | — |
| 8 | 外网带 SNI 验收：证书链、裸域单跳保路径、首页/静态/API/多语言/robots/sitemap 全 https、后台 401、AI 与 APK 回归 | — | — |
| 9 | 关闭 8081 公网入站（安全组），保留监听与站点 | 消除重复内容 | 安全组回开 |
| 10 | 续期演练 `certbot renew --dry-run`，确认 deploy hook 生效 | 无 | — |

不动的东西：frps、443 监听、NAT 规则、agri-443-redirect.service、AI 站点与证书、8081 站点、数据库、uploads、`.next`、`ecosystem.deploy.config.js`、`update.sh`。

不给 HSTS：证书与跳转未验收稳定前加 HSTS 会放大故障面，且 AI 站未用 HSTS，保持现状一致。

---

## 八、明确未验项目

本轮只读复核，以下均**未开展**，不得视为已通过：

- 证书签发与续期（依赖 DNS，尚未申请）
- 新域名的 HTTPS、跳转、页面、静态资源、API 实际表现（域名尚不解析）
- 后台登录在正式域名下的 cookie / 会话行为（需授权测试账号，且需先过 CORS）
- 询盘表单提交与外发邮件（会产生业务记录与外发，需先定测试收件人）
- 多语言 hreflang / canonical（功能本身未实现，非本轮验收项）
- 移动端真机（未在手机实机验证）
- 公安联网备案（按实际进度，未获编号不伪造）

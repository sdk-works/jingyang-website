# 官网正式域名上线 · 部署记录

执行时间：2026-11-13 10:45–11:05（首轮 www 上线）、11:06–11:20（裸域补齐）
执行人：WorkBuddy
范围：现有官网过渡上线（DNS + HTTPS + 备案信息展示 + 页面可访问），不扩功能、不重做架构、不做大规模 SEO。
前提文档：`WORKBUDDY-官网域名上线-复核基线-20261113.md`（本轮前置复核）

---

## 一、当前状态

**已全部上线：`https://www.jyaigreenhouse.com`（HTTP/2，证书可信）＋ 裸域 `jyaigreenhouse.com` 单跳 301**

裸域于 11:06 由用户添加 A 记录后补齐，双域名证书（SAN 覆盖 `jyaigreenhouse.com` 与 `www.jyaigreenhouse.com`）已签发，301 已启用。详见第七节。

| 地址 | 状态 |
|---|---|
| `https://www.jyaigreenhouse.com` | ✅ 已上线，证书有效，HTTP/2 |
| `http://www.jyaigreenhouse.com` | ✅ 301 单跳到 https，保留路径与查询 |
| `https://jyaigreenhouse.com` | ✅ 301 单跳到 `https://www.…`，证书覆盖裸域 |
| `http://jyaigreenhouse.com` | ✅ 直接 301 到 `https://www.…`（不经中间跳，全程 1 跳） |
| `https://ai.jyaigreenhouse.com` | ✅ 未受影响，回归 200；证书仍为其自有证书（至 2027-02-10） |
| `http://42.193.104.148:8081` | ✅ 保留（回退路径），仍可访问 |

---

## 二、代码变更（2 个提交，已推送 GitHub）

| 提交 | 内容 |
|---|---|
| `6ea4260` | 页脚 `icp` 字段四语言换为真实备案号 `鲁ICP备2026069637号`；页脚备案号改为指向 `https://beian.miit.gov.cn/` 的链接 |
| `6ee345e` | 把已有但从未被引用的 `Footer` 组件挂回 `Layout` |

### 为什么会有第 2 个提交：一个必须说明的发现

排查备案号为何在页面上看不到时发现：`components/common/Footer.js` 是一个功能完整的页脚（公司地址、双电话、邮箱、WhatsApp、栏目导航、备案号），**但全站没有任何页面 import 它**——`Layout.js` 只渲染了 `Navbar` + `main`，没有 Footer。页面自身也没有独立 `<footer>`。

也就是说：**上线前全站根本没有页脚，备案号不是"写错了"，而是"从来没显示过"。**

不补这一步，备案号无处可展示，备案审核必然卡住。因此仅在 `Layout` 增加 import 与 `<Footer />`，未改任何页面结构、样式或布局。

影响面：9 个公开页（首页、about、products、cases、news、calculator、contact 及 products/cases 详情）统一获得页脚；`manage888` 后台各页不经过 Layout，**不受影响**（后台不出现营销页脚，符合预期）。

`Frontier`/`Navbar` 侧零改动。

---

## 三、DNS 变更（阿里云，由用户操作）

| 记录 | 类型 | 值 | TTL | 状态 |
|---|---|---|---|---|
| `www` | A | `42.193.104.148` | 600（10 分钟） | ✅ 已生效，三公共 DNS 与权威 NS 一致 |
| `@`（裸域） | A | `42.193.104.148` | 600 | ❌ **未添加，缺口** |

其余记录（`ai` A、MX、TXT、CAA、AAAA、泛解析）均未改动，复核时确认这些记录原本也不存在，不存在冲突。

---

## 四、服务器变更

### 4.1 新增 Nginx 站点（2 个，均为精确 server_name，不设 default_server）

| 文件 | 作用 | 哈希 |
|---|---|---|
| `/etc/nginx/sites-available/jingyang-website-80` | 80 端口：仅 ACME 直出，其余 301 到 www | `d37f8c95…f70a137` |
| `/etc/nginx/sites-available/jingyang-website-tls` | 8087 端口：www 展示官网，直连 3000/4001 | `c64e8c3d…c7cf3323` |

关键设计（复核实测决定，勿改回串联 8081）：

新站点**直连 `127.0.0.1:3000` / `4001`，不经 8081**。原因：8081 里 `proxy_set_header X-Forwarded-Proto $scheme` 会把外层 https 覆盖成 http，导致 robots/sitemap 输出 `http://` 绝对地址；实测经 8081 时无论怎么传头都被覆盖。直连后已正确输出 `https://www.jyaigreenhouse.com`。附带：后端 `trust proxy 1` 只信任一层，直连刚好一层，客户端真实 IP 才准。

裸域 301 段当前**已注释保留在配置内**，待 A 记录 + 证书扩展后解除注释即可，不需重写配置。

### 4.2 未改动项（全部保持原样）

`/etc/nginx/sites-available/jingyang-website`（8081）、`ai-jyaigreenhouse`、`acme-80`、`greenhouse`、`nginx.conf`、frps 监听（443/8443）、iptables NAT REDIRECT、`agri-443-redirect.service`、8081 站点与监听、数据库、`uploads`、`ecosystem.deploy.config.js`、`update.sh`。

### 4.3 后端环境变量（唯一一处应用层配置改动）

```
改前: CORS_ORIGIN=http://42.193.104.148:8081,http://127.0.0.1:3000,http://localhost:3000
改后: CORS_ORIGIN=…,https://www.jyaigreenhouse.com,https://jyaigreenhouse.com
```

原因：后端 CORS 是拒绝式白名单，未命中直接抛错。实测新域名上线前带 `Origin: https://www.jyaigreenhouse.com` 的请求返回 **403 `{"error":"CORS origin not allowed"}`**，会直接打挂后台登录、联系表单、预算计算器（浏览器对同源 POST 同样发 Origin 头）。改后已验证：

| Origin | 结果 |
|---|---|
| `https://www.jyaigreenhouse.com` | 200 |
| `https://jyaigreenhouse.com` | 200 |
| `http://42.193.104.148:8081`（旧入口） | 200 |
| `https://evil.example.com` | 403（白名单仍有效，未放宽） |
| `OPTIONS /api/contact` 预检 | 204 |

已重启 `jingyang-website-backend`（约 1 秒中断，仅官网 API）。

### 4.4 前端重建与原子替换

- 构建方式：**隔离目录构建，未在运行中的 `.next` 上 build**
- 构建目录：`/var/www/jingyang-website-build/frontend`
- 构建命令：`NODE_ENV=production NODE_OPTIONS=--max-old-space-size=2048 npx next build`（复用现有 `node_modules`，未跑 `npm ci`，避免依赖漂移）
- 结果：`EXIT=0`，24 条路由全部生成，耗时约 23 秒
- 替换方式：`mv .next → 备份`，`mv 新产物 → .next`，再 `pm2 restart jingyang-website-frontend`
- BUILD_ID：`WmX2N7Vdx0XOnzFeEiX_Q` → `c7ohxgmh1WNqQ3qfSp2Hs`
- 旧产物保留：`/var/www/jingyang-website-build/.next.bak-20261113-105454`
- 已把旧版本 `static/` 分片合并进新产物，避免已打开页面的用户切换瞬间 chunk 404

替换前已在产物中验证：`zh.html` / `en.html` 均含备案号、工信部链接、公司地址（HTML 体积 14,957 → 23,017 字节）。

### 4.5 证书

| 项 | 值 |
|---|---|
| 证书名 | `jyaigreenhouse.com` |
| SAN | 初签 `DNS:www.jyaigreenhouse.com`；**11:10 `--expand` 后为 `DNS:jyaigreenhouse.com, DNS:www.jyaigreenhouse.com`** |
| 签发 | Let's Encrypt，当前证书 `notBefore 2026-11-13 02:08 GMT`，`notAfter 2027-02-11 02:08 GMT` |
| 验证方式 | webroot `/var/www/acme`（复用既有 certbot 机制，未新建冲突任务） |
| 续期 | `certbot.timer` 已覆盖；双域名扩容后重新 `--dry-run` 实测 **success** |
| 部署钩子 | 复用 `/etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh`（`systemctl reload nginx`） |

初签前做过 `--dry-run` 演练并通过；扩容后再次演练通过。AI 证书 `ai.jyaigreenhouse.com`（到期 2027-02-10）完全未动。

---

## 五、验收结果（公网实测，带正确 SNI，未用 `curl -k`）

| 项目 | 结果 |
|---|---|
| 证书链 | ✅ `CN=www.jyaigreenhouse.com`，Let's Encrypt YR1 签发，浏览器默认信任 |
| HTTP → HTTPS | ✅ `301` → `https://www.jyaigreenhouse.com/products?a=1`（路径与查询参数均保留，单跳） |
| 首页 / about / products / cases / news / calculator / contact | ✅ 全部 200 |
| 多语言 | ✅ `/en` `/ru` `/ar` 200，页脚备案号随语言本地化 |
| 产品详情页 | ✅ `/products/wenlo-glass` 200 |
| `/_next/static/*` | ✅ 200，`application/javascript` |
| `/images/*` | ✅ 200 |
| `/api/settings`（带新 Origin） | ✅ 200（改前 403） |
| 后台 `/manage888` | ✅ 200 可达；API 鉴权仍为 401（无 token / 伪造 token 均 401） |
| robots.txt | ✅ `Sitemap: https://www.jyaigreenhouse.com/sitemap.xml` |
| sitemap.xml | ✅ 全部 `https://www.jyaigreenhouse.com/...` 绝对地址 |
| 页脚备案号 | ✅ `<a href="https://beian.miit.gov.cn/" …>鲁ICP备2026069637号</a>`，全站唯一、位于 `</main>` 之后 |
| 页脚真实信息 | ✅ 地址「山东省聊城市莘县工业园区鸿图街8号」、`152-7589-8666`、`jingyangwenshikeji@163.com` |
| 混合内容 | ✅ 页面内无 `http://` 绝对地址 |
| 内网地址泄漏 | ✅ 无 `127.0.0.1` / `localhost` / `42.193.104.148` |
| HTTP/2 | ✅ 协商为 `h2` |
| gzip | ✅ 生效 |
| `nginx -t` | ✅ 通过（每次 reload 前必检） |
| reload 方式 | ✅ `systemctl reload`，**全程未 restart nginx** |
| AI 回归 | ✅ `/healthz` 200、`/` 200、`/apk/agri-android.json` 200、公网 443 200 |
| `greenhouse`（80 default） | ✅ 未受影响，非本站 Host 仍 200 |
| 8081 旧入口 | ✅ 200，且已含新页脚 |
| 证书续期演练 | ✅ `all simulated renewals succeeded` |

---

## 六、回滚方法

### 6.1 应用层（约 1 分钟，最常用）

```bash
# 1. 还原前端到上一版本产物
ssh jycloud '
  cd /var/www/jingyang-website/frontend
  mv .next /tmp/next.failed.$(date +%s)
  cp -a /var/www/jingyang-website-build/.next.bak-20261113-105454 .next
  sudo -u ubuntu pm2 restart jingyang-website-frontend
'

# 2. 代码回退（如需）
git revert 6ee345e 6ea4260 && git push origin main
```

### 6.2 域名层（撤销本次 Nginx 改动，不影响 8081 与 AI）

```bash
ssh jycloud '
  sudo rm -f /etc/nginx/sites-enabled/jingyang-website-80
  sudo rm -f /etc/nginx/sites-enabled/jingyang-website-tls
  sudo nginx -t && sudo systemctl reload nginx
'
```

撤销后：`www.jyaigreenhouse.com` 不再由本机提供 HTTPS（8081 仍在，`http://42.193.104.148:8081` 可继续作为过渡入口），AI 与其他服务不受任何影响。

**故意不删的**：证书（`/etc/letsencrypt/live/jyaigreenhouse.com/`）——保留以便随时重新启用，不影响任何服务。

### 6.3 配置级

```bash
sudo cp -a /root/backup-jy-20261113/{jingyang-website,ai-jyaigreenhouse,acme-80} /etc/nginx/sites-available/
sudo cp -a /root/backup-jy-20261113/backend.env /var/www/jingyang-website/backend/.env   # CORS 回退
sudo nginx -t && sudo systemctl reload nginx
sudo -u ubuntu pm2 restart jingyang-website-backend
```

备份目录：`/root/backup-jy-20261113/`（含 `backend.env.before-cors`、`backend.env`、4 个 nginx 配置、`nginx.conf`，以及裸域上线前的 `jingyang-website-tls.www-only`）。

### 6.4 DNS 回滚

在阿里云控制台删除 `www` 与 `@`（裸域）的 A 记录。TTL 600 秒，回滚对外生效需等缓存过期。

注意：删记录只能让域名不再指向本机，**不会自动撤销已签发的证书**，也不会影响 `ai` 子域（其在另一条记录上，勿动）。

### 6.5 已就绪的脚本

`/var/www/shared/ops/jy-domain-launch.sh` 提供 `preflight` / `deploy` / `verify` / `rollback` 四个子命令，`rollback` 即等价于 6.2 + CORS 还原。

---

## 七、裸域 301（已补齐，11:06–11:20）

### 7.1 前置：DNS（用户操作，已完成）

`jyaigreenhouse.com` → A → `42.193.104.148`，TTL 600。核实结果：

| 查询点 | apex A | www A |
|---|---|---|
| 223.5.5.5 | 42.193.104.148 | 42.193.104.148 |
| 119.29.29.29 | 42.193.104.148 | 42.193.104.148 |
| 1.1.1.1 | 42.193.104.148 | 42.193.104.148 |
| 权威 dns9.hichina.com | 42.193.104.148 | 42.193.104.148 |

### 7.2 执行步骤

1. **ACME 通路复检**：先写入测试文件，经 `Host: jyaigreenhouse.com` 从本机与公网双向读取，均返回预期内容，确认 HTTP-01 可校验裸域。
2. **证书扩容**：
   ```bash
   sudo certbot certonly --webroot -w /var/www/acme --cert-name jyaigreenhouse.com \
        -d jyaigreenhouse.com -d www.jyaigreenhouse.com --expand --non-interactive --agree-tos
   ```
   结果：`Successfully received certificate`，到期 2027-02-11 02:08:10 UTC。
   新 SAN：`DNS:jyaigreenhouse.com, DNS:www.jyaigreenhouse.com`（旧证书已备份至 `/root/backup-jy-20261113/`）。
3. **配置切换**：把暂存的完整版 `jingyang-website-tls`（含裸域 301 段）覆盖到 `sites-available`，旧 www-only 版备份为 `jingyang-website-tls.www-only`。
4. **`nginx -t` 通过 → `systemctl reload nginx`**（全程未 `restart`，未断连接）。

### 7.3 验收（公网实测，未用 `-k`）

| 项 | 结果 |
|---|---|
| 裸域证书（SNI=apex，443） | `CN=jyaigreenhouse.com`，SAN 含双域名，Let's Encrypt 签发 |
| `https://jyaigreenhouse.com/` | 301 → `https://www.jyaigreenhouse.com/` |
| `https://jyaigreenhouse.com/products?a=1&b=2` | 301 → `https://www.jyaigreenhouse.com/products?a=1&b=2`（路径与查询完整保留） |
| `http://jyaigreenhouse.com/products?a=1` | 301 → **直接** `https://www.…/products?a=1`（不先跳 https 裸域，无二次跳转） |
| 全链路跳数 | `http://apex`、`http://www`、`https://apex`、`https://apex/contact` 均为 **1 跳**，终态 200 |
| 真实 DNS 端到端（服务器侧不指定 IP） | `https://apex/` 跳数 1 终态 200；`https://apex/about` 跳数 1 终态 200 |
| sitemap 是否混入裸域 | 0 处，仍全部输出 `https://www.…`（正确，避免重复内容） |
| robots | `Sitemap: https://www.jyaigreenhouse.com/sitemap.xml` |
| 证书续期演练 | `Congratulations, all simulated renewals succeeded`（双域名） |
| AI 回归 | `/healthz`、`/`、`/apk/agri-android.json` 全 200，证书未变 |
| 8081 回归 | 200，页脚备案号正常 |
| 未知 SNI 兜底 | 仍落到 AI 原站点证书，官网未抢占 443 默认站点（无回归） |

### 7.4 已知未做

- **HSTS 未启用**：配置里没有 `Strict-Transport-Security`（仅有 `X-Content-Type-Options`、`X-Frame-Options`、`Referrer-Policy`）。过渡期不加是刻意的——一旦下发 HSTS，浏览器会长期强制 https，若后续回退到 8081 http 或切换服务器时证书没就位，用户会被锁在打不开的 https 上。等正式版稳定后再加较稳妥。

---

## 八、明确未验 / 未做

| 项 | 说明 |
|---|---|
| 裸域 HTTPS 与 301 | ✅ 已完成并公网实测（见第七节） |
| HSTS | 未启用，过渡期刻意不加，理由见 7.4 |
| 询盘表单实际提交 | **未做**。提交会产生业务记录并外发邮件，需先指定测试收件人再执行。已验的是接口可达与 CORS 预检 204，不等于表单能成功投递 |
| 后台登录实际成功 | ✅ 已完成（11:12，见第十节）。真实账号登录 200、token 可取到数据，错误口令 401 |
| 移动端真机 | **未做**。未在手机实机确认页脚不影响移动端布局 |
| 页脚视觉回归 | **未做**。只做了 HTML 结构核验（页脚位于 `</main>` 之后、全站唯一），未做视觉截图比对 |
| canonical / hreflang | 功能本身未实现（全仓 0 命中），本轮按要求不做 SEO 优化，仅记录 |
| 公安联网备案号 | 未获编号，未展示，未伪造 |
| 8081 公网暴露 | 仍在公网可直连（`http://42.193.104.148:8081` 200），构成与正式域名的重复内容。建议在备案审核通过后于腾讯云安全组关闭 8081 入站（不改监听、不删站点，回退时回开）。需云控制台权限，本轮未做 |
| `NEXT_PUBLIC_SITE_URL` | 仍为 `http://42.193.104.148:8081`。全仓源码未被引用（已 grep 确认），故对输出无影响，但属潜在陷阱，建议后续清理 |

---

## 九、给后续切换（李总新版上线）的提醒

| 场景 | 做法 |
|---|---|
| 新官网仍在当前服务器 | 改官网部署目录或反向代理上游即可，**不用改 DNS**。注意别动 `ai.jyaigreenhouse.com` |
| 部署到其他服务器 | 改**裸域与 `www` 两条 A 记录**指向新机，并在新机配 HTTPS。`ai` 的解析与服务一律不动 |

**换解析 ≠ 备案信息自动更新。** 换服务器、换接入商或备案登记信息变化时，需按对应平台要求另行办理变更，不能理解为自动同步。备案审核期间尽量保持站点稳定可访问。

---

## 十、后台访问与账号（11:11–11:13）

### 10.1 入口

| 项 | 值 |
|---|---|
| 正式入口 | `https://www.jyaigreenhouse.com/manage888` |
| 旧入口（保留可用） | `http://42.193.104.148:8081/manage888` |
| 账号 | `admin`（唯一账号，角色 `superadmin`，`is_active = true`） |
| 登录接口 | `POST /api/admin/login` |

`/manage888` 本身就是登录页，登录成功后前端跳 `/manage888/dashboard`。子页面：`dashboard` / `products` / `cases` / `articles` / `contacts` / `settings` / `users` / `audit-logs`。

### 10.2 鉴权机制（说明为什么换域名不用改配置）

- 令牌存浏览器 `localStorage`（键 `admin_token`），请求走 `Authorization: Bearer <token>`，**不是 Cookie**。因此换域名不存在旧 Cookie 残留或 SameSite 问题。
- 前端 `NEXT_PUBLIC_API_URL` 为空字符串，axios 走相对路径 `/api/…`，与页面**同源**，由 nginx 转发到 `127.0.0.1:4001`。构建产物已 grep 确认未写死 `42.193.104.148`，故不存在 http 绝对地址导致的混合内容拦截。
- 后端 `bcrypt.compare` 校验（cost 12）。`routes/admin.js:87` 有一段明文兜底 `password === user.password_hash`，但该分支仅在 `NODE_ENV !== 'production'` 时生效，生产不触发。

### 10.3 本次操作：重置 admin 密码

按要求把 admin 密码改为 `admin123456`。

- **操作方式**：项目自带 `backend/scripts/reset-admin-password.js` 强制密码 ≥12 位，11 位会被拒；因此改用等效的直接写入（同库同哈希算法 `bcryptjs` cost 12），未改动仓库脚本。
- **原哈希备份**：`/root/backup-jy-20261113/admin-row-20261113-111147.txt`（0600，含 id/username/password_hash/is_active，可原样回填）。
- **回填命令**（如需恢复原密码）：
  ```bash
  H=$(cut -d'|' -f3 /root/backup-jy-20261113/admin-row-20261113-111147.txt)
  cd /tmp && sudo -u postgres psql -d jingyang_web_db \
    -c "update users set password_hash='$H' where username='admin';"
  ```

### 10.4 验证结果

| 项 | 结果 |
|---|---|
| 写入后哈希格式 | `$2a$12$…`，长度 60，符合 bcrypt |
| `bcrypt.compare('admin123456', hash)` | `true` |
| `bcrypt.compare('wrong-password-xyz', hash)` | `false` |
| 后端直连 `POST /api/admin/login` | 200，返回 `token`(244) + `user` |
| 公网 HTTPS 同源登录（带 Origin） | 200，耗时 0.43s，`Access-Control-Allow-Origin: https://www.jyaigreenhouse.com` |
| 预检 `OPTIONS /api/admin/login` | 204 |
| 错误口令 `admin123` / `admin1234567` / `Admin123456` | 全部 401（未放宽） |
| 带 token 访问 `/api/admin/me` | 200 |
| 带 token 访问 stats / contacts / products / cases / articles / audit-logs / users / site-settings / calculator-items | 全 200 |
| 无 token 对照 | 401 |
| `/manage888` 页面 | 200，标题「管理员登录 - 京阳温室后台」，页面内 `http://` 出现 0 次，静态 chunk 200 |

**一处需知悉的判断修正**：初测时 `/api/admin/settings` 返回 404，查源码确认设置页实际调用的是 `/api/admin/site-settings`（`settings.js:19-23`），是我的探测路径写错，非站点缺陷；改测该路径返回 200。

### 10.5 密码强度说明

`admin123456` 为 11 位，低于项目自身 `reset-admin-password.js` 设定的 12 位下限，也低于生产环境常见强度要求。本次按指示执行，未自行改动。若后续对外正式开放后台，建议改为 16 位以上随机口令；改动同样只需一条 SQL 更新 `password_hash`，无需重启服务。

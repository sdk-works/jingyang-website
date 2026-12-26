# iot.jyaigreenhouse.com HTTPS 修复记录

执行时间：2026-11-13 11:48–12:05（CST）
执行人：WorkBuddy
触发：用户报告 `https://iot.jyaigreenhouse.com/` 已上线但浏览器提示"不安全"，要求解决。

---

## 一、结论先说

**不是单纯的证书问题，是三件事叠在一起：**

| # | 问题 | 实际后果 |
|---|---|---|
| 1 | 没有为 iot 建过任何 nginx 站点 | 请求落到 `ai-jyaigreenhouse` 里的 `default_server`（`server_name _`），被反代到 8443，**打开的是 AI 工作台，不是设备管理平台** |
| 2 | 该兜底块用的是 10 月的自签证书 `/etc/nginx/ssl/t1.crt` | 签发者 `Jingyang Local Root CA`，公共 CA 不在信任链，浏览器必然报"不安全"；且 SAN 里没有 `iot.jyaigreenhouse.com` |
| 3 | 若只修证书不改上游 | 所有 `/api/*` 会返回 `403 {"error":"页面来源未授权"}`，页面能打开但功能全废 |

第 3 点实测证据：修之前，带 `Origin: https://iot.jyaigreenhouse.com` 请求 `/api/health`、`/api/devices`、`/api/chat` 全部 403；换成已授权源 `https://42.193.104.148` 则越过来源校验（不存在的路径返回 404 "接口不存在"），证明 403 来自 origin-guard 而非路由缺失。

---

## 二、确认"设备管理平台"到底是哪个应用

用户 DNS 备注 iot = "温室设备管理"。访问日志佐证：

```
39.70.190.187 [13/Nov/2026:11:42:21] "GET /static/js/main.fd1c5406.js" 200 2696768
             "http://iot.jyaigreenhouse.com/" (referer)
39.70.190.187 [13/Nov/2026:11:42:24] "GET /favicon.ico" 200 264 "http://iot.jyaigreenhouse.com/login"
```

用户是通过 **http** 访问 `/login`，页面正是 `Smart Greenhouse Platform`。

| 项 | 值 |
|---|---|
| 应用目录 | `/opt/greenhouse`（uvicorn，pid 2735883，监听 `127.0.0.1:8000`） |
| 服务标识 | `{"status":"healthy","service":"Smart Greenhouse Platform","version":"1.0.0"}` |
| 前端 | `/var/www/greenhouse`（React SPA，`Smart Greenhouse Platform`） |
| 与 AI 的关系 | **不同应用**。AI 走 `8443`→frp→141；本平台走本机 `8000` |

---

## 三、为什么不需要改后端 CORS

`/opt/greenhouse/.env` 中 `CORS_ORIGINS=["http://localhost:3000","http://localhost","http://localhost:80","http://42.193.104.148"]`，**不含 iot 的 https 源**。但实测不需要动它，依据：

1. 前端包 `main.a42efc8d.js` 内接口全为相对路径 `/api/v1/…`、`/api/v1/auth/login`，没有写死任何生产域名（包内绝对地址只有 `w3.org`、`reactjs.org`、`localhost`）。
2. 地址由 `location.host` / `location.origin` 拼出，与本域名**同源**；同源请求不触发 CORS 预检，浏览器不做跨域校验。
3. WebSocket 写法是 `location.protocol?"wss":"ws"}://${n}/api/v1/ws/realtime`，https 下自动用 wss，不会降级成 `ws://` 被混合内容拦截。
4. 实测带 iot 源请求 `/api/v1/devices` 返回 `401 请先登录`，说明请求已被后端正常处理，不是被拦截。

因此本次**没有改动** `/opt/greenhouse` 的任何配置，也没有重启 uvicorn。

---

## 四、变更清单

### 4.1 新增（唯一改动）

| 文件 | 作用 |
|---|---|
| `/etc/nginx/sites-available/iot-jyaigreenhouse` | TLS 站点，`listen 8087 ssl http2`，`server_name iot.jyaigreenhouse.com`，反代到 `127.0.0.1:8000` |
| `/etc/nginx/sites-available/iot-jyaigreenhouse-80` | 仅 iot 这个 Host 的 80 入口：保留 ACME 路径，其余 301 到 https |
| 证书 `/etc/letsencrypt/live/iot.jyaigreenhouse.com/` | Let's Encrypt，SAN `DNS:iot.jyaigreenhouse.com`，至 2027-02-11 02:51 UTC |

站点内容按 80 端口现有 `greenhouse` 站点逐项对齐：SPA 根目录、`/api/`、`/api/v1/ws/`（upgrade + 86400s）、`/uploads/`、`/health` 与 `/docs|/redoc|/openapi.json` 仅本机可访问、`/apk/` 静态分发、三项安全响应头。

### 4.2 明确未改动

| 文件 | sha256（改前改后一致） |
|---|---|
| `ai-jyaigreenhouse`（AI 站点与兜底块） | `8f97f6f480df9b1c…f4408b78b3` |
| `jingyang-website-tls`（官网 TLS） | `5f160cd75c88e6d6…efbb688a` |
| `jingyang-website-80`（官网 80） | `d37f8c953f51af2a…fb70a137` |
| `greenhouse`（80 default_server） | `dfba1314a998c6b5…6863deb` |

未改：`/opt/greenhouse` 后端与其 `.env`、`/var/www/greenhouse` 前端产物、AI 隧道、frps、nat 规则、数据库。
全程 `nginx -t` + `systemctl reload nginx`，**没有 restart**。

---

## 五、验收（公网实测，未用 `curl -k`）

| 项 | 结果 |
|---|---|
| 证书链（443，SNI=iot） | `CN=iot.jyaigreenhouse.com`，`Let's Encrypt YR1` 签发，SAN 为 iot |
| `https://iot.jyaigreenhouse.com/` | 200，HTTP/2，标题 `Smart Greenhouse Platform` |
| `/login` | 200 |
| `/static/css/main.04fdf16f.css` | 200 `text/css` |
| `/static/js/main.a42efc8d.js` | 200 `application/javascript`，2,613,776 B |
| `/version.json` | 200 |
| `http://iot/` | 301 单跳 → `https://iot/`，终态 200（跳数=1） |
| `http://iot/login?x=1` | 301 → `https://iot.jyaigreenhouse.com/login?x=1`（路径与查询保留） |
| `GET /api/v1/devices` | 401 `请先登录`（已到后端，非 403 拦截） |
| `POST /api/v1/auth/login`（假凭据） | 401 `用户名或密码错误`（鉴权链路通） |
| `/health` `/docs` `/redoc` `/openapi.json` | 全部 403（与 80 端口策略一致） |
| WebSocket 握手（HTTP/1.1 + Upgrade） | **101 Switching Protocols** |
| ACME 续期通路（公网 80，Host=iot） | 正常返回校验文件内容 |
| `certbot renew --dry-run` | `all simulated renewals succeeded` |
| AI 回归 | `/healthz` `/` `/apk/agri-android.json` 全 200 |
| 官网回归 | `www` 200；裸域 301 → www |
| 80 端口其他 Host | 裸 IP 200、`other.example.com` 200（未被 iot 的 301 波及） |
| 8081 旧入口 | 200 |

### 一处验证假阳性，已排除

用 `curl` 走 HTTP/2 请求 WS 端点曾得到 `404`，而同路径 `--http1.1` 得到 `101`。原因是 HTTP/2 中 `Connection: Upgrade` 属连接级禁用头，curl 在 h2 下会丢弃，nginx 转给后端时已不是升级请求，FastAPI 因缺 token 返回 404。

浏览器发起 WebSocket 握手固定使用 HTTP/1.1，故实际不受影响。为确认不是我这层引入的差异，同法测了 AI 站点：h2 → 410、http1 → 连接建立，行为与此一致。

---

## 六、回滚（约 30 秒，不影响 AI 与官网）

```bash
ssh jycloud '
  sudo rm -f /etc/nginx/sites-enabled/iot-jyaigreenhouse \
             /etc/nginx/sites-enabled/iot-jyaigreenhouse-80
  sudo nginx -t && sudo systemctl reload nginx
'
```

撤销后：`https://iot…` 会回到修复前状态（落到 AI 兜底块、自签证书）。证书保留在 `/etc/letsencrypt/live/iot.jyaigreenhouse.com/`，可随时重新启用。

配置文件本身不删（`sites-available` 保留），重新启用只需重建两个软链并 reload。

---

## 七、遗留与提醒

| 项 | 说明 |
|---|---|
| 未用真实凭据登录 | 只验到"鉴权接口可达且凭据校验生效"（假凭据 401）。未用真实账号登录，故未验证登录后的设备列表、实时推送、图片上传等页面功能。这一步需要真实账号，我没有该平台的凭据 |
| `/var/www/greenhouse/apk/` 不存在 | 该目录不存在，`/apk/` 会 404。**80 端口原本也是如此**，属既有状态，未改动。若安卓更新包要经 iot 域名分发，把包放到该目录即可生效 |
| HSTS 未加 | 与官网一致，过渡期不下发 `Strict-Transport-Security`，理由见官网部署记录 7.4 |
| 端口 80 已强制跳转 | 本轮新增。若某台设备或旧版客户端仍以 `http://iot.jyaigreenhouse.com` 调 POST 接口，301 可能被其转成 GET。当前访问日志内只有用户本人浏览器的 GET 请求，无设备走该 Host（设备走裸 IP） |
| 设备侧仍走裸 IP | `http://42.193.104.148` 与 `:8081` 未变，DTU / 安卓端既有链路不受影响 |

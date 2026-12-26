# REVIEW_WEBSITE_R1 部署/现场执行卡（候选，未部署）

结论先行：独立审查已修复 4 项缺陷并回归通过；**本轮未部署、未开放生产收录、未接生产 DB、未改正式文案/账号**。生产仍为 12-25 11:06 发布 `ops-20261225-110643`。

## 最小部署差异（仅限授权 staging，需另行批准生产）

`DEPLOY_FILES.json` 与 `minimal_deploy.patch` 给出 5 个源码文件：
- `next.config.mjs`（未变，同 WEBSITE_R1）
- `src/lib/seo-policy.mjs`（新增，含 REV-WEB-01/02/03 修复）
- `src/lib/seo.ts`（未变，同 WEBSITE_R1）
- `src/app/robots.ts`（未变，同 WEBSITE_R1）
- `src/app/(site)/sitemap.ts`（未变，同 WEBSITE_R1）

测试文件（可选，不入运行包）：`tests/seo-r1.test.ts`（类型修复）、`tests/review-website-r1.test.ts`（新增 3 条独立回归）。

不在差异内：32 个 `control/website-supplement` 文件（生产已有，仅原快照白名单遗漏）、`.env`、数据库、媒体、账号、翻译提供商（本地 Qwen）。

## 默认安全行为

- 候选不设置 `SEO_INDEXABLE=true` 与 `NEXT_PUBLIC_SERVER_URL`：默认 `robots.txt` 全站 `Disallow: /`、`sitemap.xml` 为空、页面 `robots: noindex, nofollow`。
- 仅当 `SEO_INDEXABLE=true` 且 `NEXT_PUBLIC_SERVER_URL` 为合法公网 HTTPS 域名（拒绝 localhost/尾点 localhost/回环/私网/链路本地/IPv6 本地）才开放索引；否则 fail-closed。
- `/super`、`/api`、`/preview` 始终带 HTTP `X-Robots-Tag: noindex, nofollow`；`/super`、`/preview` 另带 `Cache-Control: private, no-store`（已在隔离构建本地端点验证精确路径与子路径）。

## 授权 staging 验收步骤（本轮 NOT RUN）

1. 在隔离 staging 应用 5 个源码文件（见 `minimal_deploy.patch`），不复制 `.env`、不接生产 DB。
2. 默认环境：`GET /robots.txt` 为 `Disallow: /`；`GET /sitemap.xml` 为空；`GET /super`、`/super/login`、`/api/users/login`、`/preview/articles/<id>` 响应头含 `X-Robots-Tag: noindex, nofollow`。
3. 负例：`SEO_INDEXABLE=true` + 缺 URL / `https://localhost.` / `https://127.0.0.2` / `http://...` → 仍 `Disallow: /`、空 sitemap、无 index。
4. 仅在具备域名管理权限并完成站长验证后，配置真实 HTTPS `NEXT_PUBLIC_SERVER_URL` 与 `SEO_INDEXABLE=true`，复验 canonical/hreflang/x-default、sitemap 与私有路由禁收录；真实收录结果需外部实跑，不承诺部署即收录。
5. 回归命令（需正式资源齐全）：`PAYLOAD_SECRET=<dummy> DATABASE_URI=file:./isolated.db node --import tsx --test tests/*.test.ts` + `node_modules/.bin/tsc --noEmit`（补齐快照后基线 23/23、候选 34/34、tsc 0 错误、Next 16.5.2 build PASS）。

## 回退方案

- 保留当前发布软链与备份 `/opt/greenhouse/backups/website-ops-20261225-110643`。
- 文件级还原：恢复 `next.config.mjs`、`src/app/robots.ts`、`src/app/(site)/sitemap.ts`、`src/lib/seo.ts` 原内容并删除新增 `src/lib/seo-policy.mjs`，重启 staging 服务。
- 不回滚数据库；若需保留新客户/新内容，先离线备份再决定，不直接用旧库覆盖新库。

## NOT RUN / 未授权项

- 生产部署、生产路由头/浏览器/搜索收录：NOT RUN。
- 启用收录时真实生产 CMS 数据库 sitemap 查询：NOT RUN（隔离空库无 schema 返回 500，仅纯函数验证）。
- SMTP 实际邮件投递：NOT RUN（未配）。
- 演示内容清理：仍暂停，仅保留待确认事实，不改正式文案、不编公司业绩。

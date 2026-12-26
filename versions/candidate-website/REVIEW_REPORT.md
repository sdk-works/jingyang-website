# REVIEW_WEBSITE_R1 独立审查报告

结论：**PASS_OFFLINE**。使用另一授权模型 `deepseek-v4.1-flash` 独立复审 WEBSITE_R1 的 diff、原始日志与快照补齐后的测试；原 4 项修复（R1-01..04）成立，但发现并修复 **4 项真实缺陷**（REV-WEB-01..04），全部回归通过。生产未部署、未开放收录、未接生产 DB、未改正式文案/账号，所有操作仅在 `work/review-website-r1` 与 `outputs/REVIEW_WEBSITE_R1`。

## 1. 快照补齐复跑（control/WEBSITE_SNAPSHOT_FIX.md）

- `control/website-supplement/MANIFEST.json` 共 32 个文件（tsconfig.json、4 个 translations JSON、research JSON），逐文件 SHA-256/bytes 与清单一致（0 mismatch，见 `SUPPLEMENT_RECHECK.json`）。
- 只读叠加到独立 `work/review-website-r1/baseline` 与 `candidate`，原 `inputs/website-current` 未修改。
- 此前因快照缺资无法运行的 `tests/company-copy.test.ts`、`tests/locales.test.ts` 现已真实运行：
  - 基线全套 `tests/*.test.ts`：23/23 PASS（`rerun_baseline_supplement_all.log`）
  - WEBSITE_R1 候选 + 补齐资：31/31 PASS（`rerun_candidate_supplement_all.log`）
  - 审查修复后候选：34/34 PASS（`post_fix_candidate_all_tests.log`，含新增 3 条独立审查回归）
- 因此 WEBSITE_R1 报告中“缺资源导致 2 文件 NOT RUN”的限制已解除；未发现因补齐资源暴露的新代码缺陷。

## 2. 新发现缺陷与修复（均已修复并回归）

| ID | 级别 | 发现 | 修复 | 证据 |
|---|---|---|---|---|
| REV-WEB-01 | HIGH | `publicSiteURL()` 声称 fail-closed 但 `https://localhost.`（尾点 localhost）及 `127.0.0.2`、`10.0.0.5`、`172.16.0.1`、`192.168.1.10`、`169.254.1.1`、`[fd00::1]`、`[fe80::1]` 均被当作公网 HTTPS 源，`SEO_INDEXABLE=true` 时会开放收录并输出内网 canonical/sitemap | `seo-policy.mjs` 新增 `isNonPublicHost()`：去尾点检查 localhost/`*.localhost`，拒绝回环/私网/链路本地/CGNAT/保留 IPv4 段与 IPv6 回环/ULA/链路本地/IPv4-mapped；保留合法公网 HTTPS 域与子路径 | 修复前 `review_defect_reproduction_pre_fix.log` 2/2 FAIL；修复后 34/34 PASS，含新增 `REV-WEB-01` |
| REV-WEB-02 | MEDIUM | `buildSitemapEntries('https://www.example.com/', ...)` 未规范化 base，输出 `https://www.example.com//zh` 双斜杠 URL；`robotRules(true, 'https://localhost.')` 直接输出 localhost sitemap；显式非法 base 未 fail-closed | `buildSitemapEntries()` 使用 `publicSiteURL(base)` 规范化结果并拒绝非法 base；`robotRules()` 同样校验/规范化 base | 修复前 `review_defect_reproduction_pre_fix.log` 复现双斜杠、`review_defect_reproduction_pre_fix_extra.log` 复现 localhost sitemap；修复后 PASS |
| REV-WEB-03 | MEDIUM | `indexablePolicy(env)` 在传入 env 缺 `NEXT_PUBLIC_SERVER_URL` 时，`publicSiteURL(undefined)` 回落读取 `process.env`，实际返回 true，纯函数不纯、隔离测试可被环境污染 | 改为 `publicSiteURL(env.NEXT_PUBLIC_SERVER_URL || '')`，只使用传入 env；新增测试锁定 | 修复前 `review_defect_reproduction_pre_fix_extra.log` 输出 `true`；修复后 `REV-WEB-03` PASS |
| REV-WEB-04 | HIGH | 候选新增 `tests/seo-r1.test.ts` 引入 **10 处 TypeScript 错误**（`meta.robots` 联合类型、`nextConfig.headers` 可能 undefined、`entries.find` 可能 undefined、`lastModified` 未声明），基线 `tsc --noEmit` 0 错误而候选失败，导致 `npm run typecheck` 与 `next build` 的 TypeScript 阶段失败 | 测试加窄化/断言；`seo-policy.mjs` 补 JSDoc `SitemapEntry`/参数类型；`indexablePolicy` 参数声明 `Record<string,string|undefined>` | 修复前 `typecheck_candidate_pre_fix.log` exit=2（10 errors）；基线 `typecheck_baseline.log` exit=0；修复后 `typecheck_candidate_post_fix.log` exit=0；`build_candidate_post_fix.log` Next 16.5.2 Turbopack 构建 PASS（含 TypeScript） |

说明：`build_attempt_symlink_env.log` 为首次构建时审查沙箱 `node_modules` 符号链接指向 workspace 外导致的 Turbopack 环境报错；将真实依赖复制入隔离 `build-candidate` 后构建成功，**不是候选缺陷**。

## 3. 原 WEBSITE_R1 结论复核

- R1-01..R1-04 修复方向与代码成立，未发现回退；修正 `seo-policy.mjs` 后仍满足原 8 条测试。
- 真实本地端点复核（隔离构建 + 隔离空 SQLite + 127.0.0.1，未连生产；见 `http_probe_results.json`）：
  - 默认环境：`/robots.txt` 为 `User-Agent: *` + `Disallow: /`；`/sitemap.xml` 为空 `<urlset>`；`/super`、`/super/login`、`/api/users/login`(403)、`/api/inquiry`(405)、`/preview/articles/1`(500 因隔离库无表) 均带 `X-Robots-Tag: noindex, nofollow`，`/super` 与 `/preview/*` 带 `Cache-Control: private, no-store`。
  - `SEO_INDEXABLE=true` + `NEXT_PUBLIC_SERVER_URL=https://www.jyaigreenhouse.com`：`/robots.txt` 输出 `Allow: /`、`Disallow: /super /api /preview`、`Sitemap: https://www.jyaigreenhouse.com/sitemap.xml`；`/super` 精确路径与子路径均带 noindex 头。
  - `/sitemap.xml` 启用收录时因隔离 SQLite 未建表返回 500（空库无 CMS 文档），生产 CMS 查询仍 NOT RUN；纯函数 `buildSitemapEntries` 的 URL/hreflang/尾斜杠归一化已实测。
- 回归：富文本 XSS、翻译审核、版本恢复配置、客户跟进权限、通知队列落库、备份脚本（独立沙箱重跑：integrity=ok、恢复行正确、.env 0600、stdout 不泄漏密钥）均 PASS；SMTP 未配实际投递 NOT RUN。
- 演示清理仍暂停，未改正式文案、未编公司业绩。

## 4. 限制 / NOT RUN

- 生产部署、生产 HTTP 头/真实浏览器/真机验证、开放收录与搜索收录：NOT RUN（未授权，`production_changes_authorized=false`）。
- 启用收录时真实生产 CMS 数据库 sitemap 查询：NOT RUN（不接生产 DB；隔离空库无 schema）。
- 真实 SMTP 投递、真实 Payload `restoreVersion`/通知定时投递脚本：NOT RUN（SMTP 未配/需隔离初始化 DB）。
- 外部推理 API：NOT RUN（未授权、不充值；翻译保持本地 Qwen）。
- 本地隔离空库下 `/zh` 等页面 500（无表），不能作为生产页面渲染/HTML metadata 实测证据；页面 metadata 规则由函数级测试覆盖。

## 5. 最小部署差异与回退

- 源码差异：5 个文件（`next.config.mjs`、`src/app/robots.ts`、`src/app/(site)/sitemap.ts`、`src/lib/seo-policy.mjs`、`src/lib/seo.ts`），其中仅 `seo-policy.mjs` 相对 WEBSITE_R1 候选有审查修复；其余 4 个文件哈希与 WEBSITE_R1 候选一致。
- 测试文件：`tests/seo-r1.test.ts`（类型修复）、`tests/review-website-r1.test.ts`（新增）。
- 部署补丁 `minimal_deploy.patch` 仅包含 5 个源码文件；补齐快照的 32 个文件不在部署差异内。
- 回退：保留 12-25 11:06 发布软链与备份 `/opt/greenhouse/backups/website-ops-20261225-110643`，按文件还原上述 5 个源码文件（新增 `seo-policy.mjs` 删除即可）后重启；不覆盖数据库/新客户/新内容。

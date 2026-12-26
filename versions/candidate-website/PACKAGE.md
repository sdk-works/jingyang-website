# WEBSITE 独立可审核包（INTEGRATE_R1）

结论：**PASS_OFFLINE**；生产未部署、未开放收录、未改正式文案/账号。

## 最终候选与最小部署差异（vs 12-25 11:06 上线快照）
- 5 个部署源码文件：`next.config.mjs`、`src/app/robots.ts`、`src/app/(site)/sitemap.ts`、`src/lib/seo.ts`、`src/lib/seo-policy.mjs`（新增）
- 测试文件（可选，不必须部署）：`tests/seo-r1.test.ts`、`tests/review-website-r1.test.ts`
- 证据：`deploy_files.json` 哈希已核对；`minimal_deploy.patch` 为 5 文件统一 diff；排除 `.env`/DB/media/config.py/settings.py。

## 修复发现（均 FIXED）
- WEBSITE_R1：SEO_INDEXABLE 缺域名仍放开、robots 缺 /preview 与精确 /api、next.config 缺 /super 与 /api noindex、sitemap 重复查询与 hreflang x-default。
- REVIEW_WEBSITE_R1（deepseek 复审）：REV-WEB-01 非公网源 fail-closed 绕过、REV-WEB-02 尾斜杠双斜杠/非法 base、REV-WEB-03 indexablePolicy 回落 process.env、REV-WEB-04 候选测试 10 处 TS 错误阻断 typecheck/build。

## INTEGRATE 复跑（logs/）
- 快照补齐后全套 34/34 PASS（`website_candidate_34_rerun.log`）；`tsc --noEmit` 0 错误（`website_typecheck_rerun.log`，空日志即 0 输出 exit 0）。
- 引用审查日志副本：Next 16.5.2 隔离 build、本地 HTTP noindex 探针、备份沙箱实跑（`logs/REVIEW_WEBSITE_R1_*`）。

## NOT RUN / 边界
- 生产部署、生产路由、SMTP 真实投递、生产 CMS sitemap 数据库查询、真实浏览器/搜索收录、演示清理（仍暂停，只整理待确认事实）。默认关闭收录；未授权不得开启 `SEO_INDEXABLE=true`。

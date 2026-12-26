# WEBSITE 回退方案（详见 DEPLOY_EXECUTION_CARD.md）

- 生产基线为 12-25 11:06 发布版本；备份路径 `/opt/greenhouse/backups/website-ops-20261225-110643`（不在本夜访问/修改）。
- 回退：将 5 个部署文件（`next.config.mjs`、`src/app/robots.ts`、`src/app/(site)/sitemap.ts`、`src/lib/seo.ts`、`src/lib/seo-policy.mjs`）恢复为基线版本；`seo-policy.mjs` 为新增文件，删除即可；重启官网服务。
- 保持 `SEO_INDEXABLE` 默认关闭（未取得域名管理与站点验证前不得开启）；本包不改数据库、不覆盖新客户/新内容、不改正式文案与账号。

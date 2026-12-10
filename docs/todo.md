# 待办（第一版上线之后）

第一版已于 2026-12-10 在 `https://hng-next.kojisho.com` 上线（roadmap 第 1–8 步完成）。这里记录以后要做、但现在不做的事。
动手前先跟负责人确认；做完从这里删掉，结果写进 `decisions.md` / `roadmap.md`。

## 运维

- [ ] **限流**：负责人 2026-12-10 决定暂不设置。需要时在 Vercel Firewall 对 `/api/*` 设置 60 次/分钟/IP（与旧系统相同），步骤见 `operations.md`。流量或滥用增加时再做。
- [ ] **旧域名 `search.hng-data.org` 切到新站**：旧站还要用一段时间，暂时只用 `hng-next.kojisho.com`。切换时只需改 DNS；冻结的 v2 里写死的 `https://search.hng-data.org/...`（`thumbnail_url`、`link`）届时会自然指向新站，需要用 parity / E2E 再验一遍。切换后考虑把 `SITE_URL` 改成旧域名，或者让新域名 301 到旧域名（二者选一，避免重复内容）。
- [ ] **GA**：现在 Production 用的是 Tag Manager 容器 ID（`GTM-…`）。组件同时支持 `G-…`（gtag.js）和 `GTM-…`（gtm.js + noscript），换 ID 只需改 Vercel 环境变量并重新部署。
- [ ] 迁到 Coolify（流量大时）：`output: "standalone"` + Docker，见 `operations.md`。

## 功能（`roadmap.md`「后续版本」）

- [ ] **数据集下载**：`/data/hng-{version}.json|csv`，附 sha256、CC BY-SA 4.0 许可说明和出处。只含 `books.tsv` 里的书目（不含 `01_khh`）。
- [ ] **Claude 插件 / Skill**：打包 MCP（`https://hng-next.kojisho.com/api/mcp`）和「HNG 字形研究」Skill（类型代码、年代口径、引用格式、与 CHISE 的关系），并登记到 MCP Registry。

## 数据（等负责人判断，见 `open-questions.md`）

- [ ] Q1–Q6：`glyphs` 列含义、「市」的大字典号、ucs 列错误、hok/0263 重复登记、图片与数据行不符（42 本）、非标准字典号的 CHISE 链接。

## 小事

- [ ] 删掉 `public/` 里模板自带、没被引用的 svg。
- [ ] 罕用字字体：目前只回退到读者本机字体（不下发 BabelStone Han）；如果有读者反馈缺字再考虑按需加载。

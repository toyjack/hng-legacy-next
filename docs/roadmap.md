# 路线图

| # | 步骤 | 状态 |
|---|---|---|
| 1 | 脚手架、数据管线、领域核心 | ✅ |
| 2 | 冻结 v1/v2：重新实现 + golden 测试 + 抽样 parity | ✅ 8 个 golden 逐字节一致；抽样 parity 发现的 6 处差异已修正 |
| 3 | R2 图片：上传、域名、`/image` 重定向、1 年缓存 | ✅ |
| 4 | `results.ts` 视图模型 + v3 API + OpenAPI | ✅ |
| — | 全量 QA（2026-12-09） | ✅ 生产构建已验证；数据问题记入 `open-questions.md` |
| 5 | UI 原型：首页、单字页（分组 / 时间轴）、多字对比、文献列表 / 详情 | ✅ 2026-12-09 定稿，存档 `docs/design/ui-prototype.html` |
| 6 | 前端：单字页 → 多字对比 → 文献浏览 → i18n → about / API 文档页 | ✅ 生产构建通过；统计（GA4 / Vercel Analytics）留到第 8 步部署时定 |
| 7 | MCP 服务器（`/api/mcp`，与 GUI 一致性测试）；llms.txt、Markdown 视图、JSON-LD、sitemap | ✅ 全部见出し字 MCP = 视图模型 = v3 = Markdown |
| 8 | Vercel 部署 → parity + E2E + MCP 检查 → 绑定 `hng-next.kojisho.com` | ✅ 2026-12-10 上线：E2E 14/14、parity 0 差异（182 项）、Claude 连接器可用、JSON-LD 通过验证 |
| — | **上线后的待办** | ⏭ 见 [`todo.md`](todo.md) |

## 第 5–8 步要点

**前端路由**
- `/`：介绍 + 检索框。
- `/search/{q}`：必须保留这个旧 URL（v2 的 `link` 字段指向它）。q 为单字时显示单字页（两种视图），多字时显示对比网格。
- `/books`、`/books/{id}`（分页）、`/about`、`/api-docs`。
- 其余路径返回友好的 404 页（旧版是跳回首页）。

**沿用旧 GUI 的要素**
- 书名 tooltip（全名 / 年代 / 标准 / 公私）。
- 「N例」链接到 HNG 卡片，字形图片链接到 CHISE。
- 手机端每个类型一行横向滚动。
- 页脚出处、favicon / logo / robots。（旧站 favicon.ico 是空文件、robots 只禁 `/img/`，所以新站用 HNG 印章 SVG 图标 + `app/robots.ts`。）
- 统计：旧版用的 UA 已停止服务，改用 GA4 或 Vercel Analytics（到时确认）。

**MCP 工具**
- `hng_search_character`、`hng_compare_characters`、`hng_list_books`、`hng_get_book`、`hng_get_book_glyphs`、`hng_get_glyph_image`（加了 `hng_` 前缀，见 `decisions.md`）。
- 输出 `structuredContent`，字段与 v3 相同；文本部分是对应页面的 Markdown 视图。
- 只读，全部标注 `readOnlyHint`。
- 测试断言 MCP 输出 = v3 输出 = 视图模型。

**第 8 步要检查的**
- Vercel 上的限流（Firewall，`/api/*`，60 次/分）和统计（GA4 或 Vercel Analytics）。
- 部署后用 MCP Inspector 连 `https://…/api/mcp`，再在 Claude 里加为自定义连接器试用；用 Rich Results Test 检查 JSON-LD。
- CDN 是否尊重 Markdown 响应的 `Cache-Control: private`（按 Accept 协商时）。

## 后续版本（不在第一版）

已移到 [`todo.md`](todo.md)（Claude 插件 / Skill、限流、旧域名切换等）。

## 2026-12-19 维护

已修订文献浮层、三语统计和未标注语义。⏭ 原配置构建、负责人推送、生产部署及 CDN 抽查已完成。2026-12-20 对生产复跑完整 E2E：24/24 通过。

## 2026-12-20 正毘178

正毘178 新版排序修正已推送 e0268e5，生产 v3 已核。143 项测试、类型检查及 lint 通过。

## 2026-12-21 数据集下载

`/data` 页（ja/zh/en）提供 `hng-2026-12-21` 版：JSON（三表 + 元数据）、books / headwords / glyphs 三个 CSV、README（许可、引用、字段说明）、SHA256SUMS，另有机器可读清单 `/data/index.json`。由 `results.ts` 的 `exportDataset` 生成，与页面 / v3 / MCP 一致。导航、about、llms.txt、sitemap 已加入口。155 项测试、类型检查、lint、构建通过；本地生产构建 E2E 25/25。已推送 7be19a6，生产 E2E 25/25，生产下载文件 `sha256sum -c` 全部通过。

## 2026-12-21 Claude 插件

插件市场与 `hng-glyphs` 插件（MCP + Skill）、Registry 用的 `server.json` 已完成，`claude plugin validate` 通过，一致性测试已加。已推送 3170038；负责人已安装插件，2026-12-21 发布到 MCP Registry（`io.github.toyjack/hng` 1.0.0，status active）。

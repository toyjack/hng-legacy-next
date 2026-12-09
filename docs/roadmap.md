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
| 7 | **MCP 服务器**（`/api/mcp`，与 GUI 一致性测试）；llms.txt、Markdown 视图、JSON-LD、sitemap | ⏭ 下一步 |
| 8 | Vercel 预览 → parity + E2E + MCP 检查 → 绑定 `hng-next.kojisho.com` | |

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
- `search_character`、`compare_characters`、`list_books`、`get_book`、`get_book_glyphs`、`get_glyph_image`。
- 输出 `structuredContent`，字段与 v3 相同，并附简短文本摘要。
- 只读，全部标注 `readOnlyHint`。
- 测试断言 MCP 输出 = v3 输出 = 视图模型。

## 后续版本（不在第一版）

- 补上许可（Q8，等 gitlab.hng-data.org 恢复）。
- 数据集下载：`/data/hng-{version}.json|csv` 附 sha256，前提是许可已确认。
- Claude 插件 / Skill（MCP + 「HNG 字形研究」Skill），登记到 MCP Registry。

# 已确定的决策

项目负责人在规划阶段（2026-12-08）确认的决定。**Agent 不要重新讨论或推翻这些决定**；确实需要改动时，先向负责人提出。

## 产品

- 重写旧版「漢字字体規範史データセット 単字検索」（Laravel + Vue2，仓库同级目录 `../hng-legacy`）。
- UI 重新设计，并加入新功能：多字检索 / 对比、文献浏览页、字形时间轴、多语言界面（ja 默认、zh、en）。
- 前端正式开发之前，先做可交互原型并经负责人确认。

## API

- v1、v2 全部冻结，要求与旧系统逐字节兼容（外部 glyph explorer 在用 v2）。
- 新增公开的 v3 REST API，提供 OpenAPI 文档，开放 CORS。
- 远程 MCP 服务器，**检索结果必须与 GUI 完全一致**：GUI、v3、MCP 都只调用 `results.ts`。
- 第一版提供的 AI 入口：llms.txt、Markdown 视图、JSON-LD / sitemap、OpenAPI。数据集下载和 Claude 插件 / Skill 放到后续版本。

## 数据与内容

- 没有运行时数据库：构建时由 TSV 生成 JSON。
- 出处标注「© 漢字字体規範史データセット保存会」并链接 https://www.hng-data.org/。
- 数据许可：**CC BY-SA 4.0**（2026-12-09 负责人确定）。HNG 的 GitLab 仓库写的是「CC BY-SA 4.0 或 GPL v2+」，本站采用前者。v3 / MCP 的 `meta.license` 为 `CC-BY-SA-4.0`，并带 `license_url`；概要页、页脚、llms.txt、JSON-LD、Markdown 都标明（Q8）。
- `01_khh` 的图片保存在 R2，但新系统任何入口都不得暴露。
- v1 的时间戳固定为 `2026-12-08 00:00:00`。

## 基础设施

- 新域名 `hng-next.kojisho.com`；旧域名 `search.hng-data.org` 本期不切换。
- 图片放在 Cloudflare R2 存储桶 `hng-glyphs`，域名 `hng-img.kojisho.com`；不另设备份桶。
- 先部署到 Vercel，流量大时迁到自建 Coolify。Vercel 用 GitHub 集成（负责人推送、导入；每次推送自动生成预览）。
- 统计用 Google 的标签（`NEXT_PUBLIC_GA_ID`，只在 Production 设置）：`G-…` 输出 gtag.js，`GTM-…` 输出 Tag Manager 标准片段；都写在服务端 HTML 的 `<head>`。目前用的是 GTM 容器。
- **暂不设限流**（2026-12-10）。需要时再加，见 `todo.md`。
- 2026-12-10 上线 `hng-next.kojisho.com`。旧站还要用一段时间，暂不切换 `search.hng-data.org`（见 `todo.md`）。

## 技术栈

| 层 | 选择 |
|---|---|
| 框架 | Next.js 16（App Router、RSC）、React 19、TypeScript strict |
| 样式 | Tailwind CSS v4 + shadcn/ui（Radix），lucide-react 图标；主题色 #AF3648 / #C98184，背景 #EDEBE0 |
| 字体 | Noto Serif JP（next/font），罕用字依次回退到 Noto Serif CJK、BabelStone Han |
| 多语言 | next-intl：ja 不带前缀，`/zh`、`/en` |
| 状态 | 不用状态管理库；检索词、筛选、视图都放在 URL 参数里 |
| 时间轴 | 静态网格 + 筛选（CSS Grid，服务端渲染），不用图表库 |
| 图片 | 原生 `<img loading="lazy">`，不用 next/image |
| 工具链 | **Bun**（包管理、脚本、`bun test`）；E2E 用 Playwright |
| 不使用 | Prisma、NextAuth、Zustand、React Query |

## 界面（第 5 步原型，2026-12-09 定稿）

原型存档：`docs/design/ui-prototype.html`（数据内嵌，字形图片未附带）。正式页面以它为准。

- 风格：学术数据库，和纸底 #EDEBE0、墨色正文、印章红 #AF3648；汉字和标题用 Noto Serif JP。
- 首页：居中题签（数据集名 / 英文名或中文名 / 「単字検索」），下面是检索框、例字、说明段落、居中的规模数字、六类资料入口、「出典と引用」和「プログラム・AI からの利用」两块。**首页不显示字形图片**（节省流量），也没有 logo 图。
- 资料类型标签：浅色底 + 深色字 + 色点（白字彩底对比度不够）。
- 单字页：只有「種類別 / 年代順」视图切换（`?view=date`），**没有类别筛选和年代筛选**。六类固定顺序显示，空类显示「—」。
- 对比页：**没有筛选**，行是含任一字的文献（按年代），列是各字。
- 文献一览：默认全部、类别都不勾选；可多选、可全部取消（`?type=CM,JM`，「すべて」= 不筛选）。
- 书目详情用浮层显示（portal，不会被横向滚动的行裁掉），鼠标悬停 / 键盘聚焦 / 触屏点按都能打开。
- 手机端：导航收进菜单按钮，检索框保留；首页页头不重复显示检索框。
- Q7：命中多个见出し字时，字形右上角标出所属见出し字（见 `open-questions.md` 已解决）。
- 组件直接用 `radix-ui`（目前只用 Popover），样式用 Tailwind；没有引入 shadcn 的代码生成器，需要更多组件时再按 shadcn 的写法加。

## AI 入口（第 7 步，2026-12-09）

- MCP：`/api/mcp`，Streamable HTTP、无状态、无认证、只读；用官方 TypeScript SDK **v2**（`@modelcontextprotocol/server`，`createMcpHandler`，`responseMode: "json"`），同时服务 2026-07 新协议和 2025 年的旧协议客户端。开放 CORS。
- 工具名带 `hng_` 前缀（避免和其他服务器的工具重名）：`hng_search_character`、`hng_compare_characters`、`hng_list_books`、`hng_get_book`、`hng_get_book_glyphs`、`hng_get_glyph_image`。roadmap 原写的无前缀名称作废。
- 工具结果：`structuredContent` = v3 响应的 `data`（同一 JSON）；文本部分 = 对应页面的 Markdown 视图（同一渲染函数），不另附 JSON 文本。错误用 `isError` + `[CODE] message`。`hng_search_character` 的 `view` 参数只影响文本的分组方式（同 GUI 的 `?view=date`）。
- `hng_get_glyph_image` 只接受数据集里存在的（book_id, glyph_num），从 R2 取图后以 image content 返回。
- Markdown 视图：`/search/{q}.md`、`/books.md`、`/books/{id}.md?page=N`（也接受 `/zh`、`/en` 前缀），或页面 URL + `Accept: text/markdown`（且不含 text/html）。标签用英文，数据值原样。由 proxy 改写到内部的 `/md/*` Route Handler。按 Accept 协商得到的 Markdown 用 `Cache-Control: private`，以免 CDN 把它当成页面缓存；`.md` 地址可以被 CDN 缓存。
- llms.txt / llms-full.txt：英文；full 版附字段说明和全部书目。
- JSON-LD：首页 `Dataset`，单字页 `DefinedTerm`，文献页 `Manuscript` / `Book` / `CreativeWork`；`Dataset` 的 `license` 为 CC BY-SA 4.0 的 URL。
- sitemap：首页、`/books`、`/about`、`/api-docs`、63 本文献、全部见出し字（去重后约 4,500 个），每条带 ja/zh/en/x-default 备用语言链接；`lastModified` 用数据生成时间。异体字不单独列出。

## 检索语义

- GUI / v3 / MCP 使用 standard 模式：查询是一个码位，匹配见出し字本身或其异体字。
- 检索词先做 NFC 规范化并去掉异体字选择符。
- 书的顺序：`date_order` 按整数，再按 fcode；同一本书内按字形表的行顺序。

## 协作方式

- 负责人自己提交和推送代码；agent 只在被要求时提交，并且不推送。
- parity 比对用抽样，不跑全量。

## 2026-12-19 跨项目 QA

- 单字页及对比页共用文献浮层。触屏首次点按展开，再点简称或外部关闭。键盘 Tab 只聚焦，Enter / 空格展开并聚焦详情链接，Esc 返回简称。链接保持语言。
- 不给原表空栏作否定分类。Markdown、MCP 用 not marked，OpenAPI 和工具说明明确 standard=false 的范围。结构化字段类型不变。
- 首页保留三栏，见出し字下方以小字列项目数。见出し字去重，项目数按 main.tsv 行数。多见出し字检索口径见 open-questions.md Q7。

## 2026-12-20 正毘178

正毘178（sab）原表 8C初／801 在新版共享查询中按 800 排序，与正毘170 同组，按 fcode 排序。仅作用于该原始组合，不将排序值视为断代。冻结接口保留原值。

## 2026-12-21 数据集下载

- 下载文件由 `bun run data`（`scripts/build-download.ts`）生成到 `public/data/`（不入库），作为静态文件由 CDN 提供；数据来自 `results.ts` 的 `exportDataset`，与页面 / v3 / MCP 同口径（含正毘178 排序键、standard=false 即未标注）。
- 版本号为日期（`src/lib/download/release.ts` 的 `DATASET_VERSION`），文件名带版本；线上只保留当前版本。测试核对导出内容的 sha256（`DATASET_CONTENT_SHA256`），数据变了而版本号没改就会失败。
- 格式：一个 JSON（meta + books + headwords + glyphs 三张扁平表）和三张表各一个 CSV（UTF-8 无 BOM、逗号分隔、CRLF、RFC 4180）。不含图片，用 `image_url` 指向 R2。输出确定：同样的数据逐字节相同。
- 校验文件命名为 `-SHA256SUMS.txt`（无扩展名会被 proxy 当成页面路由）；`/data/*.json|csv|txt` 加 CORS `*` 和 `max-age=3600`。

## 2026-12-21 Claude 插件与 MCP Registry

- 插件放在本仓库（公开）：市场 `hng`，插件 `hng-glyphs`（远程 MCP + Skill `hng-glyph-research`）。仓库没有代码许可证文件，plugin.json 不写 license。
- MCP Registry 用 GitHub 命名空间 `io.github.toyjack/hng`（负责人选择），由负责人登录发布。
- Skill 要点：先看图再描述字形；date_order 只是排序键；standard=false 即未标注；`glyphs` 列不解释；「HNG 中没有」只表示 63 种资料未收；全量分析用数据集下载。

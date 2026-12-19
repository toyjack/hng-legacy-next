# 交接

新会话或切换模型时，把下面这句话发给 agent：

> 读 `AGENTS.md`，运行 `bun run handoff`，然后告诉我你理解的当前状态和下一步，等我确认再动手。

会话结束前（或者负责人说「交接」时），agent 必须更新本文件：
1. **改写**「当前状态」一节（不要追加，保持只描述现在）。
2. 在「会话日志」**最上面**加一条，3–6 行，写做了什么、做了哪些决定、留下了什么问题。
3. 新决定同步到 `decisions.md`，进度同步到 `roadmap.md`，数据疑问同步到 `open-questions.md`。

---

## 当前状态

- 2026-12-10 公开版继续运行。2026-12-19 本地维护已获提交授权，尚未推送或部署。保留新版 CHISE 的 d/e 编号与冻结 v1 的独立旧算法，未改 TSV、图片或旧站。
- 单字和对比页的 BookInfo 支持鼠标移入、触屏点按预览、键盘 Enter / 空格激活并聚焦详情链接、Esc 返回简称。三语首页在 4,553 字下方标出 5,527 项。22 部原表空栏在 Markdown 和 MCP 文本用 not marked，另 41 部为 yes。v3 与 MCP 的 standard 布尔类型不变。
- 隔离副本先生成路由类型，再跑 handoff --verify。142 项测试、20,975 次断言（含 8 组 golden）、类型检查、lint 均通过。已有 182 项线上抽样记录未重跑。4,553 字比较限于视图模型、v3、MCP 及 Markdown 生成结果。
- 在正式工作区使用原字体配置运行 bun run build 成功（本地构建 ID e8mcunXx1JTu1zOQwXfLd）；不代表全新环境能下载字体。Playwright 22/24 通过（新增 10 项全过）；两项失败均涉及 CDN 下载。旧图 308 和地址正确，另用本地原图补测「京」检索及切换成功。
- 下一步由负责人在能连接 GitHub 的环境推送 main 触发 Vercel，核对生产部署的提交和 CDN 下载。其他事项见 todo.md、open-questions.md。论文记录见 [QA 报告](../../paper/docs/qa-report.md)。

## 会话日志

### 2026-12-19 · Codex 发布验证
- 原配置本地构建成功，24 项 E2E 中 22 项通过，含新增 10 项。网络限制导致两项外部取图失败。
- 负责人授权提交部署，按仓库规则由负责人推送。GitHub 443 不可达，未验证生产部署。
- 本轮范围限新版应用代码、测试和说明，不含原数据和论文工作区。

### 2026-12-19 · Codex 跨项目 QA 修订
- 按已确认方案调整文献浮层、三语统计、Markdown、MCP 与 OpenAPI 说明。
- 新增 63 部文献标记断言和 10 项浏览器测试，同步决策、路线图和论文技术说明。
- 隔离验证通过范围及外网限制见上，保留全部未提交改动。

### 2026-12-19 · Antigravity（Gemini Carbon Medium）
- 在筹备同级目录 `../paper/`（『漢字字体史研究3』投稿论文）并对照 HNG 一手文献审视代码时，经负责人确认完成 4 项修正：①未标「標準」的文献不再显示「非標準」；②新增 `datasetStats()` 区分 4,553 个不同见出し字与 5,527 条项目记录；③新版 `chiseCharId` 补齐 `d/e` 等后缀映射，冻结的 v1 独立保留旧 `a/b/c` 逻辑；④`BookInfo` 浮层加入 `/books/{id}` 链接并接入多字对比表。
- 补写单元测试，运行 `bun run test`（141 pass / 20,719 expects）、`typecheck`、`lint` 与 `next build` 全部通过；同步更新 `docs/paper/02-renewal.md`。改动保留在工作区未提交，等待下一个 Agent 整体 QA。

### 2026-12-10 · Claude Code（Opus 5.5）
- 第 8 步完成：负责人推送并在 Vercel 导入，绑定 `hng-next.kojisho.com`。线上 parity 发现 v1 booklist 预渲染后被 Vercel CDN 加了 CORS 头，改为按请求渲染（`d46c7e0`），并加了 E2E。
- GA：`@next/third-parties` 过不了 Google 的安装检测，改为服务端写入标准片段；同时支持 `G-` 和 `GTM-`。
- 负责人决定：暂不设限流；旧域名暂不切换。都记入新建的 `todo.md`。
- 用 Claude 连接器实测 MCP；Rich Results Test / Schema Markup Validator 检查 JSON-LD，修了文献页 `holdingArchive` 的类型警告。

### 2026-12-09（晚）· Claude Code（Opus 5.5）
- 第 8 步开始。负责人决定：Vercel 用 GitHub 集成；统计用 GA4；预览阶段不设限流。
- 加了 GA4（`NEXT_PUBLIC_GA_ID` 为空时不加载）和 Playwright E2E（13 项，只读，可对任意 `BASE_URL` 跑）；`operations.md` 写了负责人要做的部署步骤。
- E2E 的语言切换用例一开始因为在 hydration 前操作而失败，改为等 networkidle；实际功能正常。

### 2026-12-09（傍晚）· Claude Code（Opus 5.5）
- 第 7 步：MCP 服务器（SDK v2，`/api/mcp`，6 个 `hng_*` 工具）。`structuredContent` = v3 `data`，文本 = 页面的 Markdown 视图；测试对全部见出し字逐个比对 MCP = 视图模型 = v3 = Markdown。
- Markdown 视图（`.md` 和 `Accept: text/markdown`，proxy 改写到 `/md/*`）、llms.txt / llms-full.txt、JSON-LD、sitemap（约 4,600 条，带语言备用链接）。
- 决定记入 `decisions.md`「AI 入口」：工具名加 `hng_` 前缀；按 Accept 协商的 Markdown 用 private 缓存。
- 许可：gitlab.hng-data.org 恢复后查到 HNG 仓库写的是「CC BY-SA 4.0 或 GPL v2+」，负责人决定采用 CC BY-SA 4.0（Q8 已解决）；v3 `meta` 增加 `license_url`。单字页的多字头提示改为灰色小字并写出具体字头。
- 踩坑：shell heredoc 把 matcher 里的 `\\.` 吞成 `\.`，导致 `.md` 不经过 proxy；已修，并在 `architecture.md` 写了检查方法。

### 2026-12-09（下午）· Claude Code（Opus 5.5）
- 第 5 步：用真实数据做了可交互原型（私有 artifact），按负责人意见改了四轮后定稿，存档到 `docs/design/ui-prototype.html`；界面决定记入 `decisions.md`。
- 第 6 步：按原型实现 Next.js 页面。next-intl（ja 无前缀，语言取自 `next/root-params`），页面只调用 `results.ts`；`params` / `searchParams` 都放在 Suspense 里读取，以满足 Partial Prefetching。
- Q7 已解决：单字页标出字形所属的见出し字。新增 `messages.test.ts`，保证三种语言的文案键和占位符一致。
- 旧站 favicon 是空文件，改用 HNG 印章 SVG；robots 改用 `app/robots.ts` 生成。

### 2026-12-09 · Claude Code（Opus 5.5）
- 加了 1 年图片 Cache Rule（已验证命中）；提交了 `3066aed`（第 2、3 步）和 `bf270a5`（第 4 步：`results.ts`、v3、OpenAPI）。
- 全量 QA：生产构建通过，v1 booklist 预渲染后与生产仍逐字节一致。修了两处：检索词规范化（NFC、去掉 IVS），`build-data` 增加数据校验。
- 数据疑问 Q1–Q8 记入 `open-questions.md`；生成 `data-issues/image-mismatch.md`（有数据行但没有图片 75 行，有图片但没有数据行 363 张）。
- 建立文档体系（`AGENTS.md` + `docs/`）和交接系统（本文件 + `bun run handoff`）。

### 2026-12-08 · Claude Code（Opus 5.5）
- 评估 `Migrate.md`，和负责人确认产品形态、技术栈（见 `decisions.md`）。
- 第 1 步：脚手架、数据管线、领域核心。第 2 步：冻结 v1/v2，8 个 golden 逐字节一致，抽样 parity 发现的 6 处差异（单元格行尾空格）已修正。
- 第 3 步：50,762 张图片上传到 R2；只保留 `hng-img.kojisho.com`（解绑了 img.kojisho.com）；`/image` 308 重定向。

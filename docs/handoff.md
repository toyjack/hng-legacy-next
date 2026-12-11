# 交接

新会话或切换模型时，把下面这句话发给 agent：

> 读 `AGENTS.md`，运行 `bun run handoff`，然后告诉我你理解的当前状态和下一步，等我确认再动手。

会话结束前（或者负责人说「交接」时），agent 必须更新本文件：
1. **改写**「当前状态」一节（不要追加，保持只描述现在）。
2. 在「会话日志」**最上面**加一条，3–6 行，写做了什么、做了哪些决定、留下了什么问题。
3. 新决定同步到 `decisions.md`，进度同步到 `roadmap.md`，数据疑问同步到 `open-questions.md`。

---

## 当前状态

- **阶段**：roadmap 第 1–8 步全部完成，第一版 2026-12-10 在 `https://hng-next.kojisho.com` 上线（Vercel，GitHub 集成：推送 `main` 即部署生产）。
- **最近一次提交**：第 8 步收尾（GTM 标准片段、JSON-LD `ArchiveComponent`、`todo.md`、文档）已提交并推送，工作区干净。
- **进行中**：无。
- **下一步**：负责人从 [`todo.md`](todo.md) 里选。候选：数据集下载、Claude 插件 / Skill、数据问题 Q1–Q6。限流和旧域名切换暂不做。
- **上线后验证**：线上 E2E 14/14（`BASE_URL=https://hng-next.kojisho.com bun run e2e`）、parity 182 项 0 差异、Claude 自定义连接器可用、首页 Dataset 通过 Rich Results Test、单字页 DefinedTerm 通过 Schema Markup Validator、文献页 Manuscript / ArchiveComponent 也通过（无错误、无警告）。
- **没做 / 留着的**：全部记在 `todo.md`。
- **等负责人处理**：`open-questions.md` Q1–Q6。
- **环境备忘**：
  - dev server：`bun run dev`（端口 3000）。Claude Code 的预览配置在上一级目录 `../.claude/launch.json`（名称 `next-dev`）。
  - 本地试 MCP：`http://localhost:3000/api/mcp`（可用 `@modelcontextprotocol/client` 写个小脚本，或 MCP Inspector）。
  - 旧项目源码在 `../hng-legacy`；图片原件在 `../hng-legacy/storage/app/images`。
  - `cf` CLI 已在本机认证。外部写操作要先问负责人。

## 会话日志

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

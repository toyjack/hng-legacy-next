# 交接

新会话或切换模型时，把下面这句话发给 agent：

> 读 `AGENTS.md`，运行 `bun run handoff`，然后告诉我你理解的当前状态和下一步，等我确认再动手。

会话结束前（或者负责人说「交接」时），agent 必须更新本文件：
1. **改写**「当前状态」一节（不要追加，保持只描述现在）。
2. 在「会话日志」**最上面**加一条，3–6 行，写做了什么、做了哪些决定、留下了什么问题。
3. 新决定同步到 `decisions.md`，进度同步到 `roadmap.md`，数据疑问同步到 `open-questions.md`。

---

## 当前状态

- origin/main 为 e7b5b6e。数据集下载已上线（`/data`，版本 2026-12-21，生产 E2E 25/25）。
- 本地未提交：Claude 插件市场（`.claude-plugin/marketplace.json`、`plugin/`：MCP + Skill `hng-glyph-research`）、MCP Registry 用 `server.json`（`io.github.toyjack/hng`）、一致性测试 `src/lib/mcp/plugin.test.ts`、README 安装说明、operations / decisions / todo / roadmap。159 项测试、类型检查、lint、`claude plugin validate` 通过。
- 下一步：负责人确认后提交推送；推送后试装插件（`/plugin marketplace add toyjack/hng-legacy-next`，`/plugin install hng-glyphs@hng`）；负责人自己执行 Registry 发布（operations.md「Claude 插件与 MCP Registry」）。
- 数据变化会让 `src/lib/download/files.test.ts` 的指纹测试失败：届时更新 `DATASET_VERSION` 和 `DATASET_CONTENT_SHA256`。

## 会话日志

### 2026-12-21 · Claude Code（Opus 5.5）数据集下载
- 提交推送 0fef171（12-20 的正毘178 文档）；无已合并分支可删。
- 新增数据集下载：`exportDataset` → JSON + 3 CSV + README + SHA256SUMS + index.json，`/data` 三语页面。决定见 decisions.md 2026-12-21。
- 155 测试 / typecheck / lint / build 通过。推送 7be19a6 后生产 E2E 25/25，生产文件校验通过。
- 之后做了 Claude 插件 + `server.json`（未提交），Registry 发布留给负责人。

### 2026-12-20 交接快照
- 已同步排序口径、验证范围和论文截图注意事项。
- 未再次提交、推送或部署。

### 正毘178 排序
- 新版共享查询结果中 sab 与 saa 同取 800，按 fcode 排序。143 项测试、类型与 lint 通过。
- 线上 /api/v3/books/sab 已核。800 是排序键，年代仍标 8C初。

### 2026-12-19 · Codex 上线确认
- main 与 origin/main 对齐 e44bc9c，GitHub 显示 Vercel 部署成功。
- 浏览器抽查首页、文献标记、浮层跳转与图片均正常。
- 保留本地 22/24 原始测试结果，生产抽查单独记录。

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

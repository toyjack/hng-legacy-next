# 交接

新会话或切换模型时，把下面这句话发给 agent：

> 读 `AGENTS.md`，运行 `bun run handoff`，然后告诉我你理解的当前状态和下一步，等我确认再动手。

会话结束前（或者负责人说「交接」时），agent 必须更新本文件：
1. **改写**「当前状态」一节（不要追加，保持只描述现在）。
2. 在「会话日志」**最上面**加一条，3–6 行，写做了什么、做了哪些决定、留下了什么问题。
3. 新决定同步到 `decisions.md`，进度同步到 `roadmap.md`，数据疑问同步到 `open-questions.md`。

---

## 当前状态

- **阶段**：roadmap 第 1–7 步已完成；第 8 步（Vercel 部署）进行中。
- **最近一次提交**：第 8 步准备（GA4 标准 gtag 片段、Playwright E2E、部署文档）已提交并推送到 `origin/main`（负责人要求推送）。
- **进行中**：等负责人（1）推送到 GitHub 并在 Vercel 导入项目；（2）设置环境变量和 Deployment Protection；（3）提供 GA4 衡量 ID（只放 Production）。都写在 `operations.md`「部署」。E2E 在本地 dev server 上 13/13 通过（连跑两次）。
- **下一步**：拿到预览地址后，对它跑 `BASE_URL=… bun run e2e`、`bun run parity -- --next …`、MCP Inspector；通过后负责人绑定 `hng-next.kojisho.com`（Cloudflare CNAME，DNS only）。限流在绑定前再定。
- **没做 / 留着的**：罕用字只在 CSS 里回退到读者本机字体；`public/` 里还留着模板自带的 svg（没被引用）。
- **等负责人处理**：`open-questions.md` Q1–Q6，都不阻塞第 8 步。Q8 已解决：许可为 CC BY-SA 4.0。
- **环境备忘**：
  - dev server：`bun run dev`（端口 3000）。Claude Code 的预览配置在上一级目录 `../.claude/launch.json`（名称 `next-dev`）。
  - 本地试 MCP：`http://localhost:3000/api/mcp`（可用 `@modelcontextprotocol/client` 写个小脚本，或 MCP Inspector）。
  - 旧项目源码在 `../hng-legacy`；图片原件在 `../hng-legacy/storage/app/images`。
  - `cf` CLI 已在本机认证。外部写操作要先问负责人。

## 会话日志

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

# 交接

新会话或切换模型时，把下面这句话发给 agent：

> 读 `AGENTS.md`，运行 `bun run handoff`，然后告诉我你理解的当前状态和下一步，等我确认再动手。

会话结束前（或者负责人说「交接」时），agent 必须更新本文件：
1. **改写**「当前状态」一节（不要追加，保持只描述现在）。
2. 在「会话日志」**最上面**加一条，3–6 行，写做了什么、做了哪些决定、留下了什么问题。
3. 新决定同步到 `decisions.md`，进度同步到 `roadmap.md`，数据疑问同步到 `open-questions.md`。

---

## 当前状态

- **阶段**：roadmap 第 1–6 步已完成（第 5 步原型 2026-12-09 定稿，第 6 步前端已实现）；下一步是第 7 步。
- **最近一次提交**：`a6c647f`。**第 5、6 步的改动全部未提交**：
  - 新增：`src/app/[locale]/`、`src/components/`、`src/i18n/`、`src/messages/`、`src/proxy.ts`、`src/app/icon.svg`、`src/app/robots.ts`、`docs/design/ui-prototype.html`；
  - 删除：`src/app/layout.tsx`、`page.tsx`、`favicon.ico`（模板自带）；
  - 修改：`next.config.ts`（next-intl 插件）、`globals.css`、`package.json` / `bun.lock`（next-intl、radix-ui、lucide-react、clsx、tailwind-merge）和文档。
  - 本地另有 4 个提交未推送（推送由负责人自己做）。
- **进行中**：无。第 6 步已验证：`test`（96 个）、`typecheck`、`lint`、`build` 全部通过；在 dev server 上看过首页、单字页（两种视图、Q7 标注）、对比页、文献一览（筛选）、文献详情（分页）、404，以及 zh/en 和手机宽度。v1/v2/v3 和 `/image` 不经过 proxy，状态码和 CORS 头没有变。
- **下一步**：第 7 步，MCP 服务器（`/api/mcp`）和一致性测试；然后是 llms.txt、Markdown 视图（`/search/京.md`）、JSON-LD、sitemap（同时在 `robots.ts` 里加 sitemap）。注意 proxy 的 matcher 会排除带扩展名的路径，`.md` 路由要写在 `[locale]` 之外，或者调整 matcher。
- **没做 / 留着的**：统计（GA4 或 Vercel Analytics）等第 8 步部署时再定；罕用字只在 CSS 里回退到读者本机字体，站点不下发 BabelStone Han；`public/` 里还留着模板自带的 svg（没被引用）。
- **等负责人处理**：`open-questions.md` Q1–Q6、Q8（Q7 已按原型定稿解决），都不阻塞第 7 步。
- **环境备忘**：
  - dev server：`bun run dev`（端口 3000）。Claude Code 的预览配置在上一级目录 `../.claude/launch.json`（名称 `next-dev`）。
  - 旧项目源码在 `../hng-legacy`；图片原件在 `../hng-legacy/storage/app/images`。
  - `cf` CLI 已在本机认证。外部写操作要先问负责人。

## 会话日志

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

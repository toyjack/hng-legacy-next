<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# HNG 単字検索（hng-legacy-next）

把旧版「漢字字体規範史データセット 単字検索」（Laravel + Vue2，同级目录 `../hng-legacy`）重写为 Next.js 应用。
数据：63 本中日韩写本 / 版本中的汉字字形（5,527 个见出し字、48,719 个字形，约 5 万张图片）。
新站将部署在 `https://hng-next.kojisho.com`，旧站 `search.hng-data.org` 继续运行。

本文件是**所有 coding agent 共用的规则**（Codex、Cursor、Antigravity、Claude Code 等）。详细文档见 [`docs/README.md`](docs/README.md)。

## 开始工作前（每个新会话、每次切换模型）

1. 运行 `bun run handoff`：输出当前状态、下一步、待决问题、git 状态（加 `--verify` 会同时跑测试）。
2. 读 [`docs/decisions.md`](docs/decisions.md)：已确定的决定，不要重新讨论。
3. 改代码前读 [`docs/architecture.md`](docs/architecture.md)。写 Next.js 相关代码前，先查 `node_modules/next/dist/docs/`（见上面的托管块）。
4. 先向负责人复述你理解的状态和下一步，确认后再动手。

## 命令（只用 Bun，不要用 npm / pnpm / yarn / npx）

| 命令 | 作用 |
|---|---|
| `bun install` | 安装依赖 |
| `bun run data` | TSV → `src/generated/hng-data.json`（dev / build / test 会自动先运行它） |
| `bun run dev` | 开发服务器 http://localhost:3000 |
| `bun run build` | 生产构建 |
| `bun run test` | 生成数据 + 全部单元 / 契约测试（`bun test`） |
| `bun run typecheck` / `bun run lint` | tsc / eslint |
| `bun run parity -- --next http://localhost:3000` | 抽样比对新旧 v1/v2（会请求旧生产环境，耗时约 3–4 分钟，非必要不跑） |
| `bun run e2e` | Playwright E2E（只读），默认对 `http://localhost:3000`；对部署跑：`BASE_URL=https://… bun run e2e`。首次需 `bunx playwright install chromium` |
| `bun run handoff [--verify]` | 交接简报：当前状态 / 下一步 / 待决问题 / git |
| `bun run image-report -- --images <dir>` | 重新生成 `docs/data-issues/image-mismatch.md` |

**完成标准**：`bun run test`、`bun run typecheck`、`bun run lint` 全部通过；改了路由或配置时，`bun run build` 也要通过。

## 不可违反的规则

1. **v1/v2 已冻结**（`src/lib/legacy/`、`src/app/api/v1`、`src/app/api/v2`、`/image`）。它们要与旧生产逐字节一致，代码里的怪异行为都是有意照搬的，不要「修复」。golden 测试失败就说明改坏了。新需求一律做在 v3。详见 [`docs/legacy-api.md`](docs/legacy-api.md)。
2. **一处计算，到处一致**：GUI、v3、MCP、Markdown 视图只能调用 `src/lib/hng/results.ts`，不能另写查询或排序逻辑。新功能先在 `results.ts` 实现并测试，再接到各个出口。
3. **两种匹配模式不要混用**：`legacy` 只给 v1/v2；其余一律用 `standard`。
4. **v3 的形状改了，OpenAPI 必须同步**（`src/lib/v3/openapi.ts`）；测试会对照 schema 校验每个响应。
5. **`01_khh` 不得出现**在任何页面、API、MCP、sitemap 中（许可问题）。只暴露 `books.tsv` 里的书目 id。
6. **不要自行修改数据**：`data/tsv/` 和 R2 图片中的问题记在 [`docs/open-questions.md`](docs/open-questions.md)，等负责人判断。发现新的数据问题，追加到那里并附数据样本。
7. **密钥**：只放在 `.env`（已加入 .gitignore）或部署平台；不要提交、打印，也不要写进日志或文档。参考 `.env.example`。
8. **外部写操作要先问**：Cloudflare 配置（`cf` CLI）、R2 上传和删除、部署、DNS，都要先得到负责人同意。
9. **Git**：负责人自己提交和推送。agent 只在被明确要求时提交，不推送，不改写历史。
10. **出处与许可**：数据出处为「© 漢字字体規範史データセット保存会」，许可为 **CC BY-SA 4.0**。两者都只在 `src/lib/site.ts` 定义（`ATTRIBUTION`、`LICENSE`、`LICENSE_URL`），其他地方引用常量，不要写死。

## 代码约定

- TypeScript strict；`src/lib/hng/` 是纯函数、不依赖 Next.js，测试与源码放在一起（`*.test.ts`，使用 `bun:test`）。
- Route Handler 只做一行转发；逻辑放在 `src/lib/**`，处理函数签名为 `(data: HngData, request: Request) => Response`，方便直接测试。
- 字段名：v3 一律 snake_case；原始行类型保留旧拼写（`occerrences`），只在 legacy 输出中使用。
- 绝对 URL 一律由 `src/lib/site.ts`（`SITE_URL`、`guiUrl`）和 `src/lib/hng/images.ts`（`glyphImageUrl`）生成，不要硬编码域名（冻结的 v2 除外）。
- 修 bug 时先写一个能复现问题的测试。
- 文档用中文，代码注释用英文。

## 交接（会话结束、切换模型前，或负责人说「交接」时）

唯一的交接载体是 [`docs/handoff.md`](docs/handoff.md)，不要把交接信息写在别处：

1. **改写**「当前状态」一节：阶段、未提交的改动、进行中的工作（做到哪一步、哪里卡住了）、下一步、需要的环境信息。
2. 在「会话日志」**最上面**加一条：日期 · 工具（模型），3–6 行。
3. 同步：新决定 → `decisions.md`；进度 → `roadmap.md`（下一步标 ⏭）；数据疑问 → `open-questions.md`。
4. 运行 `bun run handoff` 看一遍输出，确认下一个 agent 只靠它就能接上。

不要依赖聊天记录或某个工具私有的记忆：下一个接手的可能是另一个模型或另一种工具。

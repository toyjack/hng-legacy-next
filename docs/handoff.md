# 交接

新会话或切换模型时，把下面这句话发给 agent：

> 读 `AGENTS.md`，运行 `bun run handoff`，然后告诉我你理解的当前状态和下一步，等我确认再动手。

会话结束前（或者负责人说「交接」时），agent 必须更新本文件：
1. **改写**「当前状态」一节（不要追加，保持只描述现在）。
2. 在「会话日志」**最上面**加一条，3–6 行，写做了什么、做了哪些决定、留下了什么问题。
3. 新决定同步到 `decisions.md`，进度同步到 `roadmap.md`，数据疑问同步到 `open-questions.md`。

---

## 当前状态

- **阶段**：roadmap 第 1–4 步和全量 QA 已完成；下一步是第 5 步 UI 原型（还没开始）。
- **最近一次提交**：`135d197`（文档、交接系统、QA 修复）。工作区干净；本地有 3 个提交未推送（推送由负责人自己做）。
- **进行中**：无。
- **下一步**：第 5 步，用真实数据（京、東、kyu）做可交互原型：首页、单字页（六类分组 / 时间轴）、多字对比、文献列表 / 详情。原型数据直接取自 `results.ts`（或 `/api/v3`），做好后交给负责人确认，确认前不开始第 6 步。顺带在单字页上试一下 Q7 的标注方式（按所属见出し字标出字形）。
- **等负责人处理**：`open-questions.md` Q1–Q8，都不阻塞第 5 步。
- **环境备忘**：
  - dev server：`bun run dev`（端口 3000）。Claude Code 的预览配置在上一级目录 `../.claude/launch.json`（名称 `next-dev`）。
  - 旧项目源码在 `../hng-legacy`；图片原件在 `../hng-legacy/storage/app/images`。
  - `cf` CLI 已在本机认证。外部写操作要先问负责人。

## 会话日志

### 2026-12-09 · Claude Code（Opus 5.5）
- 加了 1 年图片 Cache Rule（已验证命中）；提交了 `3066aed`（第 2、3 步）和 `bf270a5`（第 4 步：`results.ts`、v3、OpenAPI）。
- 全量 QA：生产构建通过，v1 booklist 预渲染后与生产仍逐字节一致。修了两处：检索词规范化（NFC、去掉 IVS），`build-data` 增加数据校验。
- 数据疑问 Q1–Q8 记入 `open-questions.md`；生成 `data-issues/image-mismatch.md`（有数据行但没有图片 75 行，有图片但没有数据行 363 张）。
- 建立文档体系（`AGENTS.md` + `docs/`）和交接系统（本文件 + `bun run handoff`）。

### 2026-12-08 · Claude Code（Opus 5.5）
- 评估 `Migrate.md`，和负责人确认产品形态、技术栈（见 `decisions.md`）。
- 第 1 步：脚手架、数据管线、领域核心。第 2 步：冻结 v1/v2，8 个 golden 逐字节一致，抽样 parity 发现的 6 处差异（单元格行尾空格）已修正。
- 第 3 步：50,762 张图片上传到 R2；只保留 `hng-img.kojisho.com`（解绑了 img.kojisho.com）；`/image` 308 重定向。

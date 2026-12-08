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
- 出处只标注「© 漢字字体規範史データセット保存会」并链接 https://www.hng-data.org/，`license` 暂时为 null（Q8）。
- `01_khh` 的图片保存在 R2，但新系统任何入口都不得暴露。
- v1 的时间戳固定为 `2026-12-08 00:00:00`。

## 基础设施

- 新域名 `hng-next.kojisho.com`；旧域名 `search.hng-data.org` 本期不切换。
- 图片放在 Cloudflare R2 存储桶 `hng-glyphs`，域名 `hng-img.kojisho.com`；不另设备份桶。
- 先部署到 Vercel，流量大时迁到自建 Coolify。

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

## 检索语义

- GUI / v3 / MCP 使用 standard 模式：查询是一个码位，匹配见出し字本身或其异体字。
- 检索词先做 NFC 规范化并去掉异体字选择符。
- 书的顺序：`date_order` 按整数，再按 fcode；同一本书内按字形表的行顺序。

## 协作方式

- 负责人自己提交和推送代码；agent 只在被要求时提交，并且不推送。
- parity 比对用抽样，不跑全量。

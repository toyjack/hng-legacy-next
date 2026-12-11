# 论文参考资料

供撰写论文时参考（例如交给论文撰写 agent 读取）。内容以源码、Git 历史和对生产环境的实测为依据。

| 文件 | 内容 |
|---|---|
| [01-legacy-system.md](01-legacy-system.md) | 原版「HNG 単字検索」（Laravel + Vue 2，`search.hng-data.org`）的概要与详细设计：收录规模、沿革、数据库与导入、检索逻辑、API、图像提供、前端、已知问题 |
| [02-renewal.md](02-renewal.md) | 2026-12 改版（Next.js，`hng-next.kojisho.com`）：目标、新旧对照、架构、数据管线、匹配模式、视图模型、冻结 API 的兼容方法、v3、图片迁移、界面、面向 AI 的入口（MCP 等）、许可、质量保证、部署、数据问题、今后的工作 |

更细的技术说明在上一级 `docs/` 中（`architecture.md`、`legacy-api.md`、`api-v3.md`、`data.md`、`decisions.md`、`open-questions.md`）。数字以 2026-12-10 为准；数据或代码更新后请同步修改。

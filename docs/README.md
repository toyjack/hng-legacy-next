# 文档索引

| 文档 | 什么时候读 |
|---|---|
| [decisions.md](decisions.md) | 开始任何工作前。已确定、不要重新讨论的决定 |
| [roadmap.md](roadmap.md) | 想知道现在做到哪一步、下一步做什么 |
| [todo.md](todo.md) | 上线后的待办：限流、旧域名切换、数据集下载、插件等 |
| [paper/](paper/README.md) | 论文参考资料：原版系统的详细设计、本次改版的内容 |
| [architecture.md](architecture.md) | 改代码前。分层、目录、两种匹配模式、一致性机制 |
| [data.md](data.md) | 涉及数据字段、排序、图片时 |
| [legacy-api.md](legacy-api.md) | 动 `src/lib/legacy/` 或 v1/v2 路由时（原则上不动） |
| [api-v3.md](api-v3.md) | 改 v3 或新增检索功能时 |
| [operations.md](operations.md) | 涉及 R2、Cloudflare、环境变量、部署时 |
| [handoff.md](handoff.md) | **每个会话开始和结束时**。当前状态 + 会话日志（`bun run handoff` 会读取它） |
| [open-questions.md](open-questions.md) | 待负责人判断的数据问题，不要自行修复 |
| [data-issues/image-mismatch.md](data-issues/image-mismatch.md) | 生成的图片与数据行对照表 |
| [design/ui-prototype.html](design/ui-prototype.html) | 第 5 步定稿的界面原型（用浏览器直接打开；字形图片未附带） |

Agent 的工作规则写在仓库根目录的 [`AGENTS.md`](../AGENTS.md)。

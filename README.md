# HNG 単字検索 — hng-legacy-next

漢字字体規範史データセット（HNG）単字検索的新版：把旧版 Laravel + Vue2 应用（`../hng-legacy`）重写为 Next.js 16。

- 63 本中日韩写本 / 版本，5,527 个见出し字，48,719 个字形
- 冻结并逐字节兼容旧 v1/v2 API；新增公开的 v3 REST API（OpenAPI 3.1）
- 字形图片放在 Cloudflare R2（`https://hng-img.kojisho.com`）
- 已上线：https://hng-next.kojisho.com （GUI ja / zh / en、远程 MCP 服务器、llms.txt、[数据集下载](https://hng-next.kojisho.com/data)）

数据 © 漢字字体規範史データセット保存会 — https://www.hng-data.org/

## 在 Claude 中使用

Claude Code 插件（MCP 服务器 + 「HNG 字形研究」Skill）：

```
/plugin marketplace add toyjack/hng-legacy-next
/plugin install hng-glyphs@hng
```

只要 MCP 的话，直接添加远程服务器 `https://hng-next.kojisho.com/api/mcp`（Streamable HTTP，无需认证），例如 `claude mcp add --transport http hng https://hng-next.kojisho.com/api/mcp`；claude.ai 中在「连接器」里添加自定义连接器。

## 快速开始

```bash
bun install
bun run dev        # 先生成 src/generated/hng-data.json，再启动 http://localhost:3000
bun run test       # 单元 / 契约测试
```

试几个接口：

```bash
curl localhost:3000/api/v3/characters/%E4%BA%AC   # 京
curl localhost:3000/api/v3/openapi.json
curl localhost:3000/api/v2/search/character/%E4%BA%AC
```

## 文档

- [`AGENTS.md`](AGENTS.md)：给 coding agent（Codex / Cursor / Antigravity / Claude Code）的规则与命令
- [`docs/`](docs/README.md)：决策、路线图、架构、数据、API、运维、待解决问题

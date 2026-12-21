# 运维与基础设施

## 域名与服务

| 域名 | 用途 | 托管 |
|---|---|---|
| `hng-next.kojisho.com` | 新系统（尚未绑定，roadmap 第 8 步） | Vercel（流量大时迁到自建 Coolify） |
| `hng-img.kojisho.com` | 字形图片 | Cloudflare R2 存储桶 `hng-glyphs` 的自定义域名 |
| `search.hng-data.org` | 旧 Laravel 系统，继续运行；parity 比对的基准 | 旧服务器 |

`kojisho.com` 这个 zone 托管在 Cloudflare。

## 环境变量

见 `.env.example`。密钥只放在本机 `.env`（已加入 .gitignore）或部署平台的环境变量里，**绝不提交到仓库，也不要打印出来**。

| 变量 | 用途 |
|---|---|
| `SITE_URL` | 生成绝对 URL，默认 `https://hng-next.kojisho.com` |
| `NEXT_PUBLIC_IMAGE_BASE` | 图片根地址，默认 `https://hng-img.kojisho.com` |
| `R2_ACCOUNT_ID` | 仅上传脚本使用：32 位十六进制账号 ID |
| `R2_API_TOKEN` | 仅上传脚本使用：R2 API Token（脚本据此推导出 S3 密钥） |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | 可替代 `R2_API_TOKEN` |

## R2 图片

- 存储桶 `hng-glyphs`：50,762 个对象，约 1000 MB，64 个文件夹（含不得暴露的 `01_khh`）。
- 缓存：kojisho.com 上有一条 Cache Rule（阶段 `http_request_cache_settings`，表达式 `http.host eq "hng-img.kojisho.com"`），边缘缓存和浏览器缓存都设为 1 年（31536000 秒）。
  因此**替换已有图片后需要清除缓存**（Cloudflare Dashboard → Caching → Purge，按 URL 清除）。
- 上传或修复图片：

  ```bash
  bun --env-file=.env scripts/upload-images.ts --dir ../hng-legacy/storage/app/images [--only kyu] [--dry-run]
  ```

  已上传的 key 记录在 `.upload-progress.txt`（已加入 .gitignore），重复运行会跳过它们；要重新上传某个文件，先把它从这个文件中删掉。
  不要用 `cf r2 object put` 批量上传：Cloudflare REST API 有全局限流（约 1200 次 / 5 分钟）。

## Cloudflare CLI（`cf`）

本机已安装并完成认证。用 `cf cli search "<操作描述>"` 查找命令，查询里**不要写域名、ID 等可识别信息**；具体用法用 `<命令> --help` 查看。

## 部署（Vercel，GitHub 集成）

由负责人操作的部分（agent 不碰账号和 DNS）：

1. `git push`（GitHub：`toyjack/hng-legacy-next`，分支 `main`）。
2. Vercel → Add New → Project → 导入这个仓库。框架自动识别为 Next.js；有 `bun.lock`，安装用 Bun；构建命令用默认（`package.json` 的 `build` = `bun run data && next build`，数据在构建时生成，`src/generated/` 不入库）。根目录就是仓库根。
3. 环境变量：

   | 变量 | Production | Preview | 说明 |
   |---|---|---|---|
   | `SITE_URL` | `https://hng-next.kojisho.com` | 不设（默认同上） | 所有生成的绝对 URL（v3、MCP、sitemap、llms.txt、JSON-LD） |
   | `NEXT_PUBLIC_IMAGE_BASE` | 不设（默认 `https://hng-img.kojisho.com`） | 同左 | |
   | `NEXT_PUBLIC_GA_ID` | GA4 衡量 ID（`G-…`）或 GTM 容器 ID（`GTM-…`） | **不设** | 预览不计入统计；构建时内联，改了要在 Vercel 点 Redeploy |

4. Deployment Protection：Vercel 默认给预览部署加登录保护，外部检查（curl、E2E、parity、MCP Inspector）会得到 401。二选一：预览时关掉保护；或开「Protection Bypass for Automation」，把 token 放进本机 `.env`（`VERCEL_BYPASS_TOKEN`，不要发到聊天里）。
5. 预览地址出来后交给 agent 做检查（见下）。全部通过后再绑定域名：Vercel 项目 → Domains → `hng-next.kojisho.com`，按提示在 Cloudflare 加 CNAME（**DNS only，不开代理**，否则 Vercel 签不了证书）。

预览 / 上线后的检查（agent 可以做，都是只读请求）：

- `BASE_URL=https://<预览地址> bun run e2e`：GUI 流程、旧 URL、`/image` 重定向、`01_khh` 不暴露、v2 CORS/400、v3、Markdown、llms.txt、sitemap、MCP。
- `bun run parity -- --next https://<预览地址>`：抽样比对新旧 v1/v2（约 3–4 分钟）。
- MCP：`bunx @modelcontextprotocol/inspector` 连 `https://<地址>/api/mcp`；再在 Claude 里加为自定义连接器试用。
- JSON-LD：Rich Results Test / Schema Markup Validator。
- 确认按 Accept 协商的 Markdown 响应带 `Cache-Control: private`（E2E 已覆盖）。

其他：

- 限流：暂不设（2026-12-10 决定）。需要时：Vercel 项目 → Firewall → 新建规则，条件「Request Path 以 `/api/` 开头」，动作 Rate Limit，60 次/分钟/IP（与旧系统相同）。
- 统计：`src/components/google-analytics.tsx` 把 Google 的标准片段直接写进服务端 HTML 的 `<head>`：`G-…` 用 gtag.js，`GTM-…` 用 gtm.js（并在 `<body>` 开头加 noscript iframe）；`NEXT_PUBLIC_GA_ID` 为空时不输出。不用 `@next/third-parties`：它在 hydration 后才注入脚本，HTML 里没有 `<script src=…gtag/js>`，GA 的「测试安装」检测不到。
- Coolify 备选：`output: "standalone"` + Docker；应用无状态，可以直接迁移。

## Claude 插件与 MCP Registry

- 插件市场：仓库根的 `.claude-plugin/marketplace.json`（市场名 `hng`），插件在 `plugin/`（`hng-glyphs`：`.mcp.json` 指向 `/api/mcp`，Skill 在 `plugin/skills/hng-glyph-research/SKILL.md`）。安装：`/plugin marketplace add toyjack/hng-legacy-next`，`/plugin install hng-glyphs@hng`。校验：`claude plugin validate .`。
- MCP Registry 条目：仓库根的 `server.json`（`io.github.toyjack/hng`，description ≤ 100 字符）。`src/lib/mcp/plugin.test.ts` 保证它和插件的版本 = `SERVER_VERSION`、URL = `SITE_URL/api/mcp`、Skill 提到的工具与服务器一致。
- 发布（负责人，在仓库根执行）：
  1. 安装 `mcp-publisher`（Windows PowerShell）：
     `$arch = if ([System.Runtime.InteropServices.RuntimeInformation]::ProcessArchitecture -eq "Arm64") { "arm64" } else { "amd64" }; Invoke-WebRequest -Uri "https://github.com/modelcontextprotocol/registry/releases/latest/download/mcp-publisher_windows_$arch.tar.gz" -OutFile "mcp-publisher.tar.gz"; tar xf mcp-publisher.tar.gz mcp-publisher.exe; rm mcp-publisher.tar.gz`，把 `mcp-publisher.exe` 放到 PATH 里。
  2. `mcp-publisher login github`（按提示在 https://github.com/login/device 输入代码）。
  3. `mcp-publisher publish`（在仓库根执行、不带参数；参数必须是 server.json 文件路径，传文件夹会报 `Incorrect function`）。
  4. 核对：`curl "https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.toyjack/hng"`。
- 改了 MCP 工具或说明时：提高 `SERVER_VERSION`，同步 `server.json` 和 `plugin.json` 的 version（测试会提醒），再 `mcp-publisher publish`。

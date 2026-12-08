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

## 部署（计划）

- Vercel：项目根目录 `hng-legacy-next`；`bun run build` 会先生成数据；设置 `SITE_URL`、`NEXT_PUBLIC_IMAGE_BASE`。
- 限流：Vercel Firewall 对 `/api/*` 设置 60 次/分钟（与旧系统相同）。
- Coolify 备选：`output: "standalone"` + Docker；应用无状态，可以直接迁移。

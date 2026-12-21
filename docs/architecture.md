# 架构

## 总览

```
data/tsv/*.tsv ──(bun run data)──▶ src/generated/hng-data.json   （构建产物，不入库）
                                          │
                                   src/lib/hng/dataset.ts  HngData：只读、带索引
                                          │
                 ┌────────────────────────┼─────────────────────────┐
         匹配模式 legacy                匹配模式 standard
     (MySQL utf8mb4_unicode_ci 模拟)    (逐码位精确匹配)
                 │                        │
        src/lib/legacy/api.ts      src/lib/hng/results.ts  ◀── 唯一的结果视图模型
        冻结的 v1 / v2                    │
                 │          ┌─────────────┼──────────────┬──────────────┐
        /api/v1/* /api/v2/*  /api/v3/*    GUI 页面(RSC)   MCP 工具       Markdown/llms.txt
                             (lib/v3)     app/[locale]    (lib/mcp)      (lib/ai)
```

没有运行时数据库。全部数据（63 本文献、5,527 行 main、61 张字形表、48,719 行字形）约 3.6 MB JSON，按进程加载一次到内存。

图片不经过本应用：存放在 Cloudflare R2 存储桶 `hng-glyphs`，由 `https://hng-img.kojisho.com/{book}/{glyph_num}.png` 直接提供；旧路径 `/image/{book}/{file}` 308 重定向过去。

## 目录

| 路径 | 作用 |
|---|---|
| `data/tsv/` | 数据源（从旧项目 `database/tsv` 迁入）。`main.tsv`、`books.tsv`、`sub/{book}.tsv` |
| `scripts/build-data.ts` | TSV → `src/generated/hng-data.json`，同时输出数据校验警告 |
| `scripts/parity.ts` | 抽样比对新旧 v1/v2（请求旧生产环境） |
| `scripts/upload-images.ts` | 图片上传到 R2（S3 API，可断点续传） |
| `scripts/image-report.ts` | 生成 `docs/data-issues/image-mismatch.md` |
| `src/lib/hng/` | 领域核心：纯函数，不依赖 Next.js |
| `src/lib/legacy/` | 冻结的 v1/v2：序列化与怪异行为，**不要「修复」** |
| `src/lib/v3/` | v3 HTTP 约定、端点逻辑、OpenAPI |
| `src/lib/mcp/` | MCP 服务器：`server.ts`（工具定义，只调 `results.ts`）、`http.ts`（`/api/mcp` 处理函数 + CORS） |
| `src/lib/download/` | 数据集下载：`files.ts`（由 `exportDataset` 生成 JSON / CSV / README / SHA256SUMS 和清单）、`release.ts`（版本号与内容指纹）；`scripts/build-download.ts` 写到 `public/data/` |
| `src/lib/ai/` | 面向 AI 的出口：`markdown.ts`（视图模型 → Markdown，MCP 文本也用它）、`markdown-views.ts`（`.md` 路由与 Accept 协商）、`llms.ts`、`jsonld.ts` |
| `src/app/md/**` | Markdown 视图的内部 Route Handler（只由 proxy 改写进来，直接访问 `/md/...` 是 404） |
| `src/app/llms.txt`、`llms-full.txt`、`sitemap.ts`、`robots.ts` | 构建时预渲染 |
| `src/lib/site.ts` | 站点常量：`SITE_URL`、出处、许可（`LICENSE` / `LICENSE_NAME` / `LICENSE_URL`）、GUI URL |
| `src/app/api/**/route.ts` | Route Handler，只做一行转发 |
| `src/app/image/[book]/[filename]/route.ts` | 旧图片 URL → R2 重定向 |
| `src/app/[locale]/` | GUI 页面（根布局在这里，没有 `src/app/layout.tsx`） |
| `src/components/` | 页面组件（页头、检索框、字形卡片、书目浮层、视图切换、文献表） |
| `src/i18n/` | next-intl：路由（ja 无前缀）、请求配置、带语言的 `Link` / router |
| `src/messages/{ja,zh,en}.json` | 界面文案；`messages.test.ts` 保证三种语言的键和占位符一致 |
| `src/proxy.ts` | ① `.md` / `Accept: text/markdown` → `/md/*`；② 其余页面路径补上语言段（`/search/京` → `/ja/search/京`）。API、`/image`、`/md`、带扩展名的文件（`.md` 除外）不经过 |
| `docs/design/ui-prototype.html` | 第 5 步定稿的原型（界面的依据） |
| `tests/fixtures/legacy/` | 从旧生产环境抓取的响应（golden），v1/v2 逐字节比对 |

## 领域核心 `src/lib/hng/`

| 文件 | 内容 |
|---|---|
| `types.ts` | 原始行类型（字段名照搬旧 MySQL，含拼写错误 `occerrences`），`BOOK_TYPES` |
| `tsv.ts` | TSV 解析：去 BOM、跳过空行、**每个单元格去掉行尾空格**（旧导入的行为，已用生产数据验证） |
| `dataset.ts` | `HngData`（`mainById` 按主键排序 = 旧 InnoDB 顺序）、`getHngData()` |
| `search.ts` | 两种匹配模式；`findMain`、`joinBook` |
| `collation.ts` | `utf8mb4_unicode_ci` 近似：NFKD、去组合符、小写、片假名→平假名、补充平面字符全部等价、PAD SPACE、LIKE |
| `results.ts` | **视图模型**：`getCharacterResult`、`compareCharacters`、`listBooks`、`getBook`、`getBookGlyphs`、`exportDataset`（数据集下载）、`groupByType`、`groupByCentury`、`normalizeQuery` |
| `sort.ts` | 年代顺序：`date_order` 按整数，再按 fcode |
| `chise.ts` | CHISE 字 ID（`0630a` → 6301）、hngcard、CHISE 链接 |
| `fcode.ts` / `php.ts` / `unicode.ts` | `(Hnn)` 解析、PHP `(int)` 语义、`U+XXXX` |
| `images.ts` | R2 图片 URL；`legacyImageTarget` 只放行书目内的 id |

## 两种匹配模式（核心不变量）

- **legacy**：`entry = ? OR variants LIKE '%?%'`，在 MySQL 排序规则下求值，包括通配符 `%` `_`、大小写/假名不敏感、所有补充平面字符视为相同。**只给 v1/v2 用。**
- **standard**：查询必须是一个码位（先经 `normalizeQuery`：NFC + 去掉异体字选择符），匹配 `entry` 或 `variants` 中任一码位。**GUI、v3、MCP 全部只用它。**

两者在 BMP 字符上结果完全相同；差异只出现在补充平面字符（旧版 bug，新版不照搬）。`results.test.ts` 有抽样一致性测试。

## 「MCP 与 GUI 结果一致」如何保证

1. GUI、v3、MCP、Markdown 视图只调用 `results.ts` 的函数，自己只做序列化，不写查询逻辑。
2. 视图切换（六类分组 / 时间轴）用 `groupByType` / `groupByCentury`，它们只分组、不过滤、不重排。
3. 测试断言 v3 响应的 `data` 与视图模型 JSON 完全相等，并对照 OpenAPI 校验每个响应。
4. `src/lib/mcp/server.test.ts` 通过真实的 Streamable HTTP 处理函数调用 MCP：**全部见出し字**逐个断言 `structuredContent` = 视图模型 = v3 `data`，文本 = Markdown 视图；文献、分页、对比、错误同样比对。

新增任何检索相关功能时：**先在 `results.ts` 加函数和测试，再分别接到 GUI / v3 / MCP**。

## 前端 `src/app/[locale]/`

| 路由 | 内容 | 渲染 |
|---|---|---|
| `/` | 首页 | 静态 |
| `/search/{q}` | 一个字 → 单字页（`?view=date` 切到年代顺）；多个字 → 对比页（最多 20 字） | 静态外壳 + 流式；示例 京 / 東 / 京東 构建时生成，其余首次访问后缓存 |
| `/books` | 文献一览（`?type=CM,JM` 在浏览器端筛选） | 静态 |
| `/books/{id}` | 书目信息 + 字形（`?page=`，每页 100） | 63 本构建时生成外壳，字形网格按请求渲染 |
| `/about`、`/api-docs` | 概要、API 说明 | 静态 |
| 其他 | 本地化 404（`[...rest]` → `notFound()`） | — |

- 语言：next-intl，`ja` 不带前缀，`/zh`、`/en` 带前缀；不按 Accept-Language 跳转，也不写语言 cookie（同一 URL 永远是同一语言）。语言取自根参数 `next/root-params`，所以页面可以静态渲染。`/ja/...` 会 307 到不带前缀的地址。
- 页面只调用 `results.ts`；分组用 `groupByType` / `groupByCentury`。两种视图都在服务端渲染，客户端只负责选显示哪一个。
- 开了 Partial Prefetching，`params` / `searchParams` 必须在 `<Suspense>` 里读取（否则开发时出现 `instant-shell-url-data` 提示）；新页面照这个写法。
- 字形图片用原生 `<img loading="lazy">`，直接从 R2 加载。字体：Noto Serif JP / Noto Sans JP（next/font，按 unicode-range 分片）；罕用字回退到读者本机的 Noto CJK、BabelStone Han、花園明朝（站点不下发这些字体）。

## AI 入口

| 地址 | 内容 |
|---|---|
| `/api/mcp` | MCP（POST；GET/DELETE 对旧协议返回 405）。6 个 `hng_*` 工具，说明写在 `INSTRUCTIONS` |
| `/search/{q}.md`、`/books.md`、`/books/{id}.md?page=N` | Markdown 视图；`/zh`、`/en` 前缀同样有效；页面 URL + `Accept: text/markdown` 也行 |
| `/llms.txt`、`/llms-full.txt` | 给 AI 的站点索引 / 完整说明 |
| `/sitemap.xml`、`/robots.txt` | sitemap（带语言备用链接），robots 指向 sitemap |
| 页面内 | JSON-LD（`<script type="application/ld+json">`）；单字页和文献页的 `<link rel="alternate" type="text/markdown">` |

- 改 `src/proxy.ts` 的 `matcher` 时注意：字符串里的 `\\.` 必须保留两个反斜杠（编译后才是 `\.`）。用 shell heredoc 写文件时反斜杠可能被吞掉，改完看 `.next/server/functions-config-manifest.json` 里的 regexp 确认。

## Next.js 16 注意事项

- 本仓库是 Next.js 16.5（`cacheComponents: true`）。写代码前先查 `node_modules/next/dist/docs/`，不要凭旧版本经验。
- Route Handler 的 `params` 是 Promise。本项目的 API 路由不读 `params`，而是从 `request.url` 自己解析路径（v1/v2 需要模拟 PHP `rawurldecode`；v3 用 `pathParam`），这样不受框架解码方式影响，也方便单元测试直接传 `Request`。
- 不读 request 的 GET（如 `/api/v1/booklist`）会在构建时预渲染为静态响应；已验证响应头与字节保持不变。

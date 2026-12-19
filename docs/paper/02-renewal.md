# 「HNG 単字検索」改版（hng-legacy-next）：设计与实施

> 用途：论文写作参考资料（描述 2026-12 的改版）。原版系统见同目录的 `01-legacy-system.md`。
> 依据：新仓库 `hng-legacy-next` 的源码、Git 历史（2026-12-08 至 2026-12-10，13 个提交）、`docs/` 下的设计文档，以及上线后对生产环境的实测。
> 新站：`https://hng-next.kojisho.com`（2026-12-10 上线）。旧站 `https://search.hng-data.org` 继续运行，本期不切换。

---

## 1. 概要

### 1.1 改版目标

1. **保留**：旧站的检索结果、旧 URL（`/search/{字}`、`/image/{book}/{num}`）以及外部应用依赖的 v1 / v2 API，做到逐字节兼容。
2. **重做**：界面重新设计，增加多字对比、按年代排列的视图、文献浏览、多语言（日 / 中 / 英）。
3. **开放**：提供有文档的公开 REST API（v3，OpenAPI 3.1）。
4. **面向 AI**：提供远程 MCP 服务器、llms.txt、Markdown 版页面、JSON-LD 和 sitemap。**检索结果必须与网页完全一致。**
5. **运维减负**：没有运行时数据库；图片从 Git 仓库和 PHP 迁到对象存储与 CDN；无状态，可直接迁移部署平台。
6. **明确许可**：标明数据许可 CC BY-SA 4.0 和出处。

### 1.2 新旧对照

| 方面 | 原版 | 改版 |
|---|---|---|
| 框架 | Laravel 5.5→13（PHP）+ Vue 2 + Vuetify 1 | Next.js 16（App Router、React Server Components）+ React 19 + TypeScript strict |
| 数据存储 | MySQL，一书一表（61 张）+ main + books | 无数据库；构建时由 TSV 生成一个约 3.6 MB 的 JSON，进程内只读加载并建索引 |
| 检索语义 | SQL `entry = ? OR variants LIKE '%?%'`，在 `utf8mb4_unicode_ci` 下求值 | 按 Unicode 码位精确匹配（standard 模式）；旧行为只在冻结的 v1/v2 中复现（legacy 模式） |
| 检索单位 | 一个字 | 一个字（单字页）或最多 20 个字（对比页） |
| 视图 | 按 6 类资料分组 | 「種類別 / 年代順」两种视图；多字对比表；文献一览与文献详情（字形分页） |
| 语言 | 日语 | 日语（默认，无前缀）、中文（`/zh`）、英语（`/en`） |
| API | v1（内部用）、v2（外部应用用） | v1、v2 冻结并逐字节兼容；新增 v3（OpenAPI 3.1、CORS 开放） |
| 面向 AI | 无 | MCP 服务器（6 个工具）、llms.txt、Markdown 版页面、JSON-LD、sitemap |
| 图片 | Git 仓库 + PHP 逐张返回 | Cloudflare R2 + 自定义域名 + CDN（1 年缓存）；旧路径 308 重定向 |
| 部署 | 单台服务器（nginx + PHP-FPM + MySQL） | Vercel（GitHub 集成，推送即部署）；可迁到 Coolify（Docker） |
| 测试 | 8 个 API 特性测试（2026-10 补写） | 142 个单元 / 契约测试（2 万余个断言）、8 个 golden 比对、24 项 E2E、新旧 API 抽样比对 |
| 许可 | 未标明 | 数据 CC BY-SA 4.0，出处「© 漢字字体規範史データセット保存会」 |

### 1.3 实施步骤与时间线

改版按 8 个步骤进行，每步完成并通过测试后才进入下一步。

| 步骤 | 内容 | 完成日 |
|---|---|---|
| 0 | 评估旧版的迁移计划（Migrate.md，2025-08 起草）：找出遗漏的旧行为和过时设计，与负责人确定产品形态与技术架构 | 2026-12-08 |
| 1 | 脚手架、数据管线（TSV → JSON）、领域核心（纯函数 + 单元测试） | 2026-12-08 |
| 2 | 冻结 v1/v2：重新实现 + 移植旧测试 + golden 比对 + 对旧生产环境的抽样比对 | 2026-12-08 |
| 3 | 图片迁到 R2：上传 50,762 张、绑定自定义域名、`/image` 重定向、1 年缓存 | 2026-12-08〜09 |
| 4 | 统一视图模型 `results.ts` + v3 API + OpenAPI | 2026-12-09 |
| — | 全量 QA：生产构建验证；数据问题整理为 Q1〜Q8 | 2026-12-09 |
| 5 | 界面原型：用真实数据做可交互原型，负责人审阅 4 轮后定稿 | 2026-12-09 |
| 6 | 前端实现：单字页 → 对比页 → 文献浏览 → 多语言 → 概要 / API 说明页 | 2026-12-09 |
| 7 | MCP 服务器与一致性测试；llms.txt、Markdown 视图、JSON-LD、sitemap；确定数据许可 | 2026-12-09 |
| 8 | 部署到 Vercel、E2E、对生产环境的比对、绑定域名、统计 | 2026-12-10 |

### 1.4 开发方式

- 由项目负责人做产品和技术决定，AI 编码代理（Claude Code）在负责人审阅下实现。所有决定写入 `docs/decisions.md`，代理不得自行推翻。
- 为了让不同的代理或模型能接手工作，仓库里有一套交接文档：`AGENTS.md`（所有代理共用的规则）、`docs/handoff.md`（当前状态 + 会话日志）、`bun run handoff`（输出交接简报，可同时运行测试）。
- 对外部的写操作（Cloudflare 配置、R2 上传、部署、DNS）、提交和推送都要先得到负责人同意。
- 数据本身（TSV、图片）不由代理修改；发现的问题附样本记入 `docs/open-questions.md`，由负责人判断。

---

## 2. 架构

### 2.1 总体结构

```
data/tsv/*.tsv ──(bun run data，构建时)──▶ src/generated/hng-data.json（约 3.6 MB，不入库）
                                             │
                                  src/lib/hng/dataset.ts（HngData：只读、带索引，每个进程加载一次）
                                             │
                 ┌───────────────────────────┴────────────────────────────┐
          匹配模式 legacy                                          匹配模式 standard
   （模拟 MySQL utf8mb4_unicode_ci）                                （按码位精确匹配）
                 │                                                        │
        src/lib/legacy/（冻结的 v1 / v2）                      src/lib/hng/results.ts ◀── 唯一的结果视图模型
                 │                                                        │
         /api/v1/*  /api/v2/*              ┌──────────────┬───────────────┼───────────────┬────────────────┐
                                        /api/v3/*      GUI 页面（RSC）   MCP 工具      Markdown 版页面     llms.txt / JSON-LD / sitemap
                                        (lib/v3)       app/[locale]    (lib/mcp)        (lib/ai)            (lib/ai, app/)

图片：Cloudflare R2 存储桶 hng-glyphs ── https://hng-img.kojisho.com/{book}/{glyph_num}.png（CDN 缓存 1 年）
      旧路径 /image/{book}/{file} → 308 重定向到上面的地址
```

### 2.2 核心设计原则

1. **一处计算，到处一致**：网页、v3、MCP、Markdown 版页面只调用 `results.ts` 里的函数，自己只负责序列化，不另写查询或排序。因此「AI 通过 MCP 看到的结果」与「用户在网页上看到的结果」在构造上就是同一个对象。
2. **两种匹配模式严格分离**：legacy 只给冻结的 v1/v2，其余一律用 standard。
3. **冻结的接口不「修复」**：v1/v2 中的怪异行为（字段语义混乱、空响应、字符串状态码等）是外部依赖的一部分，全部有意照搬。新需求一律做在 v3。
4. **数据在构建时确定**：数据只随部署变化，所以 API 和页面可以长时间缓存，部署时由 CDN 失效。
5. **领域核心是纯函数**：`src/lib/hng/` 不依赖 Next.js，测试与源码放在一起；Route Handler 只做一行转发，处理函数签名为 `(data, request) => Response`，可以直接单元测试。

### 2.3 技术栈

| 层 | 选择 |
|---|---|
| 框架 | Next.js 16.5（App Router、React Server Components、Cache Components、Partial Prefetching），React 19，TypeScript strict |
| 运行时与工具 | Bun（包管理、脚本、`bun test`）；Playwright（E2E）；ESLint |
| 样式 | Tailwind CSS v4；Radix UI（浮层）；lucide-react（图标） |
| 字体 | Noto Serif JP / Noto Sans JP（`next/font`，按 unicode-range 分片）；罕用字回退到读者本机的 Noto CJK、BabelStone Han、花園明朝 |
| 多语言 | next-intl |
| MCP | 官方 TypeScript SDK v2（`@modelcontextprotocol/server`），zod 4 |
| 不使用 | 数据库、ORM、认证、状态管理库、数据请求库（React Query 等）、图表库、next/image |

### 2.4 代码规模（不含测试，2026-12-10）

| 目录 | 内容 | 行数 |
|---|---|---|
| `src/lib/hng/` | 领域核心（数据、匹配、排序、CHISE、视图模型） | 约 880 |
| `src/lib/legacy/` | 冻结的 v1/v2 | 约 230 |
| `src/lib/v3/` | v3 API 与 OpenAPI | 约 390 |
| `src/lib/mcp/` | MCP 服务器 | 约 250 |
| `src/lib/ai/` | Markdown、llms.txt、JSON-LD | 约 420 |
| `src/app/`、`src/components/` | 页面、Route Handler、界面组件 | 约 1,500 |
| `scripts/` | 数据生成、图片上传、比对、报告、交接 | 约 480 |

---

## 3. 数据管线（`scripts/build-data.ts`）

- 输入：`data/tsv/main.tsv`、`books.tsv`、`sub/*.tsv`（从旧仓库迁入，内容不变）。
- 输出：`src/generated/hng-data.json`（`books`、`main`、`glyph_tables`、`meta`）。构建（`bun run build`）、开发、测试前都会自动运行。
- 照搬旧导入的行为：去掉每个单元格行尾的空格（与生产数据逐字节比对后确认）；books.tsv 的表头行单独保存为 `legacy_header_book`，只供冻结的 `/api/v1/booklist` 输出。
- 生成时做数据校验并打印警告：ucs 与见出し字不符、同一文献内卡片号重复、有书目没有字形表、字形表引用不存在的 main id 等。这些警告是 §9 数据问题清单的来源之一。
- `HngData`（`dataset.ts`）：按主键排序的 main（等同旧 InnoDB 的扫描顺序）、文献与 main 的索引；每个进程只加载一次。

---

## 4. 领域核心（`src/lib/hng/`）

### 4.1 两种匹配模式（`search.ts`、`collation.ts`）

| 模式 | 语义 | 使用者 |
|---|---|---|
| legacy | 复现 `entry = ? OR variants LIKE '%?%'` 在 MySQL `utf8mb4_unicode_ci` 下的结果：NFKD 分解、去组合符、小写化、片假名→平假名、补充平面字符全部等价、PAD SPACE、LIKE 的 `%` `_` 通配 | 只给 v1/v2 |
| standard | 查询先规范化（`normalizeQuery`：NFC，CJK 兼容汉字转为统一汉字，去掉异体字选择符 / IVS）；必须恰好是 1 个码位；匹配 `entry`，或 `variants` 中的任一码位 | 网页、v3、MCP、Markdown |

两者在 BMP 汉字上的结果相同（有抽样一致性测试）；差异只出现在通配符和补充平面字符上，属于旧版的错误，新版不照搬。

### 4.2 排序（`sort.ts`）

文献按 `date_order` 的**整数值**升序，同年按 fcode 升序；同一文献内按字形表的行顺序（即旧系统的插入顺序）。旧 v1 `/all` 依赖字符串排序的类型键顺序，只在 legacy 中照搬。

### 4.3 CHISE / HNG 卡片（`chise.ts`、`fcode.ts`）

fcode、hngcard 的算法与原版相同（见 `01-legacy-system.md` §4.3）；`chiseCharId` 按守岡［2019］（『東方學報』94，p.313）的完整定义映射任意小写字母后缀 `a..z` → `+1..+26`（覆盖数据集中 10 处 `d/e` 后缀字形，如 `0794d` → `7944`、`1579e` → `15795`），而冻结的 `legacy` v1 在 `src/lib/legacy/api.ts` 中保留旧 PHP 仅处理 `a/b/c` 的历史行为以维持逐字节兼容。

### 4.4 统一视图模型（`results.ts`）

| 函数 | 返回 | 使用者 |
|---|---|---|
| `datasetStats(data)` | 数据集整体规模（文献 63、不同见出し字 4,553、见出し字项目 5,527、字形 48,719） | 首页、概要页、llms.txt、JSON-LD |
| `getCharacterResult(data, char, filters?)` | 单字结果：见出し字（可能多个）、按年代排列的文献及字形、合计 | 单字页、v3 `/characters/{char}`、`/search`、MCP `hng_search_character`、`/search/{字}.md` |
| `compareCharacters(data, chars, filters?)` | 对比表：行是含任一字的文献（年代顺），列是各字 | 对比页、v3 `/compare`、MCP `hng_compare_characters`、`/search/{多字}.md` |
| `listBooks(data, filters?)` | 书目（年代顺） | 文献一览、v3 `/books`、MCP `hng_list_books`、`/books.md` |
| `getBook(data, id)` | 书目 + 统计（见出し字数 / 字形数 / 用例数） | 文献详情、v3 `/books/{id}`、MCP `hng_get_book` |
| `getBookGlyphs(data, id, page, perPage)` | 文献字形的一页（默认 100，最多 500） | 文献详情、v3 `/books/{id}/glyphs`、MCP `hng_get_book_glyphs`、`/books/{id}.md` |
| `groupByType` / `groupByCentury` | 只做分组，不过滤、不重排 | 两种视图的显示、Markdown |

主要数据形状（v3、MCP 原样使用，字段一律 snake_case）：

- **Glyph**：`book_id`、`main_id`、`entry`（所属见出し字）、`glyph_num`、`glyphs`（原样输出，含义未确认）、`occurrences`、`image_url`、`chise_url`、`card_url`。
- **Headword**：`entry`、`ucs`（由字符计算，不用数据里的 ucs 列）、`variants`（拆为单字数组）、`djt`、`dkw`、`main_ids`、`match`（`entry` / `variant`，表示检索字是以见出し字还是异体字命中的）、`links`（CHISE、大字典、大漢和）。
- **BookSummary**：`id`、`fcode`、`name`、`short_name`、`type`、`category`、`date`、`date_order`（整数）、`standard`（布尔）、`official`（`public` / `private` / null）、`holder`、`has_glyphs`、`url`。

与原版相比的语义改进：

1. 同一见出し字的多行 main（如「富」的 02366/02366b/02366c）合并为一个 headword。
2. 检索字命中多个见出し字时（15 个字，其中 14 个兼具见出し字和异体字身份，另有「斎」仅作异体字命中「齋」「齎」），返回**全部**命中的 headword，并在每个字形上标明其所属见出し字（原版只显示第一条，用户无法区分）。
3. 结果对象带有对应网页的 URL，便于用户和 AI 核对、引用。

---

## 5. 冻结的 v1 / v2（`src/lib/legacy/`）

### 5.1 兼容的范围

外部应用「glyph explorer」使用 v2，旧 GUI 的 URL 也被外部引用，所以新系统重新实现了原版全部 5 个 API 端点和图片路径，要求**响应字节、状态码、关键响应头**与旧生产环境一致。逐项复现的细节包括：

- PHP `json_encode` 的输出：非 ASCII 转为小写 `\uXXXX`（补充平面用代理对），`/` 转为 `\/`。
- 响应头：`Content-Type: application/json`（无 charset）、`Cache-Control: no-cache, private`；只有 v2 带 `Access-Control-Allow-Origin: *`。
- Eloquent 模型的 `id` 为整数、JOIN 行的 `id` 为字符串；JOIN 中同名列取字形表的值、位置保持在第一次出现处。
- `/all` 查不到时返回 200 + 空的 `text/html` 响应体；v2 查不到时返回 400 + `{"status_code":"400"}`。
- `/all` 类型键按 `date_order` 字符串排序，类型内按整数年代和 fcode 排序。
- books.tsv 表头行作为一本 id=`ID` 的书出现在 `/api/v1/booklist` 中。
- 路径参数按 PHP `rawurldecode` 解码；匹配用 legacy 模式。
- 时间戳：真实值已无法取得，固定为 `2026-12-08 00:00:00`（格式与旧版相同），比对时忽略。

### 5.2 有意的偏差（安全修正）

- `/api/v1/search/character/{kanji}/{book}`：旧版把 `{book}` 当表名，能读到任意表。新版只接受有字形表的文献 ID，其余返回与旧版「表不存在」时相同的 500 响应。外观不变，漏洞被堵上。
- `/image/01_khh/*`：旧版可访问，新版返回 404（该文献已从书目中删除，存在许可问题）。

### 5.3 验证方法

| 方法 | 内容 | 结果 |
|---|---|---|
| 移植旧测试 | 把旧 `SearchApiTest` 的用例改写为新系统的测试 | 全部通过 |
| golden 比对 | 从旧生产环境抓取 8 组响应（响应体 + 状态码 + 响应头），逐字节比对 | 一致 |
| 抽样 parity（`scripts/parity.ts`） | 对旧生产和新系统同时请求 182 个探针（见出し字、异体字、`_` `%` `xyz`、扩展 B 字、多字串等）× v1 四个端点和 v2，比较状态码、关键响应头、响应体字节；按旧 API 限流（60 次/分）控制节奏，约 3〜4 分钟 | 开发阶段发现 6 处差异（单元格行尾空格），修正后为 0。上线后对生产域名再跑：发现 1 处（见下），修正后为 **182 项 0 差异** |

上线后发现的一处差异：`/api/v1/booklist` 不读取请求参数，被 Next.js 预渲染为静态响应，部署平台 CDN 给静态响应自动加上了 `Access-Control-Allow-Origin: *`，而冻结的 v1 不应带这个头。改为按请求渲染后恢复一致，并加了 E2E 检查。这说明「逐字节兼容」不仅取决于代码，也受部署层影响，必须在生产环境上验证。

---

## 6. v3 公开 API（`src/lib/v3/`）

| 端点 | 视图模型函数 |
|---|---|
| `GET /api/v3/characters/{char}?type=&from=&to=` | `getCharacterResult` |
| `GET /api/v3/search?q=京東&type=&from=&to=` | 对每个字调用 `getCharacterResult` |
| `GET /api/v3/compare?chars=京東&type=&from=&to=` | `compareCharacters` |
| `GET /api/v3/books?type=&from=&to=` | `listBooks` |
| `GET /api/v3/books/{id}` | `getBook` |
| `GET /api/v3/books/{id}/glyphs?page=&per_page=` | `getBookGlyphs` |
| `GET /api/v3/openapi.json` | OpenAPI 3.1 描述 |

约定：

- 成功：`{ "data": …, "meta": { attribution, source_url, license, license_url, dataset_generated_at } }`，`license` 为 SPDX 标识 `CC-BY-SA-4.0`。
- 错误：`{ "error": { "code": "bad_request" | "not_found", "message": "…" } }`，状态码 400 / 404。
- 筛选：`type`（逗号分隔或重复出现）、`from` / `to`（对 `date_order` 的闭区间）。多字查询去重、忽略空白，最多 20 字。
- CORS 对所有来源开放；缓存 `public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800`。
- 所有绝对 URL 由站点常量生成（`SITE_URL`、图片基地址），迁移域名时只改环境变量。
- OpenAPI 的 schema 设为 `additionalProperties: false`，测试用它逐个校验响应，接口形状与文档不可能悄悄偏离。OpenAPI 描述也可以直接导入各类 Agent 框架作为工具定义。

---

## 7. 图片迁移（Cloudflare R2）

- 50,762 张 PNG 上传到 R2 存储桶 `hng-glyphs`，对象 key 与旧路径相同（`{book}/{glyph_num}.png`）。上传脚本 `scripts/upload-images.ts` 使用 S3 兼容 API 并发分批上传，跳过已存在的对象，可断点续传；不用 Cloudflare REST API 逐个上传，因为它有全局限流（约 1,200 次 / 5 分钟）。
- 绑定自定义域名 `hng-img.kojisho.com`（经 Cloudflare CDN，R2 不收出口流量费），用 Cache Rule 设置 1 年缓存（已验证命中）。
- 新系统的 `/image/{book}/{file}` 返回 **308 永久重定向**到 R2 地址：只接受书目中的文献 ID，不经过应用服务器传输图片，也不消耗部署平台的流量。
- 新页面、v3、MCP 直接使用 R2 地址；冻结的 v2 中 `thumbnail_url` 仍指向旧域名（由旧服务器提供，继续有效）。
- 页面用原生 `<img loading="lazy">` 并指定尺寸，不使用 Next.js 的图片优化（字图小而多，优化反而增加开销）。
- 许可存疑的 `01_khh`（677 张）作为原件保存在桶里，但应用的任何入口（页面、API、MCP、sitemap）都不会暴露它；测试中有专门检查。

---

## 8. 界面

### 8.1 设计流程

先用真实数据（如「京」「東」「状」、文献 kyu）做可交互的 HTML 原型，发布给负责人审阅；经过 4 轮修改后定稿，再开始正式实现。原型存档于 `docs/design/ui-prototype.html`。审阅中确定的要点：

- 风格定位为学术数据库，避免商业网站式的大幅宣传区；沿用原版的和纸色背景 `#EDEBE0` 和印章红 `#AF3648`，汉字与标题用明朝体（Noto Serif JP）。
- 首页不显示字形图片（节省图片流量），用居中的题签（数据集名 / 英文名 / 「単字検索」）、检索框、例字、规模数字、6 类资料入口、「出典と引用」「プログラム・AI からの利用」两块组成。
- 资料类型标签使用浅色底 + 深色字 + 色点，避免白字彩底的对比度不足。
- 单字页只保留「種類別 / 年代順」切换，不提供类型和年代筛选（筛选放在 API / MCP 中）；6 类固定顺序显示，空类显示「—」。
- 对比页不提供筛选。
- 文献一览默认显示全部、所有类型都不勾选；可多选，也可全部取消。
- 书目详情用浮层显示（portal 渲染，不会被横向滚动区域裁掉；鼠标悬停、触屏点按或键盘 Enter / 空格激活均可打开；仅聚焦不展开，键盘激活后焦点进入详情链接，Esc 返回简称，移入浮层保持展开，单字页与对比页均可通过浮层内链接直达文献详情页 `/books/{id}`）；原始书目未标注「標準」时留空（仅显示公／私），不标「非標準」；首页保留三栏，在 4,553 字下方用小字显示 5,527 项，概要页并列解释。Markdown 和 MCP 文本用 not marked 表示原表未标注；v3 与 MCP 的 standard=false 仅指无标记。
- 手机端：导航收进菜单按钮，检索框保留。
- 多见出し字时，在见出し字卡片和每个字形右上角标出所属见出し字，并用一行说明（如「「状」は複数の見出し字（状・狀）に当たるため…」）解释。

### 8.2 页面与路由

| 路径 | 内容 | 渲染方式 |
|---|---|---|
| `/` | 首页 | 静态 |
| `/search/{q}` | 一个字 → 单字页（`?view=date` 为年代顺视图）；多个字 → 对比页（最多 20 字）。**保留旧 URL**，v2 的 `link` 字段指向这里 | 静态外壳 + 流式内容；示例字构建时生成，其余首次访问后缓存 |
| `/books` | 文献一览（`?type=CM,JM` 在浏览器端筛选） | 静态 |
| `/books/{id}` | 书目信息 + 字形网格（`?page=`，每页 100） | 63 本构建时生成外壳，字形网格按请求渲染 |
| `/about`、`/api-docs` | 概要（收录范围、出处、许可、旧站链接）、API / MCP / AI 入口说明 | 静态 |
| 其他 | 本地化的 404 页（含检索框和例字）；原版会退回首页 | — |

- 字形卡片：图像链接到 CHISE 字形页，「N例」链接到 HNG 卡片（与原版相同）。
- 视图状态都放在 URL 参数里（`?view=`、`?type=`、`?page=`），可分享、可收藏；不使用状态管理库。
- 开启了 Next.js 的 Partial Prefetching：路由参数在 `<Suspense>` 内读取，页面切换时立即显示预取的外壳。

### 8.3 多语言

- next-intl：日语为默认语言且不带前缀（旧 URL `/search/京` 照常可用），中文 `/zh/...`，英语 `/en/...`；`/ja/...` 会重定向到无前缀地址。
- 不根据浏览器语言自动跳转，也不写语言 cookie：同一 URL 永远是同一语言，利于缓存、引用和搜索引擎收录。
- 文案在 `src/messages/{ja,zh,en}.json`，测试保证三种语言的键和占位符完全一致，漏翻会直接报错。
- `<html lang>` 分别为 `ja`、`zh-Hans`、`en`。

---

## 9. 面向 AI 的入口

### 9.1 设计思路

传统的数字人文数据库主要面向人类读者。改版把「AI 助手代替研究者检索和阅读数据」作为正式的使用场景，提供多种层次的入口，并要求它们与网页**结果一致**：

| 入口 | 面向 | 内容 |
|---|---|---|
| MCP 服务器 `/api/mcp` | 支持 MCP 的 AI 助手（Claude 等），可直接调用工具 | 6 个工具，结构化结果 + Markdown 文本，可返回字形图像 |
| Markdown 版页面 | 只会抓取网页的 AI / 爬虫 | 与页面相同的结果，Markdown 表格 |
| llms.txt / llms-full.txt | 大模型的站点索引 | 站点说明、数据规模、类型代码、入口、引用方式；full 版含字段说明与全部书目 |
| OpenAPI 3.1（v3） | Agent 框架的 function calling、程序 | 见 §6 |
| JSON-LD + sitemap | 搜索引擎与数据集检索 | schema.org 结构化数据 |

### 9.2 MCP 服务器（`src/lib/mcp/`）

- 传输：Streamable HTTP，无状态（每个请求由工厂函数生成独立的服务器实例），只读，无需认证，开放 CORS。使用官方 TypeScript SDK v2 的 `createMcpHandler`，同时服务 2026-07 版的新协议和 2025 年版协议的客户端；响应为普通 JSON（不用 SSE），适合 serverless 平台。
- 工具（名称带 `hng_` 前缀，避免与其他服务器的工具重名；全部标注 `readOnlyHint`）：

| 工具 | 参数 | 对应网页 |
|---|---|---|
| `hng_search_character` | `char`、`types?`、`from?`、`to?`、`view?`（type / date，只影响文本的分组方式） | 单字页 |
| `hng_compare_characters` | `chars`（最多 20 字）、筛选 | 对比页 |
| `hng_list_books` | 筛选 | 文献一览 |
| `hng_get_book` | `book_id` | 文献详情（书目部分） |
| `hng_get_book_glyphs` | `book_id`、`page`、`per_page` | 文献详情（字形分页） |
| `hng_get_glyph_image` | `book_id`、`glyph_num` | 字形图像（让多模态模型能「看到」字形）；只接受数据集中存在的字形，从 R2 取图后以图像内容返回 |

- 结果格式：`structuredContent` 与 v3 响应的 `data` **是同一个 JSON**；文本部分**就是对应页面的 Markdown 版**（同一个渲染函数）。错误用 `isError` + `[NOT_FOUND] …` / `[BAD_REQUEST] …` 形式的可读消息。
- 服务器说明（instructions）中写明：工具的分工、类型代码含义、`date` 与 `date_order` 的区别、各链接的意义、`glyphs` 字段不要解释、引用格式与许可。

### 9.3 「与网页结果一致」的保证机制

1. **构造上的一致**：所有出口调用同一组 `results.ts` 函数，自己只做序列化。
2. **测试上的一致**：`src/lib/mcp/server.test.ts` 通过真实的 Streamable HTTP 处理函数调用 MCP，对数据集中**全部 4,553 个见出し字**逐字验证下列两组数据关系（不含浏览器逐页渲染）：
   `MCP 的 structuredContent` = `视图模型（网页所用）` = `v3 响应的 data`，且 `MCP 的文本` = `该字 Markdown 生成结果`。
   文献列表、每本文献、分页、对比和错误情形同样比对；结构化结果还对照 OpenAPI schema 校验。
3. **上线后的确认**：用 MCP 客户端对生产域名调用，并在 Claude 中添加为自定义连接器实际使用（例：「東」限定日本写本，返回 8 本文献、8 个字形；取图工具返回字形图像）。

### 9.4 Markdown 版页面（`src/lib/ai/markdown*.ts`）

- 地址：`/search/{字}.md`、`/search/{多字}.md`、`/books.md`、`/books/{id}.md?page=N`（`/zh`、`/en` 前缀同样有效）；也可以对页面原 URL 发送 `Accept: text/markdown`（且不含 `text/html`）的请求。
- 实现：由 Next.js 的 proxy（请求前处理）把这些请求改写到内部的 Route Handler。页面 HTML 中有 `<link rel="alternate" type="text/markdown">` 指向 Markdown 版，Markdown 响应带 `Link: <页面URL>; rel="canonical"`，避免重复内容。
- 缓存：`.md` 地址可被 CDN 缓存；通过 Accept 协商得到的 Markdown 设为 `Cache-Control: private`，以免 CDN 按 URL 缓存后把 Markdown 返回给普通浏览器。
- 内容：标签用英文、数据值原样；字形以表格列出（字形号、用例数、图像、CHISE、卡片链接）；文末附出处、许可、站点 / API / MCP 地址。

### 9.5 结构化数据与 sitemap

- JSON-LD：首页为 `Dataset`（名称、别名、说明、创建者与版权方「漢字字体規範史データセット保存会」、许可 CC BY-SA 4.0、时间范围、规模、更新时间）；单字页为 `DefinedTerm`（所属数据集、码位、CHISE 链接）；文献页为 `Manuscript` / `Book` / `CreativeWork`，有收藏者时同时标为 `ArchiveComponent` 以使用 `holdingArchive`。输出时转义 `<`，防止脚本注入。
- 验证：首页在 Google Rich Results Test 中被识别为有效的数据集条目；单字页、文献页在 Schema Markup Validator 中无错误、无警告。
- sitemap：首页、文献一览、概要、API 说明、63 本文献、全部 4,553 个见出し字，每条附 ja / zh / en / x-default 的语言备用链接，`lastModified` 取数据生成时间（构建时预渲染）。`robots.txt` 允许全站并指向 sitemap。

---

## 10. 数据许可与出处

- 改版时查阅了 HNG 在 GitLab（`gitlab.hng-data.org`）上的数据仓库：`hng-basic-data`（各文献元数据与代表字形图像）、`hng-cards_*`（石塚漢字字体資料卡片图像）、`hng-kiridashi-data` 的 README 均写明「CC BY-SA 4.0 或 GNU GPL v2 及以后版本」二选一（仓库中没有独立的 LICENSE 文件）。
- 负责人决定本站采用 **CC BY-SA 4.0**。许可与出处只在一处定义（`src/lib/site.ts`），网页（概要页、页脚）、v3 的 `meta`、MCP 说明、llms.txt、Markdown、JSON-LD 全部引用它。

---

## 11. 质量保证

| 层次 | 内容 | 规模 / 结果（2026-12-10） |
|---|---|---|
| 单元 / 契约测试（`bun test`） | 领域核心（fcode、charID、排序、码位、两种匹配模式的边界情况）、视图模型、v1/v2（移植旧测试 + 8 个 golden 逐字节比对）、v3（对照 OpenAPI 校验）、MCP 一致性（全部 4,553 个见出し字）、Markdown / llms.txt / JSON-LD / sitemap、三种语言文案一致性 | 8 个测试文件、142 个测试、2 万余个断言，全部通过 |
| 新旧 API 比对（`bun run parity`） | 182 个探针，对旧生产与新生产比较状态码、响应头、响应体字节 | 既有记录 0 差异，本轮未重跑线上探针 |
| E2E（Playwright，`bun run e2e`） | 只读，可对任意部署运行：检索与视图切换、旧 URL、对比、文献筛选与翻页、语言切换、404、手机端菜单、`/image` 重定向与 R2 取图、`01_khh` 不暴露、v1 无 CORS / v2 有 CORS 与 400、v3 许可信息、Markdown 与协商缓存、llms.txt / sitemap / robots、MCP（2025 版协议客户端） | 原 14 项曾在生产域名通过；新增 10 项浮层交互测试只在本地验证，见交接记录 |
| 结构化数据 | Rich Results Test、Schema Markup Validator | 无错误、无警告 |
| 生产构建 | 类型检查、lint、`next build` | 通过（243 个静态页面） |

---

## 12. 部署与运维

- **平台**：Vercel，GitHub 集成，推送 `main` 即构建和部署生产；构建时生成数据。应用无状态，可以 `output: "standalone"` + Docker 迁到自建的 Coolify。
- **域名**：`hng-next.kojisho.com`（Cloudflare DNS → Vercel）；图片 `hng-img.kojisho.com`（R2）。
- **环境变量**：`SITE_URL`（所有生成的绝对 URL）、`NEXT_PUBLIC_IMAGE_BASE`（图片基地址）、`NEXT_PUBLIC_GA_ID`（统计，只在 Production 设置）。
- **统计**：原版的 Universal Analytics 已停止服务。新版把 Google 的标准标签片段直接写进服务端 HTML 的 `<head>`，同时支持 GA4（`G-…`，gtag.js）和 Tag Manager（`GTM-…`，gtm.js + noscript）。最初使用的 `@next/third-parties` 组件在客户端渲染后才插入脚本，Google 的安装检测从原始 HTML 中找不到标签，因此改为服务端输出。
- **限流**：原版对 API 限流 60 次/分钟。新版暂不设置（负责人决定），需要时在 Vercel Firewall 中配置。
- **旧站**：`search.hng-data.org` 继续运行。将来把该域名指向新系统时，只需修改 DNS，v2 中写死的旧域名 URL 会自然指向新系统。

---

## 13. 改版中整理出的数据问题

改版做了全量数据审查，把发现的问题连同数据样本整理为待决问题（`docs/open-questions.md`），交由负责人或数据集保存会判断，代理不自行修改数据。

| 编号 | 内容 | 状态 |
|---|---|---|
| Q1 | 字形表 `glyphs` 列的含义（统计出的规律与 8 行例外） | 未决；新版原样输出、不做解释 |
| Q2 | 「市」的两条记录是否其中一条应为「巿」 | 有倾向，待确认 |
| Q3 | main.tsv 的 ucs 列 2 处错误（虔、説） | 未决；新版由字符计算码位，不受影响；冻结的 v1 原样输出 |
| Q4 | hok/0263 同时登记给「末」和「龜」 | 有倾向（看图判断「末」应为 0514），待确认 |
| Q5 | 42 本文献中图像与数据行不对应（有数据无图 75 行、有图无数据 363 张），已生成对照报告 | 未决 |
| Q6 | 117 条非标准大字典号、带撇号或为空的大漢和号是否生成 CHISE 链接 | 未决 |
| Q7 | 15 个检索字命中多个见出し字（14 个兼具两种身份，另有「斎」） | 已解决：界面标出所属见出し字 |
| Q8 | 数据许可 | 已解决：CC BY-SA 4.0 |

---

## 14. 局限与今后的工作（`docs/todo.md`）

- 数据集下载（JSON / CSV，附 sha256、许可说明和出处）。
- Claude 插件 / Skill：打包 MCP 与「HNG 字形研究」说明（类型含义、年代口径、引用格式、与 CHISE 的关系），登记到 MCP Registry。
- 解决 Q1〜Q6 的数据问题（需要数据集保存会判断）。
- API 限流（需要时）。
- 旧域名切换到新系统。
- 罕用字字体：目前只回退到读者本机字体，未按需下发。
- `glyphs` 字段的含义确认后，补充 API 文档并考虑在界面上展示。

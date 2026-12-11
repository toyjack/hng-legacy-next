# 原版「漢字字体規範史データセット 単字検索」系统：概要与详细设计

> 用途：论文写作参考资料（描述改版前的系统）。
> 依据：旧系统源码 `../hng-legacy`（Git 历史 63 个提交，2019-01-17 至 2026-10-22）、旧生产环境 `https://search.hng-data.org` 的实际响应（2026-12 抓取），以及改版时对源码和数据的全量审查。
> 凡标「（实测）」的内容，是对生产环境或数据实际验证过的结果；其余来自源码阅读。
> 引用代码位置时，路径相对于旧仓库根目录。

---

## 1. 概要

### 1.1 系统定位

「漢字字体規範史データセット単字検索」（略称「HNG 単字検索」）是「漢字字体規範史データセット」（Hanzi Normative Glyphs，HNG）的在线检索服务，由漢字字体規範史データセット保存会提供，地址为 `https://search.hng-data.org`。

HNG 收录中国、日本、韩国的写本和版本（刻本）中切出的汉字字形图像，以「见出し字（标题字）」为单位整理，用于研究汉字字体规范的历史变迁。单字检索系统的功能是：输入一个汉字，按资料类型列出该字在各文献中的全部字形图像，并链接到 CHISE（文字オントロジー）上的字形信息和 HNG 卡片（「石塚漢字字体資料」的卡片图像）。

### 1.2 收录规模（2026-12 实测，与改版后相同的数据）

| 项目 | 数量 |
|---|---|
| 文献（books.tsv） | 63 种（其中 61 种有字形表；skj、wkf 只有书目和图片，没有字形数据） |
| 见出し字记录（main.tsv 行，统合ID） | 5,527 行 |
| 不同的见出し字（字符） | 4,553 个（同一字可有多行，如「富」= 02366 / 02366b / 02366c） |
| 带异体字的记录 | 774 行 |
| 字形记录（各文献字形表合计） | 48,719 行 |
| 用例数合计（各字形的「N例」之和） | 430,268 |
| 字形图像 | 50,762 张 PNG，约 1.2 GB（含后来从书目中删除的 khh 文献 677 张） |
| 文献年代（作成順 date_order） | 506 年 至 1669 年 |
| 单字最多字形数 | 「世」73 个字形 |

按资料类型（地域種別）分：

| 代码 | 类型 | 文献数 | 字形记录数 |
|---|---|---|---|
| CM | 中国写本 | 19 | 13,628 |
| CP | 中国版本 | 13 | 11,478 |
| JM | 日本写本 | 16 | 12,624 |
| JP | 日本版本 | 7 | 6,581 |
| K | 韩国资料 | 4 | 2,061 |
| X | 其他资料 | 4 | 2,347 |

文献的「区分」共 18 种：南北朝写本、隋写本、初唐写本、則天写本、盛唐写本、高昌写本、吐蕃写本、開成石経、北宋版、南宋版、西夏版、韓国写本、韓国印刻本、大和寧写本、日本写本、日本版本、日本書紀写本、日本書紀版本。

### 1.3 开发与维护经过（据 Git 历史）

| 时间 | 事项 |
|---|---|
| 2019-01-17 | 项目创建：导入数据、建立数据库 seeder、图片控制器、API 原型 |
| 2019-01-22 | 检索界面原型 |
| 2019-03 | 响应式布局重做；加入 CHISE 链接、大字典 / 大漢和链接 |
| 2019-04 | 补充 sai、wke、kkd、wkf、skj、khh 等文献的图片 |
| 2019-05 | 加入 Google Analytics（Universal Analytics，`UA-139944811-1`）；从书目中删除 khh（宝篋天理） |
| 2019-08 | 检索结果排序改为「年代顺，同年按 fcode 顺」 |
| 2021-03 | 修正文献名（開禅寺版 → 開元寺版道神足無極変化経） |
| 2022-09 | 为外部应用「glyph explorer」新增 v2 API，并加 CORS |
| 2026-10 | Laravel 5.5 → 13 升级（PHP 8.3+），开发环境由 laradock 改为 compose.yaml；修正 v2 排序（date_order 按数值比较，同年按 fcode）；补写 API 特性测试 |

### 1.4 技术栈

| 层 | 技术 |
|---|---|
| 服务端 | PHP（2026-10 起 8.3+）、Laravel（2019 年起为 5.5，2026-10 升到 13） |
| 数据库 | MySQL 8 / MariaDB（字符集 utf8mb4，排序规则 `utf8mb4_unicode_ci`） |
| 前端 | Vue 2.5 + vue-router 3（history 模式）+ Vuetify 1.4（Material Design）+ axios；Laravel Mix 4（webpack）构建，构建产物 `public/js/app.js` 提交在仓库中 |
| 图片 | 存放在 `storage/app/images/{book}/{glyph_num}.png`，与代码一起纳入 Git 仓库 |
| 部署 | nginx + PHP-FPM + MySQL/MariaDB 单机（2026 年的文档以 Debian 13 为例），certbot 签发 HTTPS 证书 |
| 统计 | Google Analytics（Universal Analytics；UA 已于 2023 年停止服务） |
| 许可 | 代码 MIT（README）；数据未在本站标明许可 |

---

## 2. 系统架构

```
浏览器（Vue 2 SPA）
   │  GET /、/search/{字}、/about、其他任意路径 → 同一个 Blade 页面 + app.js
   │  GET /api/v1/booklist                 （启动时取全部书目）
   │  GET /api/v1/search/character/{字}/all（检索）
   │  GET /image/{book}/{glyph_num}         （字形图像）
   ▼
nginx → PHP-FPM → Laravel
   ├─ routes/web.php ：/image/{book}/{filename} → ImageController；其余全部 → PagesController（返回 SPA）
   ├─ routes/api.php ：v1 四个端点、v2 一个端点（限流 60 次/分钟）
   └─ MySQL：main、books、以及每本文献一张字形表（61 张）
```

服务端只有两个业务控制器（`SearchController`、`ImageController`）和一个 Eloquent 模型（`App\HNG`，对应 `main` 表）。没有用户认证（`users` 表是 Laravel 自带的，未使用）。

---

## 3. 数据设计

### 3.1 数据源（TSV）

数据以 TSV 文件形式放在仓库里（`database/tsv/`），由 Laravel 的 migration 和 seeder 导入 MySQL。

**main.tsv（见出し字表）**：有表头，列名为日文。

| 列名 | DB 字段 | 含义 |
|---|---|---|
| 見出し文字 | `entry` | 见出し字（1 个汉字） |
| 異体字 | `variants` | 异体字，直接连写，没有分隔符（如 `亰`） |
| 統合ID | `id` | 主键。`02366`、`02366b`、`02366c` 表示同一字的不同行；另有 `M…`、`S00066`（々）等形式 |
| 大字典 | `djt` | 《大字典》编号 |
| 大漢和 | `dkw` | 《大漢和辞典》编号（`M` + 5 位数字） |
| UCS | `ucs` | Unicode 码位（十六进制） |

**books.tsv（文献表）**：11 列。

| 列名 | DB 字段 | 含义 |
|---|---|---|
| No. (code) | `no` | 序号与 HNG 文献代码，如 `31 (H12)`；括号中的 `Hnn` 是 HNG 卡片的文献代码（fcode） |
| ID | `id` | 3 字母文献 ID，同时是字形表名和图片文件夹名 |
| 区分 | `kubun` | 南北朝写本、日本版本等 |
| 文献名 | `name` | |
| 地域種別 | `type` | CM / CP / JM / JP / K / X |
| 略称 | `short_name` | 界面上显示的简称 |
| 作成順 | `date_order` | 排序用的年份 |
| 作成年代 | `date` | 显示用年代，如 `754-755`、`9-10C`、`初唐` |
| 標準 | `normal_type` | 「標準」或空 |
| 公／私 | `koushi` | 公的 / 私的 / 空 |
| 所蔵 | `shozo` | 收藏机构 |

**sub/{book}.tsv（字形表，61 个文件）**：无表头，4 列。

| 列 | DB 字段 | 含义 |
|---|---|---|
| 1 | `id` | 对应 main.id |
| 2 | `glyph_num` | 卡片号 + 可选后缀（如 `0630a`），同时是图片文件名 |
| 3 | `glyphs` | 未见文档说明（改版时统计出的规律见 §8.2） |
| 4 | `occerrences`（原拼写） | 该字形在文献中的用例数（界面上的「N例」） |

### 3.2 数据库结构

| 表 | 来源 | 结构要点 |
|---|---|---|
| `main` | `2019_01_16_093000_create_main_table.php` | 6 个字段全部为 `string`，`id` 为主键；有 `created_at` / `updated_at` |
| `books` | `2019_01_16_151318_create_books_table.php` | 11 个字段全部为 `string`（包括 `date_order`），**没有主键** |
| 各文献字形表（61 张） | `2019_01_16_123729_create_sub_tables.php` | migration 运行时扫描 `database/tsv/sub/*.tsv`，**按文件名动态建表**；4 个字段全部为 `string`，没有主键和索引 |

设计特点：

1. **一本文献一张表**。检索一个字时要逐本文献做 `main JOIN {book}` 查询（61 次），表名由数据决定。
2. **全部字段为字符串**。年份 `date_order` 也是字符串，按它排序时会出现「1050 排在 513 前面」的字典序问题（§5.3）。
3. 字段名 `occerrences` 是 occurrences 的拼写错误，一直保留。

### 3.3 导入（seeder）

- `MainTableImport`：用 parsecsv 库读 `main.tsv`，按表头（日文列名）映射字段。代码注释说明，Windows 上 PHP 7.2/7.3 的 `SplFileObject` 读 TSV 有问题，所以改用 parsecsv。
- `BooksTableImport`：设定 `heading = false` 后读取 `books.tsv`，**表头行也被当作一条数据插入**，于是数据库里多了一本 `id = "ID"`、`name = "文献名"` 的「书」。`/api/v1/booklist` 至今仍返回它（实测）。
- `SubTablesImport`：逐个读取字形表 TSV 并插入对应的表。
- 导入时每个单元格行尾的空格被去掉，行中间的空格保留（实测：与生产数据逐字节比对确认）。

---

## 4. 检索逻辑（`app/Http/Controllers/SearchController.php`）

### 4.1 匹配条件

所有检索端点使用同一个条件：

```php
->where('entry', '=', $kanji)->orWhere('variants', 'like', '%' . $kanji . '%')
```

即「见出し字等于输入」或「异体字列包含输入」。这个条件在 MySQL 的 `utf8mb4_unicode_ci` 排序规则下求值，因此带来以下副作用（改版时逐一实测）：

1. **LIKE 通配符未转义**：输入 `_` 会匹配所有带异体字的行，输入 `%` 同理。
2. **大小写、假名不敏感**：如片假名与平假名视为相同。
3. **补充平面字符全部视为相等**：`utf8mb4_unicode_ci`（UCA 4.0.0）不给 BMP 以外的字符分配权重，所以 CJK 扩展 B 等补充平面的汉字互相「相等」，检索一个扩展 B 字会命中所有扩展 B 字。
4. 输入可以是任意长度的字符串，没有限制为一个字；多字输入时只能匹配异体字列里恰好连续出现的情况。

### 4.2 「见出し字信息」只取第一条

`/all` 和 v2 用 `HNG::where(...)->first()` 取见出し字信息，即只取 main 表中第一条匹配行。当一个字既是见出し字、又是其他见出し字的异体字时（如「状」与「狀」，共 14 个字），界面只显示一个见出し字的信息，但字形列表中混有两个见出し字的字形，用户无法区分（改版后的 Q7）。

### 4.3 fcode 与 CHISE / HNG 卡片编号

| 名称 | 计算方法 | 例 |
|---|---|---|
| fcode | 从 `books.no` 中用正则 `/ \(H(\d+)\)/` 取出数字，取不到为 0 | `31 (H12)` → 12 |
| charID | `glyph_num` 末位为 a/b/c 时为「数字部分 ×10 + 1/2/3」，否则为「数字 ×10」 | `0630a` → 6301；`0630` → 6300 |
| chisechar | `{book}={charID}` | `kyu=6301` |
| hngcard | `{fcode}-{(int)glyph_num}` | `47-630` |

由这些值生成的链接：

| 用途 | URL |
|---|---|
| 字形图像 → CHISE 字形页 | `http://www.chise.org/est/view/character/repi.hng-{chisechar}` |
| 「N例」→ HNG 卡片 | `http://www.chise.org/est/view/hng-card/rep.id={hngcard}` |
| 见出し字 → CHISE | `http://www.chise.org/est/view/character/{entry}` |
| 大字典号 → CHISE | `http://www.chise.org/est/view/character/a2.daijiten={djt}` |
| 大漢和号 → CHISE | `http://www.chise.org/est/view/character/rep.daikanwa={dkw 去掉首字母 M}` |

（源码注释里有「なぜこう書いたか忘れてた！」一句，说明卡片号算法缺少文档。）

### 4.4 排序

- `/all`：先用 `orderBy('date_order')`（**字符串排序**）取得书目，按类型分组；再在每个类型内用 `array_multisort` 按 `date_order`、fcode 排序。2019-08 加入了「同年按 fcode」。因此**类型键在 JSON 中的出现顺序**取决于字符串排序，而类型内部的书目顺序是正确的年代顺。
- v2：2026-10 修正为 `(int)date_order` 数值比较，同年按 fcode。

---

## 5. API

API 路由在 `routes/api.php`，统一前缀 `/api`，限流 60 次/分钟（`throttleApi('60,1')`），`api/*` 的异常一律返回 JSON。

### 5.1 端点一览

| 端点 | 作用 | 使用者 |
|---|---|---|
| `GET /api/v1/search/character/{kanji}` | 返回所有匹配的 main 行（Eloquent 模型数组） | — |
| `GET /api/v1/search/character/{kanji}/all` | **前端唯一使用的检索接口**：见出し字信息 + 按类型、文献分组的全部字形 | 旧 GUI |
| `GET /api/v1/search/character/{kanji}/{book}` | 指定文献的 JOIN 结果 | — |
| `GET /api/v1/booklist` | 全部书目 | 旧 GUI（启动时） |
| `GET /api/v2/search/character/{kanji}` | 面向外部应用的扁平结果，带 CORS | 外部应用「glyph explorer」（2022-09 起） |

### 5.2 `/all` 的响应结构

```json
{
  "chars": { "id": 157, "entry": "京", "variants": "亰", "djt": "00157", "dkw": "M00299", "ucs": "4EAC", "created_at": "2021-03-16 17:15:36", "updated_at": "2021-03-16 17:15:36" },
  "CP": { "tsu": [ … ] },
  "CM": { "keg": [ { …main 与字形表 JOIN 后的列…, "fcode": 2, "chisechar": "keg=30", "hngcard": "2-3", "date_order": "513" } ], "kyd": [ … ] },
  "JM": { … }, …
}
```

- 类型键的出现顺序由字符串排序决定，「京」的结果中 `CP` 排在 `CM` 前面（实测）。
- 实际响应中非 ASCII 字符以 `\uXXXX` 形式输出（§5.4），上例为便于阅读写成了汉字。
- JOIN 行里同名的列（`id`、`created_at`、`updated_at`）取字形表的值（实测）。生产数据库的时间戳为 2021-03-16（最后一次重新导入数据的时间）。
- 查不到时控制器返回 `null`，Laravel 输出 **HTTP 200 + 空的响应体**（`Content-Type: text/html`）（实测）。前端靠「响应体为空」判断无结果。

### 5.3 v2 的响应结构

```json
{
  "status_code": 200,
  "search_results": 6,
  "list": [
    [ {
      "id": "keg_00157",
      "character": "京",
      "unicode": "U+4EAC",
      "source": { "name": "S2067華厳経巻十六", "type": "公的", "content": "南北朝写本", "short_name": "S2067", "date": "513" },
      "thumbnail_url": "https://search.hng-data.org/image/keg/0003",
      "manifest_url": "",
      "link": "https://search.hng-data.org/search/京",
      "creator": "HNG保存会",
      "rights": "",
      "rights_url": "https://www.hng-data.org/index.ja.html"
    } ]
  ]
}
```

特点：

- 字段语义与命名不一致：`source.type` 实际是「公／私」，`source.content` 是「区分」，`source.date` 是 `date_order`。
- `thumbnail_url`、`link` 硬编码为 `https://search.hng-data.org`，所以这两类 URL 一旦被外部引用就必须长期有效。
- 查不到时返回 **HTTP 400 + `{"status_code":"400"}`**（状态码是字符串）。
- 只有 v2 带 `Access-Control-Allow-Origin: *`（包括 400 响应）；v1 不带。

### 5.4 序列化细节（实测）

- PHP `json_encode` 默认行为：非 ASCII 字符转成 `\uXXXX`（补充平面字符用代理对），`/` 转成 `\/`。
- 响应头为 `Content-Type: application/json`（不带 charset）、`Cache-Control: no-cache, private`。
- Eloquent 模型输出的 `id` 是整数（`157`），而 JOIN 查询结果里的 `id` 是字符串（`"00157"`）。
- 时间戳格式由 `App\HNG::serializeDate()` 固定为 `Y-m-d H:i:s`（为了在升级到 Laravel 7+ 后保持 5.5 的格式）。

### 5.5 安全方面的问题

- `/api/v1/search/character/{kanji}/{book}` 把 `{book}` 直接当作表名拼进 JOIN，任何表名都可以查询，包括 `users`、`sessions`、`cache` 等 Laravel 系统表。表不存在时返回 500 `{"message": "Server Error"}`。
- `ImageController` 直接用路径参数拼出文件路径（`storage_path('app/images/'.$book.'/'.$filename.'.png')`），没有对文献 ID 做白名单校验；因此书目中已删除的 khh 文献图片（`/image/01_khh/*`）仍可访问。
- LIKE 通配符未转义（§4.1）。

---

## 6. 图像提供

- 路由 `GET /image/{book}/{filename}` → `ImageController::show`：由 PHP 读取 `storage/app/images/{book}/{filename}.png` 并返回，不存在时 404。代码注释写明：直接由 PHP 返回比让 web 服务器提供静态文件更重，但便于控制逻辑。
- 图像约 5 万张、1.2 GB，全部纳入 Git 仓库，部署时随 `git clone` 一起取得。
- 图像与数据行并不完全对应（改版时统计）：有数据行但没有图片 75 行（界面上表现为破图），有图片但没有数据行 363 张（不含没有字形表的 skj、wkf）。原因包括命名不一致（`0957` 与 `0957a/b`）、数据漏录、文件名异常（全角数字 `019７`、`yyyy` 等）。

---

## 7. 前端（Vue 2 + Vuetify）

### 7.1 页面与路由（`resources/assets/js/router/index.js`）

| 路径 | 组件 | 说明 |
|---|---|---|
| `/` | Home | 使用说明 + 检索框 |
| `/search/:hanzi` | Home | 检索结果（与首页同一组件） |
| `/about` | About | 使用说明（内容与首页说明相同） |
| `/*` | Home | 任何其他路径都显示首页（没有 404） |

服务端对 `/image/...` 以外的所有路径都返回同一个 Blade 页面（`<html lang="ja">`，标题「漢字字体規範史データセット単字検索」，内含 GA 代码）。

### 7.2 检索流程

1. 应用启动时请求 `/api/v1/booklist`，把书目存为 `bookList[id]`。
2. 用户在页头检索框（小屏幕时隐藏）或首页检索框输入并按 Enter / 检索按钮 → 路由跳转到 `/search/{输入}`。
3. 路由变化时请求 `/api/v1/search/character/{输入}/all`；响应体非空则显示结果，空则保持无结果状态（没有「找不到」的提示）。
4. 输入为空时清除结果。

### 7.3 结果显示

- 顶部 `CharField`：见出し字（链接到 CHISE）、大字典号、大漢和号（均链接到 CHISE）。只显示 `chars`（第一条匹配）的信息。
- 下面按 **中国写本、中国版本、日本写本、日本版本、韓国資料、その他資料** 6 类固定顺序分段，每段内是各文献的卡片（橙色系底色 `orange lighten-5` / `amber lighten-3`）：
  - 卡片标题为文献略称，悬停时 tooltip 显示「『文献名』(年代) 標準 公／私」；
  - 卡片内是该文献的字形图像（80px），点击跳转 CHISE 字形页；
  - 图像下方「N例」链接到 HNG 卡片。
- 手机宽度（Vuetify `xs`）时，每类改为一行横向滚动。
- 只有「按类型分组」一种视图；没有按年代排列、多字对比、文献浏览等功能。

### 7.4 视觉与其他

- 主题色：primary `#AF3648`（印章红）、secondary `#C98184`、背景 `#EDEBE0`（和纸色）；Material Design Icons。
- 页脚：「©2019 漢字字体規範史データセット保存会」，链接到 `www.hng-data.org`。
- 界面只有日语；没有多语言。
- `favicon.ico` 是 0 字节的空文件；`robots.txt` 只禁止 `/img/`。
- 统计使用 Universal Analytics（`UA-139944811-1`），该服务已于 2023 年停止，之后实际上不再收集数据。
- 首页使用说明的要点（原文为日语）：输入一个汉字后检索；结果按 6 类显示字形图像；图像上方为文献略称（链接到 hng-data.org 的文献一览）；点击图像显示字形详细信息；图像下方为用例数，点击显示卡片图像。

---

## 8. 质量与已知问题

### 8.1 测试

2026-10 升级时补写了 `tests/Feature/SearchApiTest.php`（8 个用例）：v1 不带 CORS、v1 匹配异体字、`/all` 按类型分组、v2 带 CORS 和 Unicode、v2 同年按 fcode 排序、v2 按数值年代排序、v2 查不到返回 400、时间戳格式保持旧版。此前没有自动化测试。

### 8.2 数据层面的问题（改版时的全量审查，详见新系统 `docs/open-questions.md`）

| 编号 | 问题 | 规模 / 例 |
|---|---|---|
| Q1 | 字形表第 3 列 `glyphs` 的含义没有文档 | 统计显示：同一卡片号有多行时 `glyphs` = 该卡片号的行数（48,705 / 48,713 行符合）；只有 1 行时，`glyphs=0` 对应用例数 1、`glyphs=1` 对应用例数大于 1；有 8 行例外 |
| Q2 | 「市」有两条记录（02797、02799，大字典号、大漢和号不同） | 疑为其中一条本应是「巿」（U+5DFF） |
| Q3 | main.tsv 的 `ucs` 列有错误 | 2 处与 `entry` 的实际码位不符（虔、説） |
| Q4 | 同一卡片登记给两个字 | hok/0263 同时登记为「末」和「龜」 |
| Q5 | 图像与数据行不对应 | 42 本文献；有数据无图 75 行、有图无数据 363 张 |
| Q6 | 非标准的大字典 / 大漢和编号 | 117 条大字典号不是 5 位数字（其中 97 条为空，其余如 `02984x`、`03712y5`）；部分大漢和号带撇号或为空；拼成的 CHISE 链接可能无效 |
| Q7 | 一个字同时是见出し字和异体字 | 14 个字（如 状 / 狀），旧界面无法区分字形属于哪个见出し字 |
| Q8 | 数据许可未在检索站标明 | 站点只有版权声明；HNG 的 GitLab 仓库 README 写明 CC BY-SA 4.0 或 GPL v2+ |

### 8.3 系统层面的问题小结

1. **检索语义不精确**：LIKE 通配符、排序规则带来的误命中（`_`、补充平面汉字）；只能检索一个字的情况下也接受任意字符串。
2. **结构性限制**：一书一表，检索需要 61 次 JOIN；全部字段为字符串；年代按字符串排序。
3. **API 设计**：v1 是内部实现细节的直接暴露（ORM 模型、JOIN 结果）；v2 字段语义混乱；查不到时的返回方式各不相同（200 空响应 / 400 / 500）。
4. **安全**：表名注入式的任意表读取；图片路径无白名单。
5. **前端**：只有一种视图；无 404；无多语言；无文献浏览；见出し字信息只显示第一条；统计服务已失效。
6. **运维**：1.2 GB 图片放在 Git 仓库中；由 PHP 逐张返回图片；依赖单台服务器。
7. **面向机器的利用**：只有为特定外部应用设计的 v2，没有公开的 API 文档、结构化数据或面向 AI 的入口。

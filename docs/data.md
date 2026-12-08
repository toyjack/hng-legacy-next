# 数据

数据源是 `data/tsv/`，构建时由 `bun run data`（`scripts/build-data.ts`）生成 `src/generated/hng-data.json`。修改数据只改 TSV，然后重新生成；生成时打印的 `!` 警告就是数据问题清单。

## main.tsv —— 见出し字（5,527 行）

有表头，列名为日文：

| 列 | 字段 | 说明 |
|---|---|---|
| 見出し文字 | `entry` | 见出し字，全部为 1 个码位的汉字 |
| 異体字 | `variants` | 异体字，直接连写（如 `亰`），没有分隔符 |
| 統合ID | `id` | 主键。`02366`、`02366b`、`02366c` 是同一字的不同行；另有 `M…`（大漢和号）、`S00066`（々）、`…x`/`…y5` 等形式 |
| 大字典 | `djt` | 大字典号；117 条不是 5 位数字（见 open-questions Q6） |
| 大漢和 | `dkw` | 大漢和号，`M` + 5 位；少数带撇号或为空 |
| UCS | `ucs` | 码位十六进制；有 2 处错误（Q3），新代码一律由 `entry` 计算 |

- 同一个见出し字可以有多行（`富` = 02366/02366b/02366c）。`results.ts` 把它们合并成一个 headword。
- 一个字可以既是见出し字又是别的字的异体（`状`↔`狀`，共 14 个），见 Q7。

## books.tsv —— 文献（63 本）

**没有按表头导入**：旧系统把表头行当成了一本 id=`ID` 的书，冻结的 `/api/v1/booklist` 仍要输出它（`Dataset.legacy_header_book`）。新代码中 `books` 不含它。

| 列 | 字段 | v3 字段 | 说明 |
|---|---|---|---|
| No. (code) | `no` | `fcode` | 如 `31 (H12)`；`(Hnn)` 的数字是 HNG 卡片的文献代码 |
| ID | `id` | `id` | 3 字母代码，也是字形表文件名和图片文件夹名 |
| 区分 | `kubun` | `category` | 南北朝写本、日本版本… |
| 文献名 | `name` | `name` | |
| 地域種別 | `type` | `type` | `CM` 中国写本、`CP` 中国版本、`JM` 日本写本、`JP` 日本版本、`K` 韩国资料、`X` 其他 |
| 略称 | `short_name` | `short_name` | |
| 作成順 | `date_order` | `date_order` | 排序用年份（整数，但旧库是字符串列） |
| 作成年代 | `date` | `date` | 显示用，如 `754-755`、`9-10C`、`初唐` |
| 標準 | `normal_type` | `standard` | `標準` 或空 |
| 公／私 | `koushi` | `official` | `公的`→public、`私的`→private、空→null |
| 所蔵 | `shozo` | `holder` | |

**年代顺序**：`date_order` 按整数升序，相同时按 fcode 升序（`sort.ts`）。按字符串排序会把 `1050` 排在 `513` 前面——旧 v1 `/all` 的类型键顺序恰好依赖这个错误顺序，已在 legacy 中照搬。

skj、wkf 有书目和图片，但没有字形表，检索时跳过。

## sub/{book}.tsv —— 字形表（61 个，共 48,719 行）

无表头，4 列：

| 列 | 字段 | v3 字段 | 说明 |
|---|---|---|---|
| 1 | `id` | `main_id` | 对应 main.id |
| 2 | `glyph_num` | `glyph_num` | 卡片号 + 可选后缀，如 `0630a`；也是图片文件名 |
| 3 | `glyphs` | `glyphs` | 含义未确认（Q1），原样输出 |
| 4 | `occerrences`（拼写错误照搬） | `occurrences` | 该字形在书中的用例数（旧 GUI 的「N例」） |

- 行顺序 = 旧系统插入顺序 = GUI 中同一本书内的显示顺序。
- `glyph_num` 末位 `a/b/c` 决定 CHISE 字 ID：`0630a` → `kyu=6301`，`0630` → `kyu=6300`（`chise.ts`）。
- hngcard = `{fcode}-{(int)glyph_num}`，如 `47-630`。

## 图片

- 共 50,762 张 PNG，存放在 R2 `hng-glyphs/{book}/{glyph_num}.png`，地址为 `https://hng-img.kojisho.com/...`。
- `01_khh`（677 张）有许可问题：保存在桶里，但**本应用任何入口都不得暴露**（书目中没有这个 id，`legacyImageTarget` 和 v3 都只认书目里的 id）。
- 图片和数据行不一致的情况见 [`data-issues/image-mismatch.md`](data-issues/image-mismatch.md)（Q5）。

## 已知数据问题

详见 [`open-questions.md`](open-questions.md)。`bun run data` 会报告其中可自动检测的部分（ucs 错误、同一书内卡片号重复、无数据表的书等）。

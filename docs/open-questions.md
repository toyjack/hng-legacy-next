# 待解决问题

由 2026-12-09 的全量 QA 产生。每条都附数据样本，需要项目负责人（或 漢字字体規範史データセット保存会）判断。
**Agent 不要自行修改 `data/tsv/` 或 R2 上的图片来「修复」这些问题**；确认后按「处理方式」执行，并把条目移到文末「已解决」。

状态：⬜ 未决　🟡 有倾向，待确认　✅ 已解决

---

## Q1 ⬜ 字形表第 3 列 `glyphs` 的含义

旧代码只原样存储这一列，没有任何说明。数据统计结果：

| 情形 | 规律 | 符合行数 |
|---|---|---|
| 同一卡片号（`0630a/b/c` 的数字部分）有多行 | `glyphs` = 该卡片号下的字形行数 | 48,705 / 48,713（含下面两种） |
| 卡片号只有 1 行，`glyphs=0` | 用例数 `occerrences` = 1 | 15,821（例外 1：nto/1091「々」occ 24） |
| 卡片号只有 1 行，`glyphs=1` | 用例数 > 1 | 28,876 |
| 非数字 | 只出现在 main `S00066`「々」：`〓`×4、`部外`×2 | 6 |

不符合规律的 8 行：

```
hok/0263  末(04712) glyphs=0  同卡片号 2 行   ← 见 Q4，编号错误
hok/0263  龜(14887) glyphs=0  同卡片号 2 行
ini/1092  此(05644) glyphs=2  同卡片号 1 行
kmi/0331a 度(02944) glyphs=2  同卡片号 1 行
kyd/1490  和(01263) glyphs=2  同卡片号 1 行
kyd/1494  圍(01641) glyphs=2  同卡片号 1 行
mam/0485a 唯(01349)  glyphs=1  同卡片号 2 行
mam/0485b 唯(01349b) glyphs=1  同卡片号 2 行
```

现状：v3 字段 `glyphs` 原样输出字符串，不做解释（`src/lib/hng/results.ts` `Glyph.glyphs`，OpenAPI 同）。
处理方式：确认含义后，补充 `results.ts` 与 `src/lib/v3/openapi.ts` 的字段说明；如需在 GUI 展示，再加派生字段。

## Q2 🟡 「市」的两个大字典号是否应为两个字

```
main 02797  entry=市  variants=巿  djt=02797  dkw=M08772  ucs=5E02   字形：gok/0116（1 例）
main 02799  entry=市  variants=     djt=02799  dkw=M08775  ucs=5E02   字形：16 本书，如 gok/0689、tsu/0674…
```

疑点：02799 / M08775 可能本应是「巿」（U+5DFF），被录成了「市」。
现状：`results.ts` 的 `headwords()` 按见出し字字符串合并 main 行，所以检索「市」只显示一个 headword（大字典号取 02797），02799 的号码不显示。
处理方式：
- 若 02799 应为「巿」：修改 `data/tsv/main.tsv`（entry 与 ucs），无需改代码。
- 若确为两个「市」：把 `headwords()` 的合并键改为 `entry + djt`，并更新 `results.test.ts`。

**2026-12-21**：负责人决定暂缓，留作待办，之后确认。

## Q3 ⬜ main.tsv 的 ucs 列有两处错误

```
main 10269 虔  ucs=458D  实际 U+8654   （458D 是其异体「䖍」）
main 11025 説  ucs=8654  实际 U+8AAC   （8654 是「虔」）
```

现状：v3/GUI/MCP 由见出し字计算码位，不受影响；冻结的 v1 原样输出 ucs 列（与旧生产一致）。`bun run data` 会报警告。
处理方式：修正 `main.tsv` 后，v1 输出会随之变化，与旧生产不再字节一致。请决定是否修正（修正后需要在 `src/lib/legacy/api.test.ts` 或 parity 中记录这一有意偏差）。

## Q4 🟡 hok/0263 同时登记给「末」和「龜」

```
hok.tsv: 04712(末) 0263 0 1
         14887(龜) 0263 0 1
```

人工看图：`hok/0263.png` 是「龜」；hok 文件夹里没有数据行对应的 `0514.png` 看起来是「末」。
处理方式：确认后把 hok.tsv 中「末」那行的 0263 改为 0514（并核对 glyphs/用例数）。`bun run data` 目前会报警告。

**2026-12-21**：负责人决定先询问保存会，回复前不改数据。已再次看图确认（0263＝龜、0514＝末；邻号 0513＝枳、0515＝本）。询问草稿：[`data-issues/hok-0263-inquiry.md`](data-issues/hok-0263-inquiry.md)。改数据后需更新数据集下载版本（`DATASET_VERSION`）。

## Q5 ⬜ 图片与数据行对不上（42 本文献）

完整清单：[`data-issues/image-mismatch.md`](data-issues/image-mismatch.md)（由 `scripts/image-report.ts` 生成）。
- 有数据行但没有图片：75 行 → GUI 显示破图。
- 有图片但没有数据行：363 张（另有 skj 588 张、wkf 491 张，这两本没有数据表）。

典型样本：

| 类型 | 样本 |
|---|---|
| 命名不一致 | hos 数据 `0957 周`，图片 `0957a`、`0957b`；hok 数据 `0624a/0624b 綵`，图片只有 `0624` |
| 疑似漏录 | kae 约 170 张图片没有数据行 |
| 文件名异常 | myz `019７`（全角 7）、kyd `yyyy`、`01488a`，ink `085`，skk `020` |

处理方式：逐本核对后修正 TSV 或重命名图片（R2 上也要同步：`scripts/upload-images.ts --only <book>`），再重新生成报告。
GUI 端可考虑图片加载失败时显示占位，而不是猜测文件名（不要做 `0957` → `0957a` 之类的自动回退，除非负责人同意）。

## Q6 ⬜ 非标准的大字典号 / 大漢和号是否生成 CHISE 链接

```
djt 非 5 位数字：117 条，如 02984x（8）、03712y5（5）、07329x3（6）、S00066（1）、空（97）
dkw 带撇号：M15364'（概 05254/05254b）、M25081'（程）、M32189'（薩 10163/10163b）
dkw 为空：M53244 啷、M61971 𡁠
```

现状：照搬旧 GUI，直接拼进 `a2.daijiten=…` / `rep.daikanwa=…`（空值不生成链接）。带后缀或撇号的号码在 CHISE 上很可能打不开。
处理方式：确认 CHISE 的写法；若无法对应，在 `src/lib/hng/chise.ts` / `results.ts` 中对这些号码返回 `null`。

## 已解决

## Q8 ✅ 数据许可

**2026-12-09 查到的情况**（gitlab.hng-data.org 已恢复，用 GitLab API 读取）：
- `HNG/hng-basic-data`（各文献的元数据和代表字形图片）、`HNG/hng-cards_*`（石塚漢字字体資料卡片图片）、`HNG/hng-kiridashi-data` 的 README 都写着同一段许可：**CC BY-SA 4.0，或 GNU GPL v2 及以后版本（二选一）**。
- 这些仓库都没有 LICENSE 文件，GitLab 也没识别出许可；README 提到的 `COPYING` 文件不存在。`HNG/hng-data` 没有 README。
- 本站用的 `data/tsv`（来自旧项目）和 R2 里的字形图片，是否就是上述仓库的数据，需要负责人确认。
- 如果采用 CC BY-SA 4.0：署名 + 相同方式共享，改作品要用相同许可；`LICENSE` 可设为 `"CC-BY-SA-4.0"`，并在概要页、页脚、llms.txt、JSON-LD 标明许可链接。


hng-data.org 只有「© 漢字字体規範史データセット保存会」，未写明许可协议；gitlab.hng-data.org 当时无法访问（遭受攻击）。
现状：`src/lib/site.ts` 中 `LICENSE = null`，v3/MCP 输出 `license: null`。
处理方式：确认后只改 `LICENSE` 一处；数据集下载功能（roadmap 后续）以此为前提。

**结论（2026-12-09，负责人）**：采用 CC BY-SA 4.0。`src/lib/site.ts`：`LICENSE = "CC-BY-SA-4.0"`、`LICENSE_URL`；v3 `meta` 增加 `license_url`（OpenAPI 已同步）；概要页、页脚、llms.txt、Markdown、MCP 说明、JSON-LD 都标明。

## Q7 ✅ 一个字既是见出し字又是别的字的异体

检索时会同时返回多个 headword，字形混在同一本书的列表里（与旧版行为一致）：

```
状 → 状(entry, 2 个字形) + 狀(variant, 19 个字形)
氷 → 氷(entry, 5) + 冰(variant, 8)
屡 → 屡(entry, 3) + 屢(variant, 12)
斎 → 齋(variant, 10) + 齎(variant, 2)       ← 一个异体对应两个见出し字
总计 15 个检索字符命中多个不同见出し字。除上述只作异体字的「斎」外，兼具见出し字和异体字身份的共 14 个：氷 勅 嚢 囊 屡 遍 戻 戾 栢 状 狀 疎 蔔 駈
另：main 02504b 屡 的 variants 包含它自己（屡）。
```

**结论（2026-12-09，负责人确认原型定稿）**：检索语义不变，仍返回所有命中的见出し字。GUI 单字页给每个见出し字编号，字形右上角用颜色标出所属见出し字，并加一行说明（只在命中多个见出し字时显示）。实现见 `src/components/glyph.tsx`（`HeadwordMarks`）和 `src/app/[locale]/search/[q]/page.tsx`。

## 2026-12-20 正毘178

正毘178（sab）原表 8C初／801 在新版已按 800 处理，详见 e0268e5。原表保持不变，若上游更新需复核该映射。

# 冻结的 v1 / v2 API

旧系统 `search.hng-data.org`（Laravel）的 API 由本应用逐字节重新实现。外部「glyph explorer」在用 v2，所以**响应字节、状态码、关键响应头都不能变**。代码在 `src/lib/legacy/`，所有怪异行为都是有意照搬的。

> 规则：不要在这里修 bug、改字段名、改排序或加字段。新需求一律做在 v3。

## 端点

| 端点 | 行为 |
|---|---|
| `GET /api/v1/search/character/{kanji}` | 匹配的 main 行数组（Eloquent 模型：`id` 为整数，如 `157`） |
| `GET /api/v1/search/character/{kanji}/all` | 旧 GUI 使用的接口：`{chars, CM:{book:[…]}, …}`；查不到时返回 **200 + 空的 `text/html` 响应体** |
| `GET /api/v1/search/character/{kanji}/{book}` | 该书的 JOIN 行（`id` 为字符串 `"00157"`）；书不存在或没有字形表时返回 **500** `{"message": "Server Error"}`（缩进格式） |
| `GET /api/v1/booklist` | 全部书目，第一条是表头行（id=`ID`） |
| `GET /api/v2/search/character/{kanji}` | 带 CORS；查不到时返回 **400** `{"status_code":"400"}`（字符串） |
| `GET /image/{book}/{file}` | 不属于 API，但旧 URL 必须可用：308 重定向到 R2，自动补 `.png` |

## 从生产环境核实过的细节

- 序列化为 PHP `json_encode`：非 ASCII 转成小写 `\uXXXX`（补充平面字符用代理对），`/` 转成 `\/`（`json.ts`）。
- 响应头：`Content-Type: application/json`（不带 charset）、`Cache-Control: no-cache, private`；只有 v2 带 `Access-Control-Allow-Origin: *`（包括 400 响应）。
- JOIN 行里同名列（`id`、`created_at`、`updated_at`）取字形表的值，位置保持在第一次出现的地方。
- `/all` 中类型键的顺序按 `date_order` **字符串**排序；同一类型内按整数年代、再按 fcode。
- v2 的 `source.type` = 公/私、`source.content` = 区分、`source.date` = date_order；`thumbnail_url` 和 `link` 硬编码为 `https://search.hng-data.org`。
- `created_at`/`updated_at` 固定为 `2026-12-08 00:00:00`（`LEGACY_TIMESTAMP`；真实值已不存在，比对时忽略）。
- 匹配使用 legacy 模式（`collation.ts`），包括 `_` 匹配所有字这类行为。
- 路径参数按 PHP `rawurldecode` 解码（`params.ts`）。

## 有意的偏差

- `/{kanji}/{book}`：旧版把 `{book}` 直接当表名，因此能读到 `users`、`sessions` 等表。新版只允许有字形表的书目 id，其余一律返回旧版「表不存在」时的 500。
- `/image/01_khh/*`：旧版可以访问，新版返回 404（许可问题）。

## 如何验证

- `bun test`：`src/lib/legacy/api.test.ts` 包含移植自旧 `SearchApiTest` 的用例和 8 个 golden 比对（`tests/fixtures/legacy/*.body` + `*.meta.json`）。
- `bun run parity -- --next http://localhost:3000`：抽样请求旧生产环境并逐项比对（旧 API 限流 60 次/分钟，脚本按 1.1 秒/次控制节奏，约 3–4 分钟）。报告写入 `parity-report.json`（已加入 .gitignore）。

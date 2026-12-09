# v3 API

公开、规范的新 API。权威定义是 `src/lib/v3/openapi.ts`（运行时提供 `/api/v3/openapi.json`），本文只说明约定。

## 端点

| 端点 | 视图模型函数 |
|---|---|
| `GET /api/v3/characters/{char}?type=&from=&to=` | `getCharacterResult` |
| `GET /api/v3/search?q=京東&type=&from=&to=` | 对每个字调用 `getCharacterResult` |
| `GET /api/v3/compare?chars=京東&type=&from=&to=` | `compareCharacters` |
| `GET /api/v3/books?type=&from=&to=` | `listBooks` |
| `GET /api/v3/books/{id}` | `getBook` |
| `GET /api/v3/books/{id}/glyphs?page=&per_page=` | `getBookGlyphs`（默认每页 100，最多 500） |
| `GET /api/v3/openapi.json` | OpenAPI 3.1 |

## 约定

- 成功：`{ "data": …, "meta": { attribution, source_url, license, license_url, dataset_generated_at } }`（`license` 为 SPDX id `CC-BY-SA-4.0`）。
- 错误：`{ "error": { "code": "bad_request" | "not_found", "message": "…" } }`，状态码 400 / 404。
- CORS 对所有来源开放（`*`），支持 OPTIONS 预检。
- 缓存：`public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800`（数据只在部署时变化）。
- 字段一律 snake_case。
- 检索词先经过 `normalizeQuery`（NFC、去掉异体字选择符），多字查询会去重、忽略空白，最多 20 个字。
- 筛选参数：`type` 可以逗号分隔或重复出现，不区分大小写；`from`/`to` 是对 `date_order` 的闭区间。
- 所有绝对 URL 以 `SITE_URL` 开头（默认 `https://hng-next.kojisho.com`），图片 URL 以 `NEXT_PUBLIC_IMAGE_BASE` 开头（默认 `https://hng-img.kojisho.com`）。

## 修改 v3 的步骤

1. 改 `src/lib/hng/results.ts`（形状和逻辑），补 `results.test.ts`。
2. 同步 `src/lib/v3/openapi.ts` 的 schema（`additionalProperties: false`，漏写字段测试会失败）。
3. 需要新端点时：在 `src/lib/v3/api.ts` 写处理函数，在 `src/app/api/v3/.../route.ts` 加一行转发和 `OPTIONS`。
4. 在 `src/lib/v3/api.test.ts` 加用例（`conforms()` 对照 OpenAPI 校验）。
5. MCP 工具（第 7 步之后）要同步更新。

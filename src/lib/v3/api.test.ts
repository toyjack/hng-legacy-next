import { describe, expect, test } from "bun:test";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { getHngData } from "@/lib/hng/dataset";
import { compareCharacters, getCharacterResult } from "@/lib/hng/results";
import * as api from "./api";
import { openapi } from "./openapi";

const data = await getHngData();
const base = "https://hng-next.kojisho.com/api/v3";

const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
ajv.addSchema({ $id: "openapi", components: openapi.components });

/** Validate a body against the documented schema of a path's status code. */
function conforms(path: keyof typeof openapi.paths, status: string, body: unknown) {
  const responses = openapi.paths[path].get.responses as Record<string, { content: { "application/json": { schema: unknown } } }>;
  const schema = JSON.parse(JSON.stringify(responses[status]!.content["application/json"].schema).replaceAll('"#/components', '"openapi#/components'));
  const validate = ajv.compile(schema);
  const ok = validate(body);
  if (!ok) console.error(JSON.stringify(validate.errors?.slice(0, 5), null, 2));
  expect(ok).toBe(true);
}

async function call(fn: (d: typeof data, r: Request) => Promise<Response>, path: string) {
  const res = await fn(data, new Request(base + path));
  return { res, body: (await res.json()) as { data?: unknown; meta?: unknown; error?: { code: string } } };
}

describe("v3 conventions", () => {
  test("envelope, CORS, caching, attribution", async () => {
    const { res, body } = await call(api.getCharacter, `/characters/${encodeURIComponent("京")}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(res.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(res.headers.get("cache-control")).toContain("s-maxage=");
    expect(body.meta).toMatchObject({ attribution: "© 漢字字体規範史データセット保存会", source_url: "https://www.hng-data.org/", license: null });
  });
});

describe("GET /characters/{char}", () => {
  test("200 is exactly the shared view model", async () => {
    const { body } = await call(api.getCharacter, `/characters/${encodeURIComponent("富")}?type=CM,JM&from=600`);
    conforms("/characters/{char}", "200", body);
    expect(body.data).toEqual(JSON.parse(JSON.stringify(getCharacterResult(data, "富", { types: ["CM", "JM"], from: 600 }))));
  });
  test("supplementary characters", async () => {
    const astral = data.mainById.find((m) => m.entry.codePointAt(0)! > 0xffff)!.entry;
    const { res, body } = await call(api.getCharacter, `/characters/${encodeURIComponent(astral)}`);
    expect(res.status).toBe(200);
    conforms("/characters/{char}", "200", body);
  });
  test.each([
    ["not in the dataset", "/characters/a", 404, "not_found"],
    ["more than one character", `/characters/${encodeURIComponent("京東")}`, 400, "bad_request"],
    ["empty", "/characters/", 400, "bad_request"],
    ["unknown type", `/characters/${encodeURIComponent("京")}?type=ZZ`, 400, "bad_request"],
    ["from > to", `/characters/${encodeURIComponent("京")}?from=900&to=800`, 400, "bad_request"],
    ["non-integer year", `/characters/${encodeURIComponent("京")}?from=8c`, 400, "bad_request"],
    ["malformed escape", "/characters/%E4%BA", 400, "bad_request"],
  ])("%s", async (_, path, status, code) => {
    const { res, body } = await call(api.getCharacter, path);
    expect(res.status).toBe(status);
    expect(body.error?.code).toBe(code);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    conforms("/characters/{char}", String(status), body);
  });
});

describe("GET /search and /compare", () => {
  test("search returns each character's result", async () => {
    const { body } = await call(api.search, `/search?q=${encodeURIComponent("京 東x京")}`);
    conforms("/search", "200", body);
    const d = body.data as { query: string; results: { char: string }[]; not_found: string[] };
    expect(d.query).toBe("京東x");
    expect(d.results.map((r) => r.char)).toEqual(["京", "東"]);
    expect(d.not_found).toEqual(["x"]);
  });
  test("compare is the shared grid", async () => {
    const { body } = await call(api.compare, `/compare?chars=${encodeURIComponent("京東")}&type=JM`);
    conforms("/compare", "200", body);
    expect(body.data).toEqual(JSON.parse(JSON.stringify(compareCharacters(data, ["京", "東"], { types: ["JM"] }))));
  });
  test("limits", async () => {
    expect((await call(api.search, "/search?q=")).res.status).toBe(400);
    const many = [...new Set(data.mainById.map((m) => m.entry))].slice(0, 21).join("");
    expect((await call(api.compare, `/compare?chars=${encodeURIComponent(many)}`)).res.status).toBe(400);
  });
});

describe("GET /books…", () => {
  test("list", async () => {
    const { body } = await call(api.books, "/books?type=k");
    conforms("/books", "200", body);
    expect((body.data as { books: { type: string }[] }).books.every((b) => b.type === "K")).toBe(true);
  });
  test("detail and 404", async () => {
    const ok = await call(api.book, "/books/kyu");
    conforms("/books/{id}", "200", ok.body);
    for (const id of ["nope", "01_khh", "ID"]) {
      const { res, body } = await call(api.book, `/books/${id}`);
      expect(res.status).toBe(404);
      conforms("/books/{id}", "404", body);
    }
  });
  test("glyph pages", async () => {
    const { body } = await call(api.bookGlyphs, "/books/kyu/glyphs?page=2&per_page=50");
    conforms("/books/{id}/glyphs", "200", body);
    expect(body.data).toMatchObject({ page: 2, per_page: 50, count: 50, has_more: true });
    expect((await call(api.bookGlyphs, "/books/kyu/glyphs?page=0")).res.status).toBe(400);
    expect((await call(api.bookGlyphs, "/books/nope/glyphs")).res.status).toBe(404);
  });
});

/**
 * Port of hng-legacy/tests/Feature/SearchApiTest.php, plus golden tests
 * against responses captured from the legacy production API.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { HngData, getHngData } from "@/lib/hng/dataset";
import type { Dataset, RawBook, RawGlyph } from "@/lib/hng/types";
import { v1All, v1Book, v1Booklist, v1Search, v2Search } from "./api";
import { phpJson } from "./json";
import { rawUrlDecode } from "./params";

const blank: RawBook = {
  no: "", id: "", kubun: "", name: "", type: "", short_name: "", date_order: "", date: "", normal_type: "", koushi: "", shozo: "",
};

function fixture(books: RawBook[], tables: Record<string, RawGlyph[]>): HngData {
  const dataset: Dataset = {
    meta: { generated_at: "", counts: { books: 0, main: 0, glyph_tables: 0, glyphs: 0 } },
    books,
    legacy_header_book: { ...blank, no: "No. (code)", id: "ID", date_order: "作成順" },
    main: [{ id: "00157", entry: "京", variants: "亰", djt: "00157", dkw: "M00299", ucs: "4EAC" }],
    glyph_tables: tables,
  };
  return new HngData(dataset);
}

const kyuBook: RawBook = {
  ...blank, no: "KYU (H12)", id: "kyu", kubun: "漢籍", name: "テスト文献", type: "日本写本", short_name: "テスト", date_order: "1",
};
const glyph = (glyph_num: string): RawGlyph => ({ id: "00157", glyph_num, glyphs: "1", occerrences: "1" });
const base = () => fixture([kyuBook], { kyu: [glyph("0630a")] });

const json = async (r: Response) => JSON.parse(await r.text());

describe("SearchApiTest port", () => {
  test("v1 search returns character without CORS header", async () => {
    const r = v1Search(base(), "京");
    expect(r.status).toBe(200);
    expect((await json(r))[0].entry).toBe("京");
    expect(r.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  test("v1 search matches variants", async () => {
    expect((await json(v1Search(base(), "亰")))[0].entry).toBe("京");
  });

  test("v1 all groups results by book type", async () => {
    const body = await json(v1All(base(), "京"));
    expect(body.chars.entry).toBe("京");
    expect(body["日本写本"].kyu[0].chisechar).toBe("kyu=6301");
    expect(body["日本写本"].kyu[0].hngcard).toBe("12-630");
  });

  test("v1 all keeps legacy a/b/c-only chisechar quirk for suffix d", async () => {
    const body = await json(v1All(fixture([kyuBook], { kyu: [glyph("0794d")] }), "京"));
    expect(body["日本写本"].kyu[0].chisechar).toBe("kyu=7940");
  });

  test("v2 search has CORS header and unicode", async () => {
    const r = v2Search(base(), "京");
    expect(r.headers.get("Access-Control-Allow-Origin")).toBe("*");
    const body = await json(r);
    expect(body.search_results).toBe(1);
    expect(body.list[0][0].unicode).toBe("U+4EAC");
    expect(body.list[0][0].thumbnail_url).toBe("https://search.hng-data.org/image/kyu/0630a");
  });

  test("v2 orders books with the same date by fcode", async () => {
    const data = fixture(
      [
        { ...blank, no: "63 (H47)", id: "tsu", name: "tsu", date_order: "1" },
        { ...blank, no: "31 (H12)", id: "kyu", name: "kyu", date_order: "1" },
      ],
      { kyu: [glyph("0630a")], tsu: [glyph("0001")] },
    );
    const body = await json(v2Search(data, "京"));
    expect(body.list[0][0].id).toBe("kyu_00157");
    expect(body.list[1][0].id).toBe("tsu_00157");
  });

  test("v2 orders books by numeric date", async () => {
    const data = fixture(
      [
        { ...kyuBook, date_order: "1050" },
        { ...blank, no: "10 (H11)", id: "khm", name: "khm", date_order: "675" },
      ],
      { kyu: [glyph("0630a")], khm: [glyph("0001")] },
    );
    const body = await json(v2Search(data, "京"));
    expect(body.list[0][0].id).toBe("khm_00157");
    expect(body.list[1][0].id).toBe("kyu_00157");
  });

  test("v2 search returns 400 for unknown character", async () => {
    const r = v2Search(base(), "xyz");
    expect(r.status).toBe(400);
    expect(r.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(await r.text()).toBe('{"status_code":"400"}');
  });

  test("timestamps use the legacy format", async () => {
    expect((await json(v1Search(base(), "京")))[0].created_at).toMatch(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
  });
});

describe("legacy quirks", () => {
  test("v1 all for an unknown character is an empty 200 HTML response", async () => {
    const r = v1All(base(), "xyz");
    expect(r.status).toBe(200);
    expect(r.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
    expect(await r.text()).toBe("");
  });

  test("v1 book on a non-glyph table is the Laravel 500, never another table's data", async () => {
    for (const table of ["users", "main", "books", "ID", "nosuch"]) {
      const r = v1Book(base(), "京", table);
      expect(r.status).toBe(500);
      expect(await r.text()).toBe('{\n    "message": "Server Error"\n}');
    }
  });

  test("v1 booklist starts with the books.tsv header row", async () => {
    expect((await json(v1Booklist(base())))[0].id).toBe("ID");
  });

  test("PHP json_encode escaping", () => {
    expect(phpJson({ a: "京/𠀋" })).toBe('{"a":"\\u4eac\\/\\ud840\\udc0b"}');
  });

  test("rawurldecode", () => {
    expect(rawUrlDecode("%E4%BA%AC")).toBe("京");
    expect(rawUrlDecode("%25")).toBe("%");
    expect(rawUrlDecode("100%")).toBe("100%");
    expect(rawUrlDecode("a+b")).toBe("a+b");
  });
});

/** Responses captured from https://search.hng-data.org on 2026-12-08. */
describe("golden: legacy production responses", async () => {
  const data = await getHngData();
  const dir = join(import.meta.dir, "..", "..", "..", "tests", "fixtures", "legacy");
  const stripTimestamps = (s: string) =>
    s.replace(/"(created_at|updated_at)":"[^"]*"/g, '"$1":"T"');

  const cases: [string, () => Response][] = [
    ["v1", () => v1Search(data, "京")],
    ["all", () => v1All(data, "京")],
    ["book", () => v1Book(data, "京", "kyu")],
    ["booklist", () => v1Booklist(data)],
    ["v2", () => v2Search(data, "京")],
    ["v2x", () => v2Search(data, "xyz")],
    ["allx", () => v1All(data, "xyz")],
    ["booknx", () => v1Book(data, "京", "nosuch")],
  ];

  for (const [name, run] of cases) {
    test(name, async () => {
      const meta = JSON.parse(readFileSync(join(dir, `${name}.meta.json`), "utf8"));
      const expected = readFileSync(join(dir, `${name}.body`), "utf8");
      const r = run();
      expect(r.status).toBe(meta.status);
      expect(r.headers.get("Content-Type")).toBe(meta.contentType);
      expect(r.headers.get("Access-Control-Allow-Origin") === "*").toBe(meta.cors);
      expect(stripTimestamps(await r.text())).toBe(stripTimestamps(expected));
    });
  }
});

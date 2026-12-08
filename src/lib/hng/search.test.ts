import { describe, expect, test } from "bun:test";
import { HngData, getHngData } from "./dataset";
import { collationEquals, collationLike } from "./collation";
import { findMain, joinBook, legacyMatches } from "./search";
import type { Dataset, RawBook } from "./types";

/** Same fixture as hng-legacy/tests/Feature/SearchApiTest.php, plus a few edge rows. */
function fixture(): HngData {
  const kyu: RawBook = {
    no: "KYU (H12)", id: "kyu", kubun: "漢籍", name: "テスト文献", type: "JM", short_name: "テスト",
    date_order: "1", date: "", normal_type: "", koushi: "", shozo: "",
  };
  const dataset: Dataset = {
    meta: { generated_at: "", counts: { books: 2, main: 3, glyph_tables: 1, glyphs: 3 } },
    books: [kyu, { ...kyu, id: "nog", no: "X (H99)" }],
    legacy_header_book: { ...kyu, id: "ID" },
    main: [
      { id: "00300", entry: "東", variants: "", djt: "", dkw: "", ucs: "6771" },
      { id: "00157", entry: "京", variants: "亰", djt: "00157", dkw: "M00299", ucs: "4EAC" },
      { id: "00200", entry: "亰", variants: "", djt: "", dkw: "", ucs: "4EB0" },
    ],
    glyph_tables: {
      kyu: [
        { id: "00200", glyph_num: "0700", glyphs: "1", occerrences: "3" },
        { id: "00157", glyph_num: "0630a", glyphs: "1", occerrences: "1" },
        { id: "00300", glyph_num: "0800", glyphs: "1", occerrences: "9" },
      ],
    },
  };
  return new HngData(dataset);
}

describe("findMain", () => {
  const data = fixture();
  test("rows come in primary-key order, not TSV order", () => {
    expect(data.mainById.map((m) => m.id)).toEqual(["00157", "00200", "00300"]);
  });
  test("entry match", () => {
    expect(findMain(data, "京", "standard").map((m) => m.id)).toEqual(["00157"]);
    expect(findMain(data, "京", "legacy").map((m) => m.id)).toEqual(["00157"]);
  });
  test("a variant matches its entry too", () => {
    expect(findMain(data, "亰", "standard").map((m) => m.id)).toEqual(["00157", "00200"]);
    expect(findMain(data, "亰", "legacy").map((m) => m.id)).toEqual(["00157", "00200"]);
  });
  test("standard mode needs exactly one code point", () => {
    expect(findMain(data, "京東", "standard")).toEqual([]);
    expect(findMain(data, "", "standard")).toEqual([]);
  });
  test("legacy mode keeps LIKE wildcards: '_' matches any row with variants", () => {
    expect(findMain(data, "_", "legacy").map((m) => m.id)).toEqual(["00157"]);
    expect(findMain(data, "_", "standard")).toEqual([]);
  });
  test("unknown character", () => {
    expect(findMain(data, "xyz", "legacy")).toEqual([]);
  });
});

describe("joinBook", () => {
  const data = fixture();
  test("rows follow glyph-table order", () => {
    expect(joinBook(data, "kyu", "亰", "standard").map((r) => r.glyph.glyph_num)).toEqual(["0700", "0630a"]);
  });
  test("books without a glyph table yield nothing", () => {
    expect(data.hasGlyphTable("nog")).toBe(false);
    expect(joinBook(data, "nog", "京", "standard")).toEqual([]);
  });
});

describe("generated dataset", async () => {
  const data = await getHngData();
  test("counts", () => {
    expect(data.books).toHaveLength(63);
    expect(data.mainById).toHaveLength(5527);
    expect(Object.keys(data.glyphTables)).toHaveLength(61);
    expect(data.legacyHeaderBook.id).toBe("ID");
  });
  test("every book has a known type", () => {
    for (const b of data.books) expect(["CM", "CP", "JM", "JP", "K", "X"]).toContain(b.type);
  });
  test("number of books per character", () => {
    const books = (ch: string) => data.books.filter((b) => joinBook(data, b.id, ch, "standard").length > 0).length;
    expect(findMain(data, "京", "standard")[0]?.entry).toBe("京");
    expect(books("京")).toBe(6);
    expect(books("東")).toBe(33);
    expect(books("一")).toBe(61);
  });
  test("legacy fast path agrees with the full LIKE matcher", () => {
    for (const m of data.mainById.filter((x) => x.variants !== "").slice(0, 300)) {
      for (const q of [...Array.from(m.variants), m.entry, "京", "ｶ"]) {
        expect(legacyMatches(m, q)).toBe(collationEquals(m.entry, q) || collationLike(m.variants, `%${q}%`));
      }
    }
  });
  test("standard and legacy agree for every entry character", () => {
    const diffs: string[] = [];
    for (const m of data.mainById) {
      const ch = m.entry;
      if (Array.from(ch).length !== 1 || ch.codePointAt(0)! > 0xffff) continue;
      const a = findMain(data, ch, "standard").map((x) => x.id).join();
      const b = findMain(data, ch, "legacy").map((x) => x.id).join();
      if (a !== b) diffs.push(`${ch}: standard=[${a}] legacy=[${b}]`);
    }
    expect(diffs).toEqual([]);
  }, 60_000);
});

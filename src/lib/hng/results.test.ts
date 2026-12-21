import { describe, expect, test } from "bun:test";
import { getHngData } from "./dataset";
import {
  centuryOf,
  compareCharacters,
  datasetStats,
  exportDataset,
  getBook,
  getBookGlyphs,
  getCharacterResult,
  groupByCentury,
  groupByType,
  listBooks,
  queryChars,
  singleChar,
} from "./results";
import { joinBook } from "./search";
import { BOOK_TYPES } from "./types";

const data = await getHngData();
const isChronological = (orders: { date_order: number; fcode: number }[]) =>
  orders.every((b, i) => i === 0 || orders[i - 1]!.date_order < b.date_order || (orders[i - 1]!.date_order === b.date_order && orders[i - 1]!.fcode <= b.fcode));

describe("getCharacterResult", () => {
  test("京: entry match, 6 books, chronological", () => {
    const r = getCharacterResult(data, "京");
    expect(r.found).toBe(true);
    expect(r.ucs).toBe("U+4EAC");
    expect(r.headwords).toEqual([expect.objectContaining({ entry: "京", match: "entry", main_ids: ["00157"], variants: ["亰"] })]);
    expect(r.totals.books).toBe(6);
    expect(isChronological(r.books.map((b) => b.book))).toBe(true);
    for (const b of r.books) for (const g of b.glyphs) expect(g.entry).toBe("京");
    expect(r.url).toBe("https://hng-next.kojisho.com/search/%E4%BA%AC");
  });

  test("a variant finds its entry's glyphs", () => {
    const r = getCharacterResult(data, "亰");
    expect(r.headwords[0]).toMatchObject({ entry: "京", match: "variant" });
    expect(r.books).toEqual(getCharacterResult(data, "京").books);
  });

  test("main rows of one entry (02366, 02366b, 02366c) form one headword", () => {
    const r = getCharacterResult(data, "富");
    expect(r.headwords).toHaveLength(1);
    expect(r.headwords[0]!.main_ids).toEqual(["02366", "02366b", "02366c"]);
    const kyu = r.books.find((b) => b.book.id === "kyu")!;
    expect(kyu.glyphs.map((g) => g.glyph_num)).toEqual(["0630a", "0630b", "0630c"]);
    expect(kyu.glyphs[0]).toMatchObject({
      image_url: "https://hng-img.kojisho.com/kyu/0630a.png",
      chise_url: "http://www.chise.org/est/view/character/repi.hng-kyu=6301",
      card_url: "http://www.chise.org/est/view/hng-card/rep.id=47-630",
    });
  });

  test("not found, and never matches more than one code point", () => {
    expect(getCharacterResult(data, "a")).toMatchObject({ found: false, books: [], headwords: [] });
    expect(getCharacterResult(data, "京東").found).toBe(false);
    expect(getCharacterResult(data, "_").found).toBe(false);
  });

  test("正毘178 shares the 8C初 sort key with 正毘170 without changing the legacy row", () => {
    const books = listBooks(data);
    expect(books.filter((b) => b.date_order === 800 && b.date === "8C初").map((b) => b.id)).toEqual(["saa", "sab"]);
    expect(isChronological(books)).toBe(true);
    const groups = groupByCentury(getCharacterResult(data, "学").books);
    expect(groups.filter((g) => g.books.some((r) => r.book.id === "sab")).map((g) => g.century)).toEqual([8]);
    expect(getCharacterResult(data, "学", { from: 801 }).books.some((r) => r.book.id === "sab")).toBe(false);
    expect(data.books.find((b) => b.id === "sab")?.date_order).toBe("801");
  });

  test("filters by type and date range", () => {
    const r = getCharacterResult(data, "一", { types: ["JM", "JP"], from: 800, to: 1200 });
    expect(r.filters).toEqual({ types: ["JM", "JP"], from: 800, to: 1200 });
    expect(r.books.length).toBeGreaterThan(0);
    for (const { book } of r.books) {
      expect(["JM", "JP"]).toContain(book.type);
      expect(book.date_order).toBeGreaterThanOrEqual(800);
      expect(book.date_order).toBeLessThanOrEqual(1200);
    }
    expect(getCharacterResult(data, "一").filters).toEqual({ types: [...BOOK_TYPES], from: null, to: null });
  });

  // Standard matching agrees with the legacy SQL emulation except where the
  // legacy collation was wrong: it weighed every supplementary character the same.
  test("agrees with legacy matching for BMP characters (sample)", () => {
    const chars = [...new Set(data.mainById.flatMap((m) => [m.entry, ...Array.from(m.variants)]))].filter((c) => c.trim());
    const sample = chars.filter((_, i) => i % 40 === 0);
    for (const c of sample) {
      const std = getCharacterResult(data, c).books.flatMap((b) => b.glyphs.map((g) => `${b.book.id}/${g.glyph_num}/${g.main_id}`));
      const leg = data.books.flatMap((b) => joinBook(data, b.id, c, "legacy").map((j) => `${b.id}/${j.glyph.glyph_num}/${j.main.id}`));
      if (c.codePointAt(0)! > 0xffff) expect(std.length).toBeLessThanOrEqual(leg.length);
      else expect(std.sort()).toEqual(leg.sort());
    }
  });
});

describe("compareCharacters", () => {
  test("rows are books where any character has glyphs, cells follow query order", () => {
    const r = compareCharacters(data, ["京東京", "x"]);
    expect(r.chars).toEqual(["京", "東", "x"]);
    expect(r.not_found).toEqual(["x"]);
    expect(isChronological(r.rows.map((row) => row.book))).toBe(true);
    const kyo = getCharacterResult(data, "京");
    const higashi = getCharacterResult(data, "東");
    const ids = new Set([...kyo.books, ...higashi.books].map((b) => b.book.id));
    expect(r.rows.map((row) => row.book.id).sort()).toEqual([...ids].sort());
    for (const row of r.rows) {
      expect(row.cells).toHaveLength(3);
      expect(row.cells[0]).toEqual(kyo.books.find((b) => b.book.id === row.book.id)?.glyphs ?? []);
      expect(row.cells[2]).toEqual([]);
    }
  });
});

describe("books", () => {
  test("datasetStats distinguishes distinct headwords (4,553) from main.tsv records (5,527)", () => {
    const s = datasetStats(data);
    expect(s.books).toBe(63);
    expect(s.headwords).toBe(4553);
    expect(s.headword_records).toBe(5527);
    expect(s.glyphs).toBe(48719);
  });

  test("listBooks is chronological and filterable", () => {
    const all = listBooks(data);
    expect(all).toHaveLength(63);
    expect(isChronological(all)).toBe(true);
    expect(listBooks(data, { types: ["K"] }).every((b) => b.type === "K")).toBe(true);
    expect(all.find((b) => b.id === "skj")?.has_glyphs).toBe(false);
  });

  test("getBook", () => {
    expect(getBook(data, "kyu")).toMatchObject({ id: "kyu", type: "K", date_order: 1050, standard: true, official: "public" });
    expect(getBook(data, "kyu")!.stats.glyphs).toBe(data.glyphs("kyu").length);
    expect(getBook(data, "01_khh")).toBeNull();
    expect(getBook(data, "ID")).toBeNull();
  });

  test("getBookGlyphs pages cover the table exactly once", () => {
    const first = getBookGlyphs(data, "kyu", 1, 250)!;
    const pages = [first];
    while (pages.at(-1)!.has_more) pages.push(getBookGlyphs(data, "kyu", pages.length + 1, 250)!);
    const all = pages.flatMap((p) => p.glyphs);
    expect(all).toHaveLength(first.total);
    expect(all.map((g) => g.glyph_num)).toEqual(data.glyphs("kyu").map((g) => g.glyph_num));
    expect(getBookGlyphs(data, "kyu", 999)).toMatchObject({ count: 0, has_more: false });
    expect(getBookGlyphs(data, "kyu", 1, 10_000)!.per_page).toBe(500);
    expect(getBookGlyphs(data, "skj")).toMatchObject({ total: 0, glyphs: [] });
  });
});

describe("view helpers keep every glyph", () => {
  test("groupByType and groupByCentury", () => {
    const r = getCharacterResult(data, "一");
    const count = (groups: { books: { glyphs: unknown[] }[] }[]) => groups.flatMap((g) => g.books).reduce((n, b) => n + b.glyphs.length, 0);
    expect(count(groupByType(r.books))).toBe(r.totals.glyphs);
    expect(count(groupByCentury(r.books))).toBe(r.totals.glyphs);
    expect(groupByType(r.books).map((g) => g.type)).toEqual(BOOK_TYPES.filter((t) => r.books.some((b) => b.book.type === t)));
  });
  test("centuryOf", () => {
    expect([centuryOf(506), centuryOf(500), centuryOf(501), centuryOf(1050)]).toEqual([6, 5, 6, 11]);
  });
});

describe("query parsing", () => {
  test("singleChar and queryChars", () => {
    expect(singleChar("𠀋")).toBe("𠀋");
    expect(singleChar("京東")).toBeNull();
    expect(queryChars(" 京 東京\n𠀋")).toEqual(["京", "東", "𠀋"]);
  });
  test("compatibility ideographs and variation selectors are normalized", () => {
    expect(singleChar("不")).toBe("不"); // CJK COMPATIBILITY IDEOGRAPH-F967
    expect(singleChar("葛\u{E0100}")).toBe("葛"); // IVS
    expect(singleChar("京︀")).toBe("京");
    expect(queryChars("京\u{E0101}東")).toEqual(["京", "東"]);
  });
});

describe("exportDataset", () => {
  const ex = exportDataset(data);

  test("tables cover the whole dataset", () => {
    const s = datasetStats(data);
    expect(ex.books).toEqual(listBooks(data));
    expect(ex.headwords.length).toBe(s.headword_records);
    expect(new Set(ex.headwords.map((h) => h.entry)).size).toBe(s.headwords);
    const pageTotal = ex.books.reduce((n, b) => n + (getBookGlyphs(data, b.id)?.total ?? 0), 0);
    expect(ex.glyphs.length).toBe(pageTotal);
  });

  test("glyphs follow book order and match the book pages", () => {
    const kyu = getBookGlyphs(data, "kyu", 1, 500)!;
    const fromExport = ex.glyphs.filter((g) => g.book_id === "kyu").slice(0, 500);
    expect(fromExport).toEqual(kyu.glyphs);
    const bookOrder = [...new Set(ex.glyphs.map((g) => g.book_id))];
    expect(bookOrder).toEqual(ex.books.filter((b) => b.has_glyphs).map((b) => b.id));
  });

  test("a character's glyphs equal its search result", () => {
    const r = getCharacterResult(data, "京");
    const ids = new Set(r.headwords.flatMap((h) => h.main_ids));
    expect(ex.glyphs.filter((g) => ids.has(g.main_id))).toEqual(r.books.flatMap((b) => b.glyphs));
  });

  test("every glyph points at a headword record; no ids outside books.tsv", () => {
    const mains = new Set(ex.headwords.map((h) => h.main_id));
    const books = new Set(data.books.map((b) => b.id));
    for (const g of ex.glyphs) {
      expect(mains.has(g.main_id)).toBe(true);
      expect(books.has(g.book_id)).toBe(true);
    }
    expect(JSON.stringify(ex)).not.toContain("01_khh");
  });

  test("headword record shape", () => {
    expect(ex.headwords.find((h) => h.main_id === "00157")).toEqual({
      main_id: "00157",
      entry: "京",
      ucs: "U+4EAC",
      variants: ["亰"],
      djt: expect.any(String),
      dkw: expect.any(String),
      links: expect.objectContaining({ chise: expect.stringContaining("chise.org") }),
      url: "https://hng-next.kojisho.com/search/%E4%BA%AC",
    });
  });
});

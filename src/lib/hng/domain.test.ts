import { describe, expect, test } from "bun:test";
import { chiseChar, chiseCharId, chiseLinks, hngCard } from "./chise";
import { charKey, collationEquals, collationLike } from "./collation";
import { fcode } from "./fcode";
import { phpIntval } from "./php";
import { sortBooks } from "./sort";
import { parseBooksTsv, parseGlyphTsv, parseMainTsv } from "./tsv";
import type { RawBook } from "./types";
import { unicodeLabel } from "./unicode";

const book = (id: string, no: string, date_order: string): RawBook => ({
  no, id, kubun: "", name: id, type: "", short_name: "", date_order, date: "", normal_type: "", koushi: "", shozo: "",
});

describe("phpIntval", () => {
  test.each([
    ["0630a", 630],
    ["0001", 1],
    ["abc", 0],
    ["", 0],
    [" 12x", 12],
    ["0097a ", 97],
  ])("%p → %p", (input, expected) => expect(phpIntval(input)).toBe(expected));
});

describe("fcode", () => {
  test("parses the (Hnn) suffix of books.no", () => {
    expect(fcode("KYU (H12)")).toBe(12);
    expect(fcode("63 (H47)")).toBe(47);
    expect(fcode("1 (H03)")).toBe(3);
  });
  test("is 0 without a suffix (e.g. the books.tsv header row)", () => {
    expect(fcode("No. (code)")).toBe(0);
    expect(fcode("")).toBe(0);
  });
});

describe("CHISE ids", () => {
  test("glyph number suffix a..z becomes +1..+26 (including d/e rows in the dataset)", () => {
    expect(chiseCharId("0630a")).toBe(6301);
    expect(chiseCharId("0630b")).toBe(6302);
    expect(chiseCharId("0630c")).toBe(6303);
    expect(chiseCharId("0794d")).toBe(7944);
    expect(chiseCharId("1579e")).toBe(15795);
    expect(chiseCharId("0001")).toBe(10);
  });
  test("chisechar and hngcard match the legacy SearchApiTest", () => {
    expect(chiseChar("kyu", "0630a")).toBe("kyu=6301");
    expect(hngCard(12, "0630a")).toBe("12-630");
  });
  test("links", () => {
    expect(chiseLinks.daikanwa("M00299")).toBe("http://www.chise.org/est/view/character/rep.daikanwa=00299");
    expect(chiseLinks.daijiten("00157")).toBe("http://www.chise.org/est/view/character/a2.daijiten=00157");
    expect(chiseLinks.glyph("kyu=6301")).toBe("http://www.chise.org/est/view/character/repi.hng-kyu=6301");
    expect(chiseLinks.card("12-630")).toBe("http://www.chise.org/est/view/hng-card/rep.id=12-630");
    expect(chiseLinks.entry("京")).toBe("http://www.chise.org/est/view/character/%E4%BA%AC");
  });
});

describe("unicodeLabel", () => {
  test("upper-case hex of the first code point, no padding", () => {
    expect(unicodeLabel("京")).toBe("U+4EAC");
    expect(unicodeLabel("𠀋")).toBe("U+2000B");
    expect(unicodeLabel("a")).toBe("U+61");
    expect(unicodeLabel("京東")).toBe("U+4EAC");
  });
});

describe("sortBooks", () => {
  test("date_order is compared as a number", () => {
    const sorted = sortBooks([book("kyu", "31 (H12)", "1050"), book("khm", "10 (H11)", "675")]);
    expect(sorted.map((b) => b.id)).toEqual(["khm", "kyu"]);
  });
  test("same date sorts by fcode", () => {
    const sorted = sortBooks([book("tsu", "63 (H47)", "1"), book("kyu", "31 (H12)", "1")]);
    expect(sorted.map((b) => b.id)).toEqual(["kyu", "tsu"]);
  });
  test("full ties keep input order (stable)", () => {
    const sorted = sortBooks([book("b", "x", "5"), book("a", "y", "5")]);
    expect(sorted.map((b) => b.id)).toEqual(["b", "a"]);
  });
});

describe("legacy collation (utf8mb4_unicode_ci emulation)", () => {
  test("case, width and kana insensitive", () => {
    expect(collationEquals("XYZ", "xyz")).toBe(true);
    expect(collationEquals("ｘｙｚ", "xyz")).toBe(true);
    expect(collationEquals("カ", "か")).toBe(true);
    expect(collationEquals("é", "e")).toBe(true);
  });
  test("CJK compatibility ideographs equal their unified form", () => {
    expect(collationEquals("豈", "豈")).toBe(true);
  });
  test("distinct unified ideographs differ", () => {
    expect(collationEquals("京", "亰")).toBe(false);
  });
  test("all supplementary characters weigh the same", () => {
    expect(collationEquals("𠀋", "𪚲")).toBe(true);
    expect(charKey("𠀋")).toBe("�");
  });
  test("PAD SPACE ignores trailing spaces", () => {
    expect(collationEquals("京 ", "京")).toBe(true);
    expect(collationEquals(" 京", "京")).toBe(false);
  });
  test("LIKE wildcards", () => {
    expect(collationLike("亰", "%亰%")).toBe(true);
    expect(collationLike("弌亰", "%亰%")).toBe(true);
    expect(collationLike("亰", "%京%")).toBe(false);
    expect(collationLike("亰", "%_%")).toBe(true);
    expect(collationLike("", "%_%")).toBe(false);
    expect(collationLike("", "%%%")).toBe(true);
    expect(collationLike("a", "%\\%%")).toBe(false);
    expect(collationLike("50%", "%\\%%")).toBe(true);
    expect(collationLike("カ", "%か%")).toBe(true);
  });
});

describe("TSV parsing", () => {
  test("main.tsv maps Japanese headers", () => {
    const rows = parseMainTsv("見出し文字\t異体字\t統合ID\t大字典\t大漢和\tUCS\r\n一\t弌\t00001\t00001\tM00001\t4E00\r\n丁\t\t00002\t00002\tM00002\t4E01");
    expect(rows).toEqual([
      { id: "00001", entry: "一", variants: "弌", djt: "00001", dkw: "M00001", ucs: "4E00" },
      { id: "00002", entry: "丁", variants: "", djt: "00002", dkw: "M00002", ucs: "4E01" },
    ]);
  });
  test("books.tsv header row is kept separately (legacy imported it as book 'ID')", () => {
    const { header, books } = parseBooksTsv("No. (code)\tID\t区分\t文献名\t地域種別\t略称\t作成順\t作成年代\t標準\t公／私\t所蔵\r\n1 (H03)\tdng\t南北朝写本\tS81\tCM\tS81\t506\t506\t標準\t\tBL\r\n");
    expect(header.id).toBe("ID");
    expect(books).toHaveLength(1);
    expect(books[0]).toMatchObject({ id: "dng", type: "CM", date_order: "506", koushi: "", shozo: "BL" });
  });
  test("trailing spaces of cells are dropped, as the legacy import did", () => {
    expect(parseGlyphTsv("00001\t0325\t1\t69\r\n00002\t0097a \t1\t2")).toEqual([
      { id: "00001", glyph_num: "0325", glyphs: "1", occerrences: "69" },
      { id: "00002", glyph_num: "0097a", glyphs: "1", occerrences: "2" },
    ]);
  });
});

describe("legacy image redirect target", async () => {
  const { getHngData } = await import("./dataset");
  const { legacyImageTarget } = await import("./images");
  const data = await getHngData();
  test("known book", () => {
    expect(legacyImageTarget(data, "kyu", "0630a")).toBe("https://hng-img.kojisho.com/kyu/0630a.png");
    expect(legacyImageTarget(data, "doh", "019７")).toBe("https://hng-img.kojisho.com/doh/019%EF%BC%97.png");
  });
  test("books without glyph tables still have images", () => {
    expect(legacyImageTarget(data, "skj", "0001")).not.toBeNull();
  });
  test("folders outside the bibliography are never exposed", () => {
    expect(legacyImageTarget(data, "01_khh", "0001")).toBeNull();
    expect(legacyImageTarget(data, "ID", "0001")).toBeNull();
  });
  test("path tricks", () => {
    expect(legacyImageTarget(data, "kyu", "..")).toBeNull();
    expect(legacyImageTarget(data, "kyu", String.raw`a\b`)).toBeNull();
    expect(legacyImageTarget(data, "kyu", "")).toBeNull();
  });
});

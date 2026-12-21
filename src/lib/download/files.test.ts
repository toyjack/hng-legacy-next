import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { getHngData } from "../hng/dataset";
import { datasetStats, exportDataset } from "../hng/results";
import { LICENSE_NAME, LICENSE_URL } from "../site";
import { buildDownloadFiles, buildManifest, contentSha256, csvField } from "./files";
import { DATASET_CONTENT_SHA256, DATASET_VERSION } from "./release";

const data = await getHngData();
const files = buildDownloadFiles(data);
const byContent = (c: string) => files.find((f) => f.content === c)!;
const sha = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");

/** Minimal RFC 4180 parser for the round-trip check. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\r" && text[i + 1] === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i++;
    } else field += c;
  }
  return rows;
}

describe("download files", () => {
  test("content fingerprint matches the release (bump DATASET_VERSION when the data changes)", () => {
    const actual = contentSha256(exportDataset(data));
    if (actual !== DATASET_CONTENT_SHA256) {
      console.error(`exported content sha256 is ${actual}: bump DATASET_VERSION in src/lib/download/release.ts and set DATASET_CONTENT_SHA256 to it`);
    }
    expect(actual).toBe(DATASET_CONTENT_SHA256);
  });

  test("deterministic and versioned names", () => {
    expect(buildDownloadFiles(data)).toEqual(files);
    for (const f of files) expect(f.name.startsWith(`hng-${DATASET_VERSION}`)).toBe(true);
    expect(files.map((f) => f.content)).toEqual(["all", "books", "headwords", "glyphs", "readme", "checksums"]);
  });

  test("JSON holds the export and the license", () => {
    const json = JSON.parse(byContent("all").body);
    const ex = exportDataset(data);
    expect(json.books).toEqual(ex.books);
    expect(json.headwords).toEqual(ex.headwords);
    expect(json.glyphs.length).toBe(ex.glyphs.length);
    expect(json.meta).toMatchObject({ version: DATASET_VERSION, license: { name: LICENSE_NAME, url: LICENSE_URL } });
    expect(Object.keys(json.meta.fields.glyphs)).toEqual(Object.keys(ex.glyphs[0]!));
    expect(Object.keys(json.meta.fields.books)).toEqual(Object.keys(ex.books[0]!));
  });

  test("CSVs round-trip and count every row", () => {
    const s = datasetStats(data);
    const books = parseCsv(byContent("books").body);
    const headwords = parseCsv(byContent("headwords").body);
    const glyphs = parseCsv(byContent("glyphs").body);
    expect(books.length - 1).toBe(s.books);
    expect(headwords.length - 1).toBe(s.headword_records);
    expect(glyphs.length - 1).toBe(s.glyphs);
    for (const t of [books, headwords, glyphs]) for (const r of t) expect(r.length).toBe(t[0]!.length);
    const ex = exportDataset(data);
    const col = (name: string) => books[0]!.indexOf(name);
    expect(books.slice(1).map((r) => r[col("name")])).toEqual(ex.books.map((b) => b.name));
    expect(glyphs[1]!.slice(0, 4)).toEqual([ex.glyphs[0]!.book_id, ex.glyphs[0]!.main_id, ex.glyphs[0]!.entry, ex.glyphs[0]!.glyph_num]);
    expect(byContent("glyphs").body.charCodeAt(0)).not.toBe(0xfeff);
  });

  test("csvField quoting", () => {
    expect(csvField("a,b")).toBe('"a,b"');
    expect(csvField('say "x"')).toBe('"say ""x"""');
    expect(csvField(" lead")).toBe('" lead"');
    expect(csvField(null)).toBe("");
    expect(csvField(true)).toBe("true");
    expect(csvField("京")).toBe("京");
  });

  test("SHA256SUMS and manifest agree with the bodies", () => {
    const sums = byContent("checksums").body.trim().split("\n");
    expect(sums.length).toBe(files.length - 1);
    for (const line of sums) {
      const [hash, name] = line.split("  ");
      expect(hash).toBe(sha(files.find((f) => f.name === name)!.body));
    }
    const m = buildManifest(data, files);
    expect(m.files.map((f) => f.name)).toEqual(files.map((f) => f.name));
    for (const f of m.files) expect(f.url).toBe(`https://hng-next.kojisho.com/data/${f.name}`);
  });

  test("README carries the license notice; nothing outside books.tsv", () => {
    const readme = byContent("readme").body;
    expect(readme).toContain(LICENSE_NAME);
    expect(readme).toContain(LICENSE_URL);
    expect(readme).toContain("漢字字体規範史データセット保存会");
    for (const f of files) expect(f.body).not.toContain("01_khh");
  });
});

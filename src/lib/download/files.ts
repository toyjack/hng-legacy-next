/**
 * The downloadable dataset files: one JSON with the three tables, one CSV per
 * table, a README with the license notice, and SHA256SUMS. Built from
 * exportDataset (the shared view model), so the values equal the site, v3 and
 * MCP. The output is deterministic: the same data gives byte-identical files.
 */
import { createHash } from "node:crypto";
import type { HngData } from "../hng/dataset";
import { type BookSummary, type DatasetExport, type Glyph, type HeadwordRecord, datasetStats, exportDataset } from "../hng/results";
import { BOOK_TYPES } from "../hng/types";
import en from "../../messages/en.json";
import { ATTRIBUTION, LICENSE, LICENSE_NAME, LICENSE_URL, SITE_URL, SOURCE_URL } from "../site";
import { DATASET_VERSION, DOWNLOAD_PATH } from "./release";

export interface DownloadFile {
  name: string;
  /** "json" | "csv" | "txt" */
  format: string;
  /** Which part of the dataset the file holds: all, books, headwords, glyphs, readme, checksums. */
  content: "all" | "books" | "headwords" | "glyphs" | "readme" | "checksums";
  body: string;
}

export interface ManifestFile {
  name: string;
  format: string;
  content: DownloadFile["content"];
  url: string;
  bytes: number;
  sha256: string;
}

export interface Manifest {
  name: string;
  version: string;
  license: { id: string; name: string; url: string };
  attribution: string;
  source_url: string;
  citation: string;
  counts: { books: number; headwords: number; headword_records: number; glyphs: number };
  files: ManifestFile[];
}

const sha256 = (text: string) => createHash("sha256").update(text, "utf8").digest("hex");

export const fileName = (suffix: string) => `hng-${DATASET_VERSION}${suffix}`;

/** sha256 of the three tables as canonical JSON: changes exactly when the exported content does. */
export function contentSha256(ex: DatasetExport): string {
  return sha256(JSON.stringify({ books: ex.books, headwords: ex.headwords, glyphs: ex.glyphs }));
}

// ---- CSV ---------------------------------------------------------------------

/** RFC 4180 field: quoted only when it holds a comma, quote, line break or edge space. */
export function csvField(value: string | number | boolean | null): string {
  const s = value === null ? "" : String(value);
  return /[",\r\n]|^\s|\s$/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

/** UTF-8 (no BOM), comma-separated, CRLF line ends, header row first. */
export function toCsv<T>(columns: readonly (readonly [string, (row: T) => string | number | boolean | null])[], rows: readonly T[]): string {
  const lines = [columns.map(([name]) => name).join(",")];
  for (const row of rows) lines.push(columns.map(([, get]) => csvField(get(row))).join(","));
  return lines.join("\r\n") + "\r\n";
}

const BOOK_COLUMNS = [
  ["id", (b) => b.id],
  ["fcode", (b) => b.fcode],
  ["name", (b) => b.name],
  ["short_name", (b) => b.short_name],
  ["type", (b) => b.type],
  ["category", (b) => b.category],
  ["date", (b) => b.date],
  ["date_order", (b) => b.date_order],
  ["standard", (b) => b.standard],
  ["official", (b) => b.official],
  ["holder", (b) => b.holder],
  ["has_glyphs", (b) => b.has_glyphs],
  ["url", (b) => b.url],
] as const satisfies readonly (readonly [string, (b: BookSummary) => string | number | boolean | null])[];

const HEADWORD_COLUMNS = [
  ["main_id", (h) => h.main_id],
  ["entry", (h) => h.entry],
  ["ucs", (h) => h.ucs],
  ["variants", (h) => h.variants.join(" ")],
  ["djt", (h) => h.djt],
  ["dkw", (h) => h.dkw],
  ["chise_url", (h) => h.links.chise],
  ["daijiten_url", (h) => h.links.daijiten],
  ["daikanwa_url", (h) => h.links.daikanwa],
  ["url", (h) => h.url],
] as const satisfies readonly (readonly [string, (h: HeadwordRecord) => string | number | boolean | null])[];

const GLYPH_COLUMNS = [
  ["book_id", (g) => g.book_id],
  ["main_id", (g) => g.main_id],
  ["entry", (g) => g.entry],
  ["glyph_num", (g) => g.glyph_num],
  ["glyphs", (g) => g.glyphs],
  ["occurrences", (g) => g.occurrences],
  ["image_url", (g) => g.image_url],
  ["chise_url", (g) => g.chise_url],
  ["card_url", (g) => g.card_url],
] as const satisfies readonly (readonly [string, (g: Glyph) => string | number | boolean | null])[];

// ---- field guide (README and JSON meta) ---------------------------------------

const FIELDS: Record<"books" | "headwords" | "glyphs", Record<string, string>> = {
  books: {
    id: "Source id (also the image folder and the key used by glyphs.book_id).",
    fcode: "HNG file code, from the (Hnn) part of the original No. column; 0 if none.",
    name: "Full title.",
    short_name: "Short title used on the site.",
    type: `Source type: ${BOOK_TYPES.map((t) => `${t} = ${en.types[t]}`).join(", ")}.`,
    category: "区分 as written, e.g. 南北朝写本.",
    date: "Dating as written, e.g. 754-755, 9-10C.",
    date_order: "Year used for chronological ordering (not a dating claim). Books are ordered by date_order, then fcode.",
    standard: "true if explicitly marked 標準 in the bibliography; false means not marked, without a judgment about the source.",
    official: "public (公的), private (私的), or empty when not marked.",
    holder: "所蔵 (holding institution) as written.",
    has_glyphs: "Whether the dataset has glyph records for this source.",
    url: "Page of the source on this site.",
  },
  headwords: {
    main_id: "Headword record id (main.tsv); one character can have several records (e.g. 02366, 02366b).",
    entry: "Headword character.",
    ucs: "Unicode code point of the entry, e.g. U+4EAC.",
    variants: "Variant characters listed for the record (JSON: array; CSV: separated by spaces).",
    djt: "大字典 number, as written.",
    dkw: "大漢和辞典 number, as written (e.g. M00299).",
    chise_url: "CHISE page of the entry character.",
    daijiten_url: "CHISE page for the 大字典 number, or empty.",
    daikanwa_url: "CHISE page for the 大漢和 number, or empty.",
    url: "Search page of the entry on this site.",
  },
  glyphs: {
    book_id: "Source (books.id).",
    main_id: "Headword record the glyph is filed under (headwords.main_id).",
    entry: "Headword character of that record (repeated for convenience).",
    glyph_num: "Glyph number within the source; also the image file name.",
    glyphs: "The glyphs column of the HNG glyph table, verbatim. Its meaning is undocumented; do not interpret it.",
    occurrences: "Number of occurrences of this form in the source.",
    image_url: "Glyph image (PNG).",
    chise_url: "The glyph in CHISE.",
    card_url: "The HNG occurrence card in CHISE.",
  },
};

function citation(): string {
  return `${ATTRIBUTION}, Hanzi Normative Glyphs (HNG) Dataset, version ${DATASET_VERSION}, ${SITE_URL}${DOWNLOAD_PATH}`;
}

function readme(data: HngData): string {
  const s = datasetStats(data);
  const table = (name: keyof typeof FIELDS) =>
    Object.entries(FIELDS[name])
      .map(([k, v]) => `  ${k.padEnd(13)} ${v}`)
      .join("\n");
  return `漢字字体規範史データセット (Hanzi Normative Glyphs, HNG) — dataset download
Version ${DATASET_VERSION}

Glyph images of Chinese characters from ${s.books} Chinese, Japanese and Korean
manuscripts and printed editions: ${s.headwords} headword characters
(${s.headword_records} headword records) and ${s.glyphs} glyphs.
These files hold the same data as ${SITE_URL}, its REST API (v3) and its MCP server.
The glyph images themselves are not included; image_url points at each one.

LICENSE AND ATTRIBUTION
  Data ${ATTRIBUTION}. Source: ${SOURCE_URL}
  License: ${LICENSE_NAME} (${LICENSE_URL})
  You may share and adapt the data, also commercially, if you give appropriate
  credit and distribute adaptations under the same license.

CITATION
  ${citation()}

FILES
  ${fileName(".json")}            all three tables and this metadata (UTF-8 JSON)
  ${fileName("-books.csv")}       sources
  ${fileName("-headwords.csv")}   headword records
  ${fileName("-glyphs.csv")}      glyphs
  ${fileName("-SHA256SUMS.txt")}  checksums (sha256sum -c)
  CSV: UTF-8 without BOM, comma-separated, CRLF line ends, header row first,
  RFC 4180 quoting. Booleans are true/false; missing values are empty.
  In Excel, open via Data > From Text/CSV and choose UTF-8.

ORDER
  books: chronological (date_order, then fcode). headwords: by main_id.
  glyphs: books in chronological order, each in the order of its glyph table.

FIELDS
books
${table("books")}

headwords
${table("headwords")}

glyphs
${table("glyphs")}
`;
}

// ---- files ---------------------------------------------------------------------

/** All download files except SHA256SUMS, then SHA256SUMS over them. */
export function buildDownloadFiles(data: HngData): DownloadFile[] {
  const ex = exportDataset(data);
  const s = datasetStats(data);
  const json = {
    meta: {
      name: "漢字字体規範史データセット (Hanzi Normative Glyphs, HNG)",
      version: DATASET_VERSION,
      license: { id: LICENSE, name: LICENSE_NAME, url: LICENSE_URL },
      attribution: ATTRIBUTION,
      source_url: SOURCE_URL,
      site_url: SITE_URL,
      citation: citation(),
      counts: { books: s.books, headwords: s.headwords, headword_records: s.headword_records, glyphs: ex.glyphs.length },
      fields: FIELDS,
    },
    books: ex.books,
    headwords: ex.headwords,
    glyphs: ex.glyphs,
  };
  const files: DownloadFile[] = [
    { name: fileName(".json"), format: "json", content: "all", body: JSON.stringify(json) + "\n" },
    { name: fileName("-books.csv"), format: "csv", content: "books", body: toCsv(BOOK_COLUMNS, ex.books) },
    { name: fileName("-headwords.csv"), format: "csv", content: "headwords", body: toCsv(HEADWORD_COLUMNS, ex.headwords) },
    { name: fileName("-glyphs.csv"), format: "csv", content: "glyphs", body: toCsv(GLYPH_COLUMNS, ex.glyphs) },
    { name: fileName("-README.txt"), format: "txt", content: "readme", body: readme(data) },
  ];
  const sums = files.map((f) => `${sha256(f.body)}  ${f.name}\n`).join("");
  return [...files, { name: fileName("-SHA256SUMS.txt"), format: "txt", content: "checksums", body: sums }];
}

export function buildManifest(data: HngData, files: readonly DownloadFile[]): Manifest {
  const s = datasetStats(data);
  return {
    name: "漢字字体規範史データセット (Hanzi Normative Glyphs, HNG)",
    version: DATASET_VERSION,
    license: { id: LICENSE, name: LICENSE_NAME, url: LICENSE_URL },
    attribution: ATTRIBUTION,
    source_url: SOURCE_URL,
    citation: citation(),
    counts: { books: s.books, headwords: s.headwords, headword_records: s.headword_records, glyphs: s.glyphs },
    files: files.map((f) => ({
      name: f.name,
      format: f.format,
      content: f.content,
      url: `${SITE_URL}${DOWNLOAD_PATH}/${f.name}`,
      bytes: Buffer.byteLength(f.body, "utf8"),
      sha256: sha256(f.body),
    })),
  };
}

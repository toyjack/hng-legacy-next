/**
 * The one result view model. The GUI pages, the v3 API, the MCP tools and the
 * Markdown views all call these functions and only serialize what they return,
 * so their results cannot drift apart. Matching is always the standard mode
 * (exact code points); the legacy MySQL emulation is for frozen v1/v2 only.
 */
import { guiUrl } from "../site";
import { chiseChar, chiseLinks, hngCard } from "./chise";
import type { HngData } from "./dataset";
import { fcode } from "./fcode";
import { glyphImageUrl } from "./images";
import { phpIntval } from "./php";
import { findMain } from "./search";
import { BOOK_TYPES, type BookType, type RawBook, type RawGlyph, type RawMain } from "./types";
import { codePoints, unicodeLabel } from "./unicode";

// ---- shapes ------------------------------------------------------------------

export interface BookSummary {
  id: string;
  /** HNG file code, from the "(Hnn)" part of books.tsv `No.`; used by the info cards. */
  fcode: number;
  name: string;
  short_name: string;
  /** Region/kind: CM, CP (China manuscript/print), JM, JP (Japan), K (Korea), X (other). */
  type: BookType;
  /** 区分, e.g. 南北朝写本 */
  category: string;
  /** 作成年代 as written, e.g. "754-755", "9-10C" */
  date: string;
  /** 作成順: the year used for chronological order */
  date_order: number;
  /** 標準 */
  standard: boolean;
  /** 公／私: "public" (公的), "private" (私的) or null */
  official: "public" | "private" | null;
  /** 所蔵 */
  holder: string;
  /** Whether the dataset has glyph records for this book (skj and wkf do not). */
  has_glyphs: boolean;
  url: string;
}

export interface Glyph {
  book_id: string;
  /** main row the glyph is filed under ("02366", "02366b"…) */
  main_id: string;
  entry: string;
  glyph_num: string;
  /**
   * The `glyphs` column of the HNG glyph table, verbatim ("0"–"5", "〓", "部外").
   * Its meaning is not documented in the legacy code, so it is not interpreted.
   */
  glyphs: string;
  /** Number of occurrences of this form in the book (the GUI's "N例"). */
  occurrences: number;
  image_url: string;
  /** CHISE glyph page (repi.hng-{book}={id}) */
  chise_url: string;
  /** HNG information card for the occurrences */
  card_url: string;
}

export interface Headword {
  entry: string;
  ucs: string;
  /** Variant characters listed for the entry. */
  variants: string[];
  /** 大字典 number */
  djt: string;
  /** 大漢和 number, e.g. "M00299" */
  dkw: string;
  main_ids: string[];
  /** How the queried character matched: as the entry itself or as one of its variants. */
  match: "entry" | "variant";
  links: { chise: string; daijiten: string | null; daikanwa: string | null };
}

export interface BookGlyphs {
  book: BookSummary;
  glyphs: Glyph[];
}

export interface Filters {
  types?: readonly BookType[];
  /** inclusive bounds on date_order */
  from?: number;
  to?: number;
}

export interface CharacterResult {
  char: string;
  ucs: string;
  found: boolean;
  headwords: Headword[];
  filters: Required<Pick<Filters, "types">> & { from: number | null; to: number | null };
  /** Books with at least one glyph, chronological (date_order, then fcode). */
  books: BookGlyphs[];
  totals: { books: number; glyphs: number; occurrences: number };
  url: string;
}

export interface CompareRow {
  book: BookSummary;
  /** One cell per queried character, in query order. */
  cells: Glyph[][];
}

export interface CompareResult {
  chars: string[];
  not_found: string[];
  filters: CharacterResult["filters"];
  rows: CompareRow[];
  url: string;
}

export interface BookDetail extends BookSummary {
  stats: { entries: number; glyphs: number; occurrences: number };
}

export interface BookGlyphPage {
  book: BookSummary;
  page: number;
  per_page: number;
  total: number;
  count: number;
  has_more: boolean;
  glyphs: Glyph[];
}

export interface DatasetStats {
  books: number;
  /** Distinct headword characters (異なり見出し字数, e.g. 4,553). */
  headwords: number;
  /** Total main.tsv rows / integrated IDs (見出し字項目数, e.g. 5,527). */
  headword_records: number;
  glyphs: number;
}

export const MAX_COMPARE_CHARS = 20;
export const MAX_PER_PAGE = 500;
export const DEFAULT_PER_PAGE = 100;

// ---- building blocks ---------------------------------------------------------

export function bookSummary(data: HngData, raw: RawBook): BookSummary {
  return {
    id: raw.id,
    fcode: fcode(raw.no),
    name: raw.name,
    short_name: raw.short_name,
    type: raw.type as BookType,
    category: raw.kubun,
    date: raw.date,
    // 正毘178 and 正毘170 share the 8C初 label. Use the same sort key,
    // not a dating claim. Keep the original 801 for frozen v1/v2 only.
    date_order: raw.id === "sab" && raw.date === "8C初" && raw.date_order === "801" ? 800 : phpIntval(raw.date_order),
    standard: raw.normal_type === "標準",
    official: raw.koushi === "公的" ? "public" : raw.koushi === "私的" ? "private" : null,
    holder: raw.shozo,
    has_glyphs: data.hasGlyphTable(raw.id),
    url: guiUrl.book(raw.id),
  };
}

function glyph(book: BookSummary, main: RawMain, raw: RawGlyph): Glyph {
  return {
    book_id: book.id,
    main_id: main.id,
    entry: main.entry,
    glyph_num: raw.glyph_num,
    glyphs: raw.glyphs,
    occurrences: phpIntval(raw.occerrences),
    image_url: glyphImageUrl(book.id, raw.glyph_num),
    chise_url: chiseLinks.glyph(chiseChar(book.id, raw.glyph_num)),
    card_url: chiseLinks.card(hngCard(book.fcode, raw.glyph_num)),
  };
}

interface Index {
  books: BookSummary[];
  bookById: Map<string, BookSummary>;
  /** main id → glyph rows across all books, books chronological, rows in table order */
  byMain: Map<string, { book: BookSummary; raw: RawGlyph }[]>;
}
const indexes = new WeakMap<HngData, Index>();

function index(data: HngData): Index {
  let idx = indexes.get(data);
  if (idx) return idx;
  const books = data.books
    .map((b) => bookSummary(data, b))
    .sort((a, b) => a.date_order - b.date_order || a.fcode - b.fcode);
  const byMain = new Map<string, { book: BookSummary; raw: RawGlyph }[]>();
  for (const book of books) {
    for (const raw of data.glyphs(book.id)) {
      let list = byMain.get(raw.id);
      if (!list) byMain.set(raw.id, (list = []));
      list.push({ book, raw });
    }
  }
  idx = { books, bookById: new Map(books.map((b) => [b.id, b])), byMain };
  indexes.set(data, idx);
  return idx;
}

function normalizeFilters(filters: Filters = {}): CharacterResult["filters"] {
  return {
    types: filters.types?.length ? BOOK_TYPES.filter((t) => filters.types!.includes(t)) : [...BOOK_TYPES],
    from: filters.from ?? null,
    to: filters.to ?? null,
  };
}

function bookPasses(book: BookSummary, f: CharacterResult["filters"]): boolean {
  return f.types.includes(book.type) && (f.from === null || book.date_order >= f.from) && (f.to === null || book.date_order <= f.to);
}

function headwords(mains: RawMain[], char: string): Headword[] {
  const byEntry = new Map<string, Headword>();
  for (const m of mains) {
    let h = byEntry.get(m.entry);
    if (!h) {
      h = {
        entry: m.entry,
        ucs: unicodeLabel(m.entry),
        variants: [],
        djt: m.djt,
        dkw: m.dkw,
        main_ids: [],
        match: m.entry === char ? "entry" : "variant",
        links: {
          chise: chiseLinks.entry(m.entry),
          daijiten: m.djt ? chiseLinks.daijiten(m.djt) : null,
          daikanwa: m.dkw ? chiseLinks.daikanwa(m.dkw) : null,
        },
      };
      byEntry.set(m.entry, h);
    }
    h.main_ids.push(m.id);
    for (const v of codePoints(m.variants)) if (v.trim() && !h.variants.includes(v)) h.variants.push(v);
  }
  // the entry match first, then variant matches, each in main-id order
  return [...byEntry.values()].sort((a, b) => (a.match === b.match ? 0 : a.match === "entry" ? -1 : 1));
}

// ---- public API --------------------------------------------------------------

/**
 * User input → dataset form: NFC (CJK compatibility ideographs become their
 * unified characters) and variation selectors / IVS dropped. The dataset has
 * neither, so this never changes what a plain character finds.
 */
export function normalizeQuery(value: string): string {
  return value.normalize("NFC").replace(/[︀-️\u{E0100}-\u{E01EF}]/gu, "");
}

/** Exactly one code point after normalization, or null. */
export function singleChar(value: string): string | null {
  const cps = codePoints(normalizeQuery(value).trim());
  return cps.length === 1 ? cps[0]! : null;
}

/** Distinct code points of a query string after normalization, in order, whitespace dropped. */
export function queryChars(value: string): string[] {
  return [...new Set(codePoints(normalizeQuery(value)).filter((c) => c.trim() !== ""))];
}

/** All glyphs of one character: the single-character page. */
export function getCharacterResult(data: HngData, char: string, filters?: Filters): CharacterResult {
  const idx = index(data);
  const f = normalizeFilters(filters);
  const mains = findMain(data, char, "standard");
  const mainIds = new Set(mains.map((m) => m.id));
  // books that hold any of the matching rows, then each table scanned in file
  // order so rows of different main ids interleave as in the legacy GUI
  const hitBooks = new Set<string>();
  for (const m of mains) for (const r of idx.byMain.get(m.id) ?? []) hitBooks.add(r.book.id);
  const books: BookGlyphs[] = [];
  for (const book of idx.books) {
    if (!hitBooks.has(book.id) || !bookPasses(book, f)) continue;
    const glyphs = data.glyphs(book.id).filter((raw) => mainIds.has(raw.id)).map((raw) => glyph(book, data.main(raw.id)!, raw));
    books.push({ book, glyphs });
  }
  return {
    char,
    ucs: unicodeLabel(char),
    found: mains.length > 0,
    headwords: headwords(mains, char),
    filters: f,
    books,
    totals: {
      books: books.length,
      glyphs: books.reduce((n, b) => n + b.glyphs.length, 0),
      occurrences: books.reduce((n, b) => n + b.glyphs.reduce((m, g) => m + g.occurrences, 0), 0),
    },
    url: guiUrl.character(char),
  };
}

/** Several characters side by side: rows are books (chronological), columns are characters. */
export function compareCharacters(data: HngData, chars: readonly string[], filters?: Filters): CompareResult {
  const list = queryChars(chars.join("")).slice(0, MAX_COMPARE_CHARS);
  const results = list.map((c) => getCharacterResult(data, c, filters));
  const f = normalizeFilters(filters);
  const rows: CompareRow[] = [];
  for (const book of index(data).books) {
    if (!bookPasses(book, f)) continue;
    const cells = results.map((r) => r.books.find((b) => b.book.id === book.id)?.glyphs ?? []);
    if (cells.some((c) => c.length)) rows.push({ book, cells });
  }
  return {
    chars: list,
    not_found: results.filter((r) => !r.found).map((r) => r.char),
    filters: f,
    rows,
    url: guiUrl.compare(list),
  };
}

/** Dataset-wide summary counts, distinguishing distinct headword characters from main.tsv rows. */
export function datasetStats(data: HngData): DatasetStats {
  const idx = index(data);
  return {
    books: idx.books.length,
    headwords: new Set(data.mainById.map((m) => m.entry)).size,
    headword_records: data.mainById.length,
    glyphs: data.meta.counts.glyphs,
  };
}

/** Bibliography, chronological. */
export function listBooks(data: HngData, filters?: Filters): BookSummary[] {
  const f = normalizeFilters(filters);
  return index(data).books.filter((b) => bookPasses(b, f));
}

export function getBook(data: HngData, id: string): BookDetail | null {
  const book = index(data).bookById.get(id);
  if (!book) return null;
  const rows = data.glyphs(id);
  return {
    ...book,
    stats: {
      entries: new Set(rows.map((r) => data.main(r.id)?.entry).filter(Boolean)).size,
      glyphs: rows.filter((r) => data.main(r.id)).length,
      occurrences: rows.reduce((n, r) => n + (data.main(r.id) ? phpIntval(r.occerrences) : 0), 0),
    },
  };
}

/** One page of a book's glyphs in glyph-table order. Page numbers start at 1. */
export function getBookGlyphs(data: HngData, id: string, page = 1, perPage = DEFAULT_PER_PAGE): BookGlyphPage | null {
  const book = index(data).bookById.get(id);
  if (!book) return null;
  const size = Math.min(Math.max(1, Math.trunc(perPage)), MAX_PER_PAGE);
  const p = Math.max(1, Math.trunc(page));
  const all = data.glyphs(id).filter((r) => data.main(r.id));
  const slice = all.slice((p - 1) * size, p * size);
  return {
    book,
    page: p,
    per_page: size,
    total: all.length,
    count: slice.length,
    has_more: p * size < all.length,
    glyphs: slice.map((r) => glyph(book, data.main(r.id)!, r)),
  };
}

/** One main.tsv row as a flat record (the dataset download's headword table). */
export interface HeadwordRecord {
  main_id: string;
  entry: string;
  ucs: string;
  variants: string[];
  djt: string;
  dkw: string;
  links: Headword["links"];
  url: string;
}

export interface DatasetExport {
  /** Chronological, as listBooks. */
  books: BookSummary[];
  /** Every main.tsv row, in main-id order. */
  headwords: HeadwordRecord[];
  /** Every glyph: books chronological, each book in glyph-table order (as getBookGlyphs). */
  glyphs: Glyph[];
}

/** The whole dataset as three flat tables, for the downloadable files. */
export function exportDataset(data: HngData): DatasetExport {
  const idx = index(data);
  const records = data.mainById.map((m) => {
    const h = headwords([m], m.entry)[0]!;
    return { main_id: m.id, entry: m.entry, ucs: h.ucs, variants: h.variants, djt: m.djt, dkw: m.dkw, links: h.links, url: guiUrl.character(m.entry) };
  });
  const glyphs: Glyph[] = [];
  for (const book of idx.books) {
    for (const raw of data.glyphs(book.id)) {
      const main = data.main(raw.id);
      if (main) glyphs.push(glyph(book, main, raw));
    }
  }
  return { books: idx.books, headwords: records, glyphs };
}

// ---- view helpers (presentation only; they never filter or reorder glyphs) ----

/** Grouped view: the six region/kind sections, books chronological inside each. */
export function groupByType(books: readonly BookGlyphs[]): { type: BookType; books: BookGlyphs[] }[] {
  return BOOK_TYPES.map((type) => ({ type, books: books.filter((b) => b.book.type === type) })).filter((g) => g.books.length);
}

/** 1-based century of a year (date_order 506 → 6). */
export function centuryOf(year: number): number {
  return Math.floor((year - 1) / 100) + 1;
}

/** Timeline view: books chronological, sectioned by century. */
export function groupByCentury<T extends { book: BookSummary }>(books: readonly T[]): { century: number; books: T[] }[] {
  const out: { century: number; books: T[] }[] = [];
  for (const b of books) {
    const c = centuryOf(b.book.date_order);
    if (out.at(-1)?.century !== c) out.push({ century: c, books: [] });
    out.at(-1)!.books.push(b);
  }
  return out;
}

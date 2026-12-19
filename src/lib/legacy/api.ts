/**
 * The frozen v1/v2 APIs, ported from hng-legacy SearchController.
 * Every quirk of the legacy JSON is intentional; do not "fix" anything here.
 */
import { hngCard } from "@/lib/hng/chise";
import type { HngData } from "@/lib/hng/dataset";
import { fcode } from "@/lib/hng/fcode";
import { phpIntval } from "@/lib/hng/php";
import { joinBook, findMain, type JoinedGlyph } from "@/lib/hng/search";
import { sortBooks } from "@/lib/hng/sort";
import type { RawBook, RawMain } from "@/lib/hng/types";
import { unicodeLabel } from "@/lib/hng/unicode";
import { legacyEmpty, legacyJson, legacyServerError } from "./response";

/** created_at / updated_at of every legacy row (the real values are not kept). */
export const LEGACY_TIMESTAMP = "2026-12-08 00:00:00";

const LEGACY_ORIGIN = "https://search.hng-data.org";

/** The legacy `books` table: the books.tsv header row was imported as the first book. */
function booksTable(data: HngData): RawBook[] {
  return [data.legacyHeaderBook, ...data.books];
}

/** An Eloquent `App\HNG` model: integer primary key, timestamps. */
function mainModel(m: RawMain) {
  return {
    id: phpIntval(m.id),
    entry: m.entry,
    variants: m.variants,
    djt: m.djt,
    dkw: m.dkw,
    ucs: m.ucs,
    created_at: LEGACY_TIMESTAMP,
    updated_at: LEGACY_TIMESTAMP,
  };
}

/**
 * A `main JOIN {book}` row as PDO returned it: duplicate column names collapse
 * into the first position with the later (glyph table) value.
 */
function joinRow({ main, glyph }: JoinedGlyph) {
  return {
    id: glyph.id,
    entry: main.entry,
    variants: main.variants,
    djt: main.djt,
    dkw: main.dkw,
    ucs: main.ucs,
    created_at: LEGACY_TIMESTAMP,
    updated_at: LEGACY_TIMESTAMP,
    glyph_num: glyph.glyph_num,
    glyphs: glyph.glyphs,
    occerrences: glyph.occerrences,
  };
}

/** GET /api/v1/search/character/{kanji} */
export function v1Search(data: HngData, kanji: string): Response {
  return legacyJson(findMain(data, kanji, "legacy").map(mainModel));
}

/** GET /api/v1/search/character/{kanji}/{book} */
export function v1Book(data: HngData, kanji: string, book: string): Response {
  // Legacy queried any table name it was given and failed with a 500 when the
  // table did not exist. Only glyph tables are queryable here; everything
  // else (including tables like `users` the old app exposed) gets that 500.
  if (!data.hasGlyphTable(book)) return legacyServerError();
  return legacyJson(joinBook(data, book, kanji, "legacy").map(joinRow));
}

/** GET /api/v1/booklist */
export function v1Booklist(data: HngData): Response {
  return legacyJson(
    booksTable(data).map((b) => ({ ...b, created_at: LEGACY_TIMESTAMP, updated_at: LEGACY_TIMESTAMP })),
  );
}

/** GET /api/v1/search/character/{kanji}/all — what the legacy GUI used. */
export function v1All(data: HngData, kanji: string): Response {
  const [chars] = findMain(data, kanji, "legacy");
  if (!chars) return legacyEmpty();

  // `orderBy('date_order')` on a string column: "1050" < "513". This order
  // decides which type key appears first in the JSON object.
  const byDateString = booksTable(data)
    .map((book, i) => ({ book, i }))
    .sort((a, b) => (a.book.date_order < b.book.date_order ? -1 : a.book.date_order > b.book.date_order ? 1 : a.i - b.i))
    .map((x) => x.book);

  const groups = new Map<string, { book: RawBook; rows: ReturnType<typeof allRow>[] }[]>();
  for (const book of byDateString) {
    if (!data.hasGlyphTable(book.id)) continue;
    const joined = joinBook(data, book.id, kanji, "legacy");
    if (joined.length === 0) continue;
    const code = fcode(book.no);
    const rows = joined.map((j) => allRow(j, book, code));
    const list = groups.get(book.type) ?? [];
    list.push({ book, rows });
    groups.set(book.type, list);
  }

  const body: Record<string, unknown> = { chars: mainModel(chars) };
  for (const [type, list] of groups) {
    // array_multisort($date, $fcode): numeric date, then fcode.
    const sorted = [...list].sort(
      (a, b) =>
        Number.parseInt(a.book.date_order, 10) - Number.parseInt(b.book.date_order, 10) ||
        fcode(a.book.no) - fcode(b.book.no),
    );
    body[type] = Object.fromEntries(sorted.map(({ book, rows }) => [book.id, rows]));
  }
  return legacyJson(body);
}

/**
 * Legacy SearchController::all only switched on suffixes a/b/c (d/e fell into
 * default +0). Frozen here so v1 stays byte-for-byte identical to legacy PHP.
 */
function legacyChiseChar(bookId: string, glyphNum: string): string {
  const head = glyphNum.slice(0, -1);
  let id: number;
  switch (glyphNum.slice(-1)) {
    case "a":
      id = phpIntval(head) * 10 + 1;
      break;
    case "b":
      id = phpIntval(head) * 10 + 2;
      break;
    case "c":
      id = phpIntval(head) * 10 + 3;
      break;
    default:
      id = phpIntval(glyphNum) * 10;
      break;
  }
  return `${bookId}=${id}`;
}

function allRow(joined: JoinedGlyph, book: RawBook, code: number) {
  return {
    ...joinRow(joined),
    fcode: code,
    chisechar: legacyChiseChar(book.id, joined.glyph.glyph_num),
    hngcard: hngCard(code, joined.glyph.glyph_num),
    date_order: book.date_order,
  };
}

/** GET /api/v2/search/character/{kanji} — CORS-enabled, used by the glyph explorer. */
export function v2Search(data: HngData, kanji: string): Response {
  const [chars] = findMain(data, kanji, "legacy");
  if (!chars) return legacyJson({ status_code: "400" }, { status: 400, cors: true });

  let searchResults = 0;
  const list: unknown[] = [];
  for (const book of sortBooks(booksTable(data))) {
    if (!data.hasGlyphTable(book.id)) continue;
    const joined = joinBook(data, book.id, kanji, "legacy");
    if (joined.length === 0) continue;
    searchResults += joined.length;
    list.push(
      joined.map(({ main, glyph }) => ({
        id: `${book.id}_${glyph.id}`,
        character: main.entry,
        unicode: unicodeLabel(main.entry),
        source: {
          name: book.name,
          type: book.koushi,
          content: book.kubun,
          short_name: book.short_name,
          date: book.date_order,
        },
        thumbnail_url: `${LEGACY_ORIGIN}/image/${book.id}/${glyph.glyph_num}`,
        manifest_url: "",
        link: `${LEGACY_ORIGIN}/search/${main.entry}`,
        creator: "HNG保存会",
        rights: "",
        rights_url: "https://www.hng-data.org/index.ja.html",
      })),
    );
  }
  return legacyJson({ status_code: 200, search_results: searchResults, list }, { cors: true });
}

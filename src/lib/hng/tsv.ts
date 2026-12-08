import type { RawBook, RawGlyph, RawMain } from "./types";

/**
 * Split a TSV file into rows of cells, the way the legacy ParseCsv import did:
 * CRLF handled, blank lines skipped, and trailing spaces of every cell dropped
 * (production has "京都国立博物館" and gok glyph_num "0097a" where the TSV
 * files have a trailing space; verified with scripts/parity.ts).
 */
export function parseTsv(text: string): string[][] {
  return text
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "")
    .map((line) => line.split("\t").map((cell) => cell.replace(/ +$/, "")));
}

const MAIN_COLUMNS = {
  entry: "見出し文字",
  variants: "異体字",
  id: "統合ID",
  djt: "大字典",
  dkw: "大漢和",
  ucs: "UCS",
} as const;

/** main.tsv has a header row with Japanese column names (MainTableImport, heading=true). */
export function parseMainTsv(text: string): RawMain[] {
  const [header, ...rows] = parseTsv(text);
  if (!header) return [];
  const index = Object.fromEntries(
    Object.entries(MAIN_COLUMNS).map(([key, label]) => {
      const i = header.indexOf(label);
      if (i < 0) throw new Error(`main.tsv: missing column ${label}`);
      return [key, i];
    }),
  ) as Record<keyof typeof MAIN_COLUMNS, number>;
  return rows.map((r) => ({
    id: r[index.id] ?? "",
    entry: r[index.entry] ?? "",
    variants: r[index.variants] ?? "",
    djt: r[index.djt] ?? "",
    dkw: r[index.dkw] ?? "",
    ucs: r[index.ucs] ?? "",
  }));
}

/**
 * books.tsv was imported positionally with heading=false (BooksTableImport),
 * so the first row is the header. Returns it separately from the real books.
 */
export function parseBooksTsv(text: string): { header: RawBook; books: RawBook[] } {
  const rows = parseTsv(text).map(toBook);
  const [header, ...books] = rows;
  if (!header) throw new Error("books.tsv is empty");
  return { header, books };
}

function toBook(r: string[]): RawBook {
  return {
    no: r[0] ?? "",
    id: r[1] ?? "",
    kubun: r[2] ?? "",
    name: r[3] ?? "",
    type: r[4] ?? "",
    short_name: r[5] ?? "",
    date_order: r[6] ?? "",
    date: r[7] ?? "",
    normal_type: r[8] ?? "",
    koushi: r[9] ?? "",
    shozo: r[10] ?? "",
  };
}

/** tsv/sub/{book}.tsv files have no header (SubTablesImport, heading=false). */
export function parseGlyphTsv(text: string): RawGlyph[] {
  return parseTsv(text).map((r) => ({
    id: r[0] ?? "",
    glyph_num: r[1] ?? "",
    glyphs: r[2] ?? "",
    occerrences: r[3] ?? "",
  }));
}

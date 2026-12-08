/**
 * Raw rows exactly as the legacy Laravel seeders stored them (all strings).
 * Field names follow the legacy MySQL columns, typos included (`occerrences`),
 * because the frozen v1/v2 APIs expose them verbatim.
 */

/** A row of the legacy `books` table (books.tsv, imported with heading=false). */
export interface RawBook {
  no: string;
  id: string;
  kubun: string;
  name: string;
  /** Region/kind code: CM, CP, JM, JP, K, X */
  type: string;
  short_name: string;
  date_order: string;
  date: string;
  normal_type: string;
  koushi: string;
  shozo: string;
}

/** A row of the legacy `main` table (main.tsv, imported with heading=true). */
export interface RawMain {
  id: string;
  entry: string;
  variants: string;
  djt: string;
  dkw: string;
  ucs: string;
}

/** A row of one of the per-book glyph tables (tsv/sub/{book}.tsv). */
export interface RawGlyph {
  id: string;
  glyph_num: string;
  glyphs: string;
  occerrences: string;
}

/** The generated dataset written by scripts/build-data.ts. */
export interface Dataset {
  meta: {
    generated_at: string;
    counts: { books: number; main: number; glyph_tables: number; glyphs: number };
  };
  /** Books in books.tsv order, header row excluded. */
  books: RawBook[];
  /**
   * The books.tsv header row. The legacy seeder imported it as a book
   * (id "ID"), so the frozen v1 /booklist still returns it first.
   */
  legacy_header_book: RawBook;
  /** Main rows in main.tsv order. */
  main: RawMain[];
  /** Glyph tables keyed by book id, rows in file (= legacy insert) order. */
  glyph_tables: Record<string, RawGlyph[]>;
}

/** The six region/kind codes, in the order the GUI shows them. */
export const BOOK_TYPES = ["CM", "CP", "JM", "JP", "K", "X"] as const;
export type BookType = (typeof BOOK_TYPES)[number];

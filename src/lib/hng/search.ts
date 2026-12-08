import { charKeys, collationEquals, collationLike, hasLikeMeta, keysContain } from "./collation";
import type { HngData } from "./dataset";
import type { RawGlyph, RawMain } from "./types";
import { codePoints } from "./unicode";

/**
 * Two match modes over `main`:
 *
 *  - legacy:   `entry = ? OR variants LIKE '%?%'` under utf8mb4_unicode_ci,
 *              wildcards and all. Only for the frozen v1/v2 APIs.
 *  - standard: the query is one code point; it matches the entry exactly or
 *              any single code point of `variants`. Used by GUI, v3 and MCP,
 *              so they always agree.
 */
export type MatchMode = "legacy" | "standard";

const variantKeyCache = new WeakMap<RawMain, string[]>();

export function legacyMatches(main: RawMain, query: string): boolean {
  if (collationEquals(main.entry, query)) return true;
  if (hasLikeMeta(query)) return collationLike(main.variants, `%${query}%`);
  let keys = variantKeyCache.get(main);
  if (!keys) {
    keys = charKeys(main.variants);
    variantKeyCache.set(main, keys);
  }
  return keysContain(keys, charKeys(query));
}

export function standardMatches(main: RawMain, char: string): boolean {
  return main.entry === char || codePoints(main.variants).includes(char);
}

function matcher(mode: MatchMode): (main: RawMain, query: string) => boolean {
  return mode === "legacy" ? legacyMatches : standardMatches;
}

/** Matching main rows in primary-key order (legacy `->get()`; `->first()` is [0]). */
export function findMain(data: HngData, query: string, mode: MatchMode): RawMain[] {
  if (mode === "standard" && codePoints(query).length !== 1) return [];
  const matches = matcher(mode);
  return data.mainById.filter((m) => matches(m, query));
}

export interface JoinedGlyph {
  main: RawMain;
  glyph: RawGlyph;
}

/**
 * `main JOIN {book} ON main.id = {book}.id WHERE <match>` for one book.
 * Rows come in glyph-table order (the legacy plan drove the join from the
 * smaller, unindexed glyph table and looked main up by primary key).
 */
export function joinBook(data: HngData, bookId: string, query: string, mode: MatchMode): JoinedGlyph[] {
  if (mode === "standard" && codePoints(query).length !== 1) return [];
  const matches = matcher(mode);
  const out: JoinedGlyph[] = [];
  const matchCache = new Map<string, boolean>();
  for (const glyph of data.glyphs(bookId)) {
    const main = data.main(glyph.id);
    if (!main) continue;
    let ok = matchCache.get(main.id);
    if (ok === undefined) {
      ok = matches(main, query);
      matchCache.set(main.id, ok);
    }
    if (ok) out.push({ main, glyph });
  }
  return out;
}

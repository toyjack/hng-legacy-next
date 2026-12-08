import { fcode } from "./fcode";
import { phpIntval } from "./php";
import type { RawBook } from "./types";

/**
 * Chronological book order: date_order as an integer, then fcode.
 * date_order is a string column, so "675" must sort before "1050".
 * Matches SearchController::search_v2 and the array_multisort in ::all.
 */
export function compareBooks(a: RawBook, b: RawBook): number {
  return phpIntval(a.date_order) - phpIntval(b.date_order) || fcode(a.no) - fcode(b.no);
}

/** Stable chronological sort (PHP 8 sorts are stable too); does not mutate. */
export function sortBooks<T extends RawBook>(books: readonly T[]): T[] {
  return [...books].sort(compareBooks);
}

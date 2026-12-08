/**
 * The HNG card code ("fcode") of a book, taken from the " (Hnn)" suffix of
 * books.no, e.g. "31 (H12)" → 12. Books without one get 0.
 * Ported from SearchController::fcode.
 */
export function fcode(no: string): number {
  const m = / \(H(\d+)\)/.exec(no);
  return m ? parseInt(m[1]!, 10) : 0;
}

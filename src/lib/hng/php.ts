/**
 * PHP 8 `(int)$string`: the leading integer of a numeric-prefixed string, else 0.
 * "0630a" → 630, "abc" → 0, "" → 0.
 */
export function phpIntval(value: string): number {
  const m = /^[ \t\n\r\v\f]*([+-]?\d+)/.exec(value);
  return m ? parseInt(m[1]!, 10) : 0;
}

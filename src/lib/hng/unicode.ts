/**
 * "U+4EAC" for the first code point of a string, upper-case hex without
 * zero padding — what PHP's `dechex(unpack('V', iconv('UTF-8','UCS-4LE',$s))[1])` gave.
 */
export function unicodeLabel(value: string): string {
  const cp = value.codePointAt(0);
  return cp === undefined ? "U+0" : `U+${cp.toString(16).toUpperCase()}`;
}

/** Split a string into code points (handles surrogate pairs). */
export function codePoints(value: string): string[] {
  return Array.from(value);
}

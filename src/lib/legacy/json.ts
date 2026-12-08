/**
 * PHP `json_encode($value)` with default flags, as Laravel's JsonResponse used it:
 * non-ASCII as lower-case \uXXXX (UTF-16 surrogate pairs for astral characters)
 * and "/" escaped as "\/". Object keys keep insertion order, so callers must
 * build objects in the legacy column order.
 */
export function phpJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/[\u0080-￿]/g, (ch) => `\\u${ch.charCodeAt(0).toString(16).padStart(4, "0")}`)
    .replace(/\//g, "\\/");
}

/** `json_encode($value, JSON_PRETTY_PRINT)` for flat objects of strings (Laravel's error body). */
export function phpJsonPretty(value: Record<string, string>): string {
  const lines = Object.entries(value).map(([k, v]) => `    ${phpJson(k)}: ${phpJson(v)}`);
  return `{\n${lines.join(",\n")}\n}`;
}

/**
 * Approximation of MySQL/MariaDB `utf8mb4_unicode_ci` (UCA 4.0.0), the collation
 * the legacy `main` table used. Only the frozen v1/v2 APIs use it; the GUI,
 * v3 and MCP compare code points exactly (see search.ts).
 *
 * What it models:
 *  - case and accent insensitivity, width folding (NFKD, combining marks dropped)
 *  - hiragana = katakana
 *  - CJK compatibility ideographs = their unified counterparts (via NFKD)
 *  - every supplementary character (> U+FFFF) weighs the same (U+FFFD)
 *  - PAD SPACE: trailing spaces are ignored by `=`
 *  - LIKE: `%`, `_` wildcards and `\` escapes, compared one character at a time
 *
 * It is not a full UCA implementation; the parity script checks it against
 * the legacy production API.
 */

const keyCache = new Map<string, string>();

/** Collation key of one code point ("" for ignorable characters). */
export function charKey(ch: string): string {
  const cached = keyCache.get(ch);
  if (cached !== undefined) return cached;
  let key: string;
  if (ch.codePointAt(0)! > 0xffff) {
    key = "�";
  } else {
    key = ch
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[ァ-ヶ]/g, (k) => String.fromCharCode(k.charCodeAt(0) - 0x60));
  }
  keyCache.set(ch, key);
  return key;
}

const stringKeyCache = new Map<string, string>();

/** Collation key of a whole string for `=` (PAD SPACE: trailing spaces dropped). */
function equalityKey(value: string): string {
  let key = stringKeyCache.get(value);
  if (key === undefined) {
    key = "";
    for (const ch of value.replace(/ +$/, "")) key += charKey(ch);
    if (stringKeyCache.size > 50_000) stringKeyCache.clear();
    stringKeyCache.set(value, key);
  }
  return key;
}

/** `a = b` under the legacy collation. */
export function collationEquals(a: string, b: string): boolean {
  return equalityKey(a) === equalityKey(b);
}

/** Per-character collation keys of a string (ignorable characters keep an empty key). */
export function charKeys(value: string): string[] {
  return Array.from(value, charKey);
}

/** True when a LIKE pattern built from `query` would contain wildcards or escapes. */
export function hasLikeMeta(query: string): boolean {
  return /[%_\\]/.test(query);
}

/**
 * Fast path for `value LIKE '%query%'` when query has no LIKE metacharacters:
 * the query's keys must appear contiguously in the value's keys.
 */
export function keysContain(valueKeys: readonly string[], queryKeys: readonly string[]): boolean {
  if (queryKeys.length === 0) return true;
  outer: for (let i = 0; i + queryKeys.length <= valueKeys.length; i++) {
    for (let j = 0; j < queryKeys.length; j++) {
      if (valueKeys[i + j] !== queryKeys[j]) continue outer;
    }
    return true;
  }
  return false;
}

type PatternToken = { kind: "any" } | { kind: "one" } | { kind: "lit"; key: string };

function tokenizeLike(pattern: string): PatternToken[] {
  const chars = Array.from(pattern);
  const tokens: PatternToken[] = [];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]!;
    if (ch === "\\" && i + 1 < chars.length) {
      tokens.push({ kind: "lit", key: charKey(chars[++i]!) });
    } else if (ch === "%") {
      if (tokens.at(-1)?.kind !== "any") tokens.push({ kind: "any" });
    } else if (ch === "_") {
      tokens.push({ kind: "one" });
    } else {
      tokens.push({ kind: "lit", key: charKey(ch) });
    }
  }
  return tokens;
}

/** `value LIKE pattern` under the legacy collation. */
export function collationLike(value: string, pattern: string): boolean {
  const text = Array.from(value, charKey);
  const pat = tokenizeLike(pattern);
  // reachable[j] = pattern prefix of length i matches text prefix of length j
  let reachable = new Array<boolean>(text.length + 1).fill(false);
  reachable[0] = true;
  for (const token of pat) {
    const next = new Array<boolean>(text.length + 1).fill(false);
    if (token.kind === "any") {
      let seen = false;
      for (let j = 0; j <= text.length; j++) {
        seen ||= reachable[j]!;
        next[j] = seen;
      }
    } else {
      for (let j = 0; j < text.length; j++) {
        if (reachable[j] && (token.kind === "one" || text[j] === token.key)) next[j + 1] = true;
      }
    }
    reachable = next;
  }
  return reachable[text.length]!;
}

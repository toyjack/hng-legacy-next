import { phpIntval } from "./php";

/**
 * CHISE character id suffix of a glyph (Morioka 2019, Toho Gakuho 94, p. 313):
 * card number * 10 + suffix index (none → +0, "a" → +1, "b" → +2, …, "e" → +5).
 * Note: the frozen legacy v1 API only handled a/b/c and keeps its own copy.
 */
export function chiseCharId(glyphNum: string): number {
  const last = glyphNum.charCodeAt(glyphNum.length - 1);
  if (last >= 97 && last <= 122) {
    return phpIntval(glyphNum.slice(0, -1)) * 10 + (last - 96);
  }
  return phpIntval(glyphNum) * 10;
}

/** "kyu=6301": the CHISE `repi.hng-…` key of a glyph. */
export function chiseChar(bookId: string, glyphNum: string): string {
  return `${bookId}=${chiseCharId(glyphNum)}`;
}

/** "12-630": the HNG information-card id of a glyph (fcode-cardnum). */
export function hngCard(fcode: number, glyphNum: string): string {
  return `${fcode}-${phpIntval(glyphNum)}`;
}

const CHISE = "http://www.chise.org/est/view";

/** Links the legacy GUI built (Home.vue, CharField.vue), with the entry character percent-encoded so they are valid URIs. */
export const chiseLinks = {
  /** 見出し字 → CHISE character page */
  entry: (entry: string) => `${CHISE}/character/${encodeURIComponent(entry)}`,
  /** 大字典番号 → CHISE */
  daijiten: (djt: string) => `${CHISE}/character/a2.daijiten=${djt}`,
  /** 大漢和番号 ("M00299") → CHISE, without the leading letter */
  daikanwa: (dkw: string) => `${CHISE}/character/rep.daikanwa=${dkw.substring(1)}`,
  /** glyph image → CHISE glyph page */
  glyph: (chisechar: string) => `${CHISE}/character/repi.hng-${chisechar}`,
  /** "N例" → HNG information card */
  card: (hngcard: string) => `${CHISE}/hng-card/rep.id=${hngcard}`,
};

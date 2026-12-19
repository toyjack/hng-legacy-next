/**
 * Markdown renderings of the shared view model, for AI readers: the `.md`
 * views of pages (/search/京.md, /books/kyu.md) and the text part of MCP tool
 * results. They only serialize what results.ts returns, so the books, glyphs
 * and their order are exactly those of the GUI. Labels are English; data
 * values are verbatim.
 */
import en from "@/messages/en.json";
import {
  centuryOf,
  groupByCentury,
  groupByType,
  type BookDetail,
  type BookGlyphPage,
  type BookGlyphs,
  type BookSummary,
  type CharacterResult,
  type CompareResult,
  type Glyph,
} from "@/lib/hng/results";
import type { BookType } from "@/lib/hng/types";
import { ATTRIBUTION, LICENSE_NAME, LICENSE_URL, SITE_URL, SOURCE_URL } from "@/lib/site";

/** Same two arrangements as the GUI's view switch (?view=date). */
export type View = "type" | "date";

export const TYPE_LABELS: Record<BookType, string> = en.types;

/** Escape characters that would break a Markdown table cell or inline text. */
function cell(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${s}`;
}

export function standardLabel(marked: boolean) {
  return marked ? "yes" : "not marked";
}

function official(b: BookSummary): string {
  return b.official === "public" ? "public" : b.official === "private" ? "private" : "—";
}

export function footer(): string {
  return [
    "---",
    `Data: ${ATTRIBUTION} (${SOURCE_URL}). License: ${LICENSE_NAME} (${LICENSE_URL}).`,
    `Site: ${SITE_URL}/ · API: ${SITE_URL}/api/v3/openapi.json · MCP: ${SITE_URL}/api/mcp`,
  ].join("\n");
}

function bookLine(b: BookSummary): string {
  return `${b.name}（${b.short_name}） · \`${b.id}\` · ${b.type} ${TYPE_LABELS[b.type]} · ${b.category} · ${b.date}`;
}

function glyphRows(glyphs: readonly Glyph[], withEntry: boolean): string[] {
  const head = withEntry
    ? ["| entry | glyph | occurrences | image | CHISE | card |", "|---|---|---:|---|---|---|"]
    : ["| glyph | occurrences | image | CHISE | card |", "|---|---:|---|---|---|"];
  const rows = glyphs.map((g) => {
    const cols = [
      `\`${cell(g.glyph_num)}\``,
      String(g.occurrences),
      `[png](${g.image_url})`,
      `[glyph](${g.chise_url})`,
      `[card](${g.card_url})`,
    ];
    return `| ${(withEntry ? [cell(g.entry), ...cols] : cols).join(" | ")} |`;
  });
  return [...head, ...rows];
}

function bookSection(item: BookGlyphs, level: string, withEntry: boolean): string[] {
  return [`${level} ${bookLine(item.book)}`, "", ...glyphRows(item.glyphs, withEntry), ""];
}

function filtersLine(f: CharacterResult["filters"]): string | null {
  const all = f.types.length === 6;
  if (all && f.from === null && f.to === null) return null;
  const parts = [];
  if (!all) parts.push(`types ${f.types.join(", ")}`);
  if (f.from !== null || f.to !== null) parts.push(`years ${f.from ?? "…"}–${f.to ?? "…"}`);
  return `Filters: ${parts.join("; ")}`;
}

/** The single-character page. */
export function characterMarkdown(r: CharacterResult, view: View = "type"): string {
  const out = [`# ${r.char} (${r.ucs})`, "", `GUI: ${r.url}`, ""];
  if (!r.found) {
    out.push(`${r.char} is not a headword or a variant in the dataset.`, "", footer());
    return out.join("\n");
  }
  for (const h of r.headwords) {
    out.push(
      `- Headword **${h.entry}** (${h.ucs}), matched as ${h.match}` +
        (h.variants.length ? `; variants: ${h.variants.join(" ")}` : "") +
        (h.djt ? `; 大字典 ${h.djt}` : "") +
        (h.dkw ? `; 大漢和 ${h.dkw}` : "") +
        `; [CHISE](${h.links.chise})`,
    );
  }
  out.push("", `${r.totals.books} sources · ${r.totals.glyphs} glyphs · ${r.totals.occurrences} occurrences`);
  const f = filtersLine(r.filters);
  if (f) out.push(f);
  out.push("");
  // When several headwords match, each glyph row names the headword it is filed under.
  const withEntry = r.headwords.length > 1;
  if (view === "type") {
    for (const g of groupByType(r.books)) {
      out.push(`## ${g.type} · ${TYPE_LABELS[g.type]}`, "");
      for (const b of g.books) out.push(...bookSection(b, "###", withEntry));
    }
  } else {
    for (const g of groupByCentury(r.books)) {
      out.push(`## ${ordinal(g.century)} century`, "");
      for (const b of g.books) out.push(...bookSection(b, "###", withEntry));
    }
  }
  out.push(footer());
  return out.join("\n");
}

/** The comparison grid: one row per source, one column per character. */
export function compareMarkdown(r: CompareResult): string {
  const out = [`# Compare: ${r.chars.join(" ")}`, "", `GUI: ${r.url}`, ""];
  if (r.not_found.length) out.push(`Not in the dataset: ${r.not_found.join(" ")}`, "");
  const f = filtersLine(r.filters);
  if (f) out.push(f, "");
  out.push(
    `${r.rows.length} sources. Each cell lists glyph numbers with occurrences in parentheses; — means no glyph.`,
    "",
    `| source | type | date | ${r.chars.map(cell).join(" | ")} |`,
    `|---|---|---|${r.chars.map(() => "---").join("|")}|`,
  );
  for (const row of r.rows) {
    const cells = row.cells.map((glyphs) => (glyphs.length ? glyphs.map((g) => `${cell(g.glyph_num)} (${g.occurrences})`).join(", ") : "—"));
    out.push(`| ${cell(row.book.short_name)} \`${row.book.id}\` | ${row.book.type} | ${cell(row.book.date)} | ${cells.join(" | ")} |`);
  }
  out.push("", `Images: ${SITE_URL}/books/{id} pages, or the v3 API /api/v3/compare?chars=${encodeURIComponent(r.chars.join(""))}`, "", footer());
  return out.join("\n");
}

export function booksMarkdown(books: readonly BookSummary[]): string {
  const out = [
    "# Sources",
    "",
    `${books.length} sources, chronological (date_order, then file code).`,
    "",
    "| id | name | short name | type | category | date | date_order | standard | public/private | holder | glyphs |",
    "|---|---|---|---|---|---|---:|---|---|---|---|",
  ];
  for (const b of books) {
    out.push(
      `| [\`${b.id}\`](${b.url}) | ${cell(b.name)} | ${cell(b.short_name)} | ${b.type} | ${cell(b.category)} | ${cell(b.date)} | ${b.date_order} | ${standardLabel(b.standard)} | ${official(b)} | ${cell(b.holder)} | ${b.has_glyphs ? "yes" : "no"} |`,
    );
  }
  out.push("", footer());
  return out.join("\n");
}

/** A source's metadata and one page of its glyphs. */
export function bookMarkdown(detail: BookDetail, page: BookGlyphPage): string {
  const b = detail;
  const out = [
    `# ${b.name}`,
    "",
    `GUI: ${b.url}`,
    "",
    `- id: \`${b.id}\``,
    `- short name: ${b.short_name}`,
    `- type: ${b.type} ${TYPE_LABELS[b.type]}`,
    `- category: ${b.category}`,
    `- date: ${b.date} (date_order ${b.date_order}, ${ordinal(centuryOf(b.date_order))} century)`,
    `- standard: ${standardLabel(b.standard)}`,
    `- public/private: ${official(b)}`,
    `- holder: ${b.holder || "—"}`,
    `- ${b.stats.entries} headwords · ${b.stats.glyphs} glyphs · ${b.stats.occurrences} occurrences`,
    "",
  ];
  if (!b.has_glyphs) {
    out.push("The dataset has no glyph records for this source.", "", footer());
    return out.join("\n");
  }
  const first = (page.page - 1) * page.per_page + 1;
  out.push(`## Glyphs ${page.count ? `${first}–${first + page.count - 1}` : "none"} of ${page.total} (page ${page.page})`, "");
  if (page.count) out.push(...glyphRows(page.glyphs, true), "");
  if (page.has_more) out.push(`Next page: ${SITE_URL}/books/${encodeURIComponent(b.id)}.md?page=${page.page + 1}`, "");
  out.push(footer());
  return out.join("\n");
}

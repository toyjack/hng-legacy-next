/**
 * /llms.txt (an index for AI agents, per llmstxt.org) and /llms-full.txt
 * (the same plus the field guide and the whole bibliography).
 */
import type { HngData } from "@/lib/hng/dataset";
import { MAX_COMPARE_CHARS, datasetStats, listBooks } from "@/lib/hng/results";
import { BOOK_TYPES } from "@/lib/hng/types";
import { INSTRUCTIONS } from "@/lib/mcp/server";
import { fileName } from "@/lib/download/files";
import { DATASET_VERSION, DOWNLOAD_PATH } from "@/lib/download/release";
import { ATTRIBUTION, LICENSE_NAME, LICENSE_URL, SITE_URL, SOURCE_URL } from "@/lib/site";
import { TYPE_LABELS, booksMarkdown } from "./markdown";

function counts(data: HngData) {
  const books = listBooks(data);
  const s = datasetStats(data);
  return {
    books: s.books,
    headwords: s.headwords,
    records: s.headword_records,
    glyphs: s.glyphs,
    years: `${books[0]!.date_order}–${books.at(-1)!.date_order}`,
  };
}

export function llmsTxt(data: HngData): string {
  const c = counts(data);
  const ex = encodeURIComponent("京");
  return `# HNG 単字検索 — Hanzi Normative Glyphs (漢字字体規範史データセット) Character Search

> Glyph images of Chinese characters collected from ${c.books} Chinese, Japanese and Korean manuscripts and printed editions dated ${c.years}: ${c.headwords} headwords (${c.records} headword records) and ${c.glyphs} glyphs, searchable by character. Every glyph links to its image and to its records in CHISE. Data ${ATTRIBUTION} (${SOURCE_URL}).

Results are the same everywhere: the web pages, their Markdown views, the REST API and the MCP server all come from one view model. Sources are ordered chronologically. Source types: ${BOOK_TYPES.map((t) => `${t} ${TYPE_LABELS[t]}`).join(", ")}.

## Search

- [Character page as Markdown](${SITE_URL}/search/${ex}.md): /search/{char}.md lists every glyph of a character (as a headword or a variant), grouped by source type; add ?view=date to group by century. Several characters (/search/京東.md, up to ${MAX_COMPARE_CHARS}) give a comparison table.
- [Sources as Markdown](${SITE_URL}/books.md): the bibliography; /books/{id}.md?page=N lists one source's glyphs, 100 per page.
- Any page URL also returns Markdown when requested with \`Accept: text/markdown\`.

## API

- [OpenAPI 3.1 description](${SITE_URL}/api/v3/openapi.json): REST API v3 (JSON, CORS open, no key). Example: ${SITE_URL}/api/v3/characters/${ex}
- [MCP server](${SITE_URL}/api/mcp): remote MCP over Streamable HTTP, no authentication. Tools: hng_search_character, hng_compare_characters, hng_list_books, hng_get_book, hng_get_book_glyphs, hng_get_glyph_image.
- [API documentation](${SITE_URL}/api-docs)

## Download

- [Dataset download](${SITE_URL}${DOWNLOAD_PATH}): the whole dataset (version ${DATASET_VERSION}) as [JSON](${SITE_URL}${DOWNLOAD_PATH}/${fileName(".json")}) and CSV (books, headwords, glyphs), with SHA-256 checksums; same values as the pages and the API. File list: ${SITE_URL}${DOWNLOAD_PATH}/index.json

## Citation

- Cite as "${ATTRIBUTION}, Hanzi Normative Glyphs (HNG) Dataset" with the page URL and access date. License: ${LICENSE_NAME} (${LICENSE_URL}); adaptations must be shared under the same license.
- [About this site](${SITE_URL}/about) · [Dataset project](${SOURCE_URL})

## Optional

- [Full guide for agents](${SITE_URL}/llms-full.txt): field meanings and the whole bibliography.
`;
}

export function llmsFullTxt(data: HngData): string {
  return `${llmsTxt(data)}
## Guide

${INSTRUCTIONS}

### Fields of a glyph

- book_id, glyph_num: identify the glyph within a source; image: ${SITE_URL}/image/{book_id}/{glyph_num} redirects to the PNG (image_url gives it directly).
- entry, main_id: the headword record the glyph is filed under.
- occurrences: how many times the form occurs in the source (the "N例" on the site).
- chise_url, card_url: the glyph and its occurrence card in CHISE.

### Fields of a source

- id, name, short_name; type (${BOOK_TYPES.join(", ")}); category (区分); date as written and date_order (the ordering year); standard (標準); official (public 公的 / private 私的); holder (所蔵); has_glyphs (false for sources without glyph records).

${booksMarkdown(listBooks(data)).replace(/^# Sources/, "## Sources")}
`;
}

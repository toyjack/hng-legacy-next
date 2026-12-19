/**
 * The HNG MCP server. Every search tool is a thin serializer over results.ts,
 * the functions the GUI pages and the v3 API call: `structuredContent` is the
 * same JSON as the v3 response's `data`, and the text is the same Markdown as
 * the page's `.md` view. Nothing here queries or orders data on its own.
 */
import { McpServer, type CallToolResult } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { standardLabel, bookMarkdown, booksMarkdown, characterMarkdown, compareMarkdown, footer, TYPE_LABELS } from "@/lib/ai/markdown";
import type { HngData } from "@/lib/hng/dataset";
import { glyphImageUrl } from "@/lib/hng/images";
import {
  DEFAULT_PER_PAGE,
  MAX_COMPARE_CHARS,
  MAX_PER_PAGE,
  compareCharacters,
  getBook,
  getBookGlyphs,
  getCharacterResult,
  listBooks,
  queryChars,
  singleChar,
  type Filters,
} from "@/lib/hng/results";
import { BOOK_TYPES } from "@/lib/hng/types";
import { ATTRIBUTION, LICENSE_NAME, LICENSE_URL, SITE_URL, SOURCE_URL } from "@/lib/site";

export const SERVER_NAME = "hng-glyphs";
export const SERVER_VERSION = "1.0.0";

export const INSTRUCTIONS = `Read-only search over the Hanzi Normative Glyphs (HNG) dataset (漢字字体規範史データセット): glyph images of Chinese characters from 63 Chinese, Japanese and Korean manuscripts and printed editions.

- Start with hng_search_character for one character (a headword or any of its variants), or hng_compare_characters for several side by side. Use hng_list_books / hng_get_book / hng_get_book_glyphs to browse a source, and hng_get_glyph_image to look at one glyph.
- Results are identical to the website: books are chronological (date_order, then file code); every result carries the matching page URL (url) for the user to check and cite.
- Source types: ${BOOK_TYPES.map((t) => `${t} = ${TYPE_LABELS[t]}`).join(", ")}.
- date is the dating as written ("754-755", "9-10C"); date_order is the year used for ordering and for the from/to filters.
- Each glyph has image_url (PNG), chise_url (the glyph in CHISE) and card_url (the HNG occurrence card in CHISE); occurrences is how often the form appears in that source.
- The glyphs field is copied verbatim from the dataset; its meaning is undocumented, so do not interpret it.
- Cite as: ${ATTRIBUTION}, HNG dataset, with the page URL (data from ${SOURCE_URL}). License: ${LICENSE_NAME} (${LICENSE_URL}); adaptations must be shared under the same license.`;

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

const filterShape = {
  types: z
    .array(z.enum(BOOK_TYPES))
    .optional()
    .describe(`Only these source types (default: all). ${BOOK_TYPES.map((t) => `${t} ${TYPE_LABELS[t]}`).join("; ")}`),
  from: z.number().int().optional().describe("Earliest date_order (year), inclusive, e.g. 600"),
  to: z.number().int().optional().describe("Latest date_order (year), inclusive, e.g. 900"),
};

type FilterArgs = { types?: Filters["types"]; from?: number; to?: number };

/** Mirrors the v3 parser: from > to is a usage error. */
function filters(args: FilterArgs): Filters | string {
  if (args.from !== undefined && args.to !== undefined && args.from > args.to) return "from must not be greater than to";
  return { types: args.types, from: args.from, to: args.to };
}

function ok(text: string, structured: unknown): CallToolResult {
  // JSON round-trip so structuredContent is exactly what the v3 API serializes.
  return { content: [{ type: "text", text }], structuredContent: JSON.parse(JSON.stringify(structured)) as Record<string, unknown> };
}

function fail(code: "BAD_REQUEST" | "NOT_FOUND" | "IMAGE_UNAVAILABLE", message: string): CallToolResult {
  return { content: [{ type: "text", text: `[${code}] ${message}` }], isError: true };
}

export interface ServerDeps {
  /** Fetches glyph images; injectable for tests. */
  fetch?: typeof fetch;
}

export function createHngServer(data: HngData, deps: ServerDeps = {}): McpServer {
  const fetchImage = deps.fetch ?? fetch;
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION, title: "HNG 単字検索", websiteUrl: SITE_URL }, { instructions: INSTRUCTIONS });

  server.registerTool(
    "hng_search_character",
    {
      title: "Search one character",
      description:
        "All glyphs of one character across the sources, exactly as on the character page /search/{char}. Matches the character as a headword or as a listed variant. Returns headwords (with variants, 大字典/大漢和 numbers, CHISE links), the matching sources in chronological order with their glyphs, and totals.",
      inputSchema: z.object({
        char: z.string().min(1).describe("Exactly one character, e.g. 京"),
        ...filterShape,
        view: z
          .enum(["type", "date"])
          .default("type")
          .describe("Arrangement of the text summary, as the page's view switch: type = by source type, date = by century. The data is the same."),
      }),
      annotations: READ_ONLY,
    },
    async (args) => {
      const char = singleChar(args.char);
      if (!char) return fail("BAD_REQUEST", "char must be exactly one character; use hng_compare_characters for several");
      const f = filters(args);
      if (typeof f === "string") return fail("BAD_REQUEST", f);
      const result = getCharacterResult(data, char, f);
      if (!result.found) return fail("NOT_FOUND", `${char} (${result.ucs}) is not in the dataset`);
      return ok(characterMarkdown(result, args.view), result);
    },
  );

  server.registerTool(
    "hng_compare_characters",
    {
      title: "Compare characters",
      description: `Several characters side by side, exactly as the comparison page /search/{chars}: one row per source (chronological) that has any of them, one cell per character holding its glyphs. Up to ${MAX_COMPARE_CHARS} characters.`,
      inputSchema: z.object({
        chars: z.string().min(1).describe("The characters as one string, e.g. 京東"),
        ...filterShape,
      }),
      annotations: READ_ONLY,
    },
    async (args) => {
      const chars = queryChars(args.chars);
      if (!chars.length) return fail("BAD_REQUEST", "chars is required");
      if (chars.length > MAX_COMPARE_CHARS) return fail("BAD_REQUEST", `at most ${MAX_COMPARE_CHARS} characters`);
      const f = filters(args);
      if (typeof f === "string") return fail("BAD_REQUEST", f);
      const result = compareCharacters(data, chars, f);
      return ok(compareMarkdown(result), result);
    },
  );

  server.registerTool(
    "hng_list_books",
    {
      title: "List sources",
      description: "The bibliography of the 63 sources (manuscripts and printed editions), chronological, as on /books. Each has an id for the other book tools. A false standard flag means the source is not marked 標準 in the bibliography.",
      inputSchema: z.object(filterShape),
      annotations: READ_ONLY,
    },
    async (args) => {
      const f = filters(args);
      if (typeof f === "string") return fail("BAD_REQUEST", f);
      const books = listBooks(data, f);
      return ok(booksMarkdown(books), { count: books.length, books });
    },
  );

  server.registerTool(
    "hng_get_book",
    {
      title: "Get a source",
      description: "Metadata and counts of one source, as on /books/{id}: name, type, category, date, standard, public/private, holder, headword/glyph/occurrence counts. A false standard flag means the source is not marked 標準 in the bibliography.",
      inputSchema: z.object({ book_id: z.string().min(1).describe("Source id from hng_list_books, e.g. kyu") }),
      annotations: READ_ONLY,
    },
    async ({ book_id }) => {
      const detail = getBook(data, book_id);
      if (!detail) return fail("NOT_FOUND", `no book with id "${book_id}"; call hng_list_books for the ids`);
      const text = [`# ${detail.name}`, "", `GUI: ${detail.url}`, "", `- standard: ${standardLabel(detail.standard)}`, "", "```json", JSON.stringify(detail, null, 1), "```", "", footer()].join("\n");
      return ok(text, detail);
    },
  );

  server.registerTool(
    "hng_get_book_glyphs",
    {
      title: "Browse a source's glyphs",
      description: `One page of a source's glyphs in the order of its glyph table, as on /books/{id}?page=N. Pages start at 1; has_more tells whether another page follows. A false standard flag means the source is not marked 標準 in the bibliography.`,
      inputSchema: z.object({
        book_id: z.string().min(1).describe("Source id from hng_list_books, e.g. kyu"),
        page: z.number().int().min(1).default(1).describe("Page number, from 1"),
        per_page: z.number().int().min(1).max(MAX_PER_PAGE).default(DEFAULT_PER_PAGE).describe(`Glyphs per page (default ${DEFAULT_PER_PAGE}, max ${MAX_PER_PAGE})`),
      }),
      annotations: READ_ONLY,
    },
    async ({ book_id, page, per_page }) => {
      const detail = getBook(data, book_id);
      const result = getBookGlyphs(data, book_id, page, per_page);
      if (!detail || !result) return fail("NOT_FOUND", `no book with id "${book_id}"; call hng_list_books for the ids`);
      return ok(bookMarkdown(detail, result), result);
    },
  );

  server.registerTool(
    "hng_get_glyph_image",
    {
      title: "View a glyph image",
      description:
        "The PNG image of one glyph, so you can look at its form. Take book_id and glyph_num from a glyph in another tool's result (book_id, glyph_num).",
      inputSchema: z.object({
        book_id: z.string().min(1).describe("Source id, e.g. kyu"),
        glyph_num: z.string().min(1).describe("Glyph number as given in results, e.g. 0630a"),
      }),
      annotations: { ...READ_ONLY, openWorldHint: true },
    },
    async ({ book_id, glyph_num }) => {
      // Only glyphs that are in the dataset; never arbitrary paths of the bucket.
      if (!data.book(book_id)) return fail("NOT_FOUND", `no book with id "${book_id}"`);
      const row = data.glyphs(book_id).find((g) => g.glyph_num === glyph_num && data.main(g.id));
      if (!row) return fail("NOT_FOUND", `book "${book_id}" has no glyph "${glyph_num}"`);
      const url = glyphImageUrl(book_id, glyph_num);
      let res: Response;
      try {
        res = await fetchImage(url);
      } catch {
        return fail("IMAGE_UNAVAILABLE", `could not fetch ${url}`);
      }
      if (!res.ok) return fail("IMAGE_UNAVAILABLE", `the image is missing (${res.status}): ${url}`);
      const bytes = Buffer.from(await res.arrayBuffer()).toString("base64");
      const entry = data.main(row.id)!.entry;
      return {
        content: [
          { type: "image", data: bytes, mimeType: "image/png" },
          { type: "text", text: `${entry} · ${book_id} ${glyph_num} · ${url}` },
        ],
      };
    },
  );

  return server;
}

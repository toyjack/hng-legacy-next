/** OpenAPI 3.1 description of the v3 API, served at /api/v3/openapi.json. */
import { BOOK_TYPES } from "@/lib/hng/types";
import { DEFAULT_PER_PAGE, MAX_COMPARE_CHARS, MAX_PER_PAGE } from "@/lib/hng/results";
import { ATTRIBUTION, LICENSE, LICENSE_NAME, SITE_URL, SOURCE_URL } from "@/lib/site";

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const str = { type: "string" } as const;
const int = { type: "integer" } as const;
const uri = { type: "string", format: "uri" } as const;
const arr = (items: object) => ({ type: "array", items });
const obj = (properties: Record<string, object>, description?: string) => ({
  type: "object",
  ...(description ? { description } : {}),
  required: Object.keys(properties),
  additionalProperties: false,
  properties,
});
const envelope = (data: object) => obj({ data, meta: ref("Meta") });

const bookProps = {
  id: str,
  fcode: { ...int, description: "HNG file code (the Hnn of books.tsv No.)" },
  name: str,
  short_name: str,
  type: { type: "string", enum: BOOK_TYPES },
  category: { ...str, description: "区分, e.g. 南北朝写本" },
  date: { ...str, description: "作成年代 as written, e.g. 754-755, 9-10C" },
  date_order: { ...int, description: "作成順: year used for ordering" },
  standard: { type: "boolean", description: "True if explicitly marked 標準 in the bibliography. False means not marked, without a judgment about the source." },
  official: { type: ["string", "null"], enum: ["public", "private", null], description: "公的 / 私的" },
  holder: { ...str, description: "所蔵" },
  has_glyphs: { type: "boolean" },
  url: { ...uri, description: "GUI page" },
};

const filterParams = [
  {
    name: "type",
    in: "query",
    description: `Region/kind codes, comma separated or repeated: ${BOOK_TYPES.join(", ")}. CM/CP = China manuscript/printed, JM/JP = Japan manuscript/printed, K = Korea, X = other.`,
    schema: { type: "string", examples: ["CM,JM"] },
  },
  { name: "from", in: "query", description: "Earliest date_order (year), inclusive.", schema: int },
  { name: "to", in: "query", description: "Latest date_order (year), inclusive.", schema: int },
];

const errors = {
  "400": { description: "Bad request", content: { "application/json": { schema: ref("Error") } } },
  "404": { description: "Not found", content: { "application/json": { schema: ref("Error") } } },
};
const ok = (schema: object, description = "OK") => ({ description, content: { "application/json": { schema } } });

export const openapi = {
  openapi: "3.1.0",
  info: {
    title: "HNG 漢字字体規範史データセット API",
    version: "3.0.0",
    description:
      "Glyph forms of Chinese characters in dated Chinese, Japanese and Korean manuscripts and printed books " +
      "(漢字字体規範史データセット, HNG). Characters are matched by exact code point, as an entry or as one of its listed variants; " +
      "results are identical to the web GUI and the MCP server. Books are ordered chronologically by date_order, then fcode. " +
      `Data ${ATTRIBUTION}, ${SOURCE_URL}`,
    contact: { url: SITE_URL },
    // The data license; responses carry it in meta.license / meta.license_url.
    license: { name: `Data: ${LICENSE_NAME}`, identifier: LICENSE },
  },
  servers: [{ url: `${SITE_URL}/api/v3` }],
  paths: {
    "/characters/{char}": {
      get: {
        operationId: "getCharacter",
        summary: "All glyphs of one character",
        parameters: [{ name: "char", in: "path", required: true, description: "One character (one code point).", schema: { type: "string", examples: ["京"] } }, ...filterParams],
        responses: { "200": ok(envelope(ref("CharacterResult"))), ...errors },
      },
    },
    "/search": {
      get: {
        operationId: "searchCharacters",
        summary: "Full results for several characters",
        parameters: [{ name: "q", in: "query", required: true, description: `Up to ${MAX_COMPARE_CHARS} characters; duplicates and whitespace are ignored.`, schema: { type: "string", examples: ["京東"] } }, ...filterParams],
        responses: {
          "200": ok(envelope(obj({ query: str, results: arr(ref("CharacterResult")), not_found: arr(str) }))),
          "400": errors["400"],
        },
      },
    },
    "/compare": {
      get: {
        operationId: "compareCharacters",
        summary: "Books × characters comparison grid",
        parameters: [{ name: "chars", in: "query", required: true, description: `Up to ${MAX_COMPARE_CHARS} characters.`, schema: { type: "string", examples: ["京東"] } }, ...filterParams],
        responses: { "200": ok(envelope(ref("CompareResult"))), "400": errors["400"] },
      },
    },
    "/books": {
      get: {
        operationId: "listBooks",
        summary: "Bibliography, chronological",
        parameters: filterParams,
        responses: { "200": ok(envelope(obj({ count: int, books: arr(ref("BookSummary")) }))), "400": errors["400"] },
      },
    },
    "/books/{id}": {
      get: {
        operationId: "getBook",
        summary: "One book with statistics",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", examples: ["kyu"] } }],
        responses: { "200": ok(envelope(ref("BookDetail"))), "404": errors["404"] },
      },
    },
    "/books/{id}/glyphs": {
      get: {
        operationId: "getBookGlyphs",
        summary: "All glyphs recorded for a book, paginated, in table order",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", examples: ["kyu"] } },
          { name: "page", in: "query", schema: { ...int, minimum: 1, default: 1 } },
          { name: "per_page", in: "query", schema: { ...int, minimum: 1, maximum: MAX_PER_PAGE, default: DEFAULT_PER_PAGE } },
        ],
        responses: { "200": ok(envelope(ref("BookGlyphPage"))), ...errors },
      },
    },
  },
  components: {
    schemas: {
      Meta: obj({
        attribution: str,
        source_url: uri,
        license: { type: "string", description: "SPDX id of the data license", examples: ["CC-BY-SA-4.0"] },
        license_url: uri,
        dataset_generated_at: { type: "string", format: "date-time" },
      }),
      Error: obj({ error: obj({ code: { type: "string", enum: ["bad_request", "not_found"] }, message: str }) }),
      Filters: obj({
        types: arr({ type: "string", enum: BOOK_TYPES }),
        from: { type: ["integer", "null"] },
        to: { type: ["integer", "null"] },
      }),
      BookSummary: obj(bookProps),
      BookDetail: obj({ ...bookProps, stats: obj({ entries: int, glyphs: int, occurrences: int }) }),
      Glyph: obj({
        book_id: str,
        main_id: str,
        entry: str,
        glyph_num: str,
        glyphs: { ...str, description: "The glyphs column of the HNG table, verbatim (0–5, 〓, 部外); not interpreted." },
        occurrences: { ...int, description: "Occurrences in the book (the GUI's N例)." },
        image_url: uri,
        chise_url: { ...uri, description: "CHISE glyph page" },
        card_url: { ...uri, description: "HNG information card" },
      }),
      Headword: obj({
        entry: str,
        ucs: { ...str, examples: ["U+4EAC"] },
        variants: arr(str),
        djt: { ...str, description: "大字典 number" },
        dkw: { ...str, description: "大漢和 number" },
        main_ids: arr(str),
        match: { type: "string", enum: ["entry", "variant"] },
        links: obj({ chise: uri, daijiten: { type: ["string", "null"], format: "uri" }, daikanwa: { type: ["string", "null"], format: "uri" } }),
      }),
      BookGlyphs: obj({ book: ref("BookSummary"), glyphs: arr(ref("Glyph")) }),
      CharacterResult: obj({
        char: str,
        ucs: str,
        found: { type: "boolean" },
        headwords: arr(ref("Headword")),
        filters: ref("Filters"),
        books: arr(ref("BookGlyphs")),
        totals: obj({ books: int, glyphs: int, occurrences: int }),
        url: { ...uri, description: "GUI page" },
      }),
      CompareResult: obj({
        chars: arr(str),
        not_found: arr(str),
        filters: ref("Filters"),
        rows: arr(obj({ book: ref("BookSummary"), cells: { ...arr(arr(ref("Glyph"))), description: "One cell per character, in query order." } })),
        url: uri,
      }),
      BookGlyphPage: obj({
        book: ref("BookSummary"),
        page: int,
        per_page: int,
        total: int,
        count: int,
        has_more: { type: "boolean" },
        glyphs: arr(ref("Glyph")),
      }),
    },
  },
} as const;

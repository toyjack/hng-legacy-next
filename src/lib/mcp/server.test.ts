/**
 * MCP consistency: every tool result must equal the shared view model, the v3
 * response `data` (and its OpenAPI schema), and the page's Markdown view.
 * Calls go over the real Streamable HTTP handler, with fetch routed in-process.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { bookMarkdown, booksMarkdown, characterMarkdown, compareMarkdown } from "@/lib/ai/markdown";
import { getHngData } from "@/lib/hng/dataset";
import { compareCharacters, getBook, getBookGlyphs, getCharacterResult, listBooks } from "@/lib/hng/results";
import * as v3 from "@/lib/v3/api";
import { conformsTo } from "@/lib/v3/conforms";
import { meta } from "@/lib/v3/http";
import { createHngMcpHandler, serveMcp } from "./http";

const data = await getHngData();
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const imageRequests: string[] = [];
const fakeFetch = (async (input: RequestInfo | URL) => {
  const url = String(input);
  imageRequests.push(url);
  return url.includes("/missing/") || url.endsWith("/9999.png") ? new Response("", { status: 404 }) : new Response(PNG, { headers: { "Content-Type": "image/png" } });
}) as typeof fetch;

const handler = createHngMcpHandler(async () => data, { fetch: fakeFetch });
const endpoint = new URL("https://hng-next.kojisho.com/api/mcp");
const client = new Client({ name: "hng-test", version: "1.0.0" });

beforeAll(async () => {
  await client.connect(
    new StreamableHTTPClientTransport(endpoint, {
      fetch: (input, init) => serveMcp(handler, new Request(input, init)),
    }),
  );
});
afterAll(async () => {
  await client.close();
});

type ToolResult = { isError?: boolean; content: { type: string; text?: string; data?: string; mimeType?: string }[]; structuredContent?: unknown };

async function call(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  return (await client.callTool({ name, arguments: args })) as ToolResult;
}

async function v3Data(fn: (d: typeof data, r: Request) => Promise<Response>, path: string): Promise<{ status: number; body: { data?: unknown } }> {
  const res = await fn(data, new Request(`https://hng-next.kojisho.com/api/v3${path}`));
  return { status: res.status, body: (await res.json()) as { data?: unknown } };
}

const json = (v: unknown) => JSON.parse(JSON.stringify(v)) as unknown;
const text = (r: ToolResult) => r.content.find((c) => c.type === "text")?.text ?? "";

describe("tools", () => {
  test("names, read-only annotations, instructions", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([
      "hng_compare_characters",
      "hng_get_book",
      "hng_get_book_glyphs",
      "hng_get_glyph_image",
      "hng_list_books",
      "hng_search_character",
    ]);
    for (const t of tools) expect(t.annotations?.readOnlyHint).toBe(true);
    expect(client.getInstructions()).toContain("hng_search_character");
  });
});

describe("hng_search_character equals the GUI view model, v3 and the Markdown view", () => {
  test(
    "every headword",
    async () => {
      const entries = [...new Set(data.mainById.map((m) => m.entry))];
      expect(entries.length).toBeGreaterThan(4500);
      for (const char of entries) {
        const r = await call("hng_search_character", { char });
        const model = getCharacterResult(data, char);
        expect(r.isError).toBeFalsy();
        expect(r.structuredContent).toEqual(json(model));
        expect(text(r)).toBe(characterMarkdown(model));
        const api = await v3Data(v3.getCharacter, `/characters/${encodeURIComponent(char)}`);
        expect(api.body.data).toEqual(r.structuredContent);
      }
    },
    120_000,
  );

  test("filters, variants, the date view and the schema", async () => {
    const r = await call("hng_search_character", { char: "富", types: ["CM", "JM"], from: 600, view: "date" });
    const model = getCharacterResult(data, "富", { types: ["CM", "JM"], from: 600 });
    expect(r.structuredContent).toEqual(json(model));
    expect(text(r)).toBe(characterMarkdown(model, "date"));
    expect(conformsTo("/characters/{char}", "200", { data: r.structuredContent, meta: meta(data) })).toBe(true);
    const variant = data.mainById.find((m) => m.variants.trim())!;
    const v = [...variant.variants.trim()][0]!;
    expect((await call("hng_search_character", { char: v })).structuredContent).toEqual(json(getCharacterResult(data, v)));
  });

  test.each([
    ["not in the dataset", { char: "a" }, "[NOT_FOUND]"],
    ["several characters", { char: "京東" }, "[BAD_REQUEST]"],
    ["from > to", { char: "京", from: 900, to: 800 }, "[BAD_REQUEST]"],
  ])("%s → tool error", async (_, args, code) => {
    const r = await call("hng_search_character", args);
    expect(r.isError).toBe(true);
    expect(text(r).startsWith(code)).toBe(true);
  });

  test("invalid arguments are rejected", async () => {
    const r = await call("hng_search_character", { char: "京", types: ["ZZ"] });
    expect(r.isError).toBe(true);
  });
});

describe("hng_compare_characters", () => {
  test.each([["京東"], ["状狀"], ["京a東"], ["之乎者也"]])("%s", async (chars) => {
    const r = await call("hng_compare_characters", { chars });
    const model = compareCharacters(data, [...chars]);
    expect(r.structuredContent).toEqual(json(model));
    expect(text(r)).toBe(compareMarkdown(model));
    const api = await v3Data(v3.compare, `/compare?chars=${encodeURIComponent(chars)}`);
    expect(api.body.data).toEqual(r.structuredContent);
  });
  test("too many characters", async () => {
    const r = await call("hng_compare_characters", { chars: [...new Set(data.mainById.map((m) => m.entry))].slice(0, 21).join("") });
    expect(text(r).startsWith("[BAD_REQUEST]")).toBe(true);
  });
});

describe("book tools", () => {
  test("standard reflects only an explicit mark in the bibliography", async () => {
    const listing = await call("hng_list_books", {});
    const rows = text(listing).split("\n");
    const api = (await v3Data(v3.books, "/books")).body.data as { books: { id: string; standard: boolean }[] };
    expect(data.books.filter((b) => b.normal_type === "標準")).toHaveLength(41);
    expect(data.books.filter((b) => !b.normal_type)).toHaveLength(22);
    for (const raw of data.books) {
      const marked = raw.normal_type === "標準";
      const label = marked ? "yes" : "not marked";
      expect(api.books.find((b) => b.id === raw.id)?.standard).toBe(marked);
      expect(rows.find((line) => line.startsWith("| [`" + raw.id + "`]"))?.split("|")[8].trim()).toBe(label);
      const args = { book_id: raw.id };
      expect(text(await call("hng_get_book", args))).toContain("standard: " + label);
      expect(text(await call("hng_get_book_glyphs", args))).toContain("standard: " + label);
    }
  });
  test("hng_list_books", async () => {
    const r = await call("hng_list_books", {});
    expect(r.structuredContent).toEqual(json({ count: listBooks(data).length, books: listBooks(data) }));
    expect(text(r)).toBe(booksMarkdown(listBooks(data)));
    expect((await v3Data(v3.books, "/books")).body.data).toEqual(r.structuredContent);
    const cm = await call("hng_list_books", { types: ["CM"], from: 500, to: 900 });
    expect((await v3Data(v3.books, "/books?type=CM&from=500&to=900")).body.data).toEqual(cm.structuredContent);
  });

  test("hng_get_book for every source", async () => {
    for (const b of listBooks(data)) {
      const r = await call("hng_get_book", { book_id: b.id });
      expect(r.structuredContent).toEqual(json(getBook(data, b.id)));
      expect((await v3Data(v3.book, `/books/${b.id}`)).body.data).toEqual(r.structuredContent);
    }
  });

  test("hng_get_book_glyphs pages", async () => {
    const id = listBooks(data).find((b) => b.has_glyphs)!.id;
    for (const [page, per_page] of [[1, 100], [2, 100], [1, 500], [999, 100]] as const) {
      const r = await call("hng_get_book_glyphs", { book_id: id, page, per_page });
      const model = getBookGlyphs(data, id, page, per_page)!;
      expect(r.structuredContent).toEqual(json(model));
      expect(text(r)).toBe(bookMarkdown(getBook(data, id)!, model));
      expect((await v3Data(v3.bookGlyphs, `/books/${id}/glyphs?page=${page}&per_page=${per_page}`)).body.data).toEqual(r.structuredContent);
    }
  });

  test("ids outside the bibliography are not found", async () => {
    for (const book_id of ["01_khh", "main", "users", "ID"]) {
      expect(text(await call("hng_get_book", { book_id })).startsWith("[NOT_FOUND]")).toBe(true);
      expect(text(await call("hng_get_book_glyphs", { book_id })).startsWith("[NOT_FOUND]")).toBe(true);
      expect(text(await call("hng_get_glyph_image", { book_id, glyph_num: "0001" })).startsWith("[NOT_FOUND]")).toBe(true);
    }
  });
});

describe("hng_get_glyph_image", () => {
  test("returns the PNG of a glyph in the dataset", async () => {
    const g = getCharacterResult(data, "京").books[0]!.glyphs[0]!;
    imageRequests.length = 0;
    const r = await call("hng_get_glyph_image", { book_id: g.book_id, glyph_num: g.glyph_num });
    expect(r.isError).toBeFalsy();
    expect(imageRequests).toEqual([g.image_url]);
    const image = r.content.find((c) => c.type === "image")!;
    expect(image.mimeType).toBe("image/png");
    expect(Buffer.from(image.data!, "base64")).toEqual(Buffer.from(PNG));
  });
  test("unknown glyph numbers never reach the bucket", async () => {
    imageRequests.length = 0;
    const r = await call("hng_get_glyph_image", { book_id: "kyu", glyph_num: "../01_khh/0001" });
    expect(text(r).startsWith("[NOT_FOUND]")).toBe(true);
    expect(imageRequests).toEqual([]);
  });
});

describe("HTTP", () => {
  test("CORS preflight and headers", async () => {
    const res = await serveMcp(handler, new Request(endpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" }, body: "{}" }));
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });
});

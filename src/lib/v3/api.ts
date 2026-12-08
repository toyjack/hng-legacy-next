/**
 * v3 endpoint logic. Every handler is a thin serializer over results.ts, the
 * same functions the GUI and MCP call.
 */
import type { HngData } from "@/lib/hng/dataset";
import {
  MAX_COMPARE_CHARS,
  compareCharacters,
  getBook,
  getBookGlyphs,
  getCharacterResult,
  listBooks,
  queryChars,
  singleChar,
} from "@/lib/hng/results";
import { BadRequest, handle, parseFilters, parsePage, pathParam, v3Error, v3Json } from "./http";

export const V3 = "/api/v3";

function charsParam(params: URLSearchParams, name: string): string[] {
  const chars = queryChars(params.get(name) ?? "");
  if (!chars.length) throw new BadRequest(`${name} is required`);
  if (chars.length > MAX_COMPARE_CHARS) throw new BadRequest(`at most ${MAX_COMPARE_CHARS} characters`);
  return chars;
}

/** GET /api/v3/characters/{char} */
export const getCharacter = (data: HngData, request: Request) =>
  handle(() => {
    const raw = pathParam(request, `${V3}/characters/`);
    const char = singleChar(raw);
    if (!char) throw new BadRequest("the path must hold exactly one character");
    const result = getCharacterResult(data, char, parseFilters(new URL(request.url).searchParams));
    if (!result.found) return v3Error(404, "not_found", `${char} (${result.ucs}) is not in the dataset`);
    return v3Json(data, result);
  });

/** GET /api/v3/search?q=京東 — each character's full result. */
export const search = (data: HngData, request: Request) =>
  handle(() => {
    const params = new URL(request.url).searchParams;
    const chars = charsParam(params, "q");
    const filters = parseFilters(params);
    const results = chars.map((c) => getCharacterResult(data, c, filters));
    return v3Json(data, {
      query: chars.join(""),
      results: results.filter((r) => r.found),
      not_found: results.filter((r) => !r.found).map((r) => r.char),
    });
  });

/** GET /api/v3/compare?chars=京東 — books × characters grid. */
export const compare = (data: HngData, request: Request) =>
  handle(() => {
    const params = new URL(request.url).searchParams;
    return v3Json(data, compareCharacters(data, charsParam(params, "chars"), parseFilters(params)));
  });

/** GET /api/v3/books */
export const books = (data: HngData, request: Request) =>
  handle(() => {
    const list = listBooks(data, parseFilters(new URL(request.url).searchParams));
    return v3Json(data, { count: list.length, books: list });
  });

/** GET /api/v3/books/{id} */
export const book = (data: HngData, request: Request) =>
  handle(() => {
    const id = pathParam(request, `${V3}/books/`);
    const detail = getBook(data, id);
    return detail ? v3Json(data, detail) : v3Error(404, "not_found", `no book with id "${id}"`);
  });

/** GET /api/v3/books/{id}/glyphs?page=&per_page= */
export const bookGlyphs = (data: HngData, request: Request) =>
  handle(() => {
    const id = pathParam(request, `${V3}/books/`);
    const { page, perPage } = parsePage(new URL(request.url).searchParams);
    const result = getBookGlyphs(data, id, page, perPage);
    return result ? v3Json(data, result) : v3Error(404, "not_found", `no book with id "${id}"`);
  });

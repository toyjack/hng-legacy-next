/**
 * Markdown views of pages: /search/京.md, /search/京東.md, /books.md,
 * /books/kyu.md?page=2 (also /zh/… and /en/…, and the page URL itself when the
 * request prefers `Accept: text/markdown`). The proxy rewrites those requests
 * to the internal /md/* route handlers, which call these functions.
 */
import type { HngData } from "@/lib/hng/dataset";
import { compareCharacters, getBook, getBookGlyphs, getCharacterResult, listBooks, queryChars } from "@/lib/hng/results";
import { SITE_URL } from "@/lib/site";
import { bookMarkdown, booksMarkdown, characterMarkdown, compareMarkdown, footer } from "./markdown";

export const MD_PREFIX = "/md";
/** Set by the proxy: "1" when Markdown was chosen by the Accept header on the page URL. */
export const NEGOTIATED_HEADER = "x-hng-markdown-negotiated";

const CACHE = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";
// The page URL also serves HTML; a shared cache keyed on the URL alone must not keep this.
const NEGOTIATED_CACHE = "private, max-age=3600";

function markdown(request: Request, body: string, canonical: string, status = 200): Response {
  const negotiated = request.headers.get(NEGOTIATED_HEADER) === "1";
  return new Response(body + "\n", {
    status,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": negotiated ? NEGOTIATED_CACHE : CACHE,
      Vary: "Accept",
      // The HTML page is the canonical document; this is an alternate representation.
      Link: `<${canonical}>; rel="canonical"`,
      "Access-Control-Allow-Origin": "*",
    },
  });
}

function notFound(request: Request, canonical: string, what: string): Response {
  return markdown(request, `# Not found\n\n${what}\n\n${footer()}`, canonical, 404);
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Where a page request should go for its Markdown view, or null to render the
 * page. `pathname` is the request path (percent-encoded), with or without a
 * locale prefix; `.md` selects Markdown, as does an Accept header that asks
 * for text/markdown and not for HTML.
 */
export function markdownTarget(pathname: string, accept: string | null): { path: string; negotiated: boolean } | null {
  const m = /^(?:\/(?:ja|zh|en))?\/(search\/[^/]+?|books(?:\/[^/]+?)?)(\.md)?\/?$/.exec(pathname);
  if (!m) return null;
  const path = `${MD_PREFIX}/${m[1]}`;
  if (m[2] === ".md") return { path, negotiated: false };
  const wantsMd = !!accept && /\btext\/markdown\b/i.test(accept) && !/\btext\/html\b/i.test(accept);
  return wantsMd ? { path, negotiated: true } : null;
}

/** GET /md/search/{q}: one character → character view, several → comparison. */
export function searchView(data: HngData, request: Request, q: string): Response {
  const chars = queryChars(safeDecode(q));
  if (!chars.length) return notFound(request, `${SITE_URL}/`, "Empty query.");
  if (chars.length === 1) {
    const view = new URL(request.url).searchParams.get("view") === "date" ? "date" : "type";
    const result = getCharacterResult(data, chars[0]!);
    return markdown(request, characterMarkdown(result, view), result.url, result.found ? 200 : 404);
  }
  const result = compareCharacters(data, chars);
  return markdown(request, compareMarkdown(result), result.url);
}

/** GET /md/books */
export function booksView(data: HngData, request: Request): Response {
  return markdown(request, booksMarkdown(listBooks(data)), `${SITE_URL}/books`);
}

/** GET /md/books/{id}?page=N */
export function bookView(data: HngData, request: Request, rawId: string): Response {
  const id = safeDecode(rawId);
  const detail = getBook(data, id);
  const canonical = `${SITE_URL}/books/${encodeURIComponent(id)}`;
  if (!detail) return notFound(request, `${SITE_URL}/books`, `No source with id "${id}". See ${SITE_URL}/books.md for the list.`);
  const raw = new URL(request.url).searchParams.get("page");
  const page = raw && /^\d+$/.test(raw) ? Math.max(1, Number(raw)) : 1;
  return markdown(request, bookMarkdown(detail, getBookGlyphs(data, id, page)!), canonical);
}

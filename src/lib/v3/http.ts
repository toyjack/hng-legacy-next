/**
 * v3 HTTP conventions: `{ data, meta }` envelopes, `{ error: { code, message } }`
 * errors, CORS open to everyone, and long CDN caching (the data only changes
 * with a deployment, which purges the CDN).
 */
import { BOOK_TYPES, type BookType } from "@/lib/hng/types";
import type { Filters } from "@/lib/hng/results";
import type { HngData } from "@/lib/hng/dataset";
import { ATTRIBUTION, LICENSE, LICENSE_URL, SOURCE_URL } from "@/lib/site";

export const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept",
  "Access-Control-Max-Age": "86400",
} as const;

const CACHE = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";

export interface Meta {
  attribution: string;
  source_url: string;
  /** SPDX id of the data license */
  license: string;
  license_url: string;
  dataset_generated_at: string;
}

export function meta(data: HngData): Meta {
  return { attribution: ATTRIBUTION, source_url: SOURCE_URL, license: LICENSE, license_url: LICENSE_URL, dataset_generated_at: data.meta.generated_at };
}

export function v3Json(data: HngData, body: unknown, init: { status?: number } = {}): Response {
  return new Response(JSON.stringify({ data: body, meta: meta(data) }), {
    status: init.status ?? 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": CACHE, ...CORS_HEADERS },
  });
}

export type ErrorCode = "bad_request" | "not_found";

export function v3Error(status: 400 | 404, code: ErrorCode, message: string): Response {
  return new Response(JSON.stringify({ error: { code, message } }), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": CACHE, ...CORS_HEADERS },
  });
}

export function v3Options(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

/** Thrown by parsers; turned into a 400 by `handle`. */
export class BadRequest extends Error {}

/** The decoded path segment after `prefix` (index 0 = first segment). */
export function pathParam(request: Request, prefix: string, index = 0): string {
  const path = new URL(request.url).pathname;
  const segment = (path.startsWith(prefix) ? path.slice(prefix.length) : "").split("/")[index] ?? "";
  try {
    return decodeURIComponent(segment);
  } catch {
    throw new BadRequest("malformed percent-encoding in the path");
  }
}

function intParam(params: URLSearchParams, name: string): number | undefined {
  const raw = params.get(name);
  if (raw === null || raw === "") return undefined;
  if (!/^-?\d+$/.test(raw)) throw new BadRequest(`${name} must be an integer`);
  return Number(raw);
}

/** `?type=CM,JP&from=500&to=900`; type may also be repeated. */
export function parseFilters(params: URLSearchParams): Filters {
  const types = params.getAll("type").flatMap((v) => v.split(",")).map((v) => v.trim().toUpperCase()).filter(Boolean);
  for (const t of types) if (!BOOK_TYPES.includes(t as BookType)) throw new BadRequest(`unknown type "${t}" (expected ${BOOK_TYPES.join(", ")})`);
  const from = intParam(params, "from");
  const to = intParam(params, "to");
  if (from !== undefined && to !== undefined && from > to) throw new BadRequest("from must not be greater than to");
  return { types: types as BookType[], from, to };
}

export function parsePage(params: URLSearchParams): { page?: number; perPage?: number } {
  const page = intParam(params, "page");
  const perPage = intParam(params, "per_page");
  if (page !== undefined && page < 1) throw new BadRequest("page starts at 1");
  if (perPage !== undefined && perPage < 1) throw new BadRequest("per_page must be positive");
  return { page, perPage };
}

/** Run a handler, mapping BadRequest to a 400. */
export async function handle(fn: () => Promise<Response> | Response): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof BadRequest) return v3Error(400, "bad_request", e.message);
    throw e;
  }
}

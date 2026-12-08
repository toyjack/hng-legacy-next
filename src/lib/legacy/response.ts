import { phpJson, phpJsonPretty } from "./json";

/**
 * Responses shaped like the legacy Laravel app's: same status, body bytes,
 * Content-Type and Cache-Control. Only v2 sends Access-Control-Allow-Origin.
 */
interface Options {
  status?: number;
  cors?: boolean;
}

function headers(contentType: string, cors: boolean): Headers {
  const h = new Headers({ "Content-Type": contentType, "Cache-Control": "no-cache, private" });
  if (cors) h.set("Access-Control-Allow-Origin", "*");
  return h;
}

export function legacyJson(body: unknown, { status = 200, cors = false }: Options = {}): Response {
  return new Response(phpJson(body), { status, headers: headers("application/json", cors) });
}

/** A controller that returned `null`: 200 with an empty HTML body. */
export function legacyEmpty(): Response {
  return new Response("", { status: 200, headers: headers("text/html; charset=utf-8", false) });
}

/** Laravel's production 500 for API routes (e.g. a query against a missing table). */
export function legacyServerError(): Response {
  return new Response(phpJsonPretty({ message: "Server Error" }), {
    status: 500,
    headers: headers("application/json", false),
  });
}

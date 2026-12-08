import { CORS_HEADERS, v3Options } from "@/lib/v3/http";
import { openapi } from "@/lib/v3/openapi";

export function GET() {
  return Response.json(openapi, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400", ...CORS_HEADERS } });
}

export const OPTIONS = v3Options;

import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { NEGOTIATED_HEADER, markdownTarget } from "./lib/ai/markdown-views";
import { routing } from "./i18n/routing";

// Adds the locale segment: /search/京 → /ja/search/京 (rewrite), /ja/... → /... (redirect).
const intl = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  // Markdown views: /search/京.md, /books/kyu.md, or Accept: text/markdown → /md/* route handlers.
  const md = markdownTarget(request.nextUrl.pathname, request.headers.get("accept"));
  if (md) {
    const url = request.nextUrl.clone();
    url.pathname = md.path;
    // Negotiated on the page URL: the handler must keep shared caches from storing it.
    const headers = new Headers(request.headers);
    headers.set(NEGOTIATED_HEADER, md.negotiated ? "1" : "0");
    return NextResponse.rewrite(url, { request: { headers } });
  }
  return intl(request);
}

export const config = {
  // Pages and their .md views. API routes, the legacy /image redirect, Next internals,
  // the internal /md handlers and other files (llms.txt, sitemap.xml…) are left alone.
  matcher: ["/((?!api/|image/|md/|_next/|_vercel/|favicon\\.ico|robots\\.txt|.*\\.(?!md$)[a-z0-9]+$).*)"],
};

import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Adds the locale segment: /search/京 → /ja/search/京 (rewrite), /ja/... → /... (redirect).
export default createMiddleware(routing);

export const config = {
  // Pages only: API routes, the legacy /image redirect, Next internals and files are left alone.
  matcher: ["/((?!api/|image/|_next/|_vercel/|favicon\\.ico|robots\\.txt|.*\\.[a-z0-9]+$).*)"],
};

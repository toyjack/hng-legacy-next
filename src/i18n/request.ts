import { getRequestConfig } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import { isLocale, routing } from "./routing";

// The locale comes from the [locale] root segment (next/root-params), so pages
// stay statically renderable without next-intl's header-based fallback.
export default getRequestConfig(async () => {
  const value = await rootLocale();
  const locale = value && isLocale(value) ? value : routing.defaultLocale;
  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});

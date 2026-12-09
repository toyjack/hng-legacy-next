import { defineRouting } from "next-intl/routing";

export const LOCALES = ["ja", "zh", "en"] as const;
export type AppLocale = (typeof LOCALES)[number];

/**
 * ja is the default and has no prefix, so legacy URLs such as /search/京 keep
 * working; zh and en live under /zh and /en. No Accept-Language redirect and no
 * locale cookie: a URL always renders the same language (cacheable, citable).
 */
export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: "ja",
  localePrefix: "as-needed",
  localeDetection: false,
  localeCookie: false,
});

export function isLocale(value: string): value is AppLocale {
  return (LOCALES as readonly string[]).includes(value);
}

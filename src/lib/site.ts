/** Site-wide constants shared by pages, v3, MCP, llms.txt and JSON-LD. */

/** Absolute origin of this deployment; every absolute URL we generate starts here. */
export const SITE_URL = (process.env.SITE_URL ?? "https://hng-next.kojisho.com").replace(/\/+$/, "");

export const SOURCE_URL = "https://www.hng-data.org/";
export const ATTRIBUTION = "© 漢字字体規範史データセット保存会";
/**
 * Data license (SPDX id). The HNG repositories on gitlab.hng-data.org state
 * "CC BY-SA 4.0 or GPL v2+"; this site uses CC BY-SA 4.0 (decided 2026-12-09).
 * Every output (v3, MCP, pages, llms.txt, JSON-LD) reads these constants.
 */
export const LICENSE = "CC-BY-SA-4.0";
export const LICENSE_NAME = "CC BY-SA 4.0";
export const LICENSE_URL = "https://creativecommons.org/licenses/by-sa/4.0/";

/** GUI URLs (ja, the default locale, has no prefix). */
export const guiUrl = {
  character: (char: string) => `${SITE_URL}/search/${encodeURIComponent(char)}`,
  compare: (chars: readonly string[]) => `${SITE_URL}/search/${encodeURIComponent(chars.join(""))}`,
  book: (id: string) => `${SITE_URL}/books/${encodeURIComponent(id)}`,
};

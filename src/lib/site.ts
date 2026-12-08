/** Site-wide constants shared by pages, v3, MCP, llms.txt and JSON-LD. */

/** Absolute origin of this deployment; every absolute URL we generate starts here. */
export const SITE_URL = (process.env.SITE_URL ?? "https://hng-next.kojisho.com").replace(/\/+$/, "");

export const SOURCE_URL = "https://www.hng-data.org/";
export const ATTRIBUTION = "© 漢字字体規範史データセット保存会";
/**
 * The dataset's license is not confirmed yet (gitlab.hng-data.org was down when
 * checked). Keep null until it is; this is the only place to change.
 */
export const LICENSE: string | null = null;

/** GUI URLs (ja, the default locale, has no prefix). */
export const guiUrl = {
  character: (char: string) => `${SITE_URL}/search/${encodeURIComponent(char)}`,
  compare: (chars: readonly string[]) => `${SITE_URL}/search/${encodeURIComponent(chars.join(""))}`,
  book: (id: string) => `${SITE_URL}/books/${encodeURIComponent(id)}`,
};

/**
 * Dataset download release. Bump DATASET_VERSION whenever the exported content
 * changes (new TSV data, a changed sort key, new fields…), then update
 * DATASET_CONTENT_SHA256 to the value the failing test prints. Old versions
 * are not kept online; the version only names the files and dates the content.
 */
export const DATASET_VERSION = "2026-12-21";

/** sha256 of the exported tables (books, headwords, glyphs) as canonical JSON, with the default SITE_URL and image base. */
export const DATASET_CONTENT_SHA256 = "631cb381d37ec88d23a9d15f67cf8c7a0386f9519d02467f62acf24cc721cfd4";

/** Public path of the download files (generated into public/data by `bun run data`). */
export const DOWNLOAD_PATH = "/data";

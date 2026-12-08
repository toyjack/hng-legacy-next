import type { HngData } from "./dataset";

/** Public base URL of the R2 bucket holding the glyph images. */
export const IMAGE_BASE = (process.env.NEXT_PUBLIC_IMAGE_BASE ?? "https://hng-img.kojisho.com").replace(/\/+$/, "");

/** R2 URL of a glyph image: {base}/{book}/{glyph_num}.png */
export function glyphImageUrl(bookId: string, glyphNum: string): string {
  return `${IMAGE_BASE}/${encodeURIComponent(bookId)}/${encodeURIComponent(glyphNum)}.png`;
}

/**
 * Target of the legacy `/image/{book}/{filename}` route, or null for 404.
 * Only books in the bibliography are served; folders such as 01_khh that
 * exist in the bucket but not in books.tsv are never exposed by the app.
 * Glyph file names are not uniform (0630a, 0242s, full-width digits…), so any
 * single path segment is accepted.
 */
export function legacyImageTarget(data: HngData, bookId: string, filename: string): string | null {
  if (!data.book(bookId)) return null;
  if (filename === "" || filename === "." || filename === ".." || /[/\\]/.test(filename)) return null;
  return glyphImageUrl(bookId, filename);
}

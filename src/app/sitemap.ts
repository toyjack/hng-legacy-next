import type { MetadataRoute } from "next";
import { getHngData } from "@/lib/hng/dataset";
import { listBooks } from "@/lib/hng/results";
import { SITE_URL } from "@/lib/site";

/** ja (default) has no prefix; zh and en are alternates of every page. */
function entry(path: string, lastModified: string, priority: number): MetadataRoute.Sitemap[number] {
  const url = (prefix: string) => `${SITE_URL}${prefix}${path === "/" && prefix ? "" : path}`;
  return {
    url: url(""),
    lastModified,
    priority,
    alternates: { languages: { ja: url(""), zh: url("/zh"), en: url("/en"), "x-default": url("") } },
  };
}

// Static pages, every source and every headword. Ids outside books.tsv (01_khh) never appear.
// Prerendered at build time: it only depends on the generated dataset.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await getHngData();
  const at = data.meta.generated_at;
  const entries = [...new Set(data.mainById.map((m) => m.entry))];
  return [
    entry("/", at, 1),
    entry("/books", at, 0.8),
    entry("/about", at, 0.5),
    entry("/api-docs", at, 0.5),
    entry("/data", at, 0.5),
    ...listBooks(data).map((b) => entry(`/books/${encodeURIComponent(b.id)}`, at, 0.6)),
    ...entries.map((c) => entry(`/search/${encodeURIComponent(c)}`, at, 0.7)),
  ];
}

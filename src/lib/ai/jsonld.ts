/**
 * schema.org JSON-LD for the pages: the dataset (home), a headword
 * (character page) and a source (book page). Built from the view model only.
 */
import type { HngData } from "@/lib/hng/dataset";
import { datasetStats, listBooks, type BookDetail, type CharacterResult } from "@/lib/hng/results";
import { ATTRIBUTION, LICENSE_URL, SITE_URL, SOURCE_URL } from "@/lib/site";

const PUBLISHER_NAME = "漢字字体規範史データセット保存会";
const DATASET_ID = `${SITE_URL}/#dataset`;

const organization = { "@type": "Organization", name: PUBLISHER_NAME, url: SOURCE_URL } as const;

export type JsonLd = Record<string, unknown>;

export function datasetJsonLd(data: HngData, description: string): JsonLd {
  const books = listBooks(data);
  const s = datasetStats(data);
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    "@id": DATASET_ID,
    name: "漢字字体規範史データセット",
    alternateName: ["Hanzi Normative Glyphs Dataset", "HNG"],
    description,
    url: `${SITE_URL}/`,
    isBasedOn: SOURCE_URL,
    creator: organization,
    copyrightHolder: organization,
    copyrightNotice: ATTRIBUTION,
    license: LICENSE_URL,
    isAccessibleForFree: true,
    keywords: ["漢字", "字体", "異体字", "写本", "版本", "Chinese characters", "glyphs", "variant characters", "manuscripts"],
    temporalCoverage: `${String(books[0]!.date_order).padStart(4, "0")}/${String(books.at(-1)!.date_order).padStart(4, "0")}`,
    dateModified: data.meta.generated_at,
    size: `${s.books} sources, ${s.headwords} headwords (${s.headword_records} records), ${s.glyphs} glyphs`,
  };
}

export function characterJsonLd(r: CharacterResult): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "DefinedTerm",
    name: r.char,
    termCode: r.ucs,
    url: r.url,
    description: `${r.totals.books} sources, ${r.totals.glyphs} glyphs`,
    inDefinedTermSet: DATASET_ID,
    ...(r.headwords.length ? { sameAs: r.headwords.map((h) => h.links.chise) } : {}),
  };
}

export function bookJsonLd(b: BookDetail): JsonLd {
  const kind = b.type === "CM" || b.type === "JM" ? "Manuscript" : b.type === "CP" || b.type === "JP" ? "Book" : "CreativeWork";
  return {
    "@context": "https://schema.org",
    // holdingArchive is defined on ArchiveComponent, so a held item carries both types.
    "@type": b.holder ? [kind, "ArchiveComponent"] : kind,
    name: b.name,
    alternateName: b.short_name,
    identifier: b.id,
    url: b.url,
    temporalCoverage: b.date,
    genre: b.category,
    ...(b.holder ? { holdingArchive: { "@type": "ArchiveOrganization", name: b.holder } } : {}),
    isPartOf: DATASET_ID,
  };
}

/** Script-safe serialization (no "</script>" breakouts). */
export function serializeJsonLd(value: JsonLd): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

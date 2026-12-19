import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { getHngData } from "@/lib/hng/dataset";
import {
  MAX_COMPARE_CHARS,
  compareCharacters,
  getCharacterResult,
  groupByCentury,
  groupByType,
  queryChars,
  type BookGlyphs,
  type CharacterResult,
  type CompareResult,
} from "@/lib/hng/results";
import { BOOK_TYPES } from "@/lib/hng/types";
import { Link } from "@/i18n/navigation";
import { BookInfo } from "@/components/book-info";
import { BookColumn, GlyphTile, type HeadwordMarks } from "@/components/glyph";
import { TypeTag, typeColor } from "@/components/type-tag";
import { ViewSwitch, ViewSwitchFrame } from "@/components/view-switch";
import { SearchForm } from "@/components/search-form";
import { JsonLd } from "@/components/json-ld";
import { characterJsonLd } from "@/lib/ai/jsonld";

// Sample params for build-time validation; every other query renders on first request and is then cached.
export function generateStaticParams() {
  return [{ q: "京" }, { q: "東" }, { q: "京東" }];
}

/** Segment params may still be percent-encoded; a lone "%" is kept as typed. */
function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

async function parse(params: Promise<{ q: string }>) {
  const { q } = await params;
  const chars = queryChars(safeDecode(q));
  if (chars.length === 0) notFound();
  return chars;
}

export async function generateMetadata({ params }: PageProps<"/[locale]/search/[q]">): Promise<Metadata> {
  const chars = await parse(params);
  const t = await getTranslations("compare");
  const shown = chars.slice(0, MAX_COMPARE_CHARS).join("");
  return {
    title: chars.length === 1 ? shown : `${t("title")}：${shown}`,
    // Markdown view of the same result, for AI readers (see src/lib/ai/markdown-views.ts).
    alternates: { types: { "text/markdown": `/search/${encodeURIComponent(shown)}.md` } },
  };
}

// params are URL data: read them inside Suspense so every /search link shares one prefetched shell.
export default function SearchPage({ params }: PageProps<"/[locale]/search/[q]">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <SearchResult params={params} />
    </Suspense>
  );
}

async function SearchResult({ params }: { params: Promise<{ q: string }> }) {
  const chars = await parse(params);
  const data = await getHngData();
  if (chars.length === 1) return <CharacterView result={getCharacterResult(data, chars[0]!)} />;
  return <CompareView result={compareCharacters(data, chars)} truncated={chars.length > MAX_COMPARE_CHARS} />;
}

// ---- single character ----

function CharacterView({ result }: { result: CharacterResult }) {
  const t = useTranslations("char");
  if (!result.found) {
    return (
      <section className="max-w-[640px]">
        <h1 className="mb-2 text-[28px]">{t("notFound", { char: result.char })}</h1>
        <p className="mb-4 text-mute">{t("notFoundHint")}</p>
        <SearchForm />
      </section>
    );
  }
  const multi = result.headwords.length > 1;
  const marks: HeadwordMarks | undefined = multi ? new Map(result.headwords.map((h, i) => [h.entry, i])) : undefined;
  const byType = groupByType(result.books);
  return (
    <>
      <JsonLd data={characterJsonLd(result)} />
      <h1 className="sr-only">{result.char}</h1>
      <div className="mb-[18px] flex flex-wrap gap-3.5">
        {result.headwords.map((h, i) => (
          <div key={h.entry} className="flex flex-[1_1_320px] items-center gap-[18px] rounded-lg border border-rule bg-paper p-3 sm:py-3.5 sm:pr-5 sm:pl-3.5">
            <div
              lang="ja"
              className="relative grid size-[84px] flex-none place-items-center rounded-md border border-rule bg-tile font-serif text-[60px] leading-none text-[#1f1c1a] sm:size-[104px] sm:text-[76px]"
            >
              {h.entry}
              {multi && (
                <span
                  aria-label={t("headwordMark", { n: i + 1 })}
                  className={`absolute -top-2 -left-2 size-[26px] rounded-full text-center text-[13px] leading-[26px] font-bold text-white ${i ? "bg-[var(--type-JM)]" : "bg-red"}`}
                >
                  {i + 1}
                </span>
              )}
            </div>
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
              <dt className="text-mute">{t("ucs")}</dt>
              <dd>{h.ucs}</dd>
              <dt className="text-mute">{t("variants")}</dt>
              <dd>
                {h.variants.length
                  ? h.variants.map((v) => (
                      <Link key={v} href={`/search/${v}`} className="mr-1.5 font-serif text-lg font-semibold">
                        {v}
                      </Link>
                    ))
                  : "—"}
              </dd>
              <dt className="text-mute">{t("daijiten")}</dt>
              <dd>{h.links.daijiten ? <a href={h.links.daijiten}>{h.djt}</a> : h.djt || "—"}</dd>
              <dt className="text-mute">{t("daikanwa")}</dt>
              <dd>{h.links.daikanwa ? <a href={h.links.daikanwa}>{h.dkw}</a> : h.dkw || "—"}</dd>
              <dt />
              <dd>
                <a href={h.links.chise}>{t("chise")}</a>
              </dd>
            </dl>
          </div>
        ))}
      </div>
      {multi && (
        <p className="-mt-2 mb-5 text-[13px] text-mute">
          {t("multiNote", { char: result.char, entries: result.headwords.map((h) => h.entry).join(t("listSep")) })}
        </p>
      )}

      <div className="mt-1 mb-3.5 flex flex-wrap items-baseline gap-x-[18px] gap-y-1.5">
        {(
          [
            [result.totals.books, "books"],
            [result.totals.glyphs, "glyphs"],
            [result.totals.occurrences, "occurrences"],
          ] as const
        ).map(([n, key]) => (
          <span key={key}>
            <b className="font-serif text-[22px]">{n}</b> {t(key)}
          </span>
        ))}
      </div>

      {(() => {
        const typeView = <TypeRows groups={byType} marks={marks} />;
        const dateView = <CenturySections books={result.books} marks={marks} />;
        return (
          <Suspense fallback={<ViewSwitchFrame view="type" byType={typeView} byDate={dateView} />}>
            <ViewSwitch byType={typeView} byDate={dateView} />
          </Suspense>
        );
      })()}
    </>
  );
}

/** Grouped view: all six types in fixed order, chronological inside each; empty types show a dash. */
function TypeRows({ groups, marks }: { groups: ReturnType<typeof groupByType>; marks?: HeadwordMarks }) {
  const t = useTranslations();
  return (
    <div>
      {BOOK_TYPES.map((type) => {
        const books = groups.find((g) => g.type === type)?.books ?? [];
        return (
          <div key={type} className="grid border-t border-rule last:border-b sm:grid-cols-[132px_minmax(0,1fr)]">
            <div className="pt-3 sm:py-3.5 sm:pr-2.5">
              <TypeTag type={type} />
              <b className="block font-serif text-[17px] font-semibold">{t(`types.${type}`)}</b>
              <span className="block text-xs text-mute">{t("home.bookCount", { count: books.length })}</span>
            </div>
            {books.length ? (
              <div className="flex snap-x gap-2.5 overflow-x-auto px-0.5 pt-3 pb-3.5">
                {books.map((b) => (
                  <BookColumn key={b.book.id} item={b} marks={marks} />
                ))}
              </div>
            ) : (
              <p className="py-[22px] text-sm text-mute">—</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Timeline view: books chronological, sectioned by century. */
function CenturySections({ books, marks }: { books: BookGlyphs[]; marks?: HeadwordMarks }) {
  const t = useTranslations("char");
  return (
    <div>
      {groupByCentury(books).map(({ century, books: items }) => (
        <section key={century} className="mb-[22px]">
          <h3 className="mb-3 border-b-2 border-ink pb-1.5 text-lg">{t("century", { century })}</h3>
          <div className="flex flex-wrap gap-2.5">
            {items.map((b) => (
              <BookColumn key={b.book.id} item={b} marks={marks} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

// ---- several characters ----

function CompareView({ result, truncated }: { result: CompareResult; truncated: boolean }) {
  const t = useTranslations();
  return (
    <>
      <h1 className="mb-3 text-[32px]">
        {t("compare.title")}：
        {result.chars.map((c, i) => (
          <span key={c}>
            {i > 0 && " · "}
            <Link href={`/search/${c}`} className="font-serif">
              {c}
            </Link>
          </span>
        ))}
      </h1>
      {truncated && <p className="mb-3 text-sm text-mute">{t("compare.truncated", { max: MAX_COMPARE_CHARS })}</p>}
      {result.not_found.length > 0 && (
        <p className="mb-3 text-sm text-mute">{t("compare.notFound", { chars: result.not_found.join("・") })}</p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse bg-paper">
          <thead>
            <tr>
              <th className="border-b border-rule px-2.5 py-2 text-left text-[13px] font-medium whitespace-nowrap text-mute">
                {t("compare.book")}
              </th>
              {result.chars.map((c) => (
                <th key={c} className="border-b border-rule px-2.5 py-2 text-center font-serif text-[34px] leading-none font-normal sm:text-[44px]">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row) => (
              <tr key={row.book.id}>
                <td className="border-b border-l-[3px] border-rule px-2.5 py-2 align-top" style={{ ...typeColor(row.book.type), borderLeftColor: "var(--c)" }}>
                  <BookInfo book={row.book} />
                  <span className="text-xs text-mute">
                    {row.book.date} · {t(`types.${row.book.type}`)}
                  </span>
                </td>
                {row.cells.map((cell, i) => (
                  <td key={result.chars[i]} className="min-w-[92px] border-b border-rule px-2.5 py-2 text-center align-top sm:min-w-[110px]">
                    {cell.length ? (
                      <div className="flex justify-center gap-1.5">
                        {cell.map((g) => (
                          <GlyphTile key={`${g.main_id}-${g.glyph_num}`} glyph={g} />
                        ))}
                      </div>
                    ) : (
                      <span className="text-2xl text-rule" aria-label={t("compare.noGlyph")}>
                        —
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

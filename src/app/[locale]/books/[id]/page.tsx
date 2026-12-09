import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { getHngData } from "@/lib/hng/dataset";
import { DEFAULT_PER_PAGE, getBook, getBookGlyphs, listBooks, type BookDetail } from "@/lib/hng/results";
import { Link } from "@/i18n/navigation";
import { GlyphTile } from "@/components/glyph";
import { TypeTag } from "@/components/type-tag";
import { JsonLd } from "@/components/json-ld";
import { bookJsonLd } from "@/lib/ai/jsonld";

export async function generateStaticParams() {
  return listBooks(await getHngData()).map((b) => ({ id: b.id }));
}

async function load(params: Promise<{ id: string }>) {
  const { id } = await params;
  const book = getBook(await getHngData(), id);
  if (!book) notFound();
  return book;
}

export async function generateMetadata({ params }: PageProps<"/[locale]/books/[id]">): Promise<Metadata> {
  const book = await load(params);
  const t = await getTranslations("book");
  return {
    title: t("quote", { name: book.name }),
    alternates: { types: { "text/markdown": `/books/${encodeURIComponent(book.id)}.md` } },
  };
}

// params / searchParams are URL data: read them inside Suspense so links share one prefetched shell.
export default function BookPage({ params, searchParams }: PageProps<"/[locale]/books/[id]">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <BookContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function BookContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const book = await load(params);
  return (
    <>
      <JsonLd data={bookJsonLd(book)} />
      <BookHeader book={book} />
      {/* Page number comes from ?page=, so the glyph grid streams separately. */}
      <Suspense fallback={<div className="min-h-[50vh]" aria-busy="true" />}>
        <GlyphPage id={book.id} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function BookHeader({ book }: { book: BookDetail }) {
  const t = useTranslations();
  const format = useFormatter();
  const items: [string, React.ReactNode][] = [
    [t("book.short"), book.short_name],
    [
      t("book.type"),
      <>
        <TypeTag type={book.type} /> {t(`types.${book.type}`)}
      </>,
    ],
    [t("book.category"), book.category],
    [t("book.date"), book.date],
    [
      t("book.standard"),
      [book.standard ? t("book.std") : t("book.nstd"), book.official && t(`book.${book.official}`)].filter(Boolean).join(" · "),
    ],
    ...(book.holder ? ([[t("book.holder"), book.holder]] as [string, React.ReactNode][]) : []),
    [
      t("book.stats"),
      [book.stats.entries, book.stats.glyphs, book.stats.occurrences].map((n) => format.number(n)).join(" / "),
    ],
  ];
  return (
    <>
      <p className="text-[13px] text-mute">
        <Link href="/books">{t("bookPage.back")}</Link> ›
      </p>
      <h1 className="text-[clamp(28px,4vw,40px)]">{t("book.quote", { name: book.name })}</h1>
      <dl className="my-[18px] grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
        {items.map(([k, v]) => (
          <div key={k} className="rounded-md border border-rule bg-paper px-3 py-2.5">
            <dt className="text-xs text-mute">{k}</dt>
            <dd className="m-0 font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

async function GlyphPage({ id, searchParams }: { id: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = (await searchParams).page;
  const requested = Number.parseInt(Array.isArray(raw) ? raw[0]! : (raw ?? "1"), 10);
  const data = await getHngData();
  const first = getBookGlyphs(data, id, 1, DEFAULT_PER_PAGE)!;
  const pages = Math.max(1, Math.ceil(first.total / DEFAULT_PER_PAGE));
  const page = Number.isFinite(requested) ? Math.min(Math.max(1, requested), pages) : 1;
  const result = page === 1 ? first : getBookGlyphs(data, id, page, DEFAULT_PER_PAGE)!;
  return <GlyphGrid id={id} result={result} page={page} pages={pages} />;
}

function GlyphGrid({
  id,
  result,
  page,
  pages,
}: {
  id: string;
  result: NonNullable<ReturnType<typeof getBookGlyphs>>;
  page: number;
  pages: number;
}) {
  const t = useTranslations("bookPage");
  if (result.total === 0) return <p className="text-mute">{t("empty")}</p>;
  const from = (page - 1) * result.per_page + 1;
  const href = (p: number) => (p === 1 ? `/books/${id}` : `/books/${id}?page=${p}`);
  // Window of page links around the current page.
  const nums = [...new Set([1, page - 2, page - 1, page, page + 1, page + 2, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const btn = "grid h-11 min-w-11 place-items-center rounded-md border border-rule bg-paper px-2 text-ink no-underline";
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-3">
        {result.glyphs.map((g) => (
          <div key={`${g.main_id}-${g.glyph_num}`} className="text-center">
            <Link href={`/search/${g.entry}`} className="font-serif text-[15px] font-semibold">
              {g.entry}
            </Link>
            <GlyphTile glyph={g} fluid />
          </div>
        ))}
      </div>
      <nav aria-label={t("page")} className="mt-[22px] flex flex-wrap items-center justify-center gap-2">
        {page > 1 ? (
          <Link href={href(page - 1)} className={btn} aria-label={t("prev")}>
            ‹
          </Link>
        ) : (
          <span className={`${btn} opacity-45`} aria-hidden="true">
            ‹
          </span>
        )}
        {nums.map((n, i) => (
          <span key={n} className="contents">
            {i > 0 && n - nums[i - 1]! > 1 && <span aria-hidden="true">…</span>}
            <Link href={href(n)} className={`${btn} ${n === page ? "!bg-ink !text-bg" : ""}`} aria-current={n === page ? "page" : undefined}>
              {n}
            </Link>
          </span>
        ))}
        {page < pages ? (
          <Link href={href(page + 1)} className={btn} aria-label={t("next")}>
            ›
          </Link>
        ) : (
          <span className={`${btn} opacity-45`} aria-hidden="true">
            ›
          </span>
        )}
      </nav>
      <p className="mt-2 text-center text-[13px] text-mute">
        {t("range", { from, to: from + result.count - 1, total: result.total })}
      </p>
    </>
  );
}

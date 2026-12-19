import { useFormatter, useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { datasetJsonLd, type JsonLd as JsonLdData } from "@/lib/ai/jsonld";
import { JsonLd } from "@/components/json-ld";
import { getHngData } from "@/lib/hng/dataset";
import { type DatasetStats, datasetStats, listBooks } from "@/lib/hng/results";
import { BOOK_TYPES } from "@/lib/hng/types";
import { guiUrl } from "@/lib/site";
import { Link } from "@/i18n/navigation";
import { SearchForm } from "@/components/search-form";
import { TypeTag } from "@/components/type-tag";

const EXAMPLES = ["京", "東", "状", "京東"];

export default async function HomePage() {
  const data = await getHngData();
  const books = listBooks(data);
  const perType = Object.fromEntries(BOOK_TYPES.map((t) => [t, books.filter((b) => b.type === t).length]));
  const stats = datasetStats(data);
  // The citation example shows the data build date as its access date.
  const jsonLd = datasetJsonLd(data, (await getTranslations("site"))("description"));
  return <Home perType={perType} stats={stats} citeOn={data.meta.generated_at} jsonLd={jsonLd} />;
}

function Home({
  perType,
  stats,
  citeOn,
  jsonLd,
}: {
  perType: Record<string, number>;
  stats: DatasetStats;
  citeOn: string;
  jsonLd: JsonLdData;
}) {
  const t = useTranslations();
  const format = useFormatter();
  const citeDate = format.dateTime(new Date(citeOn), { dateStyle: "long", timeZone: "Asia/Tokyo" });
  return (
    <>
      <JsonLd data={jsonLd} />
      <section className="mx-auto mt-3 max-w-[760px] text-center">
        <p className="font-serif text-[clamp(24px,3.4vw,36px)] leading-tight font-semibold tracking-[0.06em]" lang="ja">
          {t("site.name")}
        </p>
        <p className="mt-1.5 font-serif text-[15px] text-mute italic">{t("site.nameSub")}</p>
        <h1 className="mx-auto mt-[18px] flex max-w-[440px] items-center gap-4 text-xl font-semibold tracking-[0.3em] text-red before:h-px before:flex-1 before:bg-rose after:h-px after:flex-1 after:bg-rose">
          <span className="pl-[0.3em]">{t("site.app")}</span>
        </h1>
        <SearchForm size="lg" className="mx-auto mt-6 mb-3 max-w-[560px]" />
        <div className="flex flex-wrap justify-center gap-2">
          <span className="self-center text-[13px] text-mute">{t("home.examples")}</span>
          {EXAMPLES.map((q) => (
            <Link key={q} href={`/search/${q}`} className="chip font-serif text-xl font-semibold">
              {q}
            </Link>
          ))}
        </div>
        <p className="mx-auto mt-3 max-w-[40em] text-left text-[15px] text-mute sm:text-base">{t("home.intro")}</p>
      </section>

      <div className="mt-2 mb-8 flex flex-wrap justify-center gap-x-14 gap-y-3 border-y border-rule py-[18px] text-center">
        {(
          [
            [stats.books, "home.books"],
            [stats.headwords, "home.headwords"],
            [stats.glyphs, "home.glyphs"],
          ] as const
        ).map(([n, key]) => (
          <div key={key}>
            <b className="block font-serif text-2xl leading-tight sm:text-3xl">{format.number(n)}</b>
            <span className="text-sm text-mute">{t(key)}</span>
            {key === "home.headwords" && (
              <small className="block text-xs text-mute">{t("home.records", { count: format.number(stats.headword_records) })}</small>
            )}
          </div>
        ))}
      </div>

      <h2 className="mb-3.5 text-[22px]">{t("home.byType")}</h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-2.5">
        {BOOK_TYPES.map((type) => (
          <Link
            key={type}
            href={`/books?type=${type}`}
            className="block rounded-lg border border-rule bg-paper px-4 py-3.5 text-ink no-underline"
          >
            <TypeTag type={type} /> <b className="font-serif text-lg">{t(`types.${type}`)}</b>
            <span className="mt-0.5 block text-[13px] text-mute">{t("home.bookCount", { count: perType[type] ?? 0 })}</span>
          </Link>
        ))}
      </div>

      <div className="mt-9 grid gap-4 md:grid-cols-2">
        <section className="rounded-lg border border-rule bg-paper px-5 py-[18px]">
          <h3 className="mb-2 text-[17px]">{t("home.citeTitle")}</h3>
          <p className="text-sm">{t("home.citeText")}</p>
          <p className="mt-2 rounded-md border border-rule bg-bg px-3 py-2.5 text-[13px] [overflow-wrap:anywhere]">
            {t("home.citeExample", { url: decodeURI(guiUrl.character("東")), date: citeDate })}
          </p>
        </section>
        <section className="rounded-lg border border-rule bg-paper px-5 py-[18px]">
          <h3 className="mb-2 text-[17px]">{t("home.devTitle")}</h3>
          <p className="text-sm">{t("home.devText")}</p>
          <ul className="mt-1 list-disc pl-5 text-sm [&>li]:my-1">
            <li>
              <Link href="/api-docs">{t("home.devApi")}</Link>
            </li>
            <li>
              <Link href="/api-docs#mcp">{t("home.devMcp")}</Link>
            </li>
            <li>
              <Link href="/api-docs#ai">{t("home.devLlms")}</Link>
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}

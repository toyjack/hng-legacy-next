import type { Metadata } from "next";
import { useFormatter, useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { getHngData } from "@/lib/hng/dataset";
import { datasetStats, type DatasetStats } from "@/lib/hng/results";
import { Link } from "@/i18n/navigation";
import { LICENSE_URL, SOURCE_URL } from "@/lib/site";

const OLD_SITE = "https://search.hng-data.org/";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("about");
  return { title: t("title") };
}

export default async function AboutPage() {
  const data = await getHngData();
  return <About counts={datasetStats(data)} />;
}

function About({ counts }: { counts: DatasetStats }) {
  const t = useTranslations("about");
  const format = useFormatter();
  return (
    <article className="max-w-[44em] [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-xl [&_p]:my-2">
      <h1 className="mb-4 text-[32px]">{t("title")}</h1>
      <p>{t("body1")}</p>
      <p>
        {t("body2", {
          books: format.number(counts.books),
          headwords: format.number(counts.headwords),
          records: format.number(counts.headword_records),
          glyphs: format.number(counts.glyphs),
        })}
      </p>
      <h2>{t("sourceTitle")}</h2>
      <p>{t.rich("source", { link: (chunks) => <a href={SOURCE_URL}>{chunks}</a> })}</p>
      <h2>{t("licenseTitle")}</h2>
      <p>
        {t.rich("license", {
          link: (chunks) => (
            <a href={LICENSE_URL} rel="license">
              {chunks}
            </a>
          ),
        })}
      </p>
      <p>{t.rich("download", { link: (chunks) => <Link href="/data">{chunks}</Link> })}</p>
      <p className="mt-8 text-sm text-mute">{t.rich("oldSite", { link: (chunks) => <a href={OLD_SITE}>{chunks}</a> })}</p>
    </article>
  );
}

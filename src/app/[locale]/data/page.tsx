import type { Metadata } from "next";
import { useFormatter, useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import manifest from "@/generated/download-manifest.json";
import type { Manifest } from "@/lib/download/files";
import { DOWNLOAD_PATH } from "@/lib/download/release";
import { LICENSE_URL } from "@/lib/site";

const m = manifest as Manifest;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("data");
  return { title: t("title") };
}

function size(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function DataPage() {
  const t = useTranslations("data");
  const format = useFormatter();
  return (
    <article className="max-w-[52em] [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-xl [&_p]:my-2">
      <h1 className="mb-4 text-[32px]">{t("title")}</h1>
      <p>{t("intro")}</p>
      <p className="text-sm text-mute">
        {t("version", {
          version: m.version,
          books: format.number(m.counts.books),
          headwords: format.number(m.counts.headwords),
          records: format.number(m.counts.headword_records),
          glyphs: format.number(m.counts.glyphs),
        })}
      </p>
      <h2>{t("filesTitle")}</h2>
      <div className="overflow-x-auto">
        <table className="stack w-full border-collapse bg-paper text-sm [&_td]:border-b [&_td]:border-rule [&_td]:px-2.5 [&_td]:py-2 [&_td]:align-top [&_th]:border-b [&_th]:border-rule [&_th]:px-2.5 [&_th]:py-2 [&_th]:text-left">
          <thead>
            <tr>
              <th>{t("file")}</th>
              <th>{t("content")}</th>
              <th className="text-right">{t("size")}</th>
            </tr>
          </thead>
          <tbody>
            {m.files.map((f) => (
              <tr key={f.name}>
                <td>
                  <a href={`${DOWNLOAD_PATH}/${f.name}`} download className="font-mono text-[13px] break-all">
                    {f.name}
                  </a>
                  <div className="mt-0.5 font-mono text-[11px] break-all text-mute" title="SHA-256">
                    {f.sha256}
                  </div>
                </td>
                <td>{t(`c_${f.content}`)}</td>
                <td className="text-right whitespace-nowrap">{size(f.bytes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-mute">
        {t.rich("manifest", { link: (chunks) => <a href={`${DOWNLOAD_PATH}/index.json`} className="font-mono">{chunks}</a> })}
      </p>
      <h2>{t("formatTitle")}</h2>
      <p>{t("format")}</p>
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
      <h2>{t("citeTitle")}</h2>
      <p className="rounded-md border border-rule bg-paper px-3 py-2 text-sm break-all">{m.citation}</p>
    </article>
  );
}

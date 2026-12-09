import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { SITE_URL } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("apiDocs");
  return { title: t("title") };
}

const ENDPOINTS = [
  ["/api/v3/characters/{char}", "eCharacter", "/api/v3/characters/%E4%BA%AC"],
  ["/api/v3/search?q={chars}", "eSearch", "/api/v3/search?q=%E4%BA%AC%E6%9D%B1"],
  ["/api/v3/compare?chars={chars}", "eCompare", "/api/v3/compare?chars=%E4%BA%AC%E6%9D%B1"],
  ["/api/v3/books", "eBooks", "/api/v3/books"],
  ["/api/v3/books/{id}", "eBook", "/api/v3/books/kyu"],
  ["/api/v3/books/{id}/glyphs?page={n}", "eBookGlyphs", "/api/v3/books/kyu/glyphs?page=1"],
] as const;

const TOOLS = [
  ["hng_search_character", "tSearch"],
  ["hng_compare_characters", "tCompare"],
  ["hng_list_books", "tBooks"],
  ["hng_get_book", "tBook"],
  ["hng_get_book_glyphs", "tBookGlyphs"],
  ["hng_get_glyph_image", "tImage"],
] as const;

const AI_LINKS = ["/llms.txt", "/llms-full.txt", "/search/%E4%BA%AC.md", "/search/%E4%BA%AC%E6%9D%B1.md", "/books.md", "/books/kyu.md"] as const;

export default function ApiDocsPage() {
  const t = useTranslations("apiDocs");
  return (
    <article className="max-w-[52em]">
      <h1 className="mb-4 text-[32px]">{t("title")}</h1>
      <p>{t("intro")}</p>
      <p className="mt-2">
        {t("spec")}: <a href="/api/v3/openapi.json">{`${SITE_URL}/api/v3/openapi.json`}</a>
      </p>
      <h2 className="mt-8 mb-3 text-xl">{t("endpoints")}</h2>
      <div className="overflow-x-auto">
        <table className="stack w-full border-collapse bg-paper text-sm [&_td]:border-b [&_td]:border-rule [&_td]:px-2.5 [&_td]:py-2 [&_td]:align-top">
          <tbody>
            {ENDPOINTS.map(([path, key, example]) => (
              <tr key={path}>
                <td className="font-mono text-[13px] whitespace-nowrap">
                  <a href={example}>GET {path}</a>
                </td>
                <td>{t(key)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-mute">{t("legacy")}</p>
      <h2 id="mcp" className="mt-8 mb-2 text-xl">
        {t("mcpTitle")}
      </h2>
      <p>{t("mcpText")}</p>
      <p className="mt-2 rounded-md border border-rule bg-paper px-3 py-2 font-mono text-[13px] break-all">{`${SITE_URL}/api/mcp`}</p>
      <h3 className="mt-4 mb-2 text-base">{t("mcpTools")}</h3>
      <ul className="space-y-1 text-sm">
        {TOOLS.map(([name, key]) => (
          <li key={name}>
            <code className="font-mono text-[13px]">{name}</code> — {t(key)}
          </li>
        ))}
      </ul>
      <h2 id="ai" className="mt-8 mb-2 text-xl">
        {t("aiTitle")}
      </h2>
      <p>{t("aiText")}</p>
      <ul className="mt-2 space-y-1 font-mono text-[13px]">
        {AI_LINKS.map((href) => (
          <li key={href}>
            <a href={href}>{decodeURIComponent(href)}</a>
          </li>
        ))}
      </ul>
    </article>
  );
}

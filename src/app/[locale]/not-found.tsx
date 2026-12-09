import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { SearchForm } from "@/components/search-form";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <section className="max-w-[640px]">
      <h1 className="mb-2 text-[28px]">{t("title")}</h1>
      <p className="mb-4">{t("text")}</p>
      <SearchForm />
      <p className="mt-4 flex flex-wrap gap-2">
        {["京", "東", "状", "京東"].map((q) => (
          <Link key={q} href={`/search/${q}`} className="chip font-serif text-xl font-semibold">
            {q}
          </Link>
        ))}
      </p>
    </section>
  );
}

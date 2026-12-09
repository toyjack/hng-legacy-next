import { useTranslations } from "next-intl";
import { ATTRIBUTION, LICENSE_NAME, LICENSE_URL, SOURCE_URL } from "@/lib/site";

export function SiteFooter() {
  const t = useTranslations("footer");
  return (
    <footer className="mt-auto border-t border-rule py-6 text-[13px] text-mute">
      <div className="wrap flex flex-wrap justify-between gap-x-6 gap-y-2">
        <span>
          {ATTRIBUTION} · {t("source")}: <a href={SOURCE_URL}>hng-data.org</a> · {t("license")}:{" "}
          <a href={LICENSE_URL} rel="license">
            {LICENSE_NAME}
          </a>
        </span>
      </div>
    </footer>
  );
}

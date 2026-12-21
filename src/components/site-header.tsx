"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Menu } from "lucide-react";
import { clsx } from "clsx";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { LOCALES, type AppLocale } from "@/i18n/routing";
import { SearchForm } from "./search-form";

const LOCALE_NAMES: Record<AppLocale, string> = { ja: "日本語", zh: "中文", en: "English" };

export function SiteHeader() {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // The home page has its own large search box.
  const isHome = pathname === "/";

  return (
    <header className="border-b border-rule bg-paper sm:sticky sm:top-0 sm:z-20">
      <div className="wrap flex min-h-16 flex-wrap items-center gap-x-[18px] gap-y-2.5 py-2">
        <Link href="/" className="mr-auto flex items-center gap-2.5 text-ink no-underline" onClick={() => setOpen(false)}>
          <span
            aria-hidden="true"
            className="grid size-[38px] place-items-center rounded bg-red font-serif text-[13px] font-bold text-white"
          >
            HNG
          </span>
          <span>
            <b className="block font-serif text-base font-semibold leading-tight">{t("site.app")}</b>
            <small className="hidden text-xs text-mute sm:block">{t("site.headerSub")}</small>
          </span>
        </Link>

        {!isHome && <SearchForm className="order-3 basis-full sm:order-none sm:max-w-[360px] sm:flex-[1_1_260px] sm:basis-auto" />}

        <button
          type="button"
          className="grid size-11 place-items-center rounded-md border border-rule bg-paper sm:hidden"
          aria-expanded={open}
          aria-controls="main-nav"
          aria-label={t("nav.menu")}
          onClick={() => setOpen((v) => !v)}
        >
          <Menu size={22} aria-hidden="true" />
        </button>

        <nav
          id="main-nav"
          aria-label={t("nav.main")}
          className={clsx(
            "order-4 basis-full flex-col items-stretch border-t border-rule pt-1.5 sm:order-none sm:flex sm:basis-auto sm:flex-row sm:items-center sm:gap-1 sm:border-0 sm:pt-0",
            open ? "flex" : "hidden",
          )}
        >
          {(
            [
              ["/books", "nav.books"],
              ["/about", "nav.about"],
              ["/data", "nav.data"],
              ["/api-docs", "nav.api"],
            ] as const
          ).map(([href, key]) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className="rounded-md px-2 py-3 text-ink no-underline hover:bg-tint sm:p-2.5"
            >
              {t(key)}
            </Link>
          ))}
          <select
            aria-label={t("nav.language")}
            value={locale}
            onChange={(e) => {
              setOpen(false);
              router.replace(`${pathname}${window.location.search}`, { locale: e.target.value as AppLocale });
            }}
            className="mt-1 h-11 rounded-md border border-rule bg-paper px-2 sm:mt-0 sm:h-10"
          >
            {LOCALES.map((l) => (
              <option key={l} value={l}>
                {LOCALE_NAMES[l]}
              </option>
            ))}
          </select>
        </nav>
      </div>
    </header>
  );
}

"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { clsx } from "clsx";

/** Character search box: navigates to /search/{query}; the page normalizes it. */
export function SearchForm({ size = "sm", className }: { size?: "sm" | "lg"; className?: string }) {
  const t = useTranslations("search");
  const router = useRouter();
  const lg = size === "lg";
  return (
    <form
      role="search"
      className={clsx("flex gap-1.5", className)}
      onSubmit={(e) => {
        e.preventDefault();
        const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
        if (q) router.push(`/search/${encodeURIComponent(q)}`);
      }}
    >
      <input
        name="q"
        aria-label={t("label")}
        placeholder={t("placeholder")}
        autoComplete="off"
        className={clsx(
          "min-w-0 flex-1 rounded-md border border-rule bg-bg px-3 text-base",
          lg ? "h-[52px] text-xl" : "h-11",
        )}
      />
      <button
        className={clsx("rounded-md bg-red px-4 font-bold text-white", lg ? "h-[52px] px-[22px]" : "h-11")}
      >
        {t("submit")}
      </button>
    </form>
  );
}

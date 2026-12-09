"use client";

import type { ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";

export type ResultView = "type" | "date";

/** Both views are rendered on the server; this only picks one (?view=date). */
export function ViewSwitch({ byType, byDate }: { byType: ReactNode; byDate: ReactNode }) {
  const view: ResultView = useSearchParams().get("view") === "date" ? "date" : "type";
  const router = useRouter();
  const pathname = usePathname();
  const select = (v: ResultView) =>
    router.replace(v === "type" ? pathname : `${pathname}?view=date`, { scroll: false });
  return <ViewSwitchFrame view={view} onSelect={select} byType={byType} byDate={byDate} />;
}

/** Static fallback before search params are known: the default view. */
export function ViewSwitchFrame({
  view,
  onSelect,
  byType,
  byDate,
}: {
  view: ResultView;
  onSelect?: (v: ResultView) => void;
  byType: ReactNode;
  byDate: ReactNode;
}) {
  const t = useTranslations("char");
  return (
    <>
      <div className="mb-5 border-y border-rule py-3">
        <div role="group" aria-label={t("view")} className="inline-flex overflow-hidden rounded-md border border-ink">
          {(["type", "date"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              disabled={!onSelect}
              onClick={() => onSelect?.(v)}
              className="min-h-10 cursor-pointer px-3.5 aria-pressed:bg-ink aria-pressed:text-bg"
            >
              {v === "type" ? t("byType") : t("byDate")}
            </button>
          ))}
        </div>
      </div>
      {view === "type" ? byType : byDate}
    </>
  );
}

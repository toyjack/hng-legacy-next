"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { BookSummary } from "@/lib/hng/results";
import { BOOK_TYPES, type BookType } from "@/lib/hng/types";
import { TypeTag } from "./type-tag";

/** Selected types from ?type=CM,JM; none selected means all. */
function parseTypes(value: string | null): Set<BookType> {
  const wanted = new Set((value ?? "").split(","));
  return new Set(BOOK_TYPES.filter((t) => wanted.has(t)));
}

export function BooksTable({ books }: { books: BookSummary[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const selected = parseTypes(params.get("type"));
  const setSelected = (next: Set<BookType>) => {
    const value = BOOK_TYPES.filter((t) => next.has(t)).join(",");
    router.replace(value ? `${pathname}?type=${value}` : pathname, { scroll: false });
  };
  const toggle = (type: BookType) => {
    const next = new Set(selected);
    if (next.has(type)) next.delete(type);
    else next.add(type);
    setSelected(next);
  };
  return <BooksTableView books={books} selected={selected} onAll={() => setSelected(new Set())} onToggle={toggle} />;
}

export function BooksTableView({
  books,
  selected,
  onAll,
  onToggle,
}: {
  books: BookSummary[];
  selected: ReadonlySet<BookType>;
  onAll?: () => void;
  onToggle?: (type: BookType) => void;
}) {
  const t = useTranslations();
  const shown = selected.size ? books.filter((b) => selected.has(b.type)) : books;
  const label = (key: string) => t(`book.${key}`);
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-y border-rule py-3">
        <div role="group" aria-label={t("books.filter")} className="flex flex-wrap gap-2">
          <button type="button" className="chip min-h-9 px-2.5 text-sm" aria-pressed={selected.size === 0} onClick={onAll}>
            {t("books.all")}
          </button>
          {BOOK_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              className="chip min-h-9 px-2.5 text-sm"
              aria-pressed={selected.has(type)}
              onClick={() => onToggle?.(type)}
            >
              <TypeTag type={type} /> {t(`types.${type}`)}
            </button>
          ))}
        </div>
        <span className="text-[13px] text-mute">{t("books.count", { shown: shown.length, total: books.length })}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="stack w-full border-collapse bg-paper text-sm [&_td]:border-b [&_td]:border-rule [&_td]:px-2.5 [&_td]:py-2 [&_td]:align-top [&_th]:border-b [&_th]:border-rule [&_th]:px-2.5 [&_th]:py-2 [&_th]:text-left [&_th]:text-[13px] [&_th]:font-medium [&_th]:whitespace-nowrap [&_th]:text-mute">
          <thead>
            <tr>
              {["short", "name", "type", "category", "date", "standard", "holder"].map((k) => (
                <th key={k}>{label(k)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((b) => (
              <tr key={b.id} className="hover:bg-tint">
                <td data-label={label("short")}>
                  <Link href={`/books/${b.id}`}>{b.short_name}</Link>
                </td>
                <td data-label={label("name")} className="font-serif">
                  {b.name}
                  {!b.has_glyphs && <span className="text-[13px] text-mute">（{label("noGlyphs")}）</span>}
                </td>
                <td data-label={label("type")}>
                  <TypeTag type={b.type} />
                </td>
                <td data-label={label("category")}>{b.category}</td>
                <td data-label={label("date")} className="whitespace-nowrap">
                  {b.date}
                </td>
                <td data-label={label("standard")}>
                  {b.standard ? label("std") : label("nstd")}
                  {b.official ? ` · ${b.official === "public" ? label("public") : label("private")}` : ""}
                </td>
                <td data-label={label("holder")}>{b.holder}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

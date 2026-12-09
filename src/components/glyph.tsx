import { useTranslations } from "next-intl";
import { clsx } from "clsx";
import type { BookGlyphs, Glyph } from "@/lib/hng/results";
import { BookInfo } from "./book-info";
import { typeColor } from "./type-tag";

/** Which headword a glyph belongs to, when one query matched several (Q7). */
export type HeadwordMarks = ReadonlyMap<string, number>;

/** One glyph slip: image → CHISE character page, "N例" → HNG card. */
export function GlyphTile({ glyph, marks, fluid }: { glyph: Glyph; marks?: HeadwordMarks; fluid?: boolean }) {
  const t = useTranslations("char");
  const mark = marks?.get(glyph.entry);
  return (
    <div className={clsx("text-center", fluid ? "w-auto" : "w-[76px] sm:w-[84px]")}>
      <a
        href={glyph.chise_url}
        title={t("chiseTitle", { book: glyph.book_id, num: glyph.glyph_num })}
        className={clsx(
          "relative grid place-items-center rounded border border-rule bg-tile",
          fluid ? "aspect-square w-full" : "size-[76px] sm:size-[84px]",
        )}
      >
        {/* Plain <img>: tens of thousands of tiny PNGs served straight from R2. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={glyph.image_url}
          alt={t("imageAlt", { entry: glyph.entry, book: glyph.book_id, num: glyph.glyph_num })}
          loading="lazy"
          decoding="async"
          width={72}
          height={72}
          className="size-16 object-contain sm:size-[72px]"
        />
        {mark !== undefined && (
          <span
            className={clsx(
              "absolute right-0.5 top-0.5 rounded-sm px-1 py-[3px] font-serif text-xs leading-none font-semibold text-white",
              mark === 0 ? "bg-red" : "bg-[var(--type-JM)]",
            )}
          >
            {glyph.entry}
          </span>
        )}
      </a>
      <a href={glyph.card_url} className="text-xs">
        {t("occ", { count: glyph.occurrences })}
      </a>
    </div>
  );
}

/** A book's column in a result row: short name (with details), date, glyph slips. */
export function BookColumn({ item, marks }: { item: BookGlyphs; marks?: HeadwordMarks }) {
  return (
    <div
      className="flex-none snap-start rounded-md border border-t-[3px] border-rule bg-paper p-2"
      style={{ ...typeColor(item.book.type), borderTopColor: "var(--c)" }}
    >
      <BookInfo book={item.book} />
      <span className="mb-1.5 block text-xs text-mute">{item.book.date}</span>
      <div className="flex gap-1.5">
        {item.glyphs.map((g) => (
          <GlyphTile key={`${g.main_id}-${g.glyph_num}`} glyph={g} marks={marks} />
        ))}
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { Popover } from "radix-ui";
import { useTranslations } from "next-intl";
import type { BookSummary } from "@/lib/hng/results";

/**
 * A book's short name with its details (full title, category, date, standard,
 * holder) in a popover. Portalled, so scrolling rows never clip it; opens on
 * hover or focus with a mouse, on tap with touch.
 */
export function BookInfo({ book }: { book: BookSummary }) {
  const t = useTranslations("book");
  const [open, setOpen] = useState(false);
  const status = [
    book.standard ? t("std") : t("nstd"),
    book.official ? (book.official === "public" ? t("public") : t("private")) : null,
    book.holder || null,
  ].filter(Boolean);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        className="block max-w-[180px] cursor-help text-left text-[13px] font-bold leading-snug underline decoration-mute decoration-dotted underline-offset-[3px]"
        onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        {book.short_name}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="z-50 max-w-[280px] rounded-md bg-ink px-3 py-2.5 text-[13px] leading-normal text-bg shadow-lg"
        >
          <b className="font-serif">{t("quote", { name: book.name })}</b>
          <br />
          {book.category} · {book.date}
          <br />
          {status.join(" · ")}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

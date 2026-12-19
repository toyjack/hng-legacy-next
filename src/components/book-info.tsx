"use client";

import { useEffect, useRef, useState } from "react";
import { Popover } from "radix-ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { BookSummary } from "@/lib/hng/results";

/**
 * A book's short name with its details (full title, category, date, standard,
 * holder, and link to the source detail page) in a popover. Portalled, so
 * scrolling rows never clip it; opens on hover, keyboard activation or tap
 * with touch, and stays open while the pointer moves into the popover.
 */
export function BookInfo({ book }: { book: BookSummary }) {
  const t = useTranslations("book");
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const keyboard = useRef(false);
  const cancelClose = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };
  useEffect(() => cancelClose, []);
  const scheduleClose = () => {
    cancelClose();
    if (!keyboard.current) closeTimer.current = setTimeout(() => setOpen(false), 180);
  };
  const status = [
    book.standard ? t("std") : null,
    book.official ? (book.official === "public" ? t("public") : t("private")) : null,
    book.holder || null,
  ].filter(Boolean);

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        cancelClose();
        setOpen(next);
      }}
    >
      <Popover.Trigger
        className="block max-w-[180px] cursor-help text-left text-[13px] font-bold leading-snug underline decoration-mute decoration-dotted underline-offset-[3px]"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") {
            cancelClose();
            setOpen(true);
          }
        }}
        onPointerLeave={(e) => e.pointerType === "mouse" && scheduleClose()}
        onClick={(e) => {
          keyboard.current = e.detail === 0;
          if (keyboard.current && open) {
            // A mouse preview may already be open when Enter is pressed.
            e.preventDefault();
            cancelClose();
            link.current?.focus();
          }
        }}
      >
        {book.short_name}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            if (keyboard.current) link.current?.focus();
          }}
          onCloseAutoFocus={(e) => {
            if (!keyboard.current) e.preventDefault();
            keyboard.current = false;
          }}
          onPointerEnter={(e) => e.pointerType === "mouse" && cancelClose()}
          onPointerLeave={(e) => e.pointerType === "mouse" && scheduleClose()}
          className="z-50 max-w-[280px] rounded-md bg-ink px-3 py-2.5 text-[13px] leading-normal text-bg shadow-lg"
        >
          <b className="font-serif">{t("quote", { name: book.name })}</b>
          <br />
          {book.category} · {book.date}
          {status.length > 0 && (
            <>
              <br />
              {status.join(" · ")}
            </>
          )}
          <br />
          <Link
            ref={link}
            href={`/books/${book.id}`}
            className="mt-1 inline-block text-xs text-bg/90 underline underline-offset-2 hover:text-bg"
            onClick={() => setOpen(false)}
          >
            {t("detail")} ›
          </Link>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

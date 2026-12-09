import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getHngData } from "@/lib/hng/dataset";
import { listBooks } from "@/lib/hng/results";
import { BooksTable, BooksTableView } from "@/components/books-table";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("books");
  return { title: t("title") };
}

export default async function BooksPage() {
  const books = listBooks(await getHngData());
  const t = await getTranslations("books");
  return (
    <>
      <h1 className="mb-3 text-[32px]">{t("title")}</h1>
      {/* The list is static; the ?type= filter is applied in the browser. */}
      <Suspense fallback={<BooksTableView books={books} selected={new Set()} />}>
        <BooksTable books={books} />
      </Suspense>
    </>
  );
}

import type { Metadata } from "next";
import { Noto_Sans_JP, Noto_Serif_JP } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import { LOCALES } from "@/i18n/routing";
import { SITE_URL } from "@/lib/site";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { GoogleAnalytics, GoogleTagManagerNoScript } from "@/components/google-analytics";
import "../globals.css";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

// Japanese fonts are split by unicode-range; only the Latin slice is preloaded.
const serif = Noto_Serif_JP({ subsets: ["latin"], variable: "--font-noto-serif", display: "swap" });
const sans = Noto_Sans_JP({ subsets: ["latin"], variable: "--font-noto-sans", display: "swap" });

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("site");
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t("title"), template: `%s · ${t("app")}` },
    description: t("description"),
  };
}

const HTML_LANG = { ja: "ja", zh: "zh-Hans", en: "en" } as const;

export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = (await rootLocale()) as keyof typeof HTML_LANG;
  return (
    <html lang={HTML_LANG[locale] ?? "ja"} className={`${serif.variable} ${sans.variable}`}>
      {/* GA4 (G-…) or Tag Manager (GTM-…), in the server HTML so Google's tag check finds it. Off unless the ID is set at build time. */}
      <head>{GA_ID && <GoogleAnalytics gaId={GA_ID} />}</head>
      <body className="flex min-h-dvh flex-col">
        {GA_ID && <GoogleTagManagerNoScript gaId={GA_ID} />}
        <NextIntlClientProvider>
          <SiteHeader />
          <main className="flex-1 pb-14 pt-[18px] sm:pt-7">
            <div className="wrap">{children}</div>
          </main>
          <SiteFooter />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

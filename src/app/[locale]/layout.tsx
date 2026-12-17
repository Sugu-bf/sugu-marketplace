import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { LOCALE_META, LOCALES, isLocale } from "@/i18n/locales";
import { fontQuicksand } from "@/lib/fonts";
import { IS_STAGING, META_PIXEL_ID, PUBLISHER, SEO, SITE_NAME, SITE_URL } from "@/lib/constants";
import { fetchBranding } from "@/lib/branding.service";
import { DEFAULT_OG_IMAGE } from "@/lib/og-image";
import { BrandingProvider } from "@/components/BrandingProvider";
import BrandingHead from "@/components/BrandingHead";
import { ToastContainer } from "@/features/toast/ToastContainer";
import { QueryProvider } from "@/lib/query-provider";
import { CurrencyProvider } from "@/features/currency/CurrencyProvider";
import { WishlistProvider } from "@/features/wishlist/components/WishlistProvider";
import { TokenRefreshProvider } from "@/components/TokenRefreshProvider";
import { ConsentBanner } from "@/features/consent/components/ConsentBanner";
import { MetaPixelPageViews } from "@/features/consent/components/MetaPixelPageViews";
import { organizationJsonLd, safeJsonLd, webSiteJsonLd } from "@/lib/seo/structured-data";
import "../globals.css";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const lang = isLocale(locale) ? locale : "fr";
  const t = await getTranslations({ locale: lang, namespace: "seo" });
  const defaultTitle = t("defaultTitle", { siteName: SITE_NAME });
  const defaultDescription = t("defaultDescription");

  return {
    metadataBase: new URL(SITE_URL),
    applicationName: SITE_NAME,
    publisher: PUBLISHER.name,
    title: {
      default: defaultTitle,
      template: SEO.titleTemplate,
    },
    description: defaultDescription,
    icons: {
      icon: { url: "/favicon.png", sizes: "192x192", type: "image/png" },
      apple: { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    },
    openGraph: {
      type: "website",
      locale: LOCALE_META[lang].ogLocale,
      alternateLocale: LOCALES.filter((l) => l !== lang).map((l) => LOCALE_META[l].ogLocale),
      siteName: SITE_NAME,
      title: defaultTitle,
      description: defaultDescription,
      url: SITE_URL,
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary",
      creator: SEO.twitterHandle,
      images: [DEFAULT_OG_IMAGE.url],
    },
    robots: { index: !IS_STAGING, follow: !IS_STAGING },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F15412",
};

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  // Fetch branding data at the server level (ISR cached)
  const branding = await fetchBranding(locale);

  return (
    <html lang={locale} dir={LOCALE_META[locale].dir} suppressHydrationWarning>
      <body className={`${fontQuicksand.variable} font-sans antialiased`} suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLd({
              "@context": "https://schema.org",
              "@graph": [organizationJsonLd(locale), webSiteJsonLd()],
            }),
          }}
        />
        <NextIntlClientProvider>
        <CurrencyProvider>
        <BrandingProvider branding={branding}>
          <QueryProvider>
            <WishlistProvider>
              <TokenRefreshProvider>
                <BrandingHead />
                {children}
                <ToastContainer />
                {/* Measurement only exists with a pixel, and only after consent. */}
                {META_PIXEL_ID && (
                  <>
                    <MetaPixelPageViews />
                    <ConsentBanner />
                  </>
                )}
              </TokenRefreshProvider>
            </WishlistProvider>
          </QueryProvider>
        </BrandingProvider>
        </CurrencyProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

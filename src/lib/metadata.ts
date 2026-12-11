import type { Metadata } from "next";
import { IS_STAGING, SEO, SITE_NAME, SITE_URL } from "./constants";
import { DEFAULT_OG_IMAGE } from "./og-image";
import { DEFAULT_LOCALE, LOCALE_META, LOCALES, type Locale } from "@/i18n/locales";
import frSeo from "../../messages/fr/seo.json";
import enSeo from "../../messages/en/seo.json";

/** Description par défaut d'une page, dans sa langue (messages/<langue>/seo.json). */
const DEFAULT_DESCRIPTIONS: Record<Locale, string> = {
  fr: frSeo.defaultDescription,
  en: enSeo.defaultDescription,
};

/** Chemin public d'une page dans une langue (français sans préfixe). */
export function localizedPath(path: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/**
 * Les balises hreflang d'une page : une URL par langue + x-default.
 *
 * `locales` restreint aux langues où la page existe vraiment (contenu
 * traduit : l'original et cette traduction). x-default reste la langue par
 * défaut quand elle en fait partie, sinon la première de la liste.
 */
export function languageAlternates(
  path: string,
  locales: readonly Locale[] = LOCALES,
): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of locales) languages[locale] = `${SITE_URL}${localizedPath(path, locale)}`;
  const fallback = locales.includes(DEFAULT_LOCALE) ? DEFAULT_LOCALE : locales[0];
  if (fallback) languages["x-default"] = `${SITE_URL}${localizedPath(path, fallback)}`;
  return languages;
}

interface PageMetadataOptions {
  title: string | { absolute: string };
  description?: string;
  path?: string;
  image?: string;
  noIndex?: boolean;
  /**
   * Absolute canonical URL, for pages whose indexable version lives on another
   * Sugu domain (e.g. /vendeurs is canonicalised to pro.feredia.com).
   * Ignored when `noIndex` is set — the two directives contradict each other.
   */
  canonicalUrl?: string;
  /**
   * og:type override.
   * Note: Next.js OpenGraph API only accepts "website" | "article".
   * For "product" pages, pass type: "website" here and inject
   * `og:type = product` manually via metadata.other in the page.
   */
  type?: "website" | "article";
  /** Langue de la page (défaut : français). Donne l'URL, og:locale et hreflang. */
  locale?: Locale;
  /**
   * Langues annoncées en hreflang (défaut : toutes). Un contenu traduit ne
   * relie que les langues où il existe (voir contentIndexing).
   */
  alternateLocales?: readonly Locale[];
}

/**
 * Generate consistent `Metadata` for any page.
 *
 * @example
 * export async function generateMetadata({ params }) {
 *   const { locale } = await params;
 *   const t = await getTranslations({ locale, namespace: "cart" });
 *   return createMetadata({ title: t("meta.title"), path: "/cart", locale });
 * }
 */
export function createMetadata({
  title,
  description,
  path = "/",
  image,
  noIndex = false,
  canonicalUrl,
  type,
  locale = DEFAULT_LOCALE,
  alternateLocales = LOCALES,
}: PageMetadataOptions): Metadata {
  description ??= DEFAULT_DESCRIPTIONS[locale] ?? SEO.defaultDescription;
  const url = `${SITE_URL}${localizedPath(path, locale)}`;
  const pageTitle = typeof title === "string" ? title : title.absolute;
  const fullTitle = typeof title === "string" ? `${title} | ${SITE_NAME}` : title.absolute;
  const ogImage =
    image && image !== DEFAULT_OG_IMAGE.url
      ? { url: image, width: 1200, height: 630, alt: pageTitle }
      : DEFAULT_OG_IMAGE;

  return {
    title,
    description,
    metadataBase: new URL(SITE_URL),
    // A noindex page must NOT point its canonical at a different URL: Google
    // treats that as contradictory and can carry the noindex over to the
    // canonical target, deindexing the page we actually want ranked.
    // Une page canonisée ailleurs (autre domaine) n'annonce pas de variantes.
    alternates: noIndex
      ? undefined
      : canonicalUrl
        ? { canonical: canonicalUrl }
        : { canonical: url, languages: languageAlternates(path, alternateLocales) },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: SITE_NAME,
      locale: LOCALE_META[locale].ogLocale,
      type: (type ?? SEO.type) as "website" | "article",
      images: [ogImage],
    },
    twitter: {
      card: ogImage.width === ogImage.height ? "summary" : "summary_large_image",
      title: fullTitle,
      description,
      images: [ogImage.url],
      creator: SEO.twitterHandle,
    },
    // Always `follow`: /search and faceted category pages are noindex but they
    // are also the biggest internal link hubs into the product catalogue —
    // nofollow there would cut off product discovery.
    robots: { index: !IS_STAGING && !noIndex, follow: !IS_STAGING },
  };
}

import { DEFAULT_LOCALE, normalizeLocale } from "@/i18n/locales";

/**
 * Headers of a public content read (blog, CMS, FAQ, branding…) made with a
 * raw fetch() instead of the API client.
 *
 * The backend serves translated content in the language of the request
 * (X-Locale, else Accept-Language): a fetch without them reads the original.
 * Next keys its data cache on the request headers (url + headers, see
 * IncrementalCache.generateCacheKey), so each language gets its own cached
 * copy; and the route cache is already one entry per [locale] segment.
 */
export function contentLocaleHeaders(locale: string | null | undefined): Record<string, string> {
  const lang = normalizeLocale(locale) ?? DEFAULT_LOCALE;
  return {
    Accept: "application/json",
    "X-Locale": lang,
    "Accept-Language": lang,
  };
}

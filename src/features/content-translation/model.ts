import { z } from "zod";
import { LOCALE_META, LOCALES, normalizeLocale, type Locale } from "@/i18n/locales";

/**
 * Translation state of a piece of content (product, blog post, CMS page, FAQ…)
 * as the public API sends it (`content_translation`, backend
 * docs/CONTENT_TRANSLATIONS.md §4):
 *
 *   { locale, source_locale, translated, machine,
 *     original: { name, short_description, description_html } }
 *
 * `original` is present only when the content is shown translated; its keys
 * depend on the content (product: name / short_description / description_html;
 * blog, CMS: title / content…). Unknown keys are kept, unexpected values are
 * dropped: a drift of this optional block must never break a page.
 */
export const ContentTranslationSchema = z.object({
  locale: z.string(),
  source_locale: z.string(),
  translated: z.boolean(),
  machine: z.boolean().optional().default(false),
  original: z
    .record(z.string(), z.string().nullable().catch(null))
    .nullable()
    .optional()
    .catch(null),
});

export type ContentTranslation = z.infer<typeof ContentTranslationSchema>;

/** The state of a raw JSON value, or null when absent or malformed. */
export function parseContentTranslation(value: unknown): ContentTranslation | null {
  if (value == null) return null;
  const result = ContentTranslationSchema.safeParse(value);
  return result.success ? result.data : null;
}

/** A field of the original text, when the backend sent a non-empty one. */
export function originalField(state: ContentTranslation | null | undefined, key: string): string | null {
  const value = state?.original?.[key];
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

/** What the transparency UI needs: shown only for a machine translation. */
export interface MachineTranslation {
  /** Language of the original text (BCP 47 tag, as sent by the backend). */
  sourceLocale: string;
  /** Whether the original text came with the response ("Show original"). */
  canShowOriginal: boolean;
}

export function machineTranslation(state: ContentTranslation | null | undefined): MachineTranslation | null {
  if (!state?.translated || !state.machine) return null;
  const hasOriginal = Object.values(state.original ?? {}).some(
    (value) => typeof value === "string" && value.trim() !== "",
  );
  return { sourceLocale: state.source_locale, canShowOriginal: hasOriginal };
}

/**
 * Name of the original language, in that language ("Français", "English"):
 * deterministic on the server and in the browser (no Intl data involved).
 */
export function sourceLanguageName(sourceLocale: string): string {
  const known = normalizeLocale(sourceLocale);
  return known ? LOCALE_META[known].label : sourceLocale.toUpperCase();
}

/**
 * Indexing of a content page served in `locale`:
 * - served in a language it has no translation for (the original is shown
 *   under a foreign-language URL): noindex, follow — the backend keeps it out
 *   of that language's sitemap too;
 * - translated page: hreflang between the original and this translation;
 * - original page or no state (older backend): hreflang for every language,
 *   as before.
 */
export function contentIndexing(
  state: ContentTranslation | null | undefined,
  locale: Locale,
): { noIndex: boolean; alternateLocales: readonly Locale[] } {
  if (!state) return { noIndex: false, alternateLocales: LOCALES };
  const source = normalizeLocale(state.source_locale);
  if (source === locale) return { noIndex: false, alternateLocales: LOCALES };
  if (!state.translated) return { noIndex: true, alternateLocales: [] };
  return {
    noIndex: false,
    alternateLocales: LOCALES.filter((code) => code === source || code === locale),
  };
}

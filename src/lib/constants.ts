import { formatMoney, formatNumber } from "@/i18n/format";
import { DEFAULT_LOCALE, normalizeLocale, type Locale } from "@/i18n/locales";
import frCommon from "../../messages/fr/common.json";
import enCommon from "../../messages/en/common.json";

// ─── Site / Brand ────────────────────────────────────────────
export const SITE_NAME = "Feredia";
export const PUBLISHER = { name: "SCYENS SARL", url: "https://scyens.com/" } as const;
export const SITE_TAGLINE = "La plus grande plateforme de vente en ligne";
/** The site's public origin: NEXT_PUBLIC_APP_URL, the one variable for it. */
const configuredSiteUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "https://feredia.com").replace(/\/+$/, "");
const publicAliases: Record<string, string> = {
  "https://sugu.pro": "https://feredia.com",
  "https://www.sugu.pro": "https://feredia.com",
  "https://zk47m.sugu.pro": "https://zk47m.feredia.com",
};
export const SITE_URL = publicAliases[configuredSiteUrl] ?? configuredSiteUrl;
export const IS_STAGING = SITE_URL === "https://zk47m.feredia.com";
export const CDN_URL = "https://cdn.sugu.pro";

// ─── Analytics ───────────────────────────────────────────────
/** Facebook / Meta Pixel ID. Set NEXT_PUBLIC_META_PIXEL_ID in .env.local */
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";

// ─── Contact ─────────────────────────────────────────────────
// No phone: Sugu has no published number yet (the placeholder was removed).
// One public address, the support one.
export const CONTACT = {
  email: "support@sugu.pro",
  address: "3252 Bobo Dioula Avenue, Guimbi Ouattara koko, Burkina Faso",
} as const;

// ─── SEO Defaults ────────────────────────────────────────────
export const SEO = {
  defaultTitle: `${SITE_NAME} — Votre marketplace en ligne`,
  titleTemplate: `%s | ${SITE_NAME}`,
  defaultDescription:
    "Découvrez des milliers de produits au meilleur prix sur Feredia. Livraison rapide, paiement sécurisé, et un large choix de catégories.",
  locale: "fr_BF",
  type: "website",
  twitterHandle: "@sugu_pro",
} as const;

// ─── Pagination ──────────────────────────────────────────────
export const DEFAULT_PAGE_SIZE = 20;

// ─── Currency ────────────────────────────────────────────────
// Single source of truth for the site's currency.
// Change these values to switch the entire marketplace to another currency.
export const CURRENCY = {
  /** ISO 4217 code (e.g. "XOF", "EUR", "USD") */
  code: "XOF",
  /** Short symbol shown next to prices (e.g. "FCFA", "€", "$") */
  symbol: "FCFA",
  /** Intl locale used by Intl.NumberFormat (e.g. "fr-BF") */
  locale: "fr-BF",
  /** Human-readable label for settings / selects (e.g. "FCFA (XOF)") */
  label: "FCFA (XOF)",
} as const;

/**
 * FCFA only (metadata, shared text). On screen, use <Price> or useMoney()
 * from @/features/currency, which add the chosen display currency.
 *
 * Format a price with the site currency, in the language of the screen
 * (default: French). The currency is the amount's (FCFA), never the
 * language's: "12 500 F CFA" in French, "F CFA 12,500" in English.
 */
export function formatPrice(amount: number, locale: string = DEFAULT_LOCALE): string {
  return formatMoney(amount, { locale, currency: CURRENCY.code });
}

/** Price-range wording per language (messages/<lang>/common.json, "priceRange"). */
const PRICE_RANGE_TEXT: Record<Locale, { under: string; over: string; between: string }> = {
  fr: frCommon.priceRange,
  en: enCommon.priceRange,
};

/**
 * Build a human-readable price-range label using the site currency symbol.
 * Examples (French, the default):
 *   formatPriceRangeLabel(0, 1000)       → "Moins de 1 000 FCFA"
 *   formatPriceRangeLabel(1000, 2000)    → "1 000 – 2 000 FCFA"
 *   formatPriceRangeLabel(5000, Infinity) → "Plus de 5 000 FCFA"
 */
export function formatPriceRangeLabel(min: number, max: number, locale: string = DEFAULT_LOCALE): string {
  const lang = normalizeLocale(locale) ?? DEFAULT_LOCALE;
  const fmt = (n: number) => formatNumber(n, { locale: lang }, { maximumFractionDigits: 0 });
  const text = PRICE_RANGE_TEXT[lang];
  const fill = (template: string, values: Record<string, string>) =>
    template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");

  if (min === 0 || min <= 0) return fill(text.under, { amount: fmt(max), currency: CURRENCY.symbol });
  if (max >= 999_999 || max === Infinity) return fill(text.over, { amount: fmt(min), currency: CURRENCY.symbol });
  return fill(text.between, { min: fmt(min), max: fmt(max), currency: CURRENCY.symbol });
}

const PRICE_RANGE_BOUNDS = [
  [0, 1000],
  [1000, 2000],
  [2000, 3000],
  [3000, 5000],
  [5000, 999999],
] as const;

/** Default price-range buckets, labelled in the given language (default: French). */
export function priceRanges(locale: string = DEFAULT_LOCALE) {
  return PRICE_RANGE_BOUNDS.map(([min, max]) => ({ min, max, label: formatPriceRangeLabel(min, max, locale) }));
}

/**
 * Default price-range buckets used across filters (search, category, etc.).
 * Labels are in French; use priceRanges(locale) for another language.
 */
export const DEFAULT_PRICE_RANGES = [
  { min: 0, max: 1000, label: formatPriceRangeLabel(0, 1000) },
  { min: 1000, max: 2000, label: formatPriceRangeLabel(1000, 2000) },
  { min: 2000, max: 3000, label: formatPriceRangeLabel(2000, 3000) },
  { min: 3000, max: 5000, label: formatPriceRangeLabel(3000, 5000) },
  { min: 5000, max: 999999, label: formatPriceRangeLabel(5000, 999999) },
] as const;

// ─── Adresses ────────────────────────────────────────────────

/**
 * Libellés d'adresse — taxonomie UNIQUE pour le checkout et « Mes adresses ».
 *
 * Les deux écrans utilisaient auparavant des listes divergentes
 * ("Maison" vs "Domicile"), ce qui cassait le rendu des icônes selon l'écran
 * où l'adresse avait été créée.
 */
export const ADDRESS_LABELS = ["Domicile", "Bureau", "Famille", "Autre"] as const;

/**
 * The stored label (French, the API's value) → its key in common.addressLabels,
 * to show it in the screen's language: t(`addressLabels.${ADDRESS_LABEL_KEYS[label]}`).
 */
export const ADDRESS_LABEL_KEYS = {
  Domicile: "home",
  Bureau: "office",
  Famille: "family",
  Autre: "other",
} as const satisfies Record<(typeof ADDRESS_LABELS)[number], string>;

export const DEFAULT_ADDRESS_LABEL = ADDRESS_LABELS[0];

/**
 * Pays de livraison ouverts — UEMOA.
 *
 * Le champ pays était auparavant en saisie libre côté checkout tout en étant
 * forcé à "BF" à l'envoi : un acheteur pouvait saisir « Mali » et voir sa
 * commande enregistrée au Burkina. Liste fermée, codes ISO-3166-1 alpha-2.
 */
export const DELIVERY_COUNTRIES = [
  { code: "BF", name: "Burkina Faso" },
  { code: "BJ", name: "Bénin" },
  { code: "CI", name: "Côte d'Ivoire" },
  { code: "GW", name: "Guinée-Bissau" },
  { code: "ML", name: "Mali" },
  { code: "NE", name: "Niger" },
  { code: "SN", name: "Sénégal" },
  { code: "TG", name: "Togo" },
] as const;

export const DEFAULT_COUNTRY_CODE = "BF";

/** Country names per language (messages/<lang>/common.json, "countries"). */
const COUNTRY_NAMES: Record<Locale, Record<string, string>> = {
  fr: frCommon.countries,
  en: enCommon.countries,
};

/** Nom lisible d'un pays de livraison à partir de son code ISO, dans la langue donnée (défaut : français). */
export function countryName(code: string | null | undefined, locale: string = DEFAULT_LOCALE): string {
  const lang = normalizeLocale(locale) ?? DEFAULT_LOCALE;
  if (!code) return "";
  return COUNTRY_NAMES[lang][code] ?? DELIVERY_COUNTRIES.find((c) => c.code === code)?.name ?? code;
}

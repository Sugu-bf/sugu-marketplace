import { DEFAULT_CURRENCY, DEFAULT_TIME_ZONE, intlLocale } from "./locales";

/**
 * Formats de nombres, montants et dates — toujours dans la langue de
 * l'écran, jamais en « fr-FR » codé en dur.
 *
 * La devise est celle du MONTANT (les prix sont en FCFA) : elle ne dépend
 * pas de la langue. Un anglophone voit « F CFA 12,500 », un francophone
 * « 12 500 F CFA ».
 */

export interface FormatOptions {
  locale: string;
  currency?: string;
  timeZone?: string;
}

const numberFormatters = new Map<string, Intl.NumberFormat>();

function numberFormatter(locale: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  let formatter = numberFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(intlLocale(locale), options);
    numberFormatters.set(key, formatter);
  }
  return formatter;
}

export function formatNumber(value: number, { locale }: FormatOptions, options: Intl.NumberFormatOptions = {}): string {
  return numberFormatter(locale, options).format(Number.isFinite(value) ? value : 0);
}

/** Un montant : « 12 500 F CFA » en français, « F CFA 12,500 » en anglais. */
export function formatMoney(amount: number, { locale, currency = DEFAULT_CURRENCY }: FormatOptions): string {
  const value = Number.isFinite(amount) ? amount : 0;
  const zeroDecimals = currency === "XOF" || currency === "XAF";
  return numberFormatter(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: zeroDecimals ? 0 : 2,
  }).format(value);
}

// ─── Devise d'affichage (équivalent indicatif) ───────────────
// Le FCFA reste la monnaie de compte et de paiement : une autre devise ne
// sert qu'à afficher un équivalent approximatif. Voir docs/CURRENCIES.md (backend).


/**
 * Montant XOF converti dans une devise : `rate` = unités de la devise pour
 * 1 XOF, arrondi à `decimals` chiffres (arrondi commercial, demi vers le haut).
 */
export function convertFromXof(amountXof: number, rate: number, decimals = 2): number {
  if (!Number.isFinite(amountXof) || !Number.isFinite(rate) || rate <= 0) return 0;
  const digits = Math.max(0, Math.min(6, Math.trunc(decimals)));
  const factor = 10 ** digits;
  const raw = amountXof * rate * factor;
  // Corrige l'erreur binaire (1,005 × 100 = 100,49999…) avant d'arrondir.
  const rounded = Math.sign(raw) * Math.round(Math.abs(raw) + Number.EPSILON * Math.abs(raw) * 4);
  return rounded / factor;
}

export interface ConvertedMoneyOptions extends FormatOptions {
  currency: string;
  rate: number;
  decimals?: number;
}

/**
 * L'équivalent indicatif d'un montant XOF : « 15,20 $ » en français,
 * « $15.20 » en anglais. En XOF (taux 1), le montant FCFA sans préfixe.
 */
export function formatConvertedMoney(amountXof: number, { locale, currency, rate, decimals = 2 }: ConvertedMoneyOptions): string {
  if (currency === DEFAULT_CURRENCY) return formatMoney(amountXof, { locale });
  const digits = Math.max(0, Math.min(6, Math.trunc(decimals)));
  const value = convertFromXof(amountXof, rate, digits);
  let text: string;
  try {
    text = numberFormatter(locale, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  } catch {
    // Code inconnu d'Intl : le nombre suivi du code.
    text = `${formatNumber(value, { locale }, { minimumFractionDigits: digits, maximumFractionDigits: digits })} ${currency}`;
  }
  // Sans « ≈ » (décision du 2026-12-10) : les CGU (6.1) disent que le
  // montant converti est approximatif et que le prix réel est en FCFA.
  return text;
}

export function formatDate(
  value: Date | string | number | null | undefined,
  { locale, timeZone = DEFAULT_TIME_ZONE }: FormatOptions,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" },
): string {
  if (value === null || value === undefined || value === "") return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(intlLocale(locale), { timeZone, ...options }).format(date);
}

export function formatDateTime(value: Date | string | number | null | undefined, opts: FormatOptions): string {
  return formatDate(value, opts, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function formatRelative(value: Date | string | number, { locale }: FormatOptions, now: number = Date.now()): string {
  const date = value instanceof Date ? value : new Date(value);
  const seconds = Math.round((date.getTime() - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: "auto" });
  const abs = Math.abs(seconds);
  if (abs < 60) return rtf.format(seconds, "second");
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(seconds / 86400), "day");
  if (abs < 86400 * 365) return rtf.format(Math.round(seconds / (86400 * 30)), "month");
  return rtf.format(Math.round(seconds / (86400 * 365)), "year");
}

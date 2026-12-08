"use client";

import { z } from "zod";
import { api } from "@/lib/api/client";
import { buildApiUrl } from "@/lib/api/endpoints";
import {
  CURRENCY_COOKIE,
  CURRENCY_COOKIE_MAX_AGE,
  DEFAULT_CURRENCY,
  normalizeCurrency,
} from "@/i18n/locales";

/**
 * Devise d'affichage — état du navigateur.
 *
 * Le FCFA (XOF) reste la monnaie de compte et de paiement ; la devise choisie
 * ne sert qu'à afficher un équivalent indicatif. Deux informations :
 *  - le choix du visiteur (cookie `sugu_currency`, écrit par le client) ;
 *  - les devises proposées et leurs taux (GET /api/v1/currencies, mis en
 *    cache en mémoire et en sessionStorage pendant 1 h).
 *
 * Les pages sont statiques/ISR : le serveur affiche toujours le FCFA
 * (`SERVER_STATE`), la conversion n'apparaît qu'après l'hydratation
 * (useSyncExternalStore avec un instantané serveur en XOF).
 */

export const CurrencyInfoSchema = z.object({
  code: z.string(),
  name: z.string().optional().default(""),
  symbol: z.string().optional().default(""),
  decimals: z.number().int().min(0).max(6).optional().default(2),
  rate: z.number().positive(),
  fixed: z.boolean().optional().default(false),
  updated_at: z.string().nullable().optional().default(null),
});

export type CurrencyInfo = z.infer<typeof CurrencyInfoSchema>;

const CurrenciesResponseSchema = z.object({
  data: z.object({
    base: z.string().optional(),
    default: z.string().optional(),
    currencies: z.array(z.unknown()),
  }),
});

export const XOF_INFO: CurrencyInfo = {
  code: DEFAULT_CURRENCY,
  name: "Franc CFA (UEMOA)",
  symbol: "F CFA",
  decimals: 0,
  rate: 1,
  fixed: true,
  updated_at: null,
};

export interface CurrencyState {
  /** Le choix du visiteur (peut ne pas être proposé : repli sur XOF). */
  chosen: string;
  /** Les devises proposées, dans l'ordre de l'API ; null tant qu'inconnues. */
  currencies: CurrencyInfo[] | null;
}

/** Ce que rend le serveur, et le premier rendu du client (hydratation). */
export const SERVER_STATE: CurrencyState = Object.freeze({ chosen: DEFAULT_CURRENCY, currencies: null });

export const CURRENCIES_CACHE_KEY = "sugu.currencies";
export const CURRENCIES_TTL_MS = 60 * 60 * 1000;

interface CachedCurrencies {
  locale: string;
  fetchedAt: number;
  currencies: CurrencyInfo[];
}

let state: CurrencyState | null = null;
let memoryCache: CachedCurrencies | null = null;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

// ─── Cookie ──────────────────────────────────────────────────

export function readCurrencyCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.split(/;\s*/).find((part) => part.startsWith(`${CURRENCY_COOKIE}=`));
  return match ? normalizeCurrency(decodeURIComponent(match.slice(CURRENCY_COOKIE.length + 1))) : null;
}

export function writeCurrencyCookie(currency: string): void {
  if (typeof document === "undefined") return;
  const code = normalizeCurrency(currency);
  if (!code) return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CURRENCY_COOKIE}=${code}; Path=/; Max-Age=${CURRENCY_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
}

// ─── Cache des taux ──────────────────────────────────────────

/** Les devises valides d'une réponse (une entrée mal formée est ignorée). */
export function parseCurrencies(raw: unknown[]): CurrencyInfo[] {
  const out: CurrencyInfo[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const parsed = CurrencyInfoSchema.safeParse(item);
    if (!parsed.success) continue;
    const code = normalizeCurrency(parsed.data.code);
    if (!code || seen.has(code)) continue;
    seen.add(code);
    out.push({ ...parsed.data, code });
  }
  return out;
}

function isFresh(cache: CachedCurrencies | null, now = Date.now()): cache is CachedCurrencies {
  return !!cache && now - cache.fetchedAt < CURRENCIES_TTL_MS && cache.currencies.length > 0;
}

function readSessionCache(): CachedCurrencies | null {
  try {
    const raw = window.sessionStorage.getItem(CURRENCIES_CACHE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<CachedCurrencies>;
    if (typeof value.fetchedAt !== "number" || !Array.isArray(value.currencies)) return null;
    return {
      locale: typeof value.locale === "string" ? value.locale : "",
      fetchedAt: value.fetchedAt,
      currencies: parseCurrencies(value.currencies),
    };
  } catch {
    return null;
  }
}

function writeSessionCache(cache: CachedCurrencies): void {
  try {
    window.sessionStorage.setItem(CURRENCIES_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Stockage indisponible (navigation privée) : le cache mémoire suffit.
  }
}

function cachedCurrencies(): CachedCurrencies | null {
  if (isFresh(memoryCache)) return memoryCache;
  if (typeof window === "undefined") return null;
  const stored = readSessionCache();
  if (isFresh(stored)) {
    memoryCache = stored;
    return stored;
  }
  return null;
}

// ─── Store (useSyncExternalStore) ────────────────────────────

function emit(): void {
  for (const listener of listeners) listener();
}

function setState(next: CurrencyState): void {
  state = next;
  emit();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot(): CurrencyState {
  if (typeof window === "undefined") return SERVER_STATE;
  if (!state) {
    state = {
      chosen: readCurrencyCookie() ?? DEFAULT_CURRENCY,
      currencies: cachedCurrencies()?.currencies ?? null,
    };
  }
  return state;
}

export function getServerSnapshot(): CurrencyState {
  return SERVER_STATE;
}

/** Le choix du visiteur change (sélecteur, compte après connexion). */
export function setChosenCurrency(currency: string): void {
  const code = normalizeCurrency(currency) ?? DEFAULT_CURRENCY;
  const current = getSnapshot();
  if (current.chosen === code) return;
  setState({ ...current, chosen: code });
}

/**
 * Charge les devises proposées (une fois ; 1 h de cache). En cas d'échec,
 * la liste reste inconnue et tout s'affiche en FCFA.
 */
export function loadCurrencies(locale: string): Promise<void> {
  const cache = cachedCurrencies();
  if (cache && cache.locale === locale) {
    if (getSnapshot().currencies !== cache.currencies) setState({ ...getSnapshot(), currencies: cache.currencies });
    return Promise.resolve();
  }
  if (inflight) return inflight;

  inflight = (async () => {
    try {
      const { data } = await api.get(buildApiUrl("/api/v1/currencies"), {
        schema: CurrenciesResponseSchema,
        headers: { "X-Locale": locale },
      });
      const currencies = parseCurrencies(data.data.currencies);
      if (currencies.length === 0) return;
      const next: CachedCurrencies = { locale, fetchedAt: Date.now(), currencies };
      memoryCache = next;
      writeSessionCache(next);
      setState({ ...getSnapshot(), currencies });
    } catch {
      // API indisponible : on garde ce qu'on a (au pire, le FCFA seul).
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

/**
 * Ce qu'affiche l'écran : la devise choisie si elle est proposée (taux
 * connu), sinon le FCFA — jamais un montant faux.
 */
export function resolveActiveCurrency(snapshot: CurrencyState): CurrencyInfo {
  const offered = snapshot.currencies;
  if (!offered) return XOF_INFO;
  return offered.find((c) => c.code === snapshot.chosen) ?? offered.find((c) => c.code === DEFAULT_CURRENCY) ?? XOF_INFO;
}

/** Tests : remet le module dans son état initial. */
export function resetCurrencyStoreForTests(): void {
  state = null;
  memoryCache = null;
  inflight = null;
  listeners.clear();
}

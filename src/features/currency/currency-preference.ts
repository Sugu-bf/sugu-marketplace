"use client";

import type { AuthUser } from "@/lib/api/auth";
import { DEFAULT_CURRENCY, normalizeCurrency } from "@/i18n/locales";
import { savePreferencesToAccount } from "@/features/i18n/locale-preference";
import { readCurrencyCookie, setChosenCurrency, writeCurrencyCookie } from "./currency-store";

/**
 * Le choix de devise suit la même règle que la langue
 * (voir @/features/i18n/locale-preference) :
 *  - cookie `sugu_currency` (navigateur, sans compte) ;
 *  - compte (users.currency), retrouvé à la reconnexion et sur un autre appareil.
 * Le dernier choix explicite gagne : un choix fait déconnecté est « en
 * attente » et enregistré sur le compte à la connexion suivante ; sinon la
 * devise du compte s'applique. La devise ne change jamais avec la langue.
 */

const PENDING_KEY = "sugu.currency.pending";

function readPending(): string | null {
  try {
    return normalizeCurrency(window.localStorage.getItem(PENDING_KEY));
  } catch {
    return null;
  }
}

function writePending(currency: string | null): void {
  try {
    if (currency) window.localStorage.setItem(PENDING_KEY, currency);
    else window.localStorage.removeItem(PENDING_KEY);
  } catch {
    // Stockage indisponible (navigation privée) : le cookie suffit.
  }
}

/** Enregistre la devise sur le compte ; false si personne n'est connecté. */
export function saveCurrencyToAccount(currency: string): Promise<boolean> {
  return savePreferencesToAccount({ currency });
}

/** Le visiteur choisit une devise (sélecteur de l'en-tête, page compte). */
export async function chooseCurrency(currency: string, { signedIn }: { signedIn: boolean }): Promise<void> {
  const code = normalizeCurrency(currency);
  if (!code) return;
  writeCurrencyCookie(code);
  setChosenCurrency(code);
  if (!signedIn) {
    writePending(code);
    return;
  }
  const saved = await saveCurrencyToAccount(code);
  writePending(saved ? null : code);
}

type CurrencyPreferences = NonNullable<AuthUser["preferences_locale"]> & { currency_chosen?: boolean };

/**
 * Après lecture du compte (en-tête) : applique la bonne devise et renvoie
 * celle qui s'affiche désormais (ou null si rien ne change).
 */
export async function reconcileCurrency(user: AuthUser): Promise<string | null> {
  const current = readCurrencyCookie() ?? DEFAULT_CURRENCY;

  const pending = readPending();
  if (pending) {
    // Choix fait avant la connexion : il devient celui du compte.
    if (await saveCurrencyToAccount(pending)) writePending(null);
    if (pending === current) return null;
    writeCurrencyCookie(pending);
    setChosenCurrency(pending);
    return pending;
  }

  const prefs = user.preferences_locale as CurrencyPreferences | undefined;
  const accountCurrency = normalizeCurrency(prefs?.currency);
  if (!accountCurrency) return null;

  if (prefs?.currency_chosen === false) {
    // Compte sans devise choisie : on retient celle du navigateur, s'il en a une.
    if (readCurrencyCookie()) await saveCurrencyToAccount(current);
    return null;
  }

  if (accountCurrency !== current) {
    writeCurrencyCookie(accountCurrency);
    setChosenCurrency(accountCurrency);
    return accountCurrency;
  }
  return null;
}

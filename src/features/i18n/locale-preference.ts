"use client";

import { api } from "@/lib/api/client";
import { buildApiUrl } from "@/lib/api/endpoints";
import type { AuthUser } from "@/lib/api/auth";
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, normalizeLocale, type Locale } from "@/i18n/locales";

/**
 * Le choix de langue vit à deux endroits :
 *  - le cookie NEXT_LOCALE (navigateur, dès la première visite, sans compte) ;
 *  - le compte (users.locale), pour le retrouver après une reconnexion, sur
 *    un autre appareil, et pour la langue des e-mails, SMS et PDF.
 *
 * Règle : le dernier choix explicite gagne. Un choix fait déconnecté est
 * mémorisé comme « en attente » et enregistré sur le compte à la connexion
 * suivante ; sinon, c'est la langue du compte qui s'applique.
 */

const PENDING_KEY = "sugu.locale.pending";

export function writeLocaleCookie(locale: Locale): void {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
}

function readPending(): Locale | null {
  try {
    return normalizeLocale(window.localStorage.getItem(PENDING_KEY));
  } catch {
    return null;
  }
}

function writePending(locale: Locale | null): void {
  try {
    if (locale) window.localStorage.setItem(PENDING_KEY, locale);
    else window.localStorage.removeItem(PENDING_KEY);
  } catch {
    // Stockage indisponible (navigation privée) : le cookie suffit.
  }
}

/**
 * Enregistre des préférences (langue, devise) sur le compte ; false si
 * personne n'est connecté ou si l'enregistrement a échoué.
 */
export async function savePreferencesToAccount(body: { locale?: Locale; currency?: string }): Promise<boolean> {
  try {
    await api.patch(buildApiUrl("/api/v1/web-auth/preferences"), { body });
    return true;
  } catch {
    return false;
  }
}

/** Enregistre la langue sur le compte ; false si personne n'est connecté. */
export async function saveLocaleToAccount(locale: Locale): Promise<boolean> {
  return savePreferencesToAccount({ locale });
}

/** Le visiteur choisit une langue dans le sélecteur. */
export async function chooseLocale(locale: Locale, { signedIn }: { signedIn: boolean }): Promise<void> {
  writeLocaleCookie(locale);
  if (!signedIn) {
    writePending(locale);
    return;
  }
  const saved = await saveLocaleToAccount(locale);
  writePending(saved ? null : locale);
}

/**
 * Après lecture du compte (header) : la langue à afficher, ou null si la
 * langue actuelle est déjà la bonne.
 */
export async function reconcileLocale(user: AuthUser, current: Locale): Promise<Locale | null> {
  const pending = readPending();
  if (pending) {
    // Choix fait avant la connexion : il devient celui du compte.
    if (await saveLocaleToAccount(pending)) writePending(null);
    return pending === current ? null : pending;
  }

  const prefs = user.preferences_locale;
  const accountLocale = normalizeLocale(prefs?.locale ?? user.locale);
  if (!accountLocale) return null;

  if (prefs && !prefs.locale_chosen) {
    // Compte sans langue choisie : on retient celle de l'écran.
    await saveLocaleToAccount(current);
    return null;
  }

  if (accountLocale !== current) {
    writeLocaleCookie(accountLocale);
    return accountLocale;
  }
  return null;
}

import { getRequestConfig } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import { loadMessages } from "./messages";
import { DEFAULT_LOCALE, DEFAULT_TIME_ZONE, normalizeLocale } from "./locales";

/**
 * La langue vient du segment racine [locale] (next/root-params) : les pages
 * restent statiques / ISR, une version en cache par langue.
 */
export default getRequestConfig(async (params) => {
  // Ne PAS déstructurer `requestLocale` : son getter lit headers() et
  // rendrait toutes les pages dynamiques (perte de l'ISR).
  let candidate: string | undefined;
  try {
    candidate = await rootLocale();
  } catch {
    // Hors d'une page (route handler, metadata route) : pas de root param.
    candidate = await params.requestLocale;
  }
  const locale = normalizeLocale(candidate) ?? DEFAULT_LOCALE;

  return {
    locale,
    messages: await loadMessages(locale),
    timeZone: DEFAULT_TIME_ZONE,
    // Une clé manquante ne doit jamais casser une page en production.
    onError(error) {
      if (process.env.NODE_ENV !== "production") console.error(error);
    },
    getMessageFallback({ namespace, key }) {
      return [namespace, key].filter(Boolean).join(".");
    },
  };
});

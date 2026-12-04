import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, LOCALES } from "./locales";

/**
 * Le français reste à la racine (/product/x) ; les autres langues sont
 * préfixées (/en/product/x). Les URL françaises existantes ne bougent pas.
 *
 * Pas de détection par Accept-Language : un téléphone réglé en anglais ne
 * bascule pas un visiteur francophone. Seul un choix explicite (cookie posé
 * par le sélecteur, ou la préférence du compte) redirige vers /en — voir
 * src/proxy.ts.
 */
export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "as-needed",
  localeDetection: false,
  // Le cookie NEXT_LOCALE est posé par le sélecteur lui-même (voir
  // src/features/i18n/locale-preference.ts), jamais par le proxy : une page
  // en cache CDN ne doit pas porter de Set-Cookie, et ouvrir un lien /en
  // partagé n'est pas un choix de langue.
  localeCookie: false,
  // Les balises hreflang sont produites par createMetadata (head) et le sitemap.
  alternateLinks: false,
});

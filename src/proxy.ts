import { NextRequest, NextResponse } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";
import { DEFAULT_LOCALE, LOCALE_COOKIE, LOCALES, normalizeLocale, type Locale } from "@/i18n/locales";
import { COMING_SOON_ROUTE, isAllowedDuringComingSoon, isComingSoon } from "@/lib/coming-soon";
import { isKnownAppRoute } from "@/lib/routing/known-app-routes";
import { redirectTarget, resolveSeoRedirect } from "@/lib/routing/seo-redirects";
import { clientIpHeaders } from "@/lib/server/client-ip";

/**
 * Next.js proxy — the coming-soon wall and SEO redirect resolution.
 *
 * Legacy or renamed URLs (`/ancienne-categorie` → `/category/new-slug`) are
 * redirected according to the backend's rules. Paths served by the App Router
 * never reach the backend (see @/lib/routing/known-app-routes); the answer for
 * any other path is kept in a bounded cache (see @/lib/routing/seo-redirects).
 *
 * Langue : le français est servi sans préfixe, les autres langues sous
 * /<langue>/… (next-intl réécrit vers le segment [locale]). Toutes les
 * règles ci-dessous travaillent sur le chemin SANS préfixe ; une redirection
 * garde la langue de la page demandée.
 */

const intlMiddleware = createIntlMiddleware(routing);

/** "/en/product/x" → { locale: "en", path: "/product/x" } ; "/fr/x" → fr. */
export function splitLocalePath(pathname: string): { locale: Locale | null; path: string } {
  const match = /^\/([a-zA-Z]{2})(?=\/|$)(.*)$/.exec(pathname);
  if (match) {
    const locale = normalizeLocale(match[1]);
    if (locale && match[1] === locale) return { locale, path: match[2] || "/" };
  }
  return { locale: null, path: pathname };
}

/** Le chemin public d'une page dans une langue (français sans préfixe). */
export function localizePath(path: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

const API_BASE =
  (process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://api.mysugu.com").replace(/\/+$/, "");

const legacyWebHosts = new Set(["sugu.pro", "www.sugu.pro", "www.feredia.com"]);
// Existing carts, checkout sessions and issued payment returns can still
// need the buyer's cookies on the host where the order started.
const keepOnOriginalHost = /^\/(?:api|_next|\.well-known|cart|checkout|payments)(?:\/|$)/;

const SKIP_PREFIXES = [
  "/_next",
  "/api",
  "/icon",
  "/apple-icon",
  "/favicon.ico",
  "/robots.txt",
  "/sitemap",
  "/manifest",
  "/.well-known",
  "/__nextjs",
];

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = (request.headers.get("host") ?? request.nextUrl.host).split(":")[0].toLowerCase();
  if (
    legacyWebHosts.has(host) &&
    (request.method === "GET" || request.method === "HEAD") &&
    !keepOnOriginalHost.test(pathname)
  ) {
    const target = new URL(request.url);
    target.protocol = "https:";
    target.hostname = "feredia.com";
    target.port = "";
    return NextResponse.redirect(target, 301);
  }

  // 1. Infrastructure paths and static files (.svg, .png, .webp, .ico…)
  if (SKIP_PREFIXES.some((p) => pathname.startsWith(p)) || /\.[a-zA-Z0-9]+$/.test(pathname)) {
    return NextResponse.next();
  }

  const { locale: urlLocale, path } = splitLocalePath(pathname);
  const locale = urlLocale ?? DEFAULT_LOCALE;

  // 2. Choix de langue mémorisé : une page française demandée par un visiteur
  // qui a choisi une autre langue s'ouvre dans sa langue. Les robots n'ont pas
  // de cookie : ils indexent chaque langue à son URL.
  if (!urlLocale && (request.method === "GET" || request.method === "HEAD")) {
    const chosen = normalizeLocale(request.cookies.get(LOCALE_COOKIE)?.value);
    if (chosen && chosen !== DEFAULT_LOCALE && LOCALES.includes(chosen)) {
      const target = request.nextUrl.clone();
      target.pathname = localizePath(pathname, chosen);
      return NextResponse.redirect(target, 307);
    }
  }

  // 3. The landing page is only ever served in place of "/".
  if (path === COMING_SOON_ROUTE || path.startsWith(`${COMING_SOON_ROUTE}/`)) {
    return NextResponse.redirect(new URL(localizePath("/", locale), request.url), 307);
  }

  // 4. Coming-soon wall. The wall keeps the catalogue closed but lets the
  // editorial and ecosystem pages through — they are the ones robots.txt and
  // the sitemap advertise, and the ones the pre-launch footer links to.
  if (isComingSoon()) {
    if (path === "/") {
      return NextResponse.rewrite(new URL(`/${locale}${COMING_SOON_ROUTE}`, request.url));
    }
    if (!isAllowedDuringComingSoon(path)) {
      return NextResponse.redirect(new URL(localizePath("/", locale), request.url), 307);
    }
  }

  // 5. App routes are destinations, never redirect sources.
  if (isKnownAppRoute(path)) {
    return intlMiddleware(request);
  }

  // 6. Unknown path: ask the backend once, then serve from the cache.
  const redirect = await resolveSeoRedirect(path, {
    apiBaseUrl: API_BASE,
    headers: await clientIpHeaders(request.headers),
  });
  if (redirect) {
    const target = redirectTarget(redirect, request.url);
    // Une destination interne garde la langue de la page demandée.
    if (target.origin === request.nextUrl.origin && !splitLocalePath(target.pathname).locale) {
      target.pathname = localizePath(target.pathname, locale);
    }
    return NextResponse.redirect(target, redirect.statusCode);
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon\\.ico|icon\\.|apple-icon\\.).*)",
  ],
};

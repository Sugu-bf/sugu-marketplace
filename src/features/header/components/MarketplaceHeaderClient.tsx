"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import {
  Search,
  User,
  Menu,
  X,
  Package,
  MapPin,
  Ticket,
  Truck,
  ChevronDown,
  LayoutGrid,
  LogOut,
  MessageSquare,
} from "@/components/icons";
import { Container } from "@/components/ui";
import styles from "./header.module.css";
import RegionalPreferences from "./RegionalPreferences";
import type { HeaderCategory } from "../api/header.schemas";
import SearchBar from "./SearchBar";
import HeaderLogo from "./HeaderLogo";
import CategoriesMegaMenu from "./CategoriesMegaMenu";
import WishlistDropdown from "./WishlistDropdown";
import CartDropdown from "./CartDropdown";
import { getAuthUser, logout, type AuthUser } from "@/lib/api/auth";
import { useLocale, useTranslations } from "next-intl";
import { reconcileLocale } from "@/features/i18n/locale-preference";
import { reconcileCurrency } from "@/features/currency/currency-preference";
import type { Locale } from "@/i18n/locales";
import { resetClientSession } from "@/lib/session/reset-client-session";
import { useModalDialog } from "@/lib/a11y/use-modal-dialog";
import { hasAuthSession } from "@/features/auth/services/auth-service";
import { GroupBuyNavLink } from "@/features/group-buy/components/GroupBuyNavLink";

// ─── Nav Links ───────────────────────────────────────────────

/** Labels are keys of nav.header.links (translated at render). */
const NAV_LINKS = [
  { label: "products", href: "/search" },
  { label: "suppliers", href: "/fournisseurs" },
  { label: "groupBuy" },
  { label: "news", href: "/blog" },
] as const;

const ACCOUNT_LINKS = [
  { label: "account", href: "/account", Icon: User },
  { label: "orders", href: "/account/orders", Icon: Package },
  { label: "messages", href: "/messages", Icon: MessageSquare },
  { label: "addresses", href: "/account/addresses", Icon: MapPin },
  { label: "coupons", href: "/account/coupons", Icon: Ticket },
  { label: "trackOrder", href: "/account/orders", Icon: Truck },
] as const;

// ─── Props ───────────────────────────────────────────────────

interface MarketplaceHeaderClientProps {
  /** Category tree for mega menu (from server) */
  categories: HeaderCategory[];
  /** Popular search terms derived from categories (from server) */
  popularSearches: string[];
}

/**
 * MarketplaceHeaderClient — interactive shell for the global header.
 *
 * Receives pre-fetched public data (categories, popular searches) from the
 * server component wrapper. Owns all interactive state:
 * - Mobile menu toggle
 * - Mobile search overlay
 * - User account dropdown
 * - Compact navigation on scroll
 *
 * Delegates:
 * - Search bar / dropdown → <SearchBar>
 * - Categories mega menu → <CategoriesMegaMenu>
 * - Wishlist dropdown → <WishlistDropdown>
 * - Cart dropdown → <CartDropdown>
 */
export default function MarketplaceHeaderClient({
  categories,
  popularSearches,
}: MarketplaceHeaderClientProps) {
  const t = useTranslations("nav.header");
  const tSearch = useTranslations("nav.search");
  const tCategories = useTranslations("nav.categories");

  const [compact, setCompact] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const mobileMenuButton = useRef<HTMLButtonElement>(null);
  const secondary = useRef<HTMLDivElement>(null);
  const userTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentLocale = useLocale() as Locale;
  const localizedRouter = useRouter();
  const localizedPathname = usePathname();
  // checkAuth est stable (écouteur focus) : la langue et le chemin courants
  // lui parviennent par une ref mise à jour après chaque rendu.
  const localeRef = useRef({ locale: currentLocale, pathname: localizedPathname, router: localizedRouter });
  useEffect(() => {
    localeRef.current = { locale: currentLocale, pathname: localizedPathname, router: localizedRouter };
  }, [currentLocale, localizedPathname, localizedRouter]);

  // ── Auth state detection ──
  const checkAuth = useCallback(async () => {
    // Quick check: the real auth token is HttpOnly; this only reads a
    // non-sensitive expiry hint to avoid calling /me for obvious guests.
    if (!hasAuthSession()) {
      setAuthUser(null);
      return;
    }

    try {
      const user = await getAuthUser();
      setAuthUser(user);
      // Reconnexion : la langue du compte s'applique (ou celle choisie
      // juste avant de se connecter est enregistrée sur le compte).
      if (user) {
        // La devise suit la même règle, indépendamment de la langue.
        await reconcileCurrency(user);
        const { locale, pathname, router } = localeRef.current;
        const target = await reconcileLocale(user, locale);
        if (target) {
          router.replace(`${pathname}${window.location.search}`, { locale: target });
        }
      }
    } catch {
      setAuthUser(null);
    }
  }, []);

  // Check auth on mount and on window focus (tab switch back)
  useEffect(() => {
    checkAuth();

    const onFocus = () => checkAuth();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [checkAuth]);

  // ── Logout handler ──
  const handleLogout = useCallback(async () => {
    setUserOpen(false);
    try {
      await logout();
    } catch {
      // Best-effort logout; the browser's session state is still cleared below.
    }
    setAuthUser(null);
    await resetClientSession("/");
  }, []);

  // Keep a stable scroll range and reveal navigation on an intentional upward scroll.
  useEffect(() => {
    let anchor = 0;
    function onScroll() {
      const y = Math.max(0, window.scrollY);
      if (y < 24 || anchor - y > 22) {
        setCompact(false);
        anchor = y;
      } else if (y > 80 && y - anchor > 16 && !secondary.current?.contains(document.activeElement)) {
        setCompact(true);
        anchor = y;
      }
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const closeMobileSearch = useCallback(() => setMobileSearchOpen(false), []);
  const mobileSearchRef = useModalDialog<HTMLDivElement>(
    mobileSearchOpen, closeMobileSearch, mobileSearchInputRef,
  );
  useEffect(() => {
    if (!mobileSearchOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [mobileSearchOpen]);

  useEffect(() => {
    const media = window.matchMedia?.("(min-width: 768px)");
    const closeOverlays = () => {
      setMobileMenuOpen(false);
      setMobileSearchOpen(false);
      setUserOpen(false);
    };
    media?.addEventListener("change", closeOverlays);
    return () => {
      media?.removeEventListener("change", closeOverlays);
      if (userTimeout.current) clearTimeout(userTimeout.current);
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function onOutside(event: PointerEvent) {
      if (!(event.target as Element).closest("#mobile-menu, #mobile-menu-trigger")) setMobileMenuOpen(false);
    }
    document.addEventListener("pointerdown", onOutside);
    return () => document.removeEventListener("pointerdown", onOutside);
  }, [mobileMenuOpen]);

  function openSearch() {
    setMobileMenuOpen(false);
    setMobileSearchOpen(true);
  }

  function navLinks(mobile: boolean) {
    const close = mobile ? () => setMobileMenuOpen(false) : undefined;
    return NAV_LINKS.map(link => {
      if (link.label === "groupBuy") {
        return (
          <GroupBuyNavLink key={link.label} variant={mobile ? "menu" : "header"}
            className={styles.groupBuy} onNavigate={close} />
        );
      }
      return (
        <Link key={link.label} href={link.href} onClick={close}
          aria-current={localizedPathname === link.href ? "page" : undefined}
          className={mobile ? "rounded-lg px-3 py-3 text-sm font-semibold hover:bg-primary-50" : undefined}>
          {t(`links.${link.label}`)}
        </Link>
      );
    });
  }

  return (
    <header id="marketplace-header" className={styles.header} data-compact={compact}
      onKeyDown={event => {
        if (event.key !== "Escape") return;
        setUserOpen(false);
        if (mobileMenuOpen) {
          setMobileMenuOpen(false);
          mobileMenuButton.current?.focus();
        }
      }}
    >
      <div className={styles.primary}>
        <Container className={styles.primaryInner}>
          <HeaderLogo />
          <SearchBar popularSearches={popularSearches} className="hidden md:block" />
          <div className={styles.actions}>
            {compact && (
              <div className="md:hidden">
                <button type="button" onClick={openSearch} aria-label={t("openSearch")} className={styles.action}>
                  <Search size={22} />
                </button>
              </div>
            )}
            <div className="relative"
              onMouseEnter={() => {
                if (userTimeout.current) clearTimeout(userTimeout.current);
                setUserOpen(true);
              }}
              onMouseLeave={() => {
                userTimeout.current = setTimeout(() => setUserOpen(false), 180);
              }}
              onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) setUserOpen(false);
              }}
            >
              <Link href={authUser ? "/account" : "/login"} className={styles.action}
                aria-label={authUser ? t("account.links.account") : t("account.signIn")}
                id="header-user-trigger" onClick={() => setUserOpen(false)}
                onKeyDown={event => {
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    setUserOpen(true);
                  }
                }}>
                <span className="relative">
                  <User size={27} strokeWidth={1.8} aria-hidden />
                  {authUser && <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-white bg-green-500" />}
                </span>
                <span className="hidden md:block">{t("account.short")}</span>
              </Link>
              {userOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-white shadow-xl border border-gray-100 py-2 z-50 hidden md:block animate-fade-slide-down">
                  {authUser ? (
                    <>
                      {/* Logged in header */}
                      <div className="px-4 py-3 border-b border-border">
                        <p className="text-sm font-bold text-foreground truncate">
                          {authUser.name}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                          {authUser.email}
                        </p>
                      </div>
                      {ACCOUNT_LINKS.map((item) => (
                        <Link
                          key={item.label}
                          href={item.href}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground/80 hover:bg-primary-50 hover:text-primary transition-colors duration-150"
                          onClick={() => setUserOpen(false)}
                        >
                          <item.Icon
                            size={16}
                            className="text-muted-foreground"
                          />
                          {t(`account.links.${item.label}`)}
                        </Link>
                      ))}
                      <div className="px-4 pt-2 pb-1 border-t border-border mt-1">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gray-100 py-2.5 text-sm font-semibold text-foreground/80 transition-all duration-200 hover:bg-gray-200 active:scale-95"
                        >
                          <LogOut size={16} />
                          {t("account.logout")}
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Guest header */}
                      <div className="px-4 py-3 border-b border-border">
                        <p className="text-sm font-bold text-foreground">{t("account.guestTitle")}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {t("account.guestSubtitle")}
                        </p>
                      </div>
                      {ACCOUNT_LINKS.map((item) => (
                        <Link
                          key={item.label}
                          href={item.href}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground/80 hover:bg-primary-50 hover:text-primary transition-colors duration-150"
                          onClick={() => setUserOpen(false)}
                        >
                          <item.Icon
                            size={16}
                            className="text-muted-foreground"
                          />
                          {t(`account.links.${item.label}`)}
                        </Link>
                      ))}
                      <div className="px-4 pt-2 pb-1 border-t border-border mt-1">
                        <Link
                          href="/login"
                          className="block w-full rounded-xl bg-primary py-2.5 text-center text-sm font-bold text-white transition-all duration-200 hover:bg-primary-dark active:scale-95"
                          onClick={() => setUserOpen(false)}
                        >
                          {t("account.signIn")}
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
            <WishlistDropdown />
            <CartDropdown />
            <div className="md:hidden">
              <button ref={mobileMenuButton} type="button" id="mobile-menu-trigger"
                className={styles.action} onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label={mobileMenuOpen ? t("closeMenu") : t("openMenu")}
                aria-expanded={mobileMenuOpen} aria-controls="mobile-menu">
                {mobileMenuOpen ? <X /> : <Menu />}
              </button>
            </div>
          </div>
        </Container>
      </div>

      <div ref={secondary} className={styles.secondary} inert={compact}>
        <Container className="h-full">
          <nav className={styles.navigation} aria-label={t("mainNav")}>
            <CategoriesMegaMenu categories={categories} />
            {navLinks(false)}
            <RegionalPreferences />
          </nav>
          <div className="md:hidden">
            <button type="button" onClick={openSearch} className={styles.searchField} aria-label={t("openSearch")}>
              <span className="flex-1 truncate text-left">
                <span className={styles.fullPlaceholder}>{tSearch("placeholder")}</span>
                <span className={styles.shortPlaceholder}>{tSearch("shortPlaceholder")}</span>
              </span>
              <span className={styles.primaryButton}><Search size={19} aria-hidden /></span>
            </button>
          </div>
        </Container>
      </div>

      <div id="mobile-menu" className={`${styles.mobileMenu} md:hidden`} inert={!mobileMenuOpen}>
        <nav className="flex flex-col" aria-label={t("mobileNav")}>
          {categories.length > 0 && (
            <details>
              <summary className="flex cursor-pointer items-center gap-2 px-3 py-3 text-sm font-bold">
                <LayoutGrid size={18} className="text-primary" />{tCategories("short")}
                <ChevronDown size={16} className="ml-auto" />
              </summary>
              <div className="grid grid-cols-2 gap-1 pb-2">
                {categories.map(cat => (
                  <Link key={cat.id} href={`/category/${cat.slug}`} onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg bg-gray-50 px-3 py-2.5 text-sm">{cat.name}</Link>
                ))}
              </div>
            </details>
          )}
          {navLinks(true)}
        </nav>
        <RegionalPreferences onApply={() => setMobileMenuOpen(false)} />
      </div>

      {mobileSearchOpen && (
        <div ref={mobileSearchRef} role="dialog" aria-modal="true" aria-label={tSearch("dialogLabel")}
          className={`${styles.mobileSearch} md:hidden`}>
          <div className="flex items-start gap-2 px-3 pt-3">
            <button type="button" className="grid h-11 w-8 shrink-0 place-items-center"
              onClick={closeMobileSearch} aria-label={tSearch("close")}><X size={23} /></button>
            <SearchBar popularSearches={popularSearches} mobileInput={mobileSearchInputRef} onNavigate={closeMobileSearch} />
          </div>
        </div>
      )}
    </header>
  );
}

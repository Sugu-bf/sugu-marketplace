"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  LayoutGrid,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Tag,
} from "@/components/icons";
import styles from "./header.module.css";
import { cn } from "@/lib/utils";
import { CategoryTile } from "@/components/ui";
import { PRODUCT_FALLBACK_IMAGE } from "@/lib/images/image-hosts";
import type { HeaderCategory } from "../api/header.schemas";

/**
 * Filtre CSS pour convertir un SVG noir (stroke="currentColor" → black)
 * en couleur primary amber (#c2410c ≈ orange-700).
 * Généré via https://codepen.io/sosuke/pen/Pjoqqp
 * Pour #ea580c (orange-600): brightness(0) + filtre couleur
 */
const CATEGORY_ICON_FILTER =
  "brightness(0) saturate(100%) invert(38%) sepia(87%) saturate(600%) hue-rotate(5deg) brightness(98%) contrast(97%)";

/**
 * Affiche l'icône d'une catégorie :
 * - icon_url (SVG R2 CDN) → <img> avec filtre CSS couleur
 * - fallback → icône <Tag>
 */
function CategoryIcon({
  iconUrl,
  size = 16,
  className = "",
  isActive = false,
}: {
  iconUrl?: string | null;
  size?: number;
  className?: string;
  isActive?: boolean;
}) {
  const [imgError, setImgError] = useState(false);

  if (iconUrl && !imgError) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={iconUrl}
        alt=""
        width={size}
        height={size}
        className={cn("flex-shrink-0", className)}
        style={{ filter: CATEGORY_ICON_FILTER }}
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <Tag
      size={size}
      strokeWidth={1.5}
      className={cn(
        "flex-shrink-0 transition-colors duration-150",
        isActive ? "text-primary" : "text-muted-foreground",
        className
      )}
    />
  );
}

interface CategoriesMegaMenuProps {
  categories: HeaderCategory[];
}

/**
 * CategoriesMegaMenu — full-width mega menu under the header.
 *
 * Left sidebar: scrollable list of parent categories with icons.
 * Right content: subcategories grid for the active category.
 *
 * Hover-delay managed to avoid accidental close.
 */
export default function CategoriesMegaMenu({ categories }: CategoriesMegaMenuProps) {
  const t = useTranslations("nav.categories");
  const tCommon = useTranslations("common");
  const [openedBy, setOpenedBy] = useState<"hover" | "click" | null>(null);
  const open = openedBy !== null;
  const [activeCatId, setActiveCatId] = useState<string | null>(
    categories.length > 0 ? categories[0].id : null
  );
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const activeCategory = categories.find((c) => c.id === activeCatId) ?? categories[0];

  const handleEnter = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (window.matchMedia?.("(hover: hover)").matches) {
      timeoutRef.current = setTimeout(() => setOpenedBy(previous => previous ?? "hover"), 110);
    }
  }, []);

  const handleLeave = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      if (!menuRef.current?.querySelector(":focus-visible")) setOpenedBy(null);
    }, 200);
  }, []);

  // Toggle on click for keyboard/touch
  const handleToggle = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    // A first click just after the hover delay should keep the panel open.
    setOpenedBy(previous => previous === "click" ? null : "click");
  }, []);

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        setOpenedBy(null);
      }
    }
    document.addEventListener("pointerdown", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  // Close on ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        setOpenedBy(null);
        if (menuRef.current?.contains(document.activeElement)) trigger.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  if (categories.length === 0) return null;

  return (
    <div
      className="h-full shrink-0"
      onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpenedBy(null);
      }}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      ref={menuRef}
    >
      {/* Trigger button */}
      <button
        ref={trigger}
        className={styles.categories}
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-controls={open ? "categories-mega-menu-panel" : undefined}
        aria-label={t("openMenu")}
        id="categories-mega-menu-trigger"
      >
        <LayoutGrid size={23} strokeWidth={1.8} aria-hidden />
        {t("short")}
        <ChevronDown size={18} strokeWidth={2.5} aria-hidden />
      </button>

      {open && (
        <>
          {/* Panel: positions below the sticky header (nearest positioned ancestor) */}
          <div
            id="categories-mega-menu-panel"
            className="absolute left-0 right-0 top-full z-50 hidden whitespace-normal font-normal md:block"
          >
            <div className="mx-auto max-w-[1400px] px-4 lg:px-8">
              <div className="flex bg-white rounded-b-2xl shadow-2xl border border-t-0 border-gray-100 overflow-hidden animate-fade-slide-down">
                {/* ── Left Sidebar — Category List ── */}
                <nav
                  className="w-[220px] lg:w-[260px] flex-shrink-0 border-r border-border bg-muted/50 py-2 max-h-[min(480px,calc(100dvh-150px))] overflow-y-auto scrollbar-hide"
                  aria-label={t("list")}
                >
                  {categories.map((cat) => {
                    const isActive = cat.id === activeCatId;

                    return (
                      <button
                        key={cat.id}
                        onMouseEnter={() => setActiveCatId(cat.id)}
                        onFocus={() => setActiveCatId(cat.id)}
                        onClick={() => setActiveCatId(cat.id)}
                        className={cn(
                          "flex items-center gap-3 w-full px-4 py-2.5 text-left transition-all duration-150",
                          isActive
                            ? "bg-white text-primary border-l-[3px] border-primary font-semibold"
                            : "text-foreground/70 border-l-[3px] border-transparent hover:bg-white/70 hover:text-primary"
                        )}
                        aria-selected={isActive}
                        role="tab"
                      >
                        <CategoryIcon
                          iconUrl={cat.icon_url}
                          size={16}
                          isActive={isActive}
                        />
                        <span className="text-sm leading-snug truncate">{cat.name}</span>
                        <ChevronRight
                          size={14}
                          className="ml-auto text-border flex-shrink-0"
                        />
                      </button>
                    );
                  })}
                </nav>

                {/* ── Right Content — Subcategories ── */}
                <div
                  className="flex-1 p-6 max-h-[min(480px,calc(100dvh-150px))] overflow-y-auto scrollbar-hide"
                  role="tabpanel"
                  aria-label={t("subcategoriesOf", { name: activeCategory?.name ?? "" })}
                >
                  {activeCategory && (
                    <div>
                      {/* Section Header */}
                      <div className="flex items-center justify-between mb-5">
                        <h3 className="text-base font-bold text-foreground">
                          {activeCategory.name}
                        </h3>
                        <Link
                          href={`/category/${activeCategory.slug}`}
                          className="text-xs font-medium text-primary hover:underline whitespace-nowrap italic"
                          onClick={() => setOpenedBy(null)}
                        >
                          {t("browseFeatured")}
                        </Link>
                      </div>

                      <div className={cn(styles.categoryGrid, "grid grid-cols-2 xl:grid-cols-3 gap-3")}>
                        {(activeCategory.children ?? []).map((child, index) => (
                          <CategoryTile
                            key={child.id}
                            subtitle={child.name}
                            image={child.image || child.icon_url || activeCategory.icon_url || PRODUCT_FALLBACK_IMAGE}
                            href={`/category/${child.slug}`}
                            footer={
                              child.product_count != null
                                ? tCommon("productCount", { count: child.product_count })
                                : undefined
                            }
                            index={index}
                            size="sm"
                            className="!w-full"
                            onClick={() => setOpenedBy(null)}
                          />
                        ))}

                        <Link
                          href={`/category/${activeCategory.slug}`}
                          className="flex h-24 items-center justify-between gap-2 rounded-2xl bg-primary-50 px-5 text-primary-700 transition-colors hover:bg-primary-100"
                          onClick={() => setOpenedBy(null)}
                        >
                          <span className="text-sm font-bold">
                            {t("seeMore")}
                            <span className="mt-1.5 block text-xs font-medium">{t("allSelections")}</span>
                          </span>
                          <ArrowRight size={22} aria-hidden />
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

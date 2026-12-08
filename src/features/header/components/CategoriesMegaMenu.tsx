"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  Menu,
  ChevronRight,
  Tag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CategoryTile } from "@/components/ui";
import type { HeaderCategory } from "../api/header.schemas";

/**
 * Filtre CSS pour convertir un SVG noir (stroke="currentColor" → black)
 * en couleur primary amber (#c2410c ≈ orange-700 pour Sugu).
 * Généré via https://codepen.io/sosuke/pen/Pjoqqp
 * Pour #ea580c (orange-600): brightness(0) + filtre couleur
 */
const LUCIDE_SVG_FILTER =
  "brightness(0) saturate(100%) invert(38%) sepia(87%) saturate(600%) hue-rotate(5deg) brightness(98%) contrast(97%)";

/**
 * Affiche l'icône d'une catégorie :
 * - icon_url (SVG R2 CDN) → <img> avec filtre CSS couleur
 * - fallback → icône Lucide <Tag>
 */
function CategoryIcon({
  iconUrl,
  name,
  size = 16,
  className = "",
  isActive = false,
}: {
  iconUrl?: string | null;
  name: string;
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
        style={{ filter: LUCIDE_SVG_FILTER }}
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
  const [open, setOpen] = useState(false);
  const [activeCatId, setActiveCatId] = useState<string | null>(
    categories.length > 0 ? categories[0].id : null
  );
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const activeCategory = categories.find((c) => c.id === activeCatId) ?? categories[0];

  const handleEnter = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setOpen(true);
  }, []);

  const handleLeave = useCallback(() => {
    timeoutRef.current = setTimeout(() => {
      setOpen(false);
    }, 200);
  }, []);

  // Toggle on click for keyboard/touch
  const handleToggle = useCallback(() => {
    setOpen((prev) => !prev);
  }, []);

  // Close on ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  if (categories.length === 0) return null;

  return (
    <div
      className="flex-shrink-0"
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      ref={menuRef}
    >
      {/* Trigger button */}
      <button
        className="hidden lg:flex items-center gap-2 text-white/90 hover:text-white transition-colors duration-200"
        onClick={handleToggle}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={t("openMenu")}
        id="categories-mega-menu-trigger"
      >
        <Menu size={20} />
        <span className="text-sm font-semibold whitespace-nowrap">
          {t("all")}
        </span>
      </button>

      {/* Mega Menu Panel — drops directly below the orange header bar */}
      {open && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/20 hidden lg:block"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />

          {/* Panel: positions below the sticky header (nearest positioned ancestor) */}
          <div
            className="absolute left-0 right-0 top-full z-50 hidden lg:block"
            onMouseEnter={handleEnter}
            onMouseLeave={handleLeave}
          >
            <div className="mx-auto max-w-[1400px] px-4 lg:px-8">
              <div className="flex bg-white rounded-b-2xl shadow-2xl border border-t-0 border-gray-100 overflow-hidden animate-fade-slide-down">
                {/* ── Left Sidebar — Category List ── */}
                <nav
                  className="w-[260px] flex-shrink-0 border-r border-border bg-muted/50 py-2 max-h-[480px] overflow-y-auto scrollbar-hide"
                  aria-label={t("list")}
                >
                  {categories.map((cat) => {
                    const isActive = cat.id === activeCatId;

                    return (
                      <button
                        key={cat.id}
                        onMouseEnter={() => setActiveCatId(cat.id)}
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
                          name={cat.name}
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
                  className="flex-1 p-6 max-h-[480px] overflow-y-auto scrollbar-hide"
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
                          onClick={() => setOpen(false)}
                        >
                          {t("browseFeatured")}
                        </Link>
                      </div>

                      {/* Children Grid — SWAPP-style tiles */}
                      <div className="grid grid-cols-2 xl:grid-cols-3 gap-3">
                        {(activeCategory.children ?? []).map((child, index) => (
                          <CategoryTile
                            key={child.id}
                            subtitle={child.name}
                            image={child.image ?? child.icon_url}
                            href={`/category/${child.slug}`}
                            footer={
                              child.product_count != null
                                ? tCommon("productCount", { count: child.product_count })
                                : undefined
                            }
                            index={index}
                            size="sm"
                            className="!w-full"
                            onClick={() => setOpen(false)}
                          />
                        ))}

                        {/* "Voir plus" Link */}
                        <CategoryTile
                          subtitle={t("seeMore")}
                          href={`/category/${activeCategory.slug}`}
                          footer={t("allSelections")}
                          index={(activeCategory.children ?? []).length}
                          size="sm"
                          className="!w-full opacity-90"
                          onClick={() => setOpen(false)}
                        />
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


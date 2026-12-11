"use client";

import { useCallback } from "react";
import { Store, X, Trash2, Sparkles, Loader2, Search, ArrowRight } from "@/components/icons";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { SafeImage } from "@/components/ui/safe-image";
import type { SupplierMatch } from "@/features/supplier/api/supplier.api";
import type { SearchSuggestion } from "../hooks/useSearchSuggestions";
import { Price } from "@/features/currency/Price";

interface SearchDropdownProps {
  recentSearches: string[];
  popularSearches: string[];
  /** Live product suggestions from API */
  suggestions?: SearchSuggestion[];
  suppliers?: SupplierMatch[];
  unavailable?: boolean;
  onSelectSupplier?: (slug: string) => void;
  onAllSuppliers?: () => void;
  /** Whether suggestions are loading */
  suggestionsLoading?: boolean;
  /** Current query (to show "see all results" link) */
  query?: string;
  onSelectTerm: (term: string) => void;
  onSelectProduct?: (slug: string) => void;
  onRemoveRecent: (term: string) => void;
  onClearAllRecent: () => void;
  className?: string;
}

/**
 * Search Dropdown — shown when the search input is focused.
 *
 * Displays (in priority order):
 * 1. Matching suppliers and products (when typing ≥ 2 chars)
 * 2. Recent searches (with remove/clear actions)
 * 3. Popular searches (from API / category fallback)
 *
 * Purely presentational — state managed by parent.
 */
export default function SearchDropdown({
  recentSearches,
  popularSearches,
  suggestions = [],
  suppliers = [],
  unavailable,
  onSelectSupplier,
  onAllSuppliers,
  suggestionsLoading = false,
  query = "",
  onSelectTerm,
  onSelectProduct,
  onRemoveRecent,
  onClearAllRecent,
  className,
}: SearchDropdownProps) {
  const t = useTranslations("nav.search");
  const handleRemoveRecent = useCallback(
    (e: React.MouseEvent, term: string) => {
      e.stopPropagation();
      onRemoveRecent(term);
    },
    [onRemoveRecent]
  );

  const hasRecent = recentSearches.length > 0;
  const hasPopular = popularSearches.length > 0;
  const hasSuggestions = suggestions.length > 0;
  const hasSuppliers = suppliers.length > 0;
  const isTyping = query.trim().length >= 2;

  // When user is typing → show suggestions (or loading)
  // When idle → show recent + popular
  const showSuggestionsMode = isTyping;

  if (!showSuggestionsMode && !hasRecent && !hasPopular) return null;

  return (
    <div
      className={cn(
        "absolute top-full left-0 right-0 mt-2 max-h-[min(640px,calc(100dvh-100px))] overflow-y-auto overscroll-contain rounded-2xl bg-white border border-gray-100 shadow-xl p-5 z-50 animate-fade-slide-down",
        className
      )}
      onMouseDown={event => { if (event.target === event.currentTarget) event.preventDefault(); }}
      role="region"
      aria-label={t("suggestionsLabel")}
    >
      {showSuggestionsMode ? (
        /* ══════════════════════════════════════════════════
           LIVE SUGGESTIONS MODE (typing ≥ 2 chars)
           ══════════════════════════════════════════════════ */
        <div>
          {/* Loading state */}
          {suggestionsLoading && !hasSuggestions && !hasSuppliers && (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
              <Loader2 size={16} className="animate-spin text-primary" />
              <span>{t("loading")}</span>
            </div>
          )}

          {hasSuppliers && (
            <div className={cn(hasSuggestions && "mb-4 border-b border-gray-100 pb-3")}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">{t("suppliers")}</h4>
                <button onClick={onAllSuppliers} className="text-xs font-semibold text-primary-700 hover:underline">{t("allSuppliers")}</button>
              </div>
              {suppliers.map(supplier => (
                <button key={supplier.id} data-search-result onClick={() => onSelectSupplier?.(supplier.slug)}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm font-semibold transition-colors hover:bg-primary-50">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-dark"><Store size={18} /></span>
                  <span className="flex-1 truncate">{highlightMatch(supplier.name, query)}</span>
                  <ArrowRight size={15} className="text-slate-400" />
                </button>
              ))}
            </div>
          )}

          {/* Product suggestions */}
          {hasSuggestions && (
            <div>
              <h4 className="mb-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {t("suggestedProducts")}
              </h4>
              <ul className="space-y-1">
                {suggestions.map((product) => (
                  <li key={product.id}>
                    <button
                      data-search-result
                      onClick={() => {
                        if (onSelectProduct) {
                          onSelectProduct(product.slug);
                        } else {
                          onSelectTerm(product.name);
                        }
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-all duration-200 hover:bg-primary-50 group"
                    >
                      {/* Thumbnail */}
                      <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg bg-muted">
                        <SafeImage
                          src={product.thumbnail}
                          alt=""
                          width={40}
                          height={40}
                          className="h-full w-full object-contain p-0.5"
                          loading="lazy"
                        />
                      </div>
                      {/* Product info */}
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-medium text-foreground group-hover:text-primary">
                          {highlightMatch(product.name, query)}
                        </p>
                        <p className="text-xs font-semibold text-primary mt-0.5">
                          <Price amountXof={product.price} mode="browse" />
                        </p>
                      </div>
                      {/* Arrow */}
                      <ArrowRight
                        size={14}
                        className="flex-shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                      />
                    </button>
                  </li>
                ))}
              </ul>

              {/* See all results link */}
              <button
                onClick={() => onSelectTerm(query.trim())}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-muted/50 px-4 py-2.5 text-xs font-semibold text-primary transition-all duration-200 hover:bg-primary-50 hover:border-primary/30"
              >
                <Search size={13} />
                {t("seeAllResultsFor", { query: query.trim() })}
              </button>
            </div>
          )}

          {/* No results (done loading, nothing found) */}
          {!suggestionsLoading && !hasSuggestions && !hasSuppliers && (
            <div className="flex flex-col items-center gap-2 py-6 text-center">
              <Search size={20} className="text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {unavailable ? t("unavailable") : t("noResults", { query: query.trim() })}
              </p>
              <button
                onClick={() => onSelectTerm(query.trim())}
                className="mt-1 text-xs font-medium text-primary underline underline-offset-2 hover:text-primary-dark transition-colors"
              >
                {t("fullSearch")}
              </button>
            </div>
          )}
        </div>
      ) : (
        /* ══════════════════════════════════════════════════
           IDLE MODE (recent + popular)
           ══════════════════════════════════════════════════ */
        <>
          {/* ── Recent Searches ── */}
          {hasRecent && (
            <div className={cn(hasPopular && "mb-5")}>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-foreground">
                  {t("recent")}
                </h4>
                <button
                  onClick={onClearAllRecent}
                  className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors duration-150"
                  title={t("clearAll")}
                  aria-label={t("clearRecent")}
                >
                  <Trash2 size={15} />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((term) => (
                  <span
                    key={term}
                    className="group inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground/80 transition-all duration-200 hover:border-primary/30 hover:bg-primary-50"
                  >
                    <button
                      onClick={() => onSelectTerm(term)}
                      className="outline-none"
                      aria-label={t("searchTerm", { term })}
                    >
                      {term}
                    </button>
                    <button
                      onClick={(e) => handleRemoveRecent(e, term)}
                      className="text-muted-foreground hover:text-primary transition-colors duration-150 outline-none"
                      aria-label={t("removeRecent", { term })}
                    >
                      <X size={13} strokeWidth={2.5} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* ── Popular Searches ── */}
          {hasPopular && (
            <div>
              <div className="flex items-center gap-1.5 mb-3">
                <h4 className="text-sm font-semibold text-foreground">
                  {t("popular")}
                </h4>
                <Sparkles size={14} className="text-accent" />
              </div>
              <div className="flex flex-wrap gap-2">
                {popularSearches.map((term) => (
                  <button
                    key={term}
                    onClick={() => onSelectTerm(term)}
                    className="rounded-full border border-border bg-white px-3.5 py-1.5 text-xs font-medium text-foreground/80 transition-all duration-200 hover:border-primary/40 hover:bg-primary-50 hover:text-primary"
                    aria-label={t("searchTerm", { term })}
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────

/**
 * Highlight matching text in product name.
 * Returns React nodes with bold matching portion.
 */
function highlightMatch(text: string, query: string): React.ReactNode {
  if (!query.trim()) return text;

  const lowerText = text.toLowerCase();
  const lowerQuery = query.trim().toLowerCase();
  const idx = lowerText.indexOf(lowerQuery);

  if (idx === -1) return text;

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + query.trim().length);
  const after = text.slice(idx + query.trim().length);

  return (
    <>
      {before}
      <span className="font-bold text-primary">{match}</span>
      {after}
    </>
  );
}

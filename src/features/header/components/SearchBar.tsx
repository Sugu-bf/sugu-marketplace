"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./header.module.css";
import { Search, X } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { buildSupplierListingUrl } from "@/features/supplier/utils/queryState";
import { cn } from "@/lib/utils";
import SearchDropdown from "./SearchDropdown";
import {
  getRecentSearches,
  addRecentSearch,
  removeRecentSearch,
  clearRecentSearches,
} from "../state/recentSearches.cookie";
import { useSearchSuggestions } from "../hooks/useSearchSuggestions";

interface SearchBarProps {
  popularSearches: string[];
  className?: string;
  mobileInput?: React.RefObject<HTMLInputElement | null>;
  onNavigate?: () => void;
}

/**
 * SearchBar — search input with dropdown (recent + popular + live suggestions).
 *
 * Shared by the desktop field and the mobile modal.
 * Manages search focus state, recent searches cookie, live suggestions, and navigation.
 */
export default function SearchBar({ popularSearches, className, mobileInput, onNavigate }: SearchBarProps) {
  const t = useTranslations("nav.search");
  const router = useRouter();
  const desktopInput = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const inputRef = mobileInput ?? desktopInput;

  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  const { suggestions, suppliers, isLoading, error, clear } = useSearchSuggestions(focused ? query : "");

  useEffect(() => {
    if (!focused || mobileInput) return;
    function dismiss(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setFocused(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [focused, mobileInput]);

  function navigate(url: string, term = query.trim()) {
    if (term) setRecentSearches(addRecentSearch(term));
    setFocused(false);
    clear();
    inputRef.current?.blur();
    onNavigate?.();
    router.push(url);
  }

  function search(term: string) {
    if (!term) return;
    setQuery(term);
    navigate(`/search?q=${encodeURIComponent(term)}`, term);
  }

  return (
    <div
      ref={root}
      className={cn("relative min-w-0 flex-1", className)}
      onBlur={event => {
        if (!mobileInput && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      onKeyDown={event => {
        if (!mobileInput && event.key === "Escape") {
          inputRef.current?.focus({ preventScroll: true });
          setFocused(false);
        }
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        const input = inputRef.current;
        if (!input || event.nativeEvent.isComposing) return;
        if (!focused) {
          setFocused(true);
          return;
        }
        const results = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("[data-search-result]"));
        if (!results.length) return;
        const options = [input, ...results];
        const index = options.indexOf(document.activeElement as HTMLButtonElement | HTMLInputElement);
        if (index < 0) return;
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        options[(index + step + options.length) % options.length].focus();
      }}
    >
      <form role="search" className={styles.searchField} onSubmit={event => {
        event.preventDefault();
        search(query.trim());
      }}>
        <input
          ref={inputRef}
          id={mobileInput ? "mobile-search-input" : "header-search-input"}
          type="text"
          enterKeyHint="search"
          value={query}
          maxLength={200}
          onClick={() => setFocused(true)}
          onChange={event => { setQuery(event.target.value); setFocused(true); }}
          onFocus={() => { setRecentSearches(getRecentSearches()); setFocused(true); }}
          placeholder={t(mobileInput ? "shortPlaceholder" : "placeholder")}
          aria-label={t("inputLabel")}
          autoComplete="off"
          className="flex-1 text-ellipsis"
        />
        {query && (
          <button type="button" aria-label={t("clearQuery")} className="grid size-7 shrink-0 place-items-center rounded-full hover:bg-gray-100"
            onClick={() => { setQuery(""); clear(); inputRef.current?.focus(); }}>
            <X size={16} />
          </button>
        )}
        <button type="submit" aria-label={t("submit")} className={styles.primaryButton}
          id={mobileInput ? "mobile-search-button" : "header-search-button"}>
          <Search size={20} strokeWidth={2.3} aria-hidden />
          <span className="hidden lg:inline">{t("submit")}</span>
        </button>
      </form>

      {focused && (
        <SearchDropdown
          recentSearches={recentSearches}
          popularSearches={popularSearches}
          suggestions={suggestions}
          suppliers={suppliers}
          suggestionsLoading={isLoading}
          unavailable={error}
          query={query}
          onSelectTerm={search}
          onSelectProduct={slug => navigate(`/product/${encodeURIComponent(slug)}`)}
          onSelectSupplier={slug => navigate(`/store/${encodeURIComponent(slug)}`)}
          onAllSuppliers={() => navigate(buildSupplierListingUrl({ q: query.trim() }))}
          onRemoveRecent={term => setRecentSearches(removeRecentSearch(term))}
          onClearAllRecent={() => setRecentSearches(clearRecentSearches())}
          className={mobileInput ? "static -ml-10 mt-3 w-[calc(100%+2.5rem)] border-0 px-1 shadow-none" : undefined}
        />
      )}
    </div>
  );
}

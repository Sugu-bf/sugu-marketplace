"use client";

/**
 * useSearchSuggestions — live product suggestions as-you-type.
 *
 * Strategy:
 * - Debounced (300ms) client-side fetch to /api/v1/web-products?search=...&per_page=5
 * - AbortController cancels in-flight requests on new input
 * - Minimum 2 characters before firing
 * - Returns product name + slug + thumbnail + price for the dropdown
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { API_BASE_URL } from "@/lib/api/config";
import { contentLocaleHeaders } from "@/lib/api/content-locale";
import { PRODUCT_FALLBACK_IMAGE } from "@/lib/images/image-hosts";
import { marketplaceUrl } from "@/lib/marketplace-domains";

// ─── Types ───────────────────────────────────────────────────

export interface SearchSuggestion {
  id: string;
  name: string;
  slug: string;
  thumbnail: string | null;
  price: number;
  currency: string;
  /** Typesense highlight with <mark> tags (e.g. "Manette <mark>Ps</mark>4") */
  highlightName?: string;
}

interface UseSearchSuggestionsReturn {
  suggestions: SearchSuggestion[];
  isLoading: boolean;
  error: string | null;
  clear: () => void;
}

// ─── Constants ───────────────────────────────────────────────

const DEBOUNCE_MS = 200;
const MIN_QUERY_LENGTH = 2;
const MAX_RESULTS = 5;
// Local placeholder: never a production resource (UAT-005).
const FALLBACK_THUMBNAIL = PRODUCT_FALLBACK_IMAGE;

// ─── Mapping ─────────────────────────────────────────────────

/**
 * One product of GET /web-products → one suggestion. That endpoint already
 * answers prices in francs (ProductService::formatProductForSearch).
 */
export function toSearchSuggestion(p: Record<string, unknown>): SearchSuggestion {
  return {
    id: String(p.id ?? ""),
    name: String(p.name ?? ""),
    slug: String(p.slug ?? ""),
    thumbnail: typeof p.thumbnail === "string" && p.thumbnail ? marketplaceUrl(p.thumbnail) : FALLBACK_THUMBNAIL,
    price: Math.round(Number(p.price ?? 0)),
    currency: String(p.currency ?? "XOF"),
    highlightName: p.highlight_name ? String(p.highlight_name) : undefined,
  };
}

// ─── Hook ────────────────────────────────────────────────────

export function useSearchSuggestions(query: string): UseSearchSuggestionsReturn {
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const clear = useCallback(() => {
    setSuggestions([]);
    setError(null);
    setIsLoading(false);
    // Cancel in-flight
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = undefined;
    }
  }, []);

  useEffect(() => {
    const trimmed = query.trim();

    // Below minimum → clear
    if (trimmed.length < MIN_QUERY_LENGTH) {
      setSuggestions([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    // Cancel previous
    if (abortRef.current) {
      abortRef.current.abort();
    }
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    setIsLoading(true);

    debounceRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const params = new URLSearchParams({
          search: trimmed,
          per_page: String(MAX_RESULTS),
        });
        const url = `${API_BASE_URL}/api/v1/web-products?${params}`;

        // In the page's language: product names come back translated.
        const res = await fetch(url, {
          signal: controller.signal,
          headers: contentLocaleHeaders(document.documentElement.lang),
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const json = await res.json();

        if (!controller.signal.aborted && json.success && json.data?.products) {
          const items: SearchSuggestion[] = json.data.products
            .slice(0, MAX_RESULTS)
            .map(toSearchSuggestion);

          setSuggestions(items);
          setError(null);
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return; // Expected
        console.error("[SearchSuggestions] Fetch failed:", (err as Error).message);
        setError("Erreur lors du chargement des suggestions");
        setSuggestions([]);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, DEBOUNCE_MS);

    // Cleanup on unmount / query change
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, [query]);

  return { suggestions, isLoading, error, clear };
}

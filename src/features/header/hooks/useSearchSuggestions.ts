"use client";

/** Debounced, cancellable product and supplier suggestions for both search layouts. */

import { useState, useEffect, useRef, useCallback } from "react";
import { api, v1Url } from "@/lib/api";
import { fetchSupplierMatches, type SupplierMatch } from "@/features/supplier/api/supplier.api";
import { SearchResponseSchema } from "@/features/search/api/search.schemas";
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
  suppliers: SupplierMatch[];
  isLoading: boolean;
  error: boolean;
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

async function productMatches(query: string, signal: AbortSignal): Promise<SearchSuggestion[]> {
  const { data: result } = await api.get(v1Url("web-products", { search: query, per_page: MAX_RESULTS }), {
    schema: SearchResponseSchema,
    signal,
    timeout: 5000,
    retries: 0,
  });
  if (!result.success) return [];
  return result.data.products.slice(0, MAX_RESULTS).map(toSearchSuggestion);
}

export function useSearchSuggestions(query: string): UseSearchSuggestionsReturn {
  const trimmed = query.trim().slice(0, 200);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierMatch[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const clear = useCallback(() => {
    abortRef.current?.abort();
    setSuggestions([]);
    setSuppliers([]);
    setIsLoading(false);
    setError(false);
  }, []);

  useEffect(() => {
    clear();
    if (trimmed.length < MIN_QUERY_LENGTH) return;
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;
    setIsLoading(true);

    const timer = setTimeout(async () => {
      // Show either set as soon as it arrives, even if the other API is slow or down.
      const results = await Promise.allSettled([
        productMatches(trimmed, signal).then(items => { if (!signal.aborted) setSuggestions(items); }),
        fetchSupplierMatches(trimmed, signal).then(items => { if (!signal.aborted) setSuppliers(items); }),
      ]);
      if (!signal.aborted) {
        setError(results.some(result => result.status === "rejected"));
        setIsLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, clear]);

  return { suggestions, suppliers, isLoading, error, clear };
}

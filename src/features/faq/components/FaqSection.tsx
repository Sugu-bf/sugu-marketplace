"use client";

import { useState, useMemo } from "react";
import { useTranslations } from "next-intl";
import type { FaqItem } from "@/features/faq";
import { FaqAccordion, FaqSearch } from "@/features/faq/components/FaqAccordion";
import {
  ContentTranslationProvider,
  machineTranslation,
  parseContentTranslation,
  type MachineTranslation,
} from "@/features/content-translation";

/**
 * The machine translation of the list, if any answer has one. No notice is
 * shown (decision 2026-12-10, terms of use 4.3): the translated text only.
 */
function listTranslation(items: FaqItem[]): MachineTranslation | null {
  let found: MachineTranslation | null = null;
  for (const item of items) {
    const translation = machineTranslation(parseContentTranslation(item.content_translation));
    if (!translation) continue;
    if (translation.canShowOriginal) return translation;
    found ??= translation;
  }
  return found;
}

interface FaqSectionProps {
  items: FaqItem[];
  categories: { category: string; slug: string; items: FaqItem[] }[];
}

/**
 * Interactive FAQ section with client-side search filtering.
 * Receives server-fetched data as props (SSR-friendly).
 */
export function FaqSection({ items, categories }: FaqSectionProps) {
  const t = useTranslations("content.faq");
  const [search, setSearch] = useState("");

  const filteredCategories = useMemo(() => {
    if (!search.trim()) return categories;

    const q = search.toLowerCase().trim();
    return categories
      .map((cat) => ({
        ...cat,
        items: cat.items.filter(
          (faq) =>
            faq.question.toLowerCase().includes(q) ||
            faq.answer.toLowerCase().includes(q)
        ),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [search, categories]);

  const totalResults = filteredCategories.reduce((sum, cat) => sum + cat.items.length, 0);
  const translation = useMemo(() => listTranslation(items), [items]);

  return (
    <ContentTranslationProvider translation={translation}>
    <div className="space-y-6">
      {/* Search */}
      <FaqSearch value={search} onChange={setSearch} />

      {/* Results indicator */}
      {search.trim() && (
        <p className="text-xs text-muted-foreground">
          {totalResults === 0 ? t("noResults") : t("resultCount", { count: totalResults })}
        </p>
      )}

      {/* FAQ by category */}
      {filteredCategories.length > 0 ? (
        filteredCategories.map((cat) => (
          <div key={cat.slug} className="mb-6 last:mb-0">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
              {cat.category || t("general")}
            </h3>
            <FaqAccordion items={cat.items} />
          </div>
        ))
      ) : (
        !search.trim() && (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-sm">
              {t("empty")}
            </p>
          </div>
        )
      )}
    </div>
    </ContentTranslationProvider>
  );
}

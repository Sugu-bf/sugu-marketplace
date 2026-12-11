"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Languages } from "@/components/icons";
import { cn } from "@/lib/utils";
import { sourceLanguageName, type MachineTranslation } from "../model";

/**
 * Transparency of machine-translated content: a discreet "Automatically
 * translated" notice and a "Show original" toggle that switches every
 * translatable field under the same provider (title, description…) to the
 * original text, marked with its language (`lang`) for screen readers and
 * hyphenation.
 */

interface ContentTranslationContextValue extends MachineTranslation {
  showOriginal: boolean;
  setShowOriginal: (value: boolean) => void;
}

const ContentTranslationContext = createContext<ContentTranslationContextValue | null>(null);

/** Null outside a provider, or when the content is not machine-translated. */
export function useContentTranslation(): ContentTranslationContextValue | null {
  return useContext(ContentTranslationContext);
}

export function ContentTranslationProvider({
  translation,
  children,
}: {
  translation: MachineTranslation | null;
  children: ReactNode;
}) {
  const [showOriginal, setShowOriginal] = useState(false);
  if (!translation) return <>{children}</>;
  return (
    <ContentTranslationContext.Provider
      value={{
        ...translation,
        showOriginal: showOriginal && translation.canShowOriginal,
        setShowOriginal,
      }}
    >
      {children}
    </ContentTranslationContext.Provider>
  );
}

/**
 * "Automatically translated (original: Français) · Show original".
 * Not placed on any page since 2026-12-10 (terms of use 4.3): kept for a
 * screen that would need it again.
 */
export function TranslationNotice({ className }: { className?: string }) {
  const t = useTranslations("common.contentTranslation");
  const context = useContentTranslation();
  if (!context) return null;

  const language = sourceLanguageName(context.sourceLocale);
  const { showOriginal, setShowOriginal, canShowOriginal } = context;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground",
        className,
      )}
    >
      <Languages aria-hidden className="h-3.5 w-3.5 shrink-0" />
      <span aria-live="polite">
        {showOriginal ? t("showingOriginal", { language }) : t("notice", { language })}
      </span>
      {canShowOriginal && (
        <button
          type="button"
          aria-pressed={showOriginal}
          onClick={() => setShowOriginal(!showOriginal)}
          className={cn(
            "rounded-full border px-2 py-0.5 font-medium transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
            showOriginal
              ? "border-primary bg-primary-50 text-primary"
              : "border-border text-foreground hover:border-primary/40 hover:text-primary",
          )}
        >
          {t("showOriginal")}
        </button>
      )}
    </div>
  );
}

/**
 * A plain-text field: the translation, or the original while "Show original"
 * is on (and the original was sent).
 */
export function TranslatableText({
  text,
  original,
  lang,
}: {
  text: string;
  original?: string | null;
  /** Language of this original when it differs from the provider's. */
  lang?: string;
}) {
  const context = useContentTranslation();
  if (context?.showOriginal && original) {
    return <span lang={lang ?? context.sourceLocale}>{original}</span>;
  }
  return <>{text}</>;
}

/**
 * An HTML field rendered as the page already renders it. Both `html` and
 * `originalHtml` must already be sanitized by the caller, exactly like the
 * translated version (same function, same allowlist).
 */
export function TranslatableHtml({
  html,
  originalHtml,
  lang,
  className,
}: {
  html: string;
  originalHtml?: string | null;
  lang?: string;
  className?: string;
}) {
  const context = useContentTranslation();
  const showOriginal = Boolean(context?.showOriginal && originalHtml);
  return (
    <div
      className={className}
      lang={showOriginal ? (lang ?? context?.sourceLocale) : undefined}
      dangerouslySetInnerHTML={{ __html: showOriginal ? (originalHtml as string) : html }}
    />
  );
}

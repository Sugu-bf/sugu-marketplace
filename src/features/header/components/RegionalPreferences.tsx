"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { ChevronDown, Globe } from "@/components/icons";
import { useLocale, useTranslations } from "next-intl";
import { LOCALE_META, LOCALES, type Locale } from "@/i18n/locales";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useCurrency } from "@/features/currency/CurrencyProvider";
import { chooseLocale } from "@/features/i18n/locale-preference";
import { hasAuthSession } from "@/features/auth/services/auth-service";
import styles from "./header.module.css";

/** A draft is discarded on dismissal. Only Apply changes the visitor's preferences. */
export default function RegionalPreferences({ onApply }: { onApply?: () => void }) {
  const locale = useLocale() as Locale;
  const { currency, currencies, setCurrency } = useCurrency();
  const [draft, setDraft] = useState<{ language: Locale; code: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const t = useTranslations("nav.preferences");
  const router = useRouter();
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const open = draft !== null;

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setDraft(null);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  function apply() {
    if (!draft || pending) return;
    const { language, code } = draft;
    startTransition(async () => {
      if (code !== currency) await setCurrency(code);
      if (language !== locale) {
        await chooseLocale(language, { signedIn: hasAuthSession() });
        router.replace(pathname + window.location.search + window.location.hash, { locale: language });
      }
      setDraft(null);
      trigger.current?.focus({ preventScroll: true });
      onApply?.();
    });
  }

  return (
    <div ref={root} className={styles.preferences}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setDraft(null);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setDraft(null);
          trigger.current?.focus();
        }
      }}
    >
      <button type="button" ref={trigger} className={styles.preferenceButton}
        aria-expanded={open} aria-controls={open ? panelId : undefined}
        aria-label={t("label", { language: LOCALE_META[locale].label, currency })}
        onClick={() => setDraft(open ? null : { language: locale, code: currency })}
      >
        <Globe size={20} aria-hidden />
        {LOCALE_META[locale].short} · {currency}
        <ChevronDown size={17} strokeWidth={2.5} aria-hidden />
      </button>
      {draft && (
        <form id={panelId} className={styles.preferencePanel} onSubmit={(event) => {
          event.preventDefault();
          apply();
        }}>
          <label>
            {t("language")}
            <span>
              <select value={draft.language} onChange={e => setDraft({ ...draft, language: e.target.value as Locale })}>
                {LOCALES.map(lang => <option key={lang} value={lang} lang={lang}>{LOCALE_META[lang].label}</option>)}
              </select>
              <ChevronDown size={17} aria-hidden />
            </span>
          </label>
          <label>
            {t("currency")}
            <span>
              <select value={draft.code} onChange={e => setDraft({ ...draft, code: e.target.value })}>
                {currencies.map(({ code, name, symbol }) => (
                  <option key={code} value={code}>{[code, name || symbol].filter(Boolean).join(" · ")}</option>
                ))}
              </select>
              <ChevronDown size={17} aria-hidden />
            </span>
          </label>
          <button disabled={pending} type="submit" className={styles.primaryButton}>
            {pending ? t("applying") : t("apply")}
          </button>
        </form>
      )}
    </div>
  );
}

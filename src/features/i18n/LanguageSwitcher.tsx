"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Languages } from "@/components/icons";
import { usePathname, useRouter } from "@/i18n/navigation";
import { LOCALE_META, LOCALES, type Locale } from "@/i18n/locales";
import { cn } from "@/lib/utils";
import { chooseLocale } from "./locale-preference";
import { hasAuthSession } from "@/features/auth/services/auth-service";

interface LanguageSwitcherProps {
  className?: string;
  /** "compact" : FR | EN ; "full" : Français | English. */
  variant?: "compact" | "full";
}

/**
 * Sélecteur « Français / English ». Fonctionne sans compte (cookie) et
 * enregistre le choix sur le compte quand l'utilisateur est connecté.
 */
export function LanguageSwitcher({ className, variant = "compact" }: LanguageSwitcherProps) {
  const t = useTranslations("common.language");
  const current = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function select(locale: Locale) {
    if (locale === current || pending) return;
    startTransition(async () => {
      await chooseLocale(locale, { signedIn: hasAuthSession() });
      // Lu au clic (pas useSearchParams) : les pages restent statiques.
      const query = window.location.search;
      router.replace(`${pathname}${query}`, { locale });
    });
  }

  return (
    <div
      role="group"
      aria-label={t("label")}
      className={cn("inline-flex items-center gap-1 text-sm", pending && "opacity-60", className)}
    >
      <Languages aria-hidden className="h-4 w-4 text-muted-foreground" />
      {LOCALES.map((locale, index) => {
        const meta = LOCALE_META[locale];
        const active = locale === current;
        return (
          <span key={locale} className="inline-flex items-center">
            {index > 0 && <span aria-hidden className="px-1 text-muted-foreground">|</span>}
            <button
              type="button"
              lang={locale}
              onClick={() => select(locale)}
              aria-pressed={active}
              aria-label={active ? t("current", { language: meta.label }) : t("switchTo", { language: meta.label })}
              className={cn(
                "rounded px-1 font-medium transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              {variant === "full" ? meta.label : meta.short}
            </button>
          </span>
        );
      })}
    </div>
  );
}

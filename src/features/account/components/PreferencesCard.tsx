"use client";

import { useState, useCallback, useRef, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { usePathname, useRouter } from "@/i18n/navigation";
import { LOCALE_META, LOCALES, normalizeLocale, type Locale } from "@/i18n/locales";
import { chooseLocale } from "@/features/i18n/locale-preference";
import { chooseCurrency } from "@/features/currency/currency-preference";
import { useCurrency } from "@/features/currency/CurrencyProvider";
import { currencyOptionLabel } from "@/features/currency/CurrencySwitcher";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import { Globe, Coins } from "@/components/icons";
import { updatePreferences } from "@/features/account";
import type { UserPreferences } from "@/features/account";

interface PreferencesCardProps {
  initialPreferences: UserPreferences;
  className?: string;
}

/**
 * User preferences card — toggles for notifications + language/currency selects.
 * Client component — handles toggle interactions and calls API.
 * Debounces API calls to avoid rapid-fire requests.
 *
 * Language and currency are two separate choices, each through the same
 * path as its header switcher (cookie + account). The currency only changes
 * the indicative equivalent shown next to FCFA amounts, never the language.
 */
function PreferencesCard({
  initialPreferences,
  className,
}: PreferencesCardProps) {
  const t = useTranslations("account.preferences");
  const currentLocale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();
  const [switchingLocale, startLocaleTransition] = useTransition();
  const { currencies } = useCurrency();
  const currencyOptions = currencies.some((c) => c.code === initialPreferences.currency)
    ? currencies
    : [...currencies, { code: initialPreferences.currency, symbol: "" }];
  const [prefs, setPrefs] = useState(initialPreferences);
  const [saving, setSaving] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persistPref = useCallback(
    (key: string, value: boolean | string) => {
      // Debounce API calls
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      debounceRef.current = setTimeout(async () => {
        try {
          setSaving(true);
          await updatePreferences({ [key]: value });
        } catch (error) {
          console.error("[Preferences] Failed to save:", error);
          // Revert on error would be complex, log for now
        } finally {
          setSaving(false);
        }
      }, 500);
    },
    []
  );

  const selectLocale = (value: string) => {
    const locale = normalizeLocale(value);
    if (!locale || locale === currentLocale || switchingLocale) return;
    startLocaleTransition(async () => {
      // The account page is only shown to a signed-in user.
      await chooseLocale(locale, { signedIn: true });
      // Lu au clic (pas useSearchParams) : comme le sélecteur de l'en-tête.
      router.replace(`${pathname}${window.location.search}`, { locale });
    });
  };

  const updatePref = <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));

    if (key === "currency") {
      // Same path as the header switcher: cookie, display and account.
      void chooseCurrency(String(value), { signedIn: true });
      return;
    }

    // Map camelCase UI key to snake_case API key
    const apiKeyMap: Record<string, string> = {
      newsletterSubscribed: "newsletter_subscribed",
      pushNotifications: "push_notifications",
      smsNotifications: "sms_notifications",
    };

    persistPref(apiKeyMap[key] ?? key, value);
  };

  return (
    <div
      className={cn(
        "rounded-2xl border border-border/80 bg-white shadow-sm p-5 sm:p-6",
        className
      )}
    >
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-bold text-foreground">{t("title")}</h2>
        {(saving || switchingLocale) && (
          <span className="text-xs text-muted-foreground animate-pulse">
            {t("saving")}
          </span>
        )}
      </div>

      <div className="space-y-4">
        {/* Newsletter */}
        <ToggleSwitch
          checked={prefs.newsletterSubscribed}
          onChange={(val) => updatePref("newsletterSubscribed", val)}
          label={t("newsletter")}
          description={t("newsletterDescription")}
        />

        {/* Push Notifications */}
        <ToggleSwitch
          checked={prefs.pushNotifications}
          onChange={(val) => updatePref("pushNotifications", val)}
          label={t("push")}
          description={t("pushDescription")}
        />

        {/* SMS */}
        <ToggleSwitch
          checked={prefs.smsNotifications}
          onChange={(val) => updatePref("smsNotifications", val)}
          label={t("sms")}
          description={t("smsDescription")}
        />

        {/* Divider */}
        <div className="border-t border-border-light" />

        {/* Language */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Globe size={16} />
            </div>
            <span className="text-sm font-medium text-foreground">{t("language")}</span>
          </div>
          <select
            value={currentLocale}
            onChange={(e) => selectLocale(e.target.value)}
            disabled={switchingLocale}
            className="h-9 rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground
              focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary
              transition-all duration-200 cursor-pointer"
            aria-label={t("language")}
          >
            {LOCALES.map((locale) => (
              <option key={locale} value={locale} lang={locale}>
                {LOCALE_META[locale].label}
              </option>
            ))}
          </select>
        </div>

        {/* Currency */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Coins size={16} />
            </div>
            <span className="text-sm font-medium text-foreground">{t("currency")}</span>
          </div>
          <select
            value={prefs.currency}
            onChange={(e) => updatePref("currency", e.target.value)}
            className="h-9 rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground
              focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary
              transition-all duration-200 cursor-pointer"
            aria-label={t("currency")}
          >
            {currencyOptions.map((c) => (
              <option key={c.code} value={c.code}>
                {currencyOptionLabel(c)}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

export { PreferencesCard };

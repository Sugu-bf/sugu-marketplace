"use client";

import { Fragment, useId, useTransition } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown, Coins } from "@/components/icons";
import { cn } from "@/lib/utils";
import { useCurrency } from "./CurrencyProvider";
import type { CurrencyInfo } from "./currency-store";

/** Devises hors d'Afrique : séparées des devises africaines dans la liste. */
const NON_AFRICAN = new Set(["EUR", "USD", "GBP", "CHF", "CAD", "CNY", "JPY"]);

export function currencyOptionLabel(currency: Pick<CurrencyInfo, "code" | "symbol">): string {
  return currency.symbol && currency.symbol !== currency.code ? `${currency.code} · ${currency.symbol}` : currency.code;
}

interface CurrencySwitcherProps {
  className?: string;
  /** "compact" : le code seul (en-tête) ; "full" : « XOF · F CFA » (menu mobile). */
  variant?: "compact" | "full";
}

/**
 * Sélecteur de la devise d'affichage, à côté du sélecteur de langue.
 * Indépendant de la langue. Liste dans l'ordre de l'API (devises africaines
 * d'abord), un séparateur avant l'euro et le dollar. Masqué tant qu'aucune
 * autre devise que le FCFA n'est proposée.
 *
 * Un <select> natif (invisible, posé sur l'étiquette) : clavier, lecteurs
 * d'écran et mobiles le gèrent sans code.
 */
export function CurrencySwitcher({ className, variant = "compact" }: CurrencySwitcherProps) {
  const t = useTranslations("currency.switcher");
  const { currency, currencies, setCurrency } = useCurrency();
  const [pending, startTransition] = useTransition();
  const id = useId();

  if (currencies.length < 2) return null;

  const active = currencies.find((c) => c.code === currency) ?? currencies[0];

  function select(code: string) {
    if (code === currency || pending) return;
    startTransition(async () => {
      await setCurrency(code);
    });
  }

  return (
    <div
      className={cn(
        "relative inline-flex items-center gap-1 rounded text-sm font-medium focus-within:ring-2 focus-within:ring-primary",
        pending && "opacity-60",
        className,
      )}
      title={t("hint")}
    >
      <Coins aria-hidden className="h-4 w-4 text-muted-foreground" />
      <span aria-hidden>{variant === "full" ? currencyOptionLabel(active) : active.code}</span>
      <ChevronDown aria-hidden className="h-3 w-3 opacity-70" />
      <label htmlFor={id} className="sr-only">
        {t("label")}
      </label>
      <select
        id={id}
        value={active.code}
        onChange={(e) => select(e.target.value)}
        disabled={pending}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      >
        {currencies.map((c, index) => {
          const separator = index > 0 && NON_AFRICAN.has(c.code) && !NON_AFRICAN.has(currencies[index - 1].code);
          return (
            <Fragment key={c.code}>
              {separator && (
                <option disabled value="" data-separator>
                  ──────────
                </option>
              )}
              <option value={c.code} className="text-foreground">
                {currencyOptionLabel(c)}
              </option>
            </Fragment>
          );
        })}
      </select>
    </div>
  );
}

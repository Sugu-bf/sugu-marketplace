"use client";

import { useCallback, useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { formatConvertedMoney, formatMoney } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { useCurrency } from "./CurrencyProvider";

/**
 * Conservé pour les appels existants (catalogue « browse », paiement
 * « pay ») : le rendu est le même dans les deux cas. Avec une autre devise
 * que le FCFA, seul le montant converti s'affiche — jamais le FCFA à côté
 * (décision produit 2026-12-08). Le paiement reste débité en FCFA ; la
 * mention « Montant indicatif, payé en FCFA » reste en info-bulle et pour
 * les lecteurs d'écran.
 */
export type PriceMode = "browse" | "pay";

export interface Money {
  /** Le montant FCFA, toujours (« 12 500 F CFA »), pour les métadonnées. */
  xof: string;
  /** L'équivalent indicatif (« ≈ 15,20 $ »), ou null en FCFA. */
  approx: string | null;
  /** Le seul texte affiché : l'équivalent si une devise est choisie, sinon le FCFA. */
  primary: string;
}

export interface UseMoney {
  /** Vrai quand une autre devise que le FCFA est choisie (et proposée). */
  converted: boolean;
  currency: string;
  /** Les textes d'un montant XOF. */
  money: (amountXof: number, mode?: PriceMode) => Money;
  /** Le texte affiché, pour une phrase ou un libellé : « ≈ 15,20 $ » ou « 12 500 F CFA ». */
  text: (amountXof: number, mode?: PriceMode) => string;
  /** « Montant indicatif, payé en FCFA » (traduit). */
  indicativeLabel: string;
}

/**
 * Les montants dans la devise d'affichage. Rendu serveur et hydratation :
 * FCFA seul ; la conversion n'apparaît qu'ensuite (voir CurrencyProvider).
 */
export function useMoney(): UseMoney {
  const locale = useLocale();
  const t = useTranslations("currency");
  const { currency, rate, decimals, converted } = useCurrency();

  const money = useCallback(
    (amountXof: number): Money => {
      const xof = formatMoney(amountXof, { locale });
      if (!converted) return { xof, approx: null, primary: xof };
      const approx = formatConvertedMoney(amountXof, { locale, currency, rate, decimals });
      return { xof, approx, primary: approx };
    },
    [locale, currency, rate, decimals, converted],
  );

  const indicativeLabel = t("indicative");

  return useMemo(
    () => ({
      converted,
      currency,
      money,
      text: (amountXof: number) => money(amountXof).primary,
      indicativeLabel,
    }),
    [converted, currency, money, indicativeLabel],
  );
}

export interface PriceProps {
  /** Le montant en FCFA (monnaie de compte). */
  amountXof: number;
  mode?: PriceMode;
  /** Classe du conteneur (seulement quand un équivalent est affiché). */
  className?: string;
  /** Préfixe du montant (« - » d'une remise). */
  sign?: string;
}

/**
 * Le seul composant d'affichage d'un prix. En FCFA (choix par défaut), rend
 * exactement le texte d'avant : « 12 500 F CFA ». Avec une autre devise,
 * rend le montant converti seul (« ≈ 19,07 $ »), avec la mention « Montant
 * indicatif, payé en FCFA » en info-bulle et pour les lecteurs d'écran.
 */
export function Price({ amountXof, mode = "browse", className, sign = "" }: PriceProps) {
  const { money, indicativeLabel } = useMoney();
  const m = money(amountXof);

  if (!m.approx) return <>{`${sign}${m.primary}`}</>;

  return (
    <span className={cn("inline", className)} title={indicativeLabel} data-price-mode={mode}>
      <span>{`${sign}${m.primary}`}</span>
      <span className="sr-only">{` (${indicativeLabel})`}</span>
    </span>
  );
}

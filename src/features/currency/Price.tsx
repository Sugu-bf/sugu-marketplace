"use client";

import { useCallback, useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { formatConvertedMoney, formatMoney } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { useCurrency } from "./CurrencyProvider";

/**
 * « browse » : catalogue, fiche produit, cartes, panier, favoris, achat
 * groupé, boutiques — l'équivalent d'abord, le FCFA ensuite (plus petit).
 * « pay » : checkout, paiement, factures, commandes — le FCFA d'abord,
 * l'équivalent ensuite.
 */
export type PriceMode = "browse" | "pay";

export interface Money {
  /** Le montant FCFA, toujours (« 12 500 F CFA »). */
  xof: string;
  /** L'équivalent indicatif (« ≈ 15,20 $ »), ou null en FCFA. */
  approx: string | null;
  /** Ce qui s'affiche en premier selon le mode. */
  primary: string;
  /** Ce qui s'affiche en second, ou null en FCFA. */
  secondary: string | null;
}

export interface UseMoney {
  /** Vrai quand une autre devise que le FCFA est choisie (et proposée). */
  converted: boolean;
  currency: string;
  /** Les deux textes d'un montant XOF, dans l'ordre du mode. */
  money: (amountXof: number, mode?: PriceMode) => Money;
  /** Un texte seul, pour une phrase ou un libellé : « ≈ 15,20 $ (12 500 F CFA) ». */
  text: (amountXof: number, mode?: PriceMode) => string;
  /** Le FCFA seul (montant payé). */
  xof: (amountXof: number) => string;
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
    (amountXof: number, mode: PriceMode = "browse"): Money => {
      const xof = formatMoney(amountXof, { locale });
      if (!converted) return { xof, approx: null, primary: xof, secondary: null };
      const approx = formatConvertedMoney(amountXof, { locale, currency, rate, decimals });
      return mode === "browse"
        ? { xof, approx, primary: approx, secondary: xof }
        : { xof, approx, primary: xof, secondary: approx };
    },
    [locale, currency, rate, decimals, converted],
  );

  const indicativeLabel = t("indicative");

  return useMemo(
    () => ({
      converted,
      currency,
      money,
      text: (amountXof: number, mode: PriceMode = "browse") => {
        const m = money(amountXof, mode);
        return m.secondary ? `${m.primary} (${m.secondary})` : m.primary;
      },
      xof: (amountXof: number) => formatMoney(amountXof, { locale }),
      indicativeLabel,
    }),
    [converted, currency, money, locale, indicativeLabel],
  );
}

export interface PriceProps {
  /** Le montant en FCFA (monnaie de compte). */
  amountXof: number;
  mode?: PriceMode;
  /** Classe du conteneur (seulement quand un équivalent est affiché). */
  className?: string;
  /** Classe du montant secondaire (par défaut : plus petit, moins appuyé). */
  secondaryClassName?: string;
  /** N'affiche que le premier montant (prix barré, place réduite). */
  single?: boolean;
  /** Préfixe des deux montants (« - » d'une remise). */
  sign?: string;
}

/**
 * Le seul composant d'affichage d'un prix. En FCFA (choix par défaut), rend
 * exactement le texte d'avant : « 12 500 F CFA ». Avec une autre devise,
 * ajoute l'équivalent indicatif, avec la mention « Montant indicatif, payé
 * en FCFA » en info-bulle et pour les lecteurs d'écran.
 */
export function Price({ amountXof, mode = "browse", className, secondaryClassName, single = false, sign = "" }: PriceProps) {
  const { money, indicativeLabel } = useMoney();
  const m = money(amountXof, mode);

  if (!m.secondary) return <>{`${sign}${m.primary}`}</>;

  return (
    <span className={cn("inline", className)} title={indicativeLabel} data-price-mode={mode}>
      <span>{`${sign}${m.primary}`}</span>
      {!single && (
        <>
          {" "}
          <span className={cn("whitespace-nowrap text-[0.75em] font-normal opacity-75", secondaryClassName)}>
            {`${sign}${m.secondary}`}
          </span>
        </>
      )}
      <span className="sr-only">{` (${indicativeLabel})`}</span>
    </span>
  );
}

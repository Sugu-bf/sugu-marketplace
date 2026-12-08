"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { DEFAULT_CURRENCY } from "@/i18n/locales";
import { hasAuthSession } from "@/features/auth/services/auth-service";
import {
  getServerSnapshot,
  getSnapshot,
  loadCurrencies,
  resolveActiveCurrency,
  SERVER_STATE,
  subscribe,
  XOF_INFO,
  type CurrencyInfo,
  type CurrencyState,
} from "./currency-store";
import { chooseCurrency } from "./currency-preference";

export interface CurrencyContextValue {
  /** La devise affichée (la devise choisie si elle est proposée, sinon XOF). */
  currency: string;
  /** Unités de `currency` pour 1 XOF. */
  rate: number;
  /** Chiffres après la virgule de `currency`. */
  decimals: number;
  /** Les devises proposées, dans l'ordre de l'API (XOF seul tant qu'inconnues). */
  currencies: CurrencyInfo[];
  /** Vrai quand un équivalent est affiché à côté du FCFA. */
  converted: boolean;
  setCurrency: (currency: string) => Promise<void>;
}

function setCurrency(currency: string): Promise<void> {
  return chooseCurrency(currency, { signedIn: hasAuthSession() });
}

export function deriveCurrencyValue(snapshot: CurrencyState): CurrencyContextValue {
  const active = resolveActiveCurrency(snapshot);
  return {
    currency: active.code,
    rate: active.rate,
    decimals: active.decimals,
    currencies: snapshot.currencies ?? [XOF_INFO],
    converted: active.code !== DEFAULT_CURRENCY,
    setCurrency,
  };
}

const SERVER_VALUE = deriveCurrencyValue(SERVER_STATE);

const CurrencyContext = createContext<CurrencyContextValue>(SERVER_VALUE);

/**
 * Fournit la devise d'affichage. Le rendu serveur et le premier rendu du
 * client sont toujours en FCFA ; la devise choisie s'applique juste après
 * l'hydratation (pas d'écart d'hydratation, pages statiques conservées).
 */
export function CurrencyProvider({ children }: { children: ReactNode }) {
  const locale = useLocale();
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    void loadCurrencies(locale);
  }, [locale]);

  const value = useMemo(() => deriveCurrencyValue(snapshot), [snapshot]);
  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

const noopSubscribe = () => () => {};

/**
 * La devise d'affichage ; en dehors du fournisseur : le FCFA seul.
 *
 * Pendant l'hydratation, toujours la valeur du rendu serveur : la liste des
 * devises peut arriver avant qu'une zone <Suspense> (l'en-tête) ait fini de
 * s'hydrater, et la rendre aussitôt créerait un écart d'hydratation.
 */
export function useCurrency(): CurrencyContextValue {
  const value = useContext(CurrencyContext);
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  return hydrated ? value : SERVER_VALUE;
}

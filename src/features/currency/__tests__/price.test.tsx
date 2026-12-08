// @vitest-environment jsdom
/**
 * <Price> : le FCFA reste la monnaie payée. En XOF rien ne change ; avec
 * une autre devise proposée, l'équivalent « ≈ » vient en premier en
 * navigation et en second au paiement. Le rendu serveur est toujours en FCFA.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";

const apiGet = vi.fn();
const apiPatch = vi.fn(async () => ({ data: {} }));
vi.mock("@/lib/api/client", () => ({
  api: { get: (...args: unknown[]) => apiGet(...args), patch: (...args: unknown[]) => apiPatch(...(args as [])) },
}));
vi.mock("@/features/auth/services/auth-service", () => ({ hasAuthSession: () => false }));

import { CurrencyProvider, useCurrency } from "../CurrencyProvider";
import { Price, useMoney } from "../Price";
import { CURRENCIES_CACHE_KEY, resetCurrencyStoreForTests } from "../currency-store";

const CURRENCIES = [
  { code: "XOF", name: "Franc CFA (UEMOA)", symbol: "F CFA", decimals: 0, rate: 1, fixed: true, updated_at: null },
  { code: "XAF", name: "Franc CFA (CEMAC)", symbol: "FCFA", decimals: 0, rate: 1, fixed: true, updated_at: null },
  { code: "NGN", name: "Naira", symbol: "₦", decimals: 2, rate: 2.6, fixed: false, updated_at: "2026-12-08T06:00:00Z" },
  { code: "EUR", name: "Euro", symbol: "€", decimals: 2, rate: 0.00152449, fixed: true, updated_at: null },
  { code: "USD", name: "Dollar américain", symbol: "$", decimals: 2, rate: 0.00178, fixed: false, updated_at: "2026-12-08T06:00:00Z" },
];

const norm = (s: string | null | undefined) => (s ?? "").replace(/[  ]/g, " ");

function setCookie(value: string | null) {
  document.cookie = value
    ? `sugu_currency=${value}; Path=/`
    : "sugu_currency=; Path=/; Max-Age=0";
}

beforeEach(() => {
  resetCurrencyStoreForTests();
  setCookie(null);
  window.sessionStorage.clear();
  window.localStorage.clear();
  apiGet.mockReset();
  apiGet.mockResolvedValue({ data: { success: true, data: { base: "XOF", default: "XOF", currencies: CURRENCIES } } });
});

afterEach(() => {
  setCookie(null);
});

function renderPrice(ui: React.ReactElement) {
  return render(<CurrencyProvider>{ui}</CurrencyProvider>);
}

describe("Price", () => {
  it("renders the FCFA text alone outside the provider", () => {
    const { container } = render(<p data-testid="p"><Price amountXof={12_500} /></p>);
    expect(norm(container.textContent)).toBe("12 500 F CFA");
    expect(container.querySelector("[title]")).toBeNull();
  });

  it("changes nothing visually when XOF is chosen", async () => {
    setCookie("XOF");
    const { container } = renderPrice(<p><Price amountXof={12_500} /></p>);
    await waitFor(() => expect(apiGet).toHaveBeenCalledTimes(1));
    expect(norm(container.textContent)).toBe("12 500 F CFA");
    expect(container.querySelector("[title]")).toBeNull();
  });

  it("browse mode: the equivalent first, FCFA second, with the indicative mention", async () => {
    setCookie("USD");
    const { container } = renderPrice(<p><Price amountXof={12_500} mode="browse" /></p>);
    const wrapper = await waitFor(() => {
      const el = container.querySelector("[data-price-mode=browse]");
      expect(el).not.toBeNull();
      return el as HTMLElement;
    });
    const [primary, secondary] = Array.from(wrapper.children) as HTMLElement[];
    expect(norm(primary.textContent)).toBe("≈ 22,25 $");
    expect(norm(secondary.textContent)).toBe("12 500 F CFA");
    expect(wrapper).toHaveAttribute("title", "Montant indicatif, payé en FCFA");
    expect(screen.getByText(/Montant indicatif, payé en FCFA/)).toHaveClass("sr-only");
  });

  it("pay mode: FCFA first, the equivalent second", async () => {
    setCookie("EUR");
    const { container } = renderPrice(<p><Price amountXof={655_957} mode="pay" /></p>);
    const wrapper = await waitFor(() => {
      const el = container.querySelector("[data-price-mode=pay]");
      expect(el).not.toBeNull();
      return el as HTMLElement;
    });
    const [primary, secondary] = Array.from(wrapper.children) as HTMLElement[];
    expect(norm(primary.textContent)).toBe("655 957 F CFA");
    expect(norm(secondary.textContent)).toBe("≈ 1 000,00 €");
  });

  it("falls back to FCFA when the chosen currency is not offered", async () => {
    setCookie("JPY");
    let seen: ReturnType<typeof useCurrency> | null = null;
    function Probe() {
      seen = useCurrency();
      return null;
    }
    const { container } = renderPrice(
      <p>
        <Price amountXof={12_500} />
        <Probe />
      </p>,
    );
    await waitFor(() => expect(seen?.currencies.length).toBe(CURRENCIES.length));
    expect(seen!.currency).toBe("XOF");
    expect(seen!.converted).toBe(false);
    expect(norm(container.textContent)).toBe("12 500 F CFA");
  });

  it("falls back to FCFA when the rates cannot be loaded", async () => {
    setCookie("USD");
    apiGet.mockRejectedValue(new Error("offline"));
    const { container } = renderPrice(<p><Price amountXof={12_500} /></p>);
    await waitFor(() => expect(apiGet).toHaveBeenCalled());
    await act(async () => {});
    expect(norm(container.textContent)).toBe("12 500 F CFA");
  });

  it("uses the cached rates (1 h) without calling the API again", async () => {
    window.sessionStorage.setItem(
      CURRENCIES_CACHE_KEY,
      JSON.stringify({ locale: "fr", fetchedAt: Date.now(), currencies: CURRENCIES }),
    );
    setCookie("NGN");
    const { container } = renderPrice(<p><Price amountXof={1000} /></p>);
    await waitFor(() => expect(container.querySelector("[data-price-mode=browse]")).not.toBeNull());
    expect(norm(container.textContent)).toContain("≈ 2 600,00 ₦");
    expect(apiGet).not.toHaveBeenCalled();
  });

  it("renders FCFA on the server whatever the cookie says (no hydration mismatch)", () => {
    setCookie("USD");
    window.sessionStorage.setItem(
      CURRENCIES_CACHE_KEY,
      JSON.stringify({ locale: "fr", fetchedAt: Date.now(), currencies: CURRENCIES }),
    );
    const html = renderToString(
      <CurrencyProvider>
        <p><Price amountXof={12_500} /></p>
      </CurrencyProvider>,
    );
    expect(norm(html)).toBe("<p>12 500 F CFA</p>");
  });
});

describe("useMoney", () => {
  it("gives one text for sentences and labels, in the mode's order", async () => {
    setCookie("USD");
    let money: ReturnType<typeof useMoney> | null = null;
    function Probe() {
      money = useMoney();
      return null;
    }
    renderPrice(<Probe />);
    await waitFor(() => expect(money?.converted).toBe(true));
    expect(norm(money!.text(12_500))).toBe("≈ 22,25 $ (12 500 F CFA)");
    expect(norm(money!.text(12_500, "pay"))).toBe("12 500 F CFA (≈ 22,25 $)");
    expect(norm(money!.xof(12_500))).toBe("12 500 F CFA");
  });
});

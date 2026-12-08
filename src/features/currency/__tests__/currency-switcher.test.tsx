// @vitest-environment jsdom
/**
 * Le sélecteur de devise : devises africaines d'abord (ordre de l'API), un
 * séparateur avant l'euro, accessible au clavier (select natif étiqueté),
 * masqué tant que seul le FCFA est proposé.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const apiGet = vi.fn();
vi.mock("@/lib/api/client", () => ({
  api: { get: (...args: unknown[]) => apiGet(...args), patch: vi.fn(async () => ({ data: {} })) },
}));
vi.mock("@/features/auth/services/auth-service", () => ({ hasAuthSession: () => false }));

import { CurrencyProvider } from "../CurrencyProvider";
import { CurrencySwitcher } from "../CurrencySwitcher";
import { readCurrencyCookie, resetCurrencyStoreForTests } from "../currency-store";

const row = (code: string, symbol: string, decimals = 2, rate = 0.001) => ({
  code,
  name: code,
  symbol,
  decimals,
  rate,
  fixed: false,
  updated_at: null,
});

const CURRENCIES = [
  row("XOF", "F CFA", 0, 1),
  row("XAF", "FCFA", 0, 1),
  row("NGN", "₦"),
  row("GHS", "GH₵"),
  row("MAD", "DH"),
  row("EUR", "€", 2, 0.00152449),
  row("USD", "$", 2, 0.00178),
];

beforeEach(() => {
  resetCurrencyStoreForTests();
  document.cookie = "sugu_currency=; Path=/; Max-Age=0";
  window.sessionStorage.clear();
  window.localStorage.clear();
  apiGet.mockReset();
  apiGet.mockResolvedValue({ data: { success: true, data: { currencies: CURRENCIES } } });
});

describe("CurrencySwitcher", () => {
  it("lists African currencies first, then a separator, then EUR and USD", async () => {
    render(
      <CurrencyProvider>
        <CurrencySwitcher />
      </CurrencyProvider>,
    );
    const select = await screen.findByRole("combobox", { name: "Devise d'affichage" });
    const options = Array.from(select.querySelectorAll("option"));
    const labels = options.map((o) => (o.disabled ? "---" : o.textContent));
    expect(labels).toEqual(["XOF · F CFA", "XAF · FCFA", "NGN · ₦", "GHS · GH₵", "MAD · DH", "---", "EUR · €", "USD · $"]);
    expect(select).toHaveValue("XOF");
  });

  it("is hidden while only FCFA is offered", async () => {
    apiGet.mockRejectedValue(new Error("offline"));
    const { container } = render(
      <CurrencyProvider>
        <CurrencySwitcher />
      </CurrencyProvider>,
    );
    await waitFor(() => expect(apiGet).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it("selecting a currency stores it and updates the display", async () => {
    render(
      <CurrencyProvider>
        <CurrencySwitcher />
      </CurrencyProvider>,
    );
    const select = await screen.findByRole("combobox", { name: "Devise d'affichage" });
    await userEvent.selectOptions(select, "USD");
    await waitFor(() => expect(select).toHaveValue("USD"));
    expect(readCurrencyCookie()).toBe("USD");
    expect(window.localStorage.getItem("sugu.currency.pending")).toBe("USD");
  });
});

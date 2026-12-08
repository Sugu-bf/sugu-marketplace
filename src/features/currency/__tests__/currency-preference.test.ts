// @vitest-environment jsdom
/**
 * La devise suit la règle de la langue : le dernier choix explicite gagne ;
 * un choix fait déconnecté est enregistré sur le compte à la connexion
 * suivante ; sinon la devise du compte s'applique. La langue n'y touche pas.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthUser } from "@/lib/api/auth";

const apiPatch = vi.fn<(url: string, options: { body: Record<string, unknown> }) => Promise<unknown>>(async () => ({ data: {} }));
vi.mock("@/lib/api/client", () => ({
  api: { patch: (url: string, options: { body: Record<string, unknown> }) => apiPatch(url, options), get: vi.fn() },
}));

import { chooseCurrency, reconcileCurrency } from "../currency-preference";
import { getSnapshot, readCurrencyCookie, resetCurrencyStoreForTests } from "../currency-store";
import { chooseLocale } from "@/features/i18n/locale-preference";

function user(prefs?: Partial<NonNullable<AuthUser["preferences_locale"]>> & { currency_chosen?: boolean }): AuthUser {
  return {
    id: "1",
    name: "Awa",
    email: null,
    created_at: "2026-01-01",
    preferences_locale: prefs
      ? { locale: "fr", locale_chosen: true, currency: "XOF", timezone: "Africa/Ouagadougou", ...prefs }
      : undefined,
  } as AuthUser;
}

function clearCookies() {
  document.cookie = "sugu_currency=; Path=/; Max-Age=0";
  document.cookie = "NEXT_LOCALE=; Path=/; Max-Age=0";
}

beforeEach(() => {
  resetCurrencyStoreForTests();
  clearCookies();
  window.localStorage.clear();
  apiPatch.mockReset();
  apiPatch.mockResolvedValue({ data: {} });
});

describe("chooseCurrency", () => {
  it("signed out: writes the cookie, shows it at once and keeps it pending", async () => {
    await chooseCurrency("usd", { signedIn: false });
    expect(readCurrencyCookie()).toBe("USD");
    expect(getSnapshot().chosen).toBe("USD");
    expect(window.localStorage.getItem("sugu.currency.pending")).toBe("USD");
    expect(apiPatch).not.toHaveBeenCalled();
  });

  it("signed in: saves it on the account", async () => {
    await chooseCurrency("EUR", { signedIn: true });
    expect(apiPatch).toHaveBeenCalledWith(expect.stringContaining("/api/v1/web-auth/preferences"), { body: { currency: "EUR" } });
    expect(window.localStorage.getItem("sugu.currency.pending")).toBeNull();
  });

  it("is independent from the language", async () => {
    await chooseCurrency("USD", { signedIn: false });
    await chooseLocale("en", { signedIn: false });
    expect(readCurrencyCookie()).toBe("USD");
    expect(document.cookie).toContain("NEXT_LOCALE=en");
  });
});

describe("reconcileCurrency", () => {
  it("a choice made signed out is saved on the account at the next login", async () => {
    await chooseCurrency("NGN", { signedIn: false });
    const shown = await reconcileCurrency(user({ currency: "XOF" }));
    expect(apiPatch).toHaveBeenCalledWith(expect.any(String), { body: { currency: "NGN" } });
    expect(window.localStorage.getItem("sugu.currency.pending")).toBeNull();
    expect(shown).toBeNull(); // déjà affichée
    expect(readCurrencyCookie()).toBe("NGN");
  });

  it("otherwise the account's currency is applied after login", async () => {
    const shown = await reconcileCurrency(user({ currency: "EUR" }));
    expect(shown).toBe("EUR");
    expect(readCurrencyCookie()).toBe("EUR");
    expect(getSnapshot().chosen).toBe("EUR");
    expect(apiPatch).not.toHaveBeenCalled();
  });

  it("does nothing when the account and the browser agree", async () => {
    document.cookie = "sugu_currency=USD; Path=/";
    expect(await reconcileCurrency(user({ currency: "USD" }))).toBeNull();
    expect(apiPatch).not.toHaveBeenCalled();
  });

  it("an account that never chose keeps the browser's choice", async () => {
    document.cookie = "sugu_currency=USD; Path=/";
    expect(await reconcileCurrency(user({ currency: "XOF", currency_chosen: false }))).toBeNull();
    expect(apiPatch).toHaveBeenCalledWith(expect.any(String), { body: { currency: "USD" } });
    expect(readCurrencyCookie()).toBe("USD");
  });

  it("keeps the pending choice when the account cannot be reached", async () => {
    await chooseCurrency("GHS", { signedIn: false });
    apiPatch.mockRejectedValue(new Error("offline"));
    await reconcileCurrency(user({ currency: "XOF" }));
    expect(window.localStorage.getItem("sugu.currency.pending")).toBe("GHS");
  });
});

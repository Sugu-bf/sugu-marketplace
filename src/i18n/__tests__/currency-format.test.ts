/**
 * Conversion d'un montant FCFA vers la devise d'affichage : taux = unités de
 * la devise pour 1 XOF, arrondi aux décimales de la devise (docs/CURRENCIES.md).
 */
import { describe, expect, it } from "vitest";
import { convertFromXof, formatConvertedMoney, formatMoney } from "@/i18n/format";

const EUR_RATE = 1 / 655.957;
const nbsp = (s: string) => s.replace(/[  ]/g, " ");

describe("convertFromXof", () => {
  it("multiplies by the rate and rounds to the currency's decimals", () => {
    expect(convertFromXof(12_500, 0.00178, 2)).toBe(22.25);
    expect(convertFromXof(10_000, 0.00152449, 2)).toBe(15.24);
    expect(convertFromXof(655_957, EUR_RATE, 2)).toBe(1000);
  });

  it("rounds half up despite binary floating point", () => {
    // 1 005 × 0,001 = 1,005 (1,00499999… en binaire) → 1,01
    expect(convertFromXof(1005, 0.001, 2)).toBe(1.01);
    expect(convertFromXof(1004, 0.001, 2)).toBe(1);
  });

  it("supports currencies without decimals", () => {
    expect(convertFromXof(1000, 15.37, 0)).toBe(15_370);
    expect(convertFromXof(1001, 1.5, 0)).toBe(1502);
  });

  it("returns 0 for an unusable amount or rate", () => {
    expect(convertFromXof(Number.NaN, 0.5, 2)).toBe(0);
    expect(convertFromXof(1000, 0, 2)).toBe(0);
    expect(convertFromXof(1000, -1, 2)).toBe(0);
  });
});

describe("formatConvertedMoney", () => {
  it("writes the approximate amount without any prefix in the screen's language", () => {
    expect(nbsp(formatConvertedMoney(12_500, { locale: "fr", currency: "USD", rate: 0.00178, decimals: 2 }))).toBe("22,25 $");
    expect(nbsp(formatConvertedMoney(12_500, { locale: "en", currency: "USD", rate: 0.00178, decimals: 2 }))).toBe("$22.25");
    expect(nbsp(formatConvertedMoney(655_957, { locale: "fr", currency: "EUR", rate: EUR_RATE, decimals: 2 }))).toBe(
      "1 000,00 €",
    );
  });

  it("shows FCFA unchanged for XOF", () => {
    expect(formatConvertedMoney(12_500, { locale: "fr", currency: "XOF", rate: 1, decimals: 0 })).toBe(
      formatMoney(12_500, { locale: "fr" }),
    );
  });
});

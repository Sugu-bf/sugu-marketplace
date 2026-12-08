// @vitest-environment jsdom
/**
 * UAT-008: the order was created on the server in 15 s, the browser had
 * stopped waiting ("Problème de connexion"), and the retry then failed on the
 * converted session (422) with no way to find the order.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ApiError } from "@/lib/api/errors";
import { api } from "@/lib/api/client";
import { buildApiUrl } from "@/lib/api/endpoints";
import {
  CHECKOUT_SESSION_CONVERTED,
  convertedCheckoutDestination,
  convertedCheckoutOf,
  isOrderOutcomeUnknown,
} from "../utils/order-recovery";
import { upstreamTimeoutMs, CHECKOUT_UPSTREAM_TIMEOUT_MS, UPSTREAM_TIMEOUT_MS } from "@/lib/server/upstream-timeout";
import { API_CHECKOUT_MUTATION_TIMEOUT_MS } from "@/lib/api/config";
import type { CheckoutSessionApi, DeliveryPartner } from "../api/checkout.types";

const { push, updateCheckoutSession, placeOrder } = vi.hoisted(() => ({
  push: vi.fn(),
  updateCheckoutSession: vi.fn(),
  placeOrder: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/features/account", () => ({
  fetchAddresses: vi.fn().mockResolvedValue([]),
  createAddress: vi.fn(),
}));
vi.mock("@/features/checkout/api/checkout.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/checkout/api/checkout.api")>()),
  updateCheckoutSession,
  placeOrder,
}));

import { CheckoutOrchestrator } from "../components/CheckoutOrchestrator";
import { useToast } from "@/features/toast/toast-store";
import { onCartChanged } from "@/features/cart/events/cart-events";

const ORDER_ID = "01KJA14C5FC6Y58Q8JX355NP1T";

function convertedError(data: Record<string, unknown> = { order_id: ORDER_ID, order_number: "SU-2026-000001", order_ids: [ORDER_ID] }) {
  return new ApiError({
    status: 422,
    code: "VALIDATION_ERROR",
    message: "Votre commande a déjà été enregistrée.",
    details: { code: CHECKOUT_SESSION_CONVERTED, data },
  });
}

describe("order-recovery helpers", () => {
  it("reads the converted session's order", () => {
    expect(convertedCheckoutOf(convertedError())).toEqual({
      orderId: ORDER_ID,
      orderNumber: "SU-2026-000001",
      orderIds: [ORDER_ID],
    });
    expect(convertedCheckoutDestination(convertedCheckoutOf(convertedError())!)).toBe(
      `/track-order?order=${ORDER_ID}`,
    );
  });

  it("falls back to the first order, then to the orders page", () => {
    expect(convertedCheckoutOf(convertedError({ order_ids: ["A1", "B2"] }))?.orderId).toBe("A1");
    const none = convertedCheckoutOf(convertedError({ order_id: "../../admin" }))!;
    expect(none.orderId).toBeNull();
    expect(convertedCheckoutDestination(none)).toBe("/account/orders");
  });

  it("ignores other errors", () => {
    expect(convertedCheckoutOf(new ApiError({ status: 422, code: "VALIDATION_ERROR", message: "La session est expirée ou déjà convertie." }))).toBeNull();
    expect(convertedCheckoutOf(new Error("x"))).toBeNull();
  });

  it("tells an unanswered request apart from a refusal", () => {
    expect(isOrderOutcomeUnknown(new ApiError({ status: 0, code: "TIMEOUT", message: "t" }))).toBe(true);
    expect(isOrderOutcomeUnknown(new ApiError({ status: 0, code: "NETWORK_ERROR", message: "n" }))).toBe(true);
    expect(isOrderOutcomeUnknown(new ApiError({ status: 504, code: "SERVER_ERROR", message: "g" }))).toBe(true);
    expect(isOrderOutcomeUnknown(new ApiError({ status: 409, code: "CONFLICT", message: "c" }))).toBe(false);
    expect(isOrderOutcomeUnknown(convertedError())).toBe(false);
  });
});

describe("the API client keeps the envelope's code and data", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("on a 422 CHECKOUT_SESSION_CONVERTED", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: false,
            code: CHECKOUT_SESSION_CONVERTED,
            message: "Votre commande a déjà été enregistrée.",
            data: { order_id: ORDER_ID, order_number: "SU-2026-000001", order_ids: [ORDER_ID] },
          }),
          { status: 422, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    const error = await api.patch(buildApiUrl("/api/v1/checkout/sessions/x"), { body: {} }).catch((e: unknown) => e);

    expect(convertedCheckoutOf(error)?.orderId).toBe(ORDER_ID);
  });
});

describe("checkout mutations are given time", () => {
  it("the BFF waits 60 s for the checkout mutations, 15 s otherwise", () => {
    expect(upstreamTimeoutMs("POST", ["api", "v1", "checkout", "orders"])).toBe(CHECKOUT_UPSTREAM_TIMEOUT_MS);
    expect(upstreamTimeoutMs("PATCH", ["api", "v1", "checkout", "sessions", "x"])).toBe(CHECKOUT_UPSTREAM_TIMEOUT_MS);
    expect(upstreamTimeoutMs("POST", ["api", "v1", "checkout", "sessions"])).toBe(CHECKOUT_UPSTREAM_TIMEOUT_MS);
    expect(upstreamTimeoutMs("GET", ["api", "v1", "checkout", "sessions", "x"])).toBe(UPSTREAM_TIMEOUT_MS);
    expect(upstreamTimeoutMs("POST", ["api", "v1", "cart", "items"])).toBe(UPSTREAM_TIMEOUT_MS);
    expect(CHECKOUT_UPSTREAM_TIMEOUT_MS).toBeGreaterThanOrEqual(60_000);
  });

  it("the browser waits longer than the BFF, so it gets the BFF's answer", () => {
    expect(API_CHECKOUT_MUTATION_TIMEOUT_MS).toBeGreaterThan(CHECKOUT_UPSTREAM_TIMEOUT_MS);
  });
});

// ─── The checkout page ───────────────────────────────────────

const session: CheckoutSessionApi = {
  id: "01KJA14C5FC6Y58Q8JX355NP1S",
  status: "active",
  currency: "XOF",
  totals: {
    subtotal: 2500,
    discount_amount: 0,
    tax_amount: 0,
    shipping_amount: 1500,
    fees_amount: 0,
    grand_total: 4000,
    currency: "XOF",
  },
  warnings: null,
  expires_at: "2026-12-04T23:00:00Z",
  shipping_address: {
    full_name: "Acheteur UAT",
    phone: "+22670000000",
    line1: "Rue 1",
    city: "Ouagadougou",
    zone_id: "Z1",
  },
  shipping_partner_id: "P1",
  shipping_rate_id: "R1",
  shipping_zone_id: "Z1",
};

const partners: DeliveryPartner[] = [
  {
    id: "P1",
    name: "UAT Express",
    code: "uat-express",
    logo_url: null,
    contact_phone: null,
    rating_avg: 0,
    rating_count: 0,
    capabilities: [],
    services: [],
    rates: [
      {
        id: "R1",
        zone_id: "Z1",
        zone_name: "UAT Koulouba",
        service_id: null,
        service_name: "Standard",
        service_code: "standard",
        flat_amount: 1500,
        currency: "XOF",
        min_weight_grams: null,
        max_weight_grams: null,
        cod_supported: true,
      },
    ],
  },
];

function renderCheckout() {
  return render(
    <CheckoutOrchestrator session={session} partners={partners} zones={[]} sessionId={session.id} initialPaymentMethod="cod" />,
  );
}

const placeButton = () => screen.getByRole("button", { name: /Procéder au paiement/ });

describe("CheckoutOrchestrator recovers an order already placed", () => {
  beforeEach(() => {
    push.mockReset();
    updateCheckoutSession.mockReset().mockResolvedValue(session);
    placeOrder.mockReset();
    useToast.setState({ toasts: [] } as never);
  });

  it("sends the buyer to the order when the session is already converted (PATCH)", async () => {
    updateCheckoutSession.mockRejectedValue(convertedError());
    const cartChanged = vi.fn();
    const stop = onCartChanged(cartChanged);

    renderCheckout();
    fireEvent.click(placeButton());

    await waitFor(() => expect(push).toHaveBeenCalledWith(`/track-order?order=${ORDER_ID}`));
    expect(placeOrder).not.toHaveBeenCalled();
    expect(cartChanged).toHaveBeenCalled();
    expect(useToast.getState().toasts.map((t) => t.message)).toContain("Votre commande a bien été enregistrée.");
    expect(screen.queryByText(/Problème de connexion/)).toBeNull();
    stop();
  });

  it("sends the buyer to their orders when the converted answer names none (POST)", async () => {
    placeOrder.mockRejectedValue(convertedError({}));

    renderCheckout();
    fireEvent.click(placeButton());

    await waitFor(() => expect(push).toHaveBeenCalledWith("/account/orders"));
  });

  it("says the order may exist after an unanswered order request, with a link to the orders", async () => {
    placeOrder.mockRejectedValue(new ApiError({ status: 0, code: "TIMEOUT", message: "Délai dépassé" }));

    renderCheckout();
    fireEvent.click(placeButton());

    expect(await screen.findByText(/a peut-être bien été enregistrée/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Voir mes commandes/ })).toHaveAttribute("href", "/account/orders");
    expect(screen.queryByText(/Problème de connexion/)).toBeNull();
    expect(push).not.toHaveBeenCalled();
  });

  it("keeps the plain connection error when the session update got no answer (no order sent)", async () => {
    updateCheckoutSession.mockRejectedValue(new ApiError({ status: 0, code: "NETWORK_ERROR", message: "Réseau" }));

    renderCheckout();
    fireEvent.click(placeButton());

    expect(await screen.findByText(/Problème de connexion/)).toBeInTheDocument();
    expect(placeOrder).not.toHaveBeenCalled();
    expect(screen.queryByText(/a peut-être bien été enregistrée/)).toBeNull();
  });
});

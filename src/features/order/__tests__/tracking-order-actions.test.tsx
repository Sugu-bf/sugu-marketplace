// @vitest-environment jsdom
/**
 * The actions of the tracking page on an order — confirm the products of a
 * COD Mixte order, start one of its payments — are the buyer's only (P0-9).
 * They go out with the session of the buyer (the Web BFF adds its token), to
 * the URL of this order built by the page, and a refusal is told in the
 * page's words: never the backend's, which can name an internal step.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen, fireEvent, waitFor } from "@/test/render";
import { API_BASE_URL } from "@/lib/api/config";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

import { TrackingOrderSummary } from "../components/TrackingOrderSummary";
import type { TrackedOrder } from "../models/order";

const ORDER = "01jkqz3m5baxnp9c7hd2fewyr4";
const ORDER_URL = `${API_BASE_URL}/api/v1/public/orders/${ORDER}`;

const COD_MIXTE: NonNullable<TrackedOrder["codMixte"]> = {
  isCodMixte: true,
  deliveryFeePaid: false,
  productFeePaid: false,
  deliveryFeeAmount: 1000,
  productFeeAmount: 10000,
  deliveryFeePaidAt: null,
  productFeePaidAt: null,
  vendorConfirmedAt: "2026-10-21T09:00:00Z",
  payDeliveryFeeUrl: `${ORDER_URL}/pay-delivery-fee`,
  payProductFeeUrl: null,
  shipmentId: null,
  agencyAccepted: true,
  currentStep: "awaiting_delivery_payment",
};

function summary(codMixte: Partial<NonNullable<TrackedOrder["codMixte"]>> = {}) {
  return (
    <TrackingOrderSummary
      orderId={ORDER}
      orderNumber="SGU-2026-00042"
      items={[]}
      subtotal={10000}
      shippingCost={1000}
      shippingLabel={null}
      discount={0}
      total={11000}
      paymentMethod="COD Mixte"
      paymentStatus="cod_pending"
      codMixte={{ ...COD_MIXTE, ...codMixte }}
    />
  );
}

const fetchMock = vi.fn();
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

let location: { href: string };

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  location = { href: "" };
  vi.spyOn(window, "location", "get").mockReturnValue(location as unknown as Location);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Tracking — paying the delivery fee of a COD Mixte order", () => {
  it("starts the payment of this order with the session of the buyer, then goes to it", async () => {
    fetchMock.mockResolvedValue(json(200, { success: true, data: { payment_url: "https://app.ligdicash.com/checkout/abc" } }));
    renderWithProviders(summary());

    fireEvent.click(screen.getByRole("button", { name: /Payer les frais de livraison/ }));

    await waitFor(() => expect(location.href).toBe("https://app.ligdicash.com/checkout/abc"));
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${ORDER_URL}/pay-delivery-fee`);
    expect(init).toMatchObject({ method: "POST", credentials: "include" });
  });

  it("never posts to the URL the tracking payload carries", async () => {
    fetchMock.mockResolvedValue(json(200, { success: true, data: { payment_url: "https://app.ligdicash.com/checkout/abc" } }));
    renderWithProviders(summary({ payDeliveryFeeUrl: "https://psp.example.test/pay/xyz" }));

    fireEvent.click(screen.getByRole("button", { name: /Payer les frais de livraison/ }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock.mock.calls[0][0]).toBe(`${ORDER_URL}/pay-delivery-fee`);
  });

  it("tells a refusal in its own words, not the backend's", async () => {
    fetchMock.mockResolvedValue(json(422, { success: false, message: "Paiement non disponible à cette étape (awaiting_pickup)." }));
    renderWithProviders(summary());

    fireEvent.click(screen.getByRole("button", { name: /Payer les frais de livraison/ }));

    expect(await screen.findByText(/Le paiement n'a pas pu être lancé/)).toBeInTheDocument();
    expect(screen.queryByText(/awaiting_pickup/)).toBeNull();
    expect(location.href).toBe("");
  });

  it("says when the network failed", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    renderWithProviders(summary());

    fireEvent.click(screen.getByRole("button", { name: /Payer les frais de livraison/ }));

    expect(await screen.findByText("Erreur réseau. Veuillez réessayer.")).toBeInTheDocument();
  });

  it("starts the payment of the products of this order", async () => {
    fetchMock.mockResolvedValue(json(200, { success: true, data: { payment_url: "https://app.ligdicash.com/checkout/def" } }));
    renderWithProviders(
      summary({
        currentStep: "awaiting_product_payment",
        deliveryFeePaid: true,
        payDeliveryFeeUrl: null,
        payProductFeeUrl: `${ORDER_URL}/pay-product-fee`,
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: /Payer les produits/ }));

    await waitFor(() => expect(location.href).toBe("https://app.ligdicash.com/checkout/def"));
    expect(fetchMock.mock.calls[0][0]).toBe(`${ORDER_URL}/pay-product-fee`);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ credentials: "include" });
  });
});

describe("Tracking — confirming the products of a COD Mixte order", () => {
  const inspection = () =>
    summary({ currentStep: "awaiting_inspection", deliveryFeePaid: true, payDeliveryFeeUrl: null });

  it("confirms with the session of the buyer", async () => {
    fetchMock.mockResolvedValue(json(200, { success: true }));
    renderWithProviders(inspection());

    fireEvent.click(screen.getByRole("button", { name: "J'ai bien reçu mes produits" }));

    expect(await screen.findByText(/Réception confirmée/)).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${ORDER_URL}/verify-products`);
    expect(init).toMatchObject({ method: "POST", credentials: "include", body: JSON.stringify({ accepted: true }) });
  });

  it("tells someone else's refusal in its own words", async () => {
    fetchMock.mockResolvedValue(json(404, { success: false, message: "Commande introuvable." }));
    renderWithProviders(inspection());

    fireEvent.click(screen.getByRole("button", { name: "J'ai bien reçu mes produits" }));

    expect(await screen.findByText(/Votre confirmation n'a pas pu être enregistrée/)).toBeInTheDocument();
  });
});

describe("Tracking — prepaying a COD classic order", () => {
  it("starts the payment of this order with the session of the buyer", async () => {
    fetchMock.mockResolvedValue(json(200, { success: true, data: { payment_url: "https://app.ligdicash.com/checkout/ghi" } }));
    renderWithProviders(
      <TrackingOrderSummary
        orderId={ORDER}
        items={[]}
        subtotal={10000}
        shippingCost={1000}
        shippingLabel={null}
        discount={0}
        total={11000}
        paymentMethod="Cash (COD)"
        paymentStatus="cod_pending"
        codMixte={null}
        codFlowType="legacy"
        codPrepaid={false}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Payer la commande/ }));

    await waitFor(() => expect(location.href).toBe("https://app.ligdicash.com/checkout/ghi"));
    expect(fetchMock.mock.calls[0][0]).toBe(`${ORDER_URL}/pay-order`);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST", credentials: "include" });
  });
});

// ─── UAT 2026-11 ─────────────────────────────────────────────

function classic(props: Partial<React.ComponentProps<typeof TrackingOrderSummary>> = {}) {
  return (
    <TrackingOrderSummary
      orderId={ORDER}
      items={[]}
      subtotal={10000}
      shippingCost={1000}
      shippingLabel={null}
      discount={0}
      total={11000}
      paymentMethod="Cash (COD)"
      paymentStatus="cod_pending"
      codMixte={null}
      codFlowType="legacy"
      codPrepaid={false}
      {...props}
    />
  );
}

describe("Tracking — a delivered COD classic order (BUG-022/028/034)", () => {
  it("offers no prepayment once delivered, and says the cash was handed over", () => {
    renderWithProviders(classic({ status: "delivered" }));

    expect(screen.queryByRole("button", { name: /Payer la commande/ })).toBeNull();
    expect(screen.queryByText(/vous réglerez en espèces/)).toBeNull();
    expect(screen.getByText("Réglé en espèces à la livraison")).toBeInTheDocument();
  });

  it.each(["shipping", "cancelled", "returned", "failed"] as const)("offers no prepayment once the order is %s", (status) => {
    renderWithProviders(classic({ status }));
    expect(screen.queryByRole("button", { name: /Payer la commande/ })).toBeNull();
  });

  it("still offers it while the order is being prepared", () => {
    renderWithProviders(classic({ status: "preparing" }));
    expect(screen.getByRole("button", { name: /Payer la commande/ })).toBeInTheDocument();
    expect(screen.getByText(/vous réglerez en espèces/)).toBeInTheDocument();
  });
});

describe("Tracking — the lines of the order (BUG-030/034)", () => {
  it("shows the total of each line, with its unit price", () => {
    renderWithProviders(
      classic({
        items: [{ id: "I1", name: "Riz Parfumé 25kg", quantity: 12, price: 15000, total: 180000, image: null }],
        subtotal: 180000,
      }),
    );

    const line = screen.getByText("Riz Parfumé 25kg").closest("div")!.parentElement!;
    expect(line.textContent?.replace(/\s/g, "")).toContain("12×15000");
    expect(line.textContent?.replace(/\s/g, "")).toMatch(/180000/);
  });
});

describe("Tracking — a COD Mixte order waiting for its agency (BUG-030)", () => {
  it("says the agency is to accept the delivery", () => {
    renderWithProviders(summary({ currentStep: "awaiting_negotiation", agencyAccepted: false, payDeliveryFeeUrl: null }));
    expect(screen.getByText("En attente de l'agence de livraison")).toBeInTheDocument();
    expect(screen.queryByText(/négocie/)).toBeNull();
  });

  it("says a courier is being assigned once the agency accepted", () => {
    renderWithProviders(summary({ currentStep: "awaiting_negotiation", agencyAccepted: true, payDeliveryFeeUrl: null }));
    expect(screen.getByText("Attribution d'un livreur")).toBeInTheDocument();
    expect(screen.getByText(/L'agence va assigner un livreur/)).toBeInTheDocument();
  });

  it("shows a neutral state for a step it does not know", () => {
    renderWithProviders(summary({ currentStep: "awaiting_something_new", payDeliveryFeeUrl: null }));
    expect(screen.getByText("Commande en cours")).toBeInTheDocument();
    expect(screen.queryByText("awaiting_something_new")).toBeNull();
  });
});

describe("Tracking — an online payment that did not go through (BUG-031)", () => {
  const online = (paymentStatus: "failed" | "pending" | "paid", status: "confirmed" | "cancelled" = "confirmed") =>
    classic({ paymentMethod: "Mobile Money", paymentStatus, codFlowType: null, status });

  it("pays again with the session of the buyer, then goes to the provider", async () => {
    fetchMock.mockResolvedValue(
      json(200, { success: true, data: { order_id: ORDER, payment_url: "https://app.ligdicash.com/checkout/jkl", next_step: "redirect_to_payment" } }),
    );
    renderWithProviders(online("failed"));

    fireEvent.click(screen.getByRole("button", { name: /Relancer le paiement/ }));

    await waitFor(() => expect(location.href).toBe("https://app.ligdicash.com/checkout/jkl"));
    expect(fetchMock.mock.calls[0][0]).toBe(`${API_BASE_URL}/api/v1/orders/${ORDER}/payment`);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST", credentials: "include" });
  });

  it("says when the order can no longer be paid", async () => {
    fetchMock.mockResolvedValue(json(409, { success: false, message: "ORDER_NOT_PAYABLE" }));
    renderWithProviders(online("pending"));

    fireEvent.click(screen.getByRole("button", { name: /Relancer le paiement/ }));

    expect(await screen.findByText(/ne peut plus être payée en ligne/)).toBeInTheDocument();
    expect(location.href).toBe("");
  });

  it("offers nothing once paid, or on an order that ended", () => {
    const { unmount } = renderWithProviders(online("paid"));
    expect(screen.queryByRole("button", { name: /Relancer le paiement/ })).toBeNull();
    unmount();
    renderWithProviders(online("failed", "cancelled"));
    expect(screen.queryByRole("button", { name: /Relancer le paiement/ })).toBeNull();
  });
});

describe("Tracking — cancelling the order and asking for a return (BUG-037)", () => {
  const ITEMS = [
    { id: "OI1", name: "Huile Karité Pure 5L", quantity: 4, price: 4000, total: 16000, image: null },
    { id: "OI2", name: "Savon noir", quantity: 1, price: 1500, total: 1500, image: null },
  ];

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    };
  });

  it("offers neither unless the backend allows it", () => {
    renderWithProviders(classic({ items: ITEMS }));
    expect(screen.queryByRole("button", { name: "Annuler la commande" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Demander un retour" })).toBeNull();
  });

  it("cancels the order with its reason, then tells the page", async () => {
    fetchMock.mockResolvedValue(json(200, { success: true, message: "Commande annulée.", data: { order_id: ORDER, status: "canceled" } }));
    const onOrderChanged = vi.fn();
    renderWithProviders(classic({ items: ITEMS, canCancel: true, onOrderChanged }));

    fireEvent.click(screen.getByRole("button", { name: "Annuler la commande" }));
    fireEvent.change(screen.getByLabelText("Motif (facultatif)"), { target: { value: "Commandé par erreur" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmer l'annulation" }));

    expect(await screen.findByText("Votre commande a été annulée.")).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/v1/orders/${ORDER}/cancel`);
    expect(init).toMatchObject({ method: "POST", credentials: "include", body: JSON.stringify({ reason: "Commandé par erreur" }) });
    expect(onOrderChanged).toHaveBeenCalledTimes(1);
  });

  it("tells why the backend refused the cancellation", async () => {
    fetchMock.mockResolvedValue(json(422, { success: false, message: "Un livreur a déjà pris en charge votre colis." }));
    renderWithProviders(classic({ items: ITEMS, canCancel: true }));

    fireEvent.click(screen.getByRole("button", { name: "Annuler la commande" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmer l'annulation" }));

    expect(await screen.findByText("Un livreur a déjà pris en charge votre colis.")).toBeInTheDocument();
  });

  it("asks for a return of the chosen items", async () => {
    fetchMock.mockResolvedValue(json(201, { success: true, message: "Demande de retour créée.", data: { return_request: {} } }));
    const onOrderChanged = vi.fn();
    renderWithProviders(classic({ items: ITEMS, status: "delivered", canRequestReturn: true, onOrderChanged }));

    fireEvent.click(screen.getByRole("button", { name: "Demander un retour" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Huile Karité Pure 5L" }));
    fireEvent.change(screen.getByLabelText("Motif"), { target: { value: "damaged" } });
    fireEvent.change(screen.getByLabelText("Décrivez le problème"), { target: { value: "Bidon percé" } });
    fireEvent.click(screen.getByRole("button", { name: "Envoyer la demande" }));

    expect(await screen.findByText(/Votre demande de retour a été envoyée/)).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/v1/returns`);
    expect(JSON.parse(init.body)).toEqual({
      order_id: ORDER,
      reason: "Bidon percé",
      reason_code: "damaged",
      items: [{ order_item_id: "OI1", qty: 4 }],
    });
    expect(onOrderChanged).toHaveBeenCalledTimes(1);
  });

  it("asks for an item and a description before sending", () => {
    renderWithProviders(classic({ items: ITEMS, status: "delivered", canRequestReturn: true }));

    fireEvent.click(screen.getByRole("button", { name: "Demander un retour" }));
    fireEvent.click(screen.getByRole("button", { name: "Envoyer la demande" }));
    expect(screen.getByText("Choisissez au moins un article à retourner.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox", { name: "Savon noir" }));
    fireEvent.click(screen.getByRole("button", { name: "Envoyer la demande" }));
    expect(screen.getByText("Décrivez le problème rencontré.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

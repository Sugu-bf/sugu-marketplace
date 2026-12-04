// @vitest-environment jsdom
/**
 * What the tracking page says of the order above its map (UAT 2026-11):
 * never « Votre livreur est en route » after a refused delivery (BUG-043),
 * never « Votre commande est confirmée » for an online order whose payment did
 * not go through (BUG-031), and the agency step of a COD Mixte order told as
 * it is (BUG-030).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen } from "@/test/render";
import type { DeliveryCodeEntry } from "../models/delivery-code";
import type { TrackedOrder } from "../models/order";

const { deliveryCode } = vi.hoisted(() => ({
  deliveryCode: { deliveries: [] as DeliveryCodeEntry[] },
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/features/support-chat/SupportChatWidget", () => ({ default: () => null }));
vi.mock("../hooks/useDeliveryCode", () => ({
  useDeliveryCode: () => ({
    deliveries: deliveryCode.deliveries,
    isLoading: false,
    isRetrying: false,
    problem: null,
    retry: () => {},
  }),
}));

import { TrackingLiveWrapper } from "../components/TrackingLiveWrapper";

const ORDER = "01jkqz3m5baxnp9c7hd2fewyr4";

function order(overrides: Partial<TrackedOrder> = {}): TrackedOrder {
  return {
    orderNumber: "SU-2026-000010",
    status: "shipping",
    trackingSteps: [],
    timeline: [],
    codFlowType: "legacy",
    codPrepaid: false,
    canCancel: false,
    canRequestReturn: false,
    deliveryIssue: null,
    shipmentId: null,
    agencyName: "Express UAT",
    agencyRating: 4.5,
    shippingMethod: "Standard",
    deliveryAddress: "Ouagadougou",
    driver: null,
    estimatedDate: "À confirmer",
    estimatedTimeRange: null,
    deliveryProgress: 60,
    items: [],
    stores: [],
    shipments: [],
    subtotal: 10000,
    shippingCost: 1500,
    shippingLabel: null,
    discount: 0,
    total: 11500,
    paymentMethod: "Cash (COD)",
    paymentStatus: "cod_pending",
    codMixte: null,
    ...overrides,
  };
}

const render = (data: TrackedOrder) =>
  renderWithProviders(<TrackingLiveWrapper orderId={ORDER} initialData={data} />);

beforeEach(() => {
  deliveryCode.deliveries = [];
});

describe("TrackingLiveWrapper — the status message", () => {
  it("says the courier is on the way for an order on its way", () => {
    render(order());
    expect(screen.getByText("Votre livreur est en route")).toBeInTheDocument();
  });

  it("says the delivery failed when the tracking says so", () => {
    render(order({ deliveryIssue: "failed" }));
    expect(screen.getByText(/La livraison n'a pas pu aboutir/)).toBeInTheDocument();
    expect(screen.queryByText("Votre livreur est en route")).toBeNull();
  });

  it("says the delivery failed when the delivery code says so", () => {
    deliveryCode.deliveries = [
      { shipmentId: "S1", state: "failed", code: null, message: "La tentative de livraison a échoué." },
    ];
    render(order());
    expect(screen.getByText(/La livraison n'a pas pu aboutir/)).toBeInTheDocument();
  });

  it.each([
    ["returning", "Votre colis est retourné au vendeur"],
    ["returned", "Votre colis a été retourné au vendeur"],
  ] as const)("says a parcel %s goes back to the seller", (deliveryIssue, message) => {
    render(order({ deliveryIssue }));
    expect(screen.getByText(message)).toBeInTheDocument();
  });

  it("says a returned order is returned", () => {
    render(order({ status: "returned" }));
    expect(screen.getByText("Votre commande a été retournée")).toBeInTheDocument();
  });

  it.each([
    ["failed", "Le paiement n'a pas abouti"],
    ["pending", "Paiement en attente"],
  ] as const)("does not call confirmed an online order whose payment is %s", (paymentStatus, message) => {
    render(order({ status: "confirmed", codFlowType: null, paymentMethod: "Mobile Money", paymentStatus }));
    // Above the map (and, for a pending payment, in the summary too).
    expect(screen.getAllByText(message).length).toBeGreaterThan(0);
    expect(screen.queryByText("Votre commande est confirmée")).toBeNull();
    expect(screen.getByRole("button", { name: /Relancer le paiement/ })).toBeInTheDocument();
  });

  it.each([
    [false, "En attente de l'agence de livraison"],
    [true, "L'agence va assigner un livreur"],
  ])("tells the agency step of a COD Mixte order (agency accepted: %s)", (agencyAccepted, message) => {
    render(
      order({
        status: "confirmed",
        codFlowType: "mixte",
        codMixte: {
          isCodMixte: true,
          deliveryFeePaid: false,
          productFeePaid: false,
          deliveryFeeAmount: 1500,
          productFeeAmount: 10000,
          deliveryFeePaidAt: null,
          productFeePaidAt: null,
          vendorConfirmedAt: "2026-11-11T08:00:00Z",
          payDeliveryFeeUrl: null,
          payProductFeeUrl: null,
          shipmentId: null,
          agencyAccepted,
          currentStep: "awaiting_negotiation",
        },
      }),
    );
    // Above the map, and in the COD Mixte card of the summary.
    expect(screen.getAllByText(message).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Négociation|négocie/)).toBeNull();
  });
});

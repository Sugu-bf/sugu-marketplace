// @vitest-environment jsdom
/**
 * UAT-012: once the courier validated the delivery, the code card said the
 * order was handed over while the tracking and the summary still said « En
 * route » until the next poll (up to 30 s, or never once polling stopped).
 * A used code reads the order again at once.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen, waitFor } from "@/test/render";
import type { DeliveryCodeEntry } from "../models/delivery-code";
import type { TrackedOrder } from "../models/order";

const { deliveryCode, queryTrackedOrderRaw, mapApiToTrackedOrder } = vi.hoisted(() => ({
  deliveryCode: { deliveries: [] as DeliveryCodeEntry[] },
  queryTrackedOrderRaw: vi.fn(),
  mapApiToTrackedOrder: vi.fn(),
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
vi.mock("@/features/order", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/order")>()),
  queryTrackedOrderRaw,
  mapApiToTrackedOrder,
}));

import { TrackingLiveWrapper } from "../components/TrackingLiveWrapper";

const ORDER = "01jkqz3m5baxnp9c7hd2fewyr4";

function order(overrides: Partial<TrackedOrder> = {}): TrackedOrder {
  return {
    orderNumber: "SU-2026-000001",
    status: "shipping",
    trackingSteps: [],
    timeline: [],
    codFlowType: "legacy",
    codPrepaid: false,
    canCancel: false,
    canRequestReturn: false,
    deliveryIssue: null,
    shipmentId: null,
    agencyName: "UAT Express",
    agencyRating: 4.5,
    shippingMethod: "Standard",
    deliveryAddress: "Ouagadougou",
    driver: null,
    estimatedDate: "À confirmer",
    estimatedTimeRange: null,
    deliveryProgress: 80,
    items: [],
    stores: [],
    shipments: [],
    subtotal: 2500,
    shippingCost: 1500,
    shippingLabel: null,
    discount: 0,
    total: 4000,
    paymentMethod: "Cash (COD)",
    paymentStatus: "cod_pending",
    codMixte: null,
    ...overrides,
  };
}

const HANDED_OVER: DeliveryCodeEntry = {
  shipmentId: "S1",
  state: "delivered",
  code: null,
  message: "Votre commande a été remise.",
};

beforeEach(() => {
  deliveryCode.deliveries = [];
  queryTrackedOrderRaw.mockReset().mockResolvedValue({ statusCode: "delivered" });
  mapApiToTrackedOrder.mockReset().mockReturnValue(order({ status: "delivered", paymentStatus: "paid" }));
});

describe("TrackingLiveWrapper after the handover", () => {
  it("reads the order again as soon as the code is used, and shows it delivered", async () => {
    deliveryCode.deliveries = [HANDED_OVER];
    renderWithProviders(<TrackingLiveWrapper orderId={ORDER} initialData={order()} />);

    // Well before the first poll (10 s).
    expect(await screen.findByText("Votre commande a été livrée")).toBeInTheDocument();
    expect(queryTrackedOrderRaw).toHaveBeenCalledWith(ORDER);
    expect(screen.queryByText("Votre livreur est en route")).toBeNull();
  });

  it("does not read the order again while the code is still to be given", async () => {
    deliveryCode.deliveries = [{ shipmentId: "S1", state: "available", code: "123456", message: "" }];
    renderWithProviders(<TrackingLiveWrapper orderId={ORDER} initialData={order()} />);

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(queryTrackedOrderRaw).not.toHaveBeenCalled();
    expect(screen.getByText("Votre livreur est en route")).toBeInTheDocument();
  });

  it("does not read again an order already delivered", async () => {
    deliveryCode.deliveries = [HANDED_OVER];
    renderWithProviders(
      <TrackingLiveWrapper orderId={ORDER} initialData={order({ status: "delivered" })} />,
    );

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(queryTrackedOrderRaw).not.toHaveBeenCalled();
  });

  it("reads it once per handover, even when the order is not delivered yet", async () => {
    deliveryCode.deliveries = [HANDED_OVER];
    mapApiToTrackedOrder.mockReturnValue(order({ status: "shipping" }));
    queryTrackedOrderRaw.mockResolvedValue({ statusCode: "shipping" });
    const { rerender } = renderWithProviders(
      <TrackingLiveWrapper orderId={ORDER} initialData={order()} />,
    );

    await waitFor(() => expect(queryTrackedOrderRaw).toHaveBeenCalledTimes(1));
    rerender(<TrackingLiveWrapper orderId={ORDER} initialData={order()} />);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(queryTrackedOrderRaw).toHaveBeenCalledTimes(1);
  });
});

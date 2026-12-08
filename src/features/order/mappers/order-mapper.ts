import type { OrderTrackingApiData, TrackedOrder, BackendOrderStatus, OrderStatus, CanonicalTimelineStep, TrackingStep, OrderStore, TrackedShipment } from "../models/order";
import { OrderStoreSchema, TrackingShipmentApiSchema } from "../models/order";
import { createTranslator } from "next-intl";
import frOrders from "../../../../messages/fr/orders.json";

/**
 * What the mapper writes for the buyer (step labels, history dates), in the
 * language of the page: `useTranslations("orders.mapper")` on the client,
 * `getTranslations({ locale, namespace: "orders.mapper" })` on the server.
 * Absent, French — the reference language.
 */
export interface OrderMapperText {
  t(key: string, values?: Record<string, string | number>): string;
}

const FRENCH_TEXT: OrderMapperText = {
  t: createTranslator({ locale: "fr", messages: { orders: frOrders }, namespace: "orders.mapper" }) as OrderMapperText["t"],
};

/**
 * The stores of the order the buyer can write to: only entries with a store
 * ULID and a name, each store once. Anything else is left out.
 */
function mapOrderStores(raw: unknown[] | undefined): OrderStore[] {
  const stores: OrderStore[] = [];
  for (const entry of raw ?? []) {
    const parsed = OrderStoreSchema.safeParse(entry);
    if (parsed.success && !stores.some((s) => s.id === parsed.data.id)) {
      stores.push(parsed.data);
    }
  }
  return stores;
}

/** The label of a delivery method, « (Express) » when it is one. */
function shippingMethodLabel(method: { label: string; isExpress: boolean }): string {
  return method.label + (method.isExpress ? " (Express)" : "");
}

/**
 * Every shipment of the order, each once. An entry the page cannot read is
 * left out.
 */
function mapShipments(raw: unknown[] | undefined): TrackedShipment[] {
  const shipments: TrackedShipment[] = [];
  for (const entry of raw ?? []) {
    const parsed = TrackingShipmentApiSchema.safeParse(entry);
    if (!parsed.success || shipments.some((s) => s.id === parsed.data.id)) continue;
    const shipment = parsed.data;
    shipments.push({
      id: shipment.id,
      storeName: shipment.storeName ?? null,
      status: shipment.status ?? null,
      agencyName: shipment.agency.name,
      agencyRating: shipment.agency.rating,
      shippingMethod: shippingMethodLabel(shipment.method),
      driver: shipment.driver ? { name: shipment.driver.name, phone: shipment.driver.phone ?? null } : null,
      estimatedDate: shipment.eta.date,
      estimatedTimeRange: shipment.eta.timeRange,
    });
  }
  return shipments;
}

/**
 * Map backend order status to simplified UI status.
 * The UI shows 4 states + cancelled, returned and failed; the backend has 10.
 */
function mapBackendStatusToUI(status: BackendOrderStatus): OrderStatus {
  const mapping: Record<BackendOrderStatus, OrderStatus> = {
    pending: "confirmed",
    awaiting_payment: "confirmed",
    confirmed: "confirmed",
    processing: "preparing",
    packed: "preparing",
    shipped: "shipping",
    delivered: "delivered",
    canceled: "cancelled",
    returned: "returned",
    failed: "failed",
  };
  return mapping[status] ?? "confirmed";
}

/** The month keys of `orders.mapper.months`, January first. */
const MONTH_KEYS = [
  "jan", "feb", "mar", "apr", "may", "jun",
  "jul", "aug", "sep", "oct", "nov", "dec",
] as const;

/**
 * The parts of a date in Ouagadougou time, whatever the time zone of the
 * machine: the server and the browser (which maps each poll again) write the
 * same date, so the page never shifts by the reader's offset.
 */
const DATE_PARTS = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Ouagadougou",
  day: "numeric",
  month: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/**
 * Format an ISO timestamp into a short display date in the page language.
 * e.g. "2026-02-21T09:00:00Z" → "21 Fév 09:00" (fr), "21 Feb 09:00" (en)
 */
function formatTimelineDate(isoDate: string, text: OrderMapperText): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  const parts = Object.fromEntries(DATE_PARTS.formatToParts(d).map((p) => [p.type, p.value]));
  return text.t("date", {
    day: Number(parts.day),
    month: text.t(`months.${MONTH_KEYS[Number(parts.month) - 1]}`),
    time: `${parts.hour}:${parts.minute}`,
  });
}

/**
 * D3b — buyer-facing labels for the detailed timeline (keys of
 * `orders.mapper.events`). The canonical projection carries its own (internal)
 * labels; here we preserve the EXACT labels the buyer already sees.
 */
const CLIENT_TIMELINE_LABEL: Record<string, string> = {
  placed: "placed",
  vendor_confirmed: "vendorConfirmed",
  preparing: "preparing",
  delivery_fee_paid: "deliveryFeePaid",
  in_transit: "inTransit",
  awaiting_inspection: "awaitingInspection",
  product_fee_paid: "productFeePaid",
  delivered: "delivered",
  delivery_failed: "deliveryFailed",
  canceled: "canceled",
  returned: "returned",
};

/**
 * The last of the 4 buyer steps the order status proves reached, whatever the
 * timeline recorded (-1: none). A delivered order whose history missed a
 * milestone still shows its steps reached. An order that ended without
 * delivery proves nothing: its timeline alone tells how far it went.
 */
const STATUS_STEP_FLOOR: Record<BackendOrderStatus, number> = {
  pending: -1,
  awaiting_payment: -1,
  confirmed: 0,
  processing: 1,
  packed: 1,
  shipped: 2,
  delivered: 3,
  canceled: -1,
  returned: -1,
  failed: -1,
};

/**
 * D3b — derive the 4-step short stepper from the canonical projection (same
 * source as the detailed timeline). The N canonical keys are mapped onto the 4
 * existing buyer steps; internal keys (vendor_handoff, agency_accepted, …) never
 * leak into the stepper. Always returns exactly 4 steps with their prior labels.
 * A step the order status proves reached is shown reached, with no date when
 * the timeline has none.
 */
function deriveStepperFromCanonical(
  steps: CanonicalTimelineStep[],
  statusCode: BackendOrderStatus | undefined,
  text: OrderMapperText,
): TrackingStep[] {
  const byKey = new Map(steps.map((s) => [s.key, s] as const));
  const defs = [
    { id: "confirmed", key: "vendor_confirmed" },
    { id: "preparing", key: "preparing" },
    { id: "shipping", key: "in_transit" },
    { id: "delivered", key: "delivered" },
  ];
  const floor = statusCode ? STATUS_STEP_FLOOR[statusCode] ?? -1 : -1;

  const reachedAt = defs.map((d) => byKey.get(d.key)?.timestamp ?? null);
  const reached = reachedAt.map((ts, i) => !!ts || i <= floor);
  let lastReached = -1;
  reached.forEach((isReached, i) => {
    if (isReached) lastReached = i;
  });

  return defs.map((d, i) => {
    const ts = reachedAt[i];
    // Every step before the last one reached is behind the order.
    const status: "completed" | "current" | "upcoming" =
      i < lastReached ? "completed" : i === lastReached ? "current" : "upcoming";
    return {
      id: d.id,
      label: text.t(`steps.${d.id}`),
      status,
      date: ts,
      dateLabel: ts ? formatTimelineDate(ts, text) : null,
    };
  });
}

/**
 * Whether the delivery of an open order did not go as planned: a shipment
 * goes or went back to the seller, or the last attempt failed (no courier
 * left again since). Read from the shipments when the backend gives their
 * status, else from the timeline.
 */
function deriveDeliveryIssue(
  api: OrderTrackingApiData,
  shipments: TrackedShipment[],
): TrackedOrder["deliveryIssue"] {
  // An order that ended says so itself (cancelled, returned, failed, delivered).
  if (api.statusCode !== "shipped" && api.statusCode !== "packed" && api.statusCode !== "processing") {
    return null;
  }

  const statuses = shipments.map((s) => s.status ?? null);
  if (statuses.includes("returned")) return "returned";
  if (statuses.includes("returning")) return "returning";
  if (statuses.includes("delivery_failed")) return "failed";
  // The shipments tell where they stand: none failed.
  if (statuses.some((status) => status !== null)) return null;

  const failed = api.canonical_timeline.find((s) => s.key === "delivery_failed" && s.status !== "upcoming");
  if (!failed) return null;
  const leftAgain = api.canonical_timeline.find((s) => s.key === "in_transit" && s.timestamp);
  if (leftAgain?.timestamp && failed.timestamp && Date.parse(leftAgain.timestamp) > Date.parse(failed.timestamp)) {
    return null;
  }
  return "failed";
}

/**
 * Transform the raw API response into the TrackedOrder shape expected by UI components.
 * Zero UI changes required — the UI still receives the same flat props.
 */
export function mapApiToTrackedOrder(api: OrderTrackingApiData, text: OrderMapperText = FRENCH_TEXT): TrackedOrder {
  // D3b — the buyer sees global jalons only. The backend (buildForRole 'client')
  // now drops per-boutique steps at the source, so NO frontend filter is needed
  // — the front no longer filters what it no longer receives.
  const canonicalGlobal = api.canonical_timeline;
  const COD_KEYS = new Set(["delivery_fee_paid", "product_fee_paid"]);
  // Detailed "Historique" = reached milestones + the COD payment jalons (kept
  // even while pending). Not-yet-reached milestones live in the short stepper.
  const historySteps = canonicalGlobal.filter(
    (s) => s.status !== "upcoming" || COD_KEYS.has(s.key),
  );
  const shipments = mapShipments(api.shipments);

  return {
    orderNumber: api.reference,
    status: mapBackendStatusToUI(api.statusCode),

    shipmentId: api.shipmentId ?? null,

    // C2-paiement — COD discriminant + prepaid flag for the cumulative-pay CTA.
    codFlowType: api.cod_flow_type ?? null,
    codPrepaid: api.cod_prepaid ?? false,

    // What the buyer may still do — never offered unless the backend says so.
    canCancel: api.can_cancel ?? false,
    canRequestReturn: api.can_request_return ?? false,

    deliveryIssue: deriveDeliveryIssue(api, shipments),

    // D3b — both representations now derive from the single canonical projection.
    // api.statusSteps / api.timeline (legacy) are no longer read.
    // Stepper: exactly 4 steps, derived from canonical (internal keys never leak).
    trackingSteps: deriveStepperFromCanonical(canonicalGlobal, api.statusCode, text),

    // Detailed "Historique": reached milestones + COD jalons, newest first
    // (preserves the prior buyer ordering). Buyer labels preserved.
    timeline: [...historySteps].reverse().map((s) => ({
      id: `${s.key}-${s.store_id ?? ""}-${s.timestamp ?? "pending"}`,
      date: s.timestamp ? formatTimelineDate(s.timestamp, text) : text.t("pending"),
      description:
        (CLIENT_TIMELINE_LABEL[s.key] ? text.t(`events.${CLIENT_TIMELINE_LABEL[s.key]}`) : s.label) +
        (s.description ? ` — ${s.description}` : ""),
      isLatest: s.status === "current",
    })),

    // Delivery info
    agencyName: api.delivery.agency.name,
    agencyRating: api.delivery.agency.rating,
    shippingMethod: shippingMethodLabel(api.delivery.method),
    deliveryAddress: api.delivery.address,
    driver: api.delivery.driver
      ? {
          name: api.delivery.driver.name,
          phone: api.delivery.driver.phone ?? "",
        }
      : null,

    // ETA
    estimatedDate: api.eta.date ?? text.t("toConfirm"),
    estimatedTimeRange: api.eta.timeRange,
    deliveryProgress: api.eta.progress,

    // Items
    items: api.items.map((item) => ({
      id: item.id,
      name: item.name,
      quantity: item.quantity,
      price: item.price,
      total: item.total,
      image: item.image,
    })),

    // Stores the buyer can write to about this order
    stores: mapOrderStores(api.stores),

    // Every shipment of the order
    shipments,

    // Pricing
    subtotal: api.pricing.subtotal,
    shippingCost: api.pricing.shipping,
    // The delivery method says it — the payment method never did.
    shippingLabel: api.delivery.method.isExpress ? "Express" : null,
    discount: api.pricing.discount,
    total: api.pricing.total,
    paymentMethod: api.pricing.paymentMethod,
    paymentStatus: api.pricing.paymentStatus,

    // COD Mixte split-payment data
    codMixte: api.codMixte
      ? {
          isCodMixte: api.codMixte.isCodMixte,
          deliveryFeePaid: api.codMixte.deliveryFeePaid,
          productFeePaid: api.codMixte.productFeePaid,
          deliveryFeeAmount: api.codMixte.deliveryFeeAmount,
          productFeeAmount: api.codMixte.productFeeAmount,
          deliveryFeePaidAt: api.codMixte.deliveryFeePaidAt,
          productFeePaidAt: api.codMixte.productFeePaidAt,
          vendorConfirmedAt: api.codMixte.vendorConfirmedAt,
          payDeliveryFeeUrl: api.codMixte.payDeliveryFeeUrl,
          payProductFeeUrl: api.codMixte.payProductFeeUrl,
          shipmentId: api.codMixte.shipmentId ?? null,
          // Gates « Payer les frais de livraison »: dropped, the button never showed.
          agencyAccepted: api.codMixte.agencyAccepted ?? false,
          currentStep: api.codMixte.currentStep,
        }
      : null,
  };
}

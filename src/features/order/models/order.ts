import { z } from "zod";

// ─── Backend Status Enum (matches OrderStatus PHP enum) ──────

export const BackendOrderStatusSchema = z.enum([
  "pending",
  "awaiting_payment",
  "confirmed",
  "processing",
  "packed",
  "shipped",
  "delivered",
  "canceled",
  "returned",
  "failed",
]);

// ─── UI Status (simplified 4-step + end states) ─────────────
// A returned or failed order has its own state: told « cancelled », the
// buyer read « annulée » for an order that was not.

export const OrderStatusSchema = z.enum([
  "confirmed",
  "preparing",
  "shipping",
  "delivered",
  "cancelled",
  "returned",
  "failed",
]);

// ─── Payment status (matches Order::paymentSituation() on the backend) ──
// "refunded" and "hold" are answered for a refunded order and for a payment
// held for review: left out, the whole tracking payload of such an order
// failed validation and the page showed an error instead of the order.
// "unpaid" is no longer emitted; kept so an older payload still parses.

export const PaymentStatusSchema = z.enum([
  "paid",
  "pending",
  "failed",
  "unpaid",
  "partial",
  "cod_pending",
  "refunded",
  "hold",
]);

// ─── Tracking Step (from backend statusSteps) ────────────────

export const TrackingStepSchema = z.object({
  id: z.string(),
  label: z.string(),
  status: z.enum(["completed", "current", "upcoming"]),
  date: z.string().nullable(), // ISO date string
  dateLabel: z.string().nullable(), // e.g. "20 Fév, 10:30" or "Estimé : 22 Fév"
});

// ─── Timeline Event — API shape (from backend) ──────────────

export const ApiTimelineEventSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  timestamp: z.string().nullable(),
  isLatest: z.boolean(),
});

// ─── Timeline Event — UI shape (for components) ─────────────

export const TimelineEventSchema = z.object({
  id: z.string(),
  date: z.string(), // formatted display date e.g. "21 Fév 09:00"
  description: z.string(),
  isLatest: z.boolean(),
});

// ─── D3b — canonical timeline step (contract shared with backend) ────
// The marketplace consumes the backend `canonical_timeline` projection. It
// shares the CONTRACT only (not the sugu-saas <CanonicalTimeline> component).

export const CanonicalTimelineStepSchema = z.object({
  key: z.string(),
  label: z.string(),
  status: z.enum(["done", "current", "upcoming"]),
  timestamp: z.string().nullable(),
  store_id: z.string().nullable().optional(),
  actor_type: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
});

export type CanonicalTimelineStep = z.infer<typeof CanonicalTimelineStepSchema>;

// ─── Delivery Driver ─────────────────────────────────────────

export const DeliveryDriverSchema = z.object({
  name: z.string(),
  phone: z.string().nullable(),
  avatar: z.string().optional(),
});

// ─── Order Item (compact) ────────────────────────────────────

export const OrderItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  quantity: z.number(),
  price: z.number(),
  total: z.number(),
  image: z.string().nullable(),
});

// ─── Store of the order (the buyer may write to it about the order) ──
// An order can hold several stores. Read leniently: an entry without a
// store ULID is left out, and the list never fails the tracking payload.

export const OrderStoreSchema = z.object({
  id: z.string().regex(/^[0-9A-Za-z]{26}$/),
  name: z.string().min(1),
});

// ─── A shipment of the order ─────────────────────────────────
// An order bought from several stores can travel in several shipments, each
// with its agency, courier and ETA. Read leniently, entry by entry: a bad one
// is left out and never fails the tracking payload.

export const TrackingShipmentApiSchema = z.object({
  id: z.string(),
  storeName: z.string().nullable().optional(),
  // Where the shipment stands (delivery_failed, returning, returned…), when
  // the backend says it. Any value is read: an unknown one changes nothing.
  status: z.string().nullable().optional().catch(null),
  agency: z.object({ name: z.string(), rating: z.number() }),
  method: z.object({ label: z.string(), isExpress: z.boolean() }),
  driver: DeliveryDriverSchema.nullable(),
  eta: z.object({ date: z.string().nullable(), timeRange: z.string().nullable() }),
});

export const TrackedShipmentSchema = z.object({
  id: z.string(),
  storeName: z.string().nullable(),
  status: z.string().nullable().optional(),
  agencyName: z.string(),
  agencyRating: z.number(),
  shippingMethod: z.string(),
  driver: DeliveryDriverSchema.nullable(),
  estimatedDate: z.string().nullable(),
  estimatedTimeRange: z.string().nullable(),
});

// ─── API Response Schema (matches backend formatOrderTracking) ─

export const OrderTrackingApiSchema = z.object({
  id: z.string(),
  reference: z.string(),
  createdAt: z.string(),
  statusCode: BackendOrderStatusSchema,
  step: z.number(),
  shipmentId: z.string().nullable().optional(),

  // C2-paiement — COD discriminant for the CTA branch ('legacy' → cumulative
  // « Payer la commande », 'mixte' → existing « Payer les frais de livraison »).
  cod_flow_type: z.string().nullable().optional(),
  cod_prepaid: z.boolean().optional(),

  // What the buyer may still do with the order, decided by the backend.
  // Absent (older backend) or unreadable: nothing is offered.
  can_cancel: z.boolean().optional().catch(undefined),
  can_request_return: z.boolean().optional().catch(undefined),

  // D3b-liste — legacy, now OPTIONAL: the buyer view derives both the 4-step
  // stepper and the detailed history from `canonical_timeline` (single source).
  // The backend no longer emits statusSteps/timeline; keep them optional so an
  // older payload (or a transitional deploy) still parses.
  statusSteps: z.array(TrackingStepSchema).optional().default([]),
  timeline: z.array(ApiTimelineEventSchema).optional().default([]),
  // D3b — single canonical timeline projection (client role: global jalons).
  canonical_timeline: z.array(CanonicalTimelineStepSchema).optional().default([]),

  delivery: z.object({
    agency: z.object({
      name: z.string(),
      rating: z.number(),
    }),
    method: z.object({
      label: z.string(),
      isExpress: z.boolean(),
    }),
    address: z.string(),
    driver: DeliveryDriverSchema.nullable(),
  }),

  eta: z.object({
    date: z.string().nullable(),
    timeRange: z.string().nullable(),
    progress: z.number().min(0).max(100),
  }),

  items: z.array(OrderItemSchema),

  // The stores the order was bought from, `[{ id, name }]`. Optional: absent,
  // the page offers no « Contacter le vendeur ». Entries are checked one by
  // one in the mapper, so a bad one never fails the whole page.
  stores: z.array(z.unknown()).optional().catch(undefined),

  // Every shipment of the order. Optional: absent, the page shows the one
  // delivery block above. Entries are checked one by one in the mapper.
  shipments: z.array(z.unknown()).optional().catch(undefined),

  pricing: z.object({
    subtotal: z.number(),
    shipping: z.number(),
    discount: z.number(),
    total: z.number(),
    currency: z.string(),
    paymentStatus: PaymentStatusSchema,
    paymentMethod: z.string(),
  }),

  // ── COD Mixte split-payment data (optional — only for COD orders) ──
  codMixte: z.object({
    isCodMixte: z.boolean(),
    deliveryFeePaid: z.boolean(),
    productFeePaid: z.boolean(),
    deliveryFeeAmount: z.number(),
    productFeeAmount: z.number(),
    deliveryFeePaidAt: z.string().nullable(),
    productFeePaidAt: z.string().nullable(),
    vendorConfirmedAt: z.string().nullable(),
    payDeliveryFeeUrl: z.string().nullable(),
    payProductFeeUrl: z.string().nullable(),
    shipmentId: z.string().nullable().optional(),
    /** 6C-4: true when agency has formally accepted the shipment */
    agencyAccepted: z.boolean().optional(),
    /**
     * Current step in the COD Mixte flow. A step this version does not know
     * is kept as sent (the page shows a neutral state): a closed list failed
     * the whole tracking payload on any new step.
     */
    currentStep: z.union([
      z.enum([
        "awaiting_vendor",    // Waiting for vendor stock confirmation
        "awaiting_negotiation", // Agency to accept / courier to assign (see agencyAccepted)
        "awaiting_delivery_payment", // Client must pay delivery fee
        "awaiting_pickup",    // Courier en route to collect
        "awaiting_inspection", // Client inspecting products
        "awaiting_product_payment", // Client must pay product fee
        "awaiting_code",      // Client received code, giving to courier
        "completed",          // Both fees paid, delivery done
      ]),
      z.string(),
    ]),
  }).nullable().optional(),
});

/** The full API response wrapper */
export const OrderTrackingResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    order: OrderTrackingApiSchema,
  }),
});

// ─── UI Model (transformed from API response for page props) ─

export const TrackedOrderSchema = z.object({
  orderNumber: z.string(),
  status: OrderStatusSchema,
  trackingSteps: z.array(TrackingStepSchema),
  timeline: z.array(TimelineEventSchema),

  // C2-paiement — COD discriminant + prepaid flag, drive the cumulative-pay CTA.
  codFlowType: z.string().nullable(),
  codPrepaid: z.boolean(),

  // Shipment context for courier messaging (6F)
  shipmentId: z.string().nullable(),

  // What the buyer may still do with the order (backend decides)
  canCancel: z.boolean(),
  canRequestReturn: z.boolean(),

  // The delivery did not go as planned while the order is still open:
  // an attempt failed, or the parcel goes (went) back to the seller.
  deliveryIssue: z.enum(["failed", "returning", "returned"]).nullable(),

  // Delivery info
  agencyName: z.string(),
  agencyRating: z.number(),
  shippingMethod: z.string(),
  deliveryAddress: z.string(),
  driver: DeliveryDriverSchema.nullable(),

  // Estimated delivery — the time slot only when the backend gives one
  estimatedDate: z.string(),
  estimatedTimeRange: z.string().nullable(),
  deliveryProgress: z.number().min(0).max(100),

  // Order items + pricing
  items: z.array(OrderItemSchema),
  // Stores of the order the buyer can write to (empty when not known)
  stores: z.array(OrderStoreSchema),
  // Every shipment of the order (empty when the backend does not list them)
  shipments: z.array(TrackedShipmentSchema),
  subtotal: z.number(),
  shippingCost: z.number(),
  shippingLabel: z.string().nullable(),
  discount: z.number(),
  total: z.number(),
  paymentMethod: z.string(),
  paymentStatus: PaymentStatusSchema,

  // COD Mixte split-payment state
  codMixte: z.object({
    isCodMixte: z.boolean(),
    deliveryFeePaid: z.boolean(),
    productFeePaid: z.boolean(),
    deliveryFeeAmount: z.number(),
    productFeeAmount: z.number(),
    deliveryFeePaidAt: z.string().nullable(),
    productFeePaidAt: z.string().nullable(),
    vendorConfirmedAt: z.string().nullable(),
    payDeliveryFeeUrl: z.string().nullable(),
    payProductFeeUrl: z.string().nullable(),
    shipmentId: z.string().nullable().optional(),
    agencyAccepted: z.boolean().optional(),
    currentStep: z.string(),
  }).nullable(),
});

// ─── Derived Types ───────────────────────────────────────────

export type BackendOrderStatus = z.infer<typeof BackendOrderStatusSchema>;
export type OrderStatus = z.infer<typeof OrderStatusSchema>;
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;
export type TrackingStep = z.infer<typeof TrackingStepSchema>;
export type TimelineEvent = z.infer<typeof TimelineEventSchema>;
export type ApiTimelineEvent = z.infer<typeof ApiTimelineEventSchema>;
export type DeliveryDriver = z.infer<typeof DeliveryDriverSchema>;
export type OrderItem = z.infer<typeof OrderItemSchema>;
export type OrderStore = z.infer<typeof OrderStoreSchema>;
export type TrackedShipment = z.infer<typeof TrackedShipmentSchema>;
export type OrderTrackingApiData = z.infer<typeof OrderTrackingApiSchema>;
export type TrackedOrder = z.infer<typeof TrackedOrderSchema>;

// ─── Rules ───────────────────────────────────────────────────

/**
 * The order statuses (UI vocabulary) in which a COD classic order may still be
 * prepaid: before the courier leaves. Once on the way, delivered (the cash is
 * collected at the door), cancelled, returned or failed, nothing is to prepay.
 */
const COD_PREPAY_OPEN_STATUSES: ReadonlySet<OrderStatus> = new Set(["confirmed", "preparing"]);

/**
 * C2-paiement — whether a COD classic order may still be prepaid online.
 * An OPTION while the cash is still to collect; nothing is left to prepay once
 * the order is paid (cash collected at the door included), refunded, or its
 * payment held for review — nor once the order left for delivery or ended.
 */
export function canPrepayCodClassic(
  order: Pick<TrackedOrder, "codFlowType" | "codPrepaid" | "total" | "paymentStatus" | "codMixte"> & {
    status?: OrderStatus;
  },
): boolean {
  const paymentOpen = order.paymentStatus !== "paid" && order.paymentStatus !== "refunded" && order.paymentStatus !== "hold";
  const orderOpen = order.status === undefined || COD_PREPAY_OPEN_STATUSES.has(order.status);
  return order.codFlowType === "legacy" && !order.codPrepaid && !order.codMixte?.isCodMixte && order.total > 0 && paymentOpen && orderOpen;
}

/**
 * BUG-031 — whether the online payment of an order can be started again: an
 * order paid online (not COD), still waiting for its payment (the backend's
 * pending / awaiting_payment, read « confirmed » here), whose payment failed
 * or never completed. The backend refuses an order no longer payable (409).
 */
export function canRetryOnlinePayment(
  order: Pick<TrackedOrder, "codFlowType" | "codMixte" | "paymentStatus"> & { status?: OrderStatus },
): boolean {
  return (
    order.codFlowType === null &&
    !order.codMixte?.isCodMixte &&
    order.status === "confirmed" &&
    (order.paymentStatus === "failed" || order.paymentStatus === "pending")
  );
}

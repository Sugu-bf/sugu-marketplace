/**
 * How the account shows the status of an order, and how its list is filtered
 * and paged. Every status of the backend `OrderStatus` enum has its own label:
 * one left out was shown « En attente », whatever the order had become.
 */

export type OrderStatusVariant = "primary" | "secondary" | "success" | "warning" | "danger" | "muted";

/** Key of a status label, under `account.orders.status`. */
export type OrderStatusLabelKey =
  | "pending"
  | "awaitingPayment"
  | "confirmed"
  | "processing"
  | "packed"
  | "shipped"
  | "delivered"
  | "canceled"
  | "returned"
  | "failed";

export interface OrderStatusBadge {
  /** Translation key under `account.orders.status`; null when `label` is the backend's own. */
  labelKey: OrderStatusLabelKey | null;
  /** The backend label of a status this list does not know yet. */
  label: string | null;
  variant: OrderStatusVariant;
}

export const ORDER_STATUS_CONFIG: Record<string, { labelKey: OrderStatusLabelKey; variant: OrderStatusVariant }> = {
  pending: { labelKey: "pending", variant: "secondary" },
  awaiting_payment: { labelKey: "awaitingPayment", variant: "warning" },
  confirmed: { labelKey: "confirmed", variant: "primary" },
  processing: { labelKey: "processing", variant: "primary" },
  packed: { labelKey: "packed", variant: "primary" },
  shipped: { labelKey: "shipped", variant: "primary" },
  delivered: { labelKey: "delivered", variant: "success" },
  canceled: { labelKey: "canceled", variant: "danger" },
  cancelled: { labelKey: "canceled", variant: "danger" },
  returned: { labelKey: "returned", variant: "muted" },
  failed: { labelKey: "failed", variant: "danger" },
};

/**
 * The badge of an order. A status this list does not know yet keeps the
 * label the backend gives it rather than passing for a pending order.
 * Render with `badge.labelKey ? t(`orders.status.${badge.labelKey}`) : badge.label`.
 */
export function orderStatusBadge(statusCode: string | null, backendLabel?: string): OrderStatusBadge {
  const known = statusCode ? ORDER_STATUS_CONFIG[statusCode] : undefined;
  if (known) return { labelKey: known.labelKey, label: null, variant: known.variant };
  const label = backendLabel?.trim();
  return label
    ? { labelKey: null, label, variant: "secondary" }
    : { labelKey: "pending", label: null, variant: "secondary" };
}

/** Key of a filter label, under `account.orders.filters`. */
export type OrderFilterLabelKey = "all" | "pending" | "confirmed" | "inDelivery" | "delivered" | "canceled";

/**
 * The filters of the list. « En livraison » asks `in_delivery`: the orders
 * shipped or with a shipment on its way (an order in delivery is seldom
 * `shipped` itself, so filtering on that status listed nothing).
 */
export const ORDER_STATUS_FILTERS: ReadonlyArray<{ labelKey: OrderFilterLabelKey; value: string | undefined }> = [
  { labelKey: "all", value: undefined },
  { labelKey: "pending", value: "pending" },
  { labelKey: "confirmed", value: "confirmed" },
  { labelKey: "inDelivery", value: "in_delivery" },
  { labelKey: "delivered", value: "delivered" },
  { labelKey: "canceled", value: "canceled" },
];

/** The page asked in the address: a whole number from 1, anything else is 1. */
export function parseOrdersPage(value: string | undefined): number {
  if (!value || !/^\d{1,6}$/.test(value)) return 1;
  return Math.max(1, Number(value));
}

/** The address of a page of the list, keeping its filter. */
export function ordersPageHref(status: string | undefined, page = 1): string {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/account/orders?${query}` : "/account/orders";
}

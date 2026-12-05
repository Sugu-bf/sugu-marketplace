/**
 * Recovering a checkout whose order may already exist (UAT-008).
 *
 * The order was created on the server in 15 s while the browser stopped
 * waiting: the buyer saw "Problème de connexion", and retrying then failed on
 * the session, already converted into that order, with nothing to find it.
 *
 * - The backend now answers a converted session with HTTP 422 and
 *   `{ code: "CHECKOUT_SESSION_CONVERTED", data: { order_id, order_number,
 *   order_ids } }` (PATCH session and POST orders): the checkout sends the
 *   buyer to that order.
 * - A request that got no answer after the order was submitted may have
 *   created it: the buyer is told so and pointed to their orders before
 *   retrying.
 *
 * The detection is local to the checkout (src/lib/api/errors.ts is not
 * touched); the client keeps the envelope's `code` and `data` in
 * ApiError.details.
 */

import { ApiError } from "@/lib/api/errors";

export const CHECKOUT_SESSION_CONVERTED = "CHECKOUT_SESSION_CONVERTED";

export const ORDERS_PAGE = "/account/orders";

export const CONVERTED_ORDER_MESSAGE = "Votre commande a bien été enregistrée.";

export interface ConvertedCheckout {
  orderId: string | null;
  orderNumber: string | null;
  orderIds: string[];
}

/** An order id we may put in a URL: a ULID or a plain numeric id. */
function safeId(value: unknown): string | null {
  if (typeof value === "number" && Number.isSafeInteger(value) && value > 0) return String(value);
  if (typeof value !== "string") return null;
  const id = value.trim();
  return /^[0-9A-Za-z_-]{1,64}$/.test(id) ? id : null;
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/** The order a converted session became, or null for any other error. */
export function convertedCheckoutOf(error: unknown): ConvertedCheckout | null {
  if (!(error instanceof ApiError)) return null;

  const details = record(error.details);
  const code = details?.code ?? details?.errorCode;
  if (code !== CHECKOUT_SESSION_CONVERTED) return null;

  const data = record(details?.data) ?? {};
  const orderIds = Array.isArray(data.order_ids)
    ? data.order_ids.map(safeId).filter((id): id is string => id !== null)
    : [];
  const orderId = safeId(data.order_id) ?? orderIds[0] ?? null;
  const orderNumber =
    typeof data.order_number === "string" && data.order_number.trim()
      ? data.order_number.trim()
      : null;

  return { orderId, orderNumber, orderIds };
}

/** Where to send the buyer: the order's tracking, or their orders. */
export function convertedCheckoutDestination(converted: ConvertedCheckout): string {
  return converted.orderId
    ? `/track-order?order=${encodeURIComponent(converted.orderId)}`
    : ORDERS_PAGE;
}

/**
 * No usable answer to the order request: the browser or the BFF stopped
 * waiting, or Laravel could not be reached. The order may exist.
 */
export function isOrderOutcomeUnknown(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  if (error.code === "TIMEOUT" || error.code === "NETWORK_ERROR") return true;
  // The BFF's own answers when Laravel is slow (504) or unreachable (502).
  return error.status === 502 || error.status === 503 || error.status === 504;
}

export const ORDER_OUTCOME_UNKNOWN_MESSAGE =
  "La connexion a été interrompue pendant l'enregistrement de votre commande. " +
  "Elle a peut-être bien été enregistrée : vérifiez vos commandes avant de réessayer.";

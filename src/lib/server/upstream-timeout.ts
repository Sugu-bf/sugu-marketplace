/**
 * How long the BFF (/api/backend/*) waits for Laravel.
 *
 * Checkout mutations (open a session, update it, place the order) may take
 * longer than ordinary calls: placing an order reserves stock, writes the
 * ledger and notifies the sellers. Cutting them at 15 s left orders created
 * on the server while the buyer saw a connection error (UAT-008).
 *
 * The browser waits a little longer than the BFF (CHECKOUT_MUTATION_TIMEOUT_MS
 * in features/checkout/api/checkout.api.ts), so it receives the BFF's answer,
 * a 504 included, instead of aborting first.
 */

/** Laravel has this long to answer; the visitor leaving aborts the call too. */
export const UPSTREAM_TIMEOUT_MS = 15_000;

/** Checkout session and order mutations. */
export const CHECKOUT_UPSTREAM_TIMEOUT_MS = 60_000;

/** The upstream wait for a call to /api/backend/<pathSegments>. */
export function upstreamTimeoutMs(method: string, pathSegments: readonly string[]): number {
  const mutating = method.toUpperCase() !== "GET" && method.toUpperCase() !== "HEAD";
  const checkout =
    pathSegments[0] === "api" &&
    pathSegments[1] === "v1" &&
    pathSegments[2] === "checkout" &&
    (pathSegments[3] === "sessions" || pathSegments[3] === "orders");
  return mutating && checkout ? CHECKOUT_UPSTREAM_TIMEOUT_MS : UPSTREAM_TIMEOUT_MS;
}

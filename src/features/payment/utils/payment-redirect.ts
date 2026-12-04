/**
 * Payment redirect guard.
 *
 * The backend hands the browser a provider checkout URL to leave the site for.
 * Before `window.location` is pointed at it, the URL must be an absolute
 * `https:` address on one of the payment providers we trust: anything else
 * (another scheme, a protocol-relative or relative URL, credentials in the
 * authority, a non-default port, a lookalike host such as
 * `app.ligdicash.com.evil.tld`) is refused and treated as a failed payment
 * initiation.
 *
 * The trusted hosts come from `NEXT_PUBLIC_PAYMENT_REDIRECT_HOSTS`
 * (comma-separated hostnames, inlined at build time), with the production
 * providers as default.
 *
 * A local sandbox (e.g. SuguPay's payment page on `http://localhost:5173`)
 * can be trusted outside production only, through
 * `NEXT_PUBLIC_PAYMENT_REDIRECT_DEV_ORIGINS`: comma-separated full origins,
 * matched exactly (scheme, host and port). A production build ignores it.
 */

export const DEFAULT_PAYMENT_REDIRECT_HOSTS = ["app.ligdicash.com", "api.sugupay.net"] as const;

/** Parse a comma-separated host list; an empty or missing list falls back to the defaults. */
export function parsePaymentRedirectHosts(raw: string | undefined): string[] {
  const hosts = (raw ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter((host) => host.length > 0);

  return hosts.length > 0 ? hosts : [...DEFAULT_PAYMENT_REDIRECT_HOSTS];
}

export const PAYMENT_REDIRECT_HOSTS: readonly string[] = parsePaymentRedirectHosts(
  process.env.NEXT_PUBLIC_PAYMENT_REDIRECT_HOSTS
);

/**
 * The local sandbox origins trusted outside production, from a
 * comma-separated list of full origins (`http://localhost:5173`). Each entry
 * is normalized to its origin; anything that is not an http(s) origin is
 * left out. A production build trusts none, whatever the list says.
 */
export function parsePaymentRedirectDevOrigins(
  raw: string | undefined,
  nodeEnv: string | undefined = process.env.NODE_ENV
): string[] {
  if (nodeEnv === "production") return [];

  const origins: string[] = [];
  for (const entry of (raw ?? "").split(",")) {
    const value = entry.trim();
    if (value === "") continue;
    try {
      const parsed = new URL(value);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") continue;
      if (parsed.username !== "" || parsed.password !== "") continue;
      if (!origins.includes(parsed.origin)) origins.push(parsed.origin);
    } catch {
      // Not an origin: left out.
    }
  }
  return origins;
}

export const PAYMENT_REDIRECT_DEV_ORIGINS: readonly string[] = parsePaymentRedirectDevOrigins(
  process.env.NEXT_PUBLIC_PAYMENT_REDIRECT_DEV_ORIGINS
);

/**
 * The URL to send the buyer to, normalized, or `null` when it is not a
 * trusted payment provider URL.
 */
export function safePaymentRedirectUrl(
  url: unknown,
  allowedHosts: readonly string[] = PAYMENT_REDIRECT_HOSTS,
  devOrigins: readonly string[] = PAYMENT_REDIRECT_DEV_ORIGINS
): string | null {
  if (typeof url !== "string" || url.length === 0) return null;
  // The WHATWG parser silently trims whitespace and turns "\" into "/";
  // a provider URL never needs either, so refuse rather than reinterpret.
  if (url !== url.trim() || url.includes("\\")) return null;

  // A local sandbox, trusted outside production only: same scheme, host and port.
  if (devOrigins.length > 0 && /^https?:\/\//i.test(url)) {
    try {
      const parsed = new URL(url);
      if (parsed.username === "" && parsed.password === "" && devOrigins.includes(parsed.origin)) {
        return parsed.href;
      }
    } catch {
      return null;
    }
  }

  if (!/^https:\/\//i.test(url)) return null;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") return null;
  if (parsed.username !== "" || parsed.password !== "") return null;
  if (parsed.port !== "") return null;
  if (!allowedHosts.includes(parsed.hostname)) return null;

  return parsed.href;
}

export function isTrustedPaymentUrl(
  url: unknown,
  allowedHosts: readonly string[] = PAYMENT_REDIRECT_HOSTS,
  devOrigins: readonly string[] = PAYMENT_REDIRECT_DEV_ORIGINS
): boolean {
  return safePaymentRedirectUrl(url, allowedHosts, devOrigins) !== null;
}

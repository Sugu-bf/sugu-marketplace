import { CDN_HOST, LEGACY_CDN_HOST, marketplaceUrl } from "../marketplace-domains";

/**
 * Image hosts the site may display, shared by next.config (images.remotePatterns,
 * Content-Security-Policy img-src) and the product image component.
 *
 * The production CDNs and API hosts are built in. An environment that stores
 * its photos elsewhere (a local S3/MinIO such as http://localhost:9000, a
 * staging bucket) declares its origins in NEXT_PUBLIC_IMAGE_HOSTS: a
 * comma-separated list of URLs or origins, e.g.
 *   NEXT_PUBLIC_IMAGE_HOSTS=http://localhost:9000,https://media-staging.example.com
 *
 * An image whose host is in neither list never reaches the Next optimizer: the
 * product image component renders it unoptimized (or its fallback), so one bad
 * URL from the API can no longer bring a whole page down (UAT-005).
 *
 * Pure functions of their input so next.config, the components and the tests
 * share them.
 */

export interface ImageHostPattern {
  protocol: "http" | "https";
  hostname: string;
  /** "" for the protocol's default port. */
  port: string;
  pathname: string;
}

/** Local fallback served from public/: never a production resource. */
export const PRODUCT_FALLBACK_IMAGE = "/images/fallback-product.png";

/** Built-in production hosts (formerly hard-coded in next.config.ts). */
export const DEFAULT_IMAGE_HOSTS: readonly ImageHostPattern[] = [
  { protocol: "https", hostname: LEGACY_CDN_HOST, port: "", pathname: "/**" },
  { protocol: "https", hostname: CDN_HOST, port: "", pathname: "/**" },
  { protocol: "https", hostname: "api.mysugu.com", port: "", pathname: "/**" },
  { protocol: "https", hostname: "api.myferedia.com", port: "", pathname: "/**" },
  { protocol: "https", hostname: "api-zk47m.myferedia.com", port: "", pathname: "/**" },
];

/**
 * Parses NEXT_PUBLIC_IMAGE_HOSTS. Entries that are not http(s) URLs are
 * ignored rather than failing: a typo must not take the catalogue down either.
 * A bare host name ("media.example.com") is read as https.
 */
export function parseImageHosts(value: string | undefined | null): ImageHostPattern[] {
  if (!value) return [];

  const patterns: ImageHostPattern[] = [];
  const seen = new Set<string>();

  for (const raw of value.split(",")) {
    const entry = raw.trim();
    if (!entry) continue;

    const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(entry) ? entry : `https://${entry}`;
    let url: URL;
    try {
      url = new URL(candidate);
    } catch {
      continue;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") continue;
    if (!url.hostname || url.username || url.password) continue;

    const pattern: ImageHostPattern = {
      protocol: url.protocol === "http:" ? "http" : "https",
      hostname: url.hostname.toLowerCase(),
      port: url.port,
      pathname: "/**",
    };
    const key = `${pattern.protocol}://${pattern.hostname}:${pattern.port}`;
    if (seen.has(key)) continue;
    seen.add(key);
    patterns.push(pattern);
  }

  return patterns;
}

/** Built-in hosts plus those declared in the environment. */
export function imageHostPatterns(envValue: string | undefined | null): ImageHostPattern[] {
  return [...DEFAULT_IMAGE_HOSTS, ...parseImageHosts(envValue)];
}

/** Origins of the declared hosts, for the CSP img-src directive. */
export function imageHostOrigins(patterns: readonly ImageHostPattern[]): string[] {
  return patterns.map(
    (p) => `${p.protocol}://${p.hostname}${p.port ? `:${p.port}` : ""}`,
  );
}

/**
 * Host names the optimizer cannot fetch: Next refuses loopback and private
 * addresses (images.dangerouslyAllowLocalIP stays off), so these are shown
 * unoptimized even when declared.
 */
export function isLocalImageHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".test")) return true;
  if (host === "::1" || host === "0.0.0.0") return true;
  if (/^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host)) return true;
  const m = /^172\.(\d{1,3})\./.exec(host);
  return Boolean(m && Number(m[1]) >= 16 && Number(m[1]) <= 31);
}

/**
 * Normalises an image URL coming from the API:
 * - empty / null → null (the caller shows its fallback);
 * - protocol-relative "//host/x.png" → https;
 * - site-relative "/x.png", data: and blob: URLs, http(s) URLs → kept;
 * - anything else (a bare "photo.png", "javascript:…") → null.
 */
export function normalizeImageSrc(src: string | null | undefined): string | null {
  const value = src?.trim();
  if (!value) return null;
  if (value.startsWith("//")) return marketplaceUrl(`https:${value}`);
  if (value.startsWith("/")) return value;
  if (/^(data|blob):/i.test(value)) return value;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? marketplaceUrl(value) : null;
  } catch {
    return null;
  }
}

/** True when the URL matches one of the patterns (protocol, host and port). */
export function matchesImageHost(src: string, patterns: readonly ImageHostPattern[]): boolean {
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return false;
  }
  const protocol = url.protocol.replace(/:$/, "");
  const hostname = url.hostname.toLowerCase();
  return patterns.some(
    (p) => p.protocol === protocol && p.hostname === hostname && p.port === url.port,
  );
}

/**
 * Whether next/image may run this (already normalised) src through its
 * optimizer. Site-relative paths always can; absolute URLs only when their
 * host is configured and reachable by the optimizer. Everything else is
 * rendered unoptimized: the browser loads it directly, and a failure only
 * affects that image.
 */
export function canOptimizeImage(src: string, patterns: readonly ImageHostPattern[]): boolean {
  if (src.startsWith("/") && !src.startsWith("//")) return !src.includes("?");
  if (!matchesImageHost(src, patterns)) return false;
  return !isLocalImageHost(new URL(src).hostname);
}

/** Patterns of this build: NEXT_PUBLIC_* is inlined into the client bundle. */
export const IMAGE_HOST_PATTERNS: readonly ImageHostPattern[] = imageHostPatterns(
  process.env.NEXT_PUBLIC_IMAGE_HOSTS,
);

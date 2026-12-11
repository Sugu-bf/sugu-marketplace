/**
 * Open Graph image URLs for the marketplace and product pages.
 *
 * Strategy:
 * 1. If the image is served from cdn.sugu.pro or api.mysugu.com,
 *    use Cloudflare Image Resizing (via /cdn-cgi/image/) for free.
 * 2. Otherwise return the raw URL unchanged (external sources).
 * 3. A site-default PNG is used when no URL is provided.
 *
 * Cloudflare Image Resizing must be enabled on the sugu.pro zone.
 * See: https://developers.cloudflare.com/images/image-resizing/
 */

import { SITE_NAME, SITE_URL } from "./constants";

export const DEFAULT_OG_IMAGE = {
  url: "https://cdn.feredia.com/p/feredia-apercu.png",
  width: 1200,
  height: 1200,
  type: "image/png",
  alt: SITE_NAME,
} as const;

const CDN_HOSTS = ["cdn.sugu.pro", "api.mysugu.com"];

/**
 * Build an OG-optimised image URL (1200×630, fit=cover) for Facebook Ads.
 *
 * @param rawUrl - The source image URL (from the product API)
 * @returns A Cloudflare-resized URL or the original URL if not on our CDN.
 */
export function buildOgImageUrl(rawUrl: string | undefined | null): string {
  if (!rawUrl) return DEFAULT_OG_IMAGE.url;

  const isCdnImage = CDN_HOSTS.some((host) => rawUrl.includes(host));
  if (!isCdnImage) return rawUrl;

  // Cloudflare Image Resizing — proxied through our own domain
  const encoded = encodeURIComponent(rawUrl);
  return `${SITE_URL}/cdn-cgi/image/width=1200,height=630,fit=cover,format=auto/${encoded}`;
}

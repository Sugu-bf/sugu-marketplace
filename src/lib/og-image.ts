import { SITE_NAME, SITE_URL } from "./constants";
import { marketplaceUrl } from "./marketplace-domains";

export const DEFAULT_OG_IMAGE = {
  url: "https://cdn.feredia.com/p/feredia-apercu.png",
  width: 1200,
  height: 1200,
  type: "image/png",
  alt: SITE_NAME,
} as const;

/**
 * Build an OG-optimised image URL (1200×630, fit=cover) for Facebook Ads.
 *
 * @param rawUrl - The source image URL (from the product API)
 * @returns The public image directly, with resizing for historical API assets.
 */
export function buildOgImageUrl(rawUrl: string | undefined | null): string {
  if (!rawUrl) return DEFAULT_OG_IMAGE.url;

  // The Feredia CDN serves the final image, including for legacy R2 paths.
  if (!/^https:\/\/api\.mysugu\.com\//i.test(rawUrl)) return marketplaceUrl(rawUrl);

  // Cloudflare Image Resizing — proxied through our own domain
  const encoded = encodeURIComponent(rawUrl);
  return `${SITE_URL}/cdn-cgi/image/width=1200,height=630,fit=cover,format=auto/${encoded}`;
}

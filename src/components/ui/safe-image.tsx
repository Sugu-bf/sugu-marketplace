"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";
import {
  IMAGE_HOST_PATTERNS,
  PRODUCT_FALLBACK_IMAGE,
  canOptimizeImage,
  normalizeImageSrc,
} from "@/lib/images/image-hosts";

export interface SafeImageProps extends Omit<ImageProps, "src"> {
  /** URL from the API: may be empty, relative, or on an undeclared host. */
  src: string | null | undefined;
  /** Shown when src is unusable or fails to load. Defaults to the local product placeholder. */
  fallbackSrc?: string;
}

/**
 * next/image for URLs that come from the API (product photos).
 *
 * next/image throws during render when an absolute URL's host is not in
 * images.remotePatterns, which took the whole catalogue down for one photo
 * stored on an undeclared host (UAT-005). This wrapper:
 * - optimizes only site-relative paths and declared, reachable hosts;
 * - renders every other URL unoptimized (the browser loads it directly);
 * - swaps to the local placeholder when the URL is unusable or fails to load.
 */
function SafeImage({
  src,
  fallbackSrc = PRODUCT_FALLBACK_IMAGE,
  unoptimized,
  onError,
  alt,
  ...rest
}: SafeImageProps) {
  const normalized = normalizeImageSrc(src);
  // The src that failed to load; a new src from props is tried again.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const current = !normalized || failedSrc === normalized ? fallbackSrc : normalized;
  const optimize = canOptimizeImage(current, IMAGE_HOST_PATTERNS);

  return (
    <Image
      {...rest}
      alt={alt}
      src={current}
      unoptimized={unoptimized || !optimize}
      onError={(event) => {
        if (normalized && current === normalized) setFailedSrc(normalized);
        onError?.(event);
      }}
    />
  );
}

export { SafeImage };

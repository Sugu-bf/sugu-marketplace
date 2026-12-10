import { createHash, timingSafeEqual } from "node:crypto";
import { LOCALES } from "@/i18n/locales";

/**
 * Validation of the on-demand revalidation requests sent by the backend
 * (src/app/api/revalidate/route.ts).
 */

export const REVALIDATE_MAX_ITEMS = 100;
// Next ignores longer tags and paths (NEXT_CACHE_TAG_MAX_LENGTH, soft tags).
export const REVALIDATE_MAX_ITEM_LENGTH = 256;

function digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

/**
 * Constant-time comparison: both sides are hashed to the same length first,
 * so neither the content nor the length of the secret leaks through timing.
 * Always false when no secret is configured.
 */
export function secretMatches(provided: string | null, expected: string | undefined): boolean {
  if (!expected || !provided) return false;
  return timingSafeEqual(digest(provided), digest(expected));
}

// A site path: unreserved / sub-delims / percent-encoded segments only, so no
// query, fragment, backslash, whitespace, control character nor "//".
const SEGMENT = "[A-Za-z0-9\\-._~%!$&'()*+,;=:@]+";
const PATH_PATTERN = new RegExp(`^/(?:${SEGMENT}(?:/${SEGMENT})*/?)?$`);
// A cache tag: visible ASCII only (Next forwards tags in a header).
const TAG_PATTERN = /^[\x21-\x7E]+$/;

function isValidPath(value: string): boolean {
  return PATH_PATTERN.test(value) && !value.split("/").some((segment) => segment === "." || segment === "..");
}

export type RevalidateRequest = { paths: string[]; tags: string[] };

/** The request, or the reason it is refused (400). */
export function parseRevalidateBody(payload: unknown): RevalidateRequest | string {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return "The body must be a JSON object.";
  }
  const record = payload as Record<string, unknown>;
  const result: RevalidateRequest = { paths: [], tags: [] };

  for (const key of ["paths", "tags"] as const) {
    const value = record[key];
    if (value === undefined || value === null) continue;
    if (!Array.isArray(value)) return `"${key}" must be an array of strings.`;
    if (value.length > REVALIDATE_MAX_ITEMS) {
      return `"${key}" accepts at most ${REVALIDATE_MAX_ITEMS} entries.`;
    }
    for (const item of value) {
      if (typeof item !== "string" || item.length === 0 || item.length > REVALIDATE_MAX_ITEM_LENGTH) {
        return `"${key}" entries must be non-empty strings of at most ${REVALIDATE_MAX_ITEM_LENGTH} characters.`;
      }
      if (key === "paths" ? !isValidPath(item) : !TAG_PATTERN.test(item)) {
        return `Invalid entry in "${key}".`;
      }
    }
    result[key] = [...new Set(value as string[])];
  }

  if (result.paths.length === 0 && result.tags.length === 0) {
    return 'Nothing to revalidate: send "paths" and/or "tags".';
  }
  return result;
}

const LOCALE_PREFIX = new RegExp(`^/(?:${LOCALES.join("|")})(?=/|$)`);

/**
 * The cache paths of a public path. The route cache is keyed on the internal
 * path, where next-intl always has the language segment: the public French
 * URL /product/x is rendered as /fr/product/x.
 *
 * - "/en/product/x" targets English only;
 * - "/product/x" (no prefix) targets every language, plus the path as given.
 */
export function cachePathsFor(path: string): string[] {
  const normalized = path.length > 1 ? path.replace(/\/+$/, "") : path;
  if (LOCALE_PREFIX.test(normalized)) return [normalized];
  const localized = LOCALES.map((locale) => (normalized === "/" ? `/${locale}` : `/${locale}${normalized}`));
  return [...new Set([normalized, ...localized])];
}

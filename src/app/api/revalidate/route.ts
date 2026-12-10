import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { readCappedBody } from "@/lib/server/read-capped-body";
import {
  cachePathsFor,
  parseRevalidateBody,
  secretMatches,
} from "@/lib/server/revalidate-request";

/**
 * On-demand revalidation, called by the backend once content is published
 * (a new translation, for instance), so visitors do not wait for the ISR
 * period to end.
 *
 *   POST /api/revalidate
 *   x-revalidate-secret: <REVALIDATE_SECRET>
 *   { "paths": ["/product/x", "/en/blog/y"], "tags": ["product:x"] }
 *
 * - A path with a language prefix (/en/…) targets that language; a path
 *   without one (/product/x) targets every language.
 * - Tags are the data-cache tags of src/lib/api/cache.ts (CacheTags). A tag
 *   covers every language: the language is part of each fetch's cache key,
 *   not of its tags.
 *
 * 401 without the right secret (or when none is configured), 400 on a body
 * that is not { paths?: string[], tags?: string[] } within the limits, 200
 * otherwise. The secret is never logged nor echoed.
 */

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 32 * 1024;

function json(body: Record<string, unknown>, status: number): NextResponse {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const expected = process.env.REVALIDATE_SECRET;
  if (!expected) console.warn("[revalidate] REVALIDATE_SECRET is not set: request refused.");
  if (!secretMatches(request.headers.get("x-revalidate-secret"), expected)) {
    return json({ error: "unauthorized" }, 401);
  }

  const body = await readCappedBody(request, MAX_BODY_BYTES);
  if (!body) return json({ error: "The body is too large." }, 400);

  let payload: unknown;
  try {
    payload = JSON.parse(new TextDecoder().decode(body));
  } catch {
    return json({ error: "The body must be JSON." }, 400);
  }

  const parsed = parseRevalidateBody(payload);
  if (typeof parsed === "string") return json({ error: parsed }, 400);

  const paths = [...new Set(parsed.paths.flatMap(cachePathsFor))];
  for (const path of paths) revalidatePath(path);
  // Expired now: the next visitor gets the new content, not one more stale view.
  for (const tag of parsed.tags) revalidateTag(tag, { expire: 0 });

  console.info(`[revalidate] ${paths.length} path(s), ${parsed.tags.length} tag(s)`);
  return json({ revalidated: true, paths, tags: parsed.tags }, 200);
}

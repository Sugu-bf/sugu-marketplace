import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

import { POST } from "@/app/api/revalidate/route";
import { cachePathsFor, parseRevalidateBody, secretMatches } from "@/lib/server/revalidate-request";

const { revalidatePath, revalidateTag } = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath, revalidateTag }));

const SECRET = "s3cret-value-for-tests-0123456789abcdef";

function call(body: unknown, secret: string | null = SECRET): Promise<Response> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (secret !== null) headers["x-revalidate-secret"] = secret;
  return POST(
    new NextRequest("https://feredia.test/api/revalidate", {
      method: "POST",
      headers,
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  vi.stubEnv("REVALIDATE_SECRET", SECRET);
  revalidatePath.mockClear();
  revalidateTag.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("POST /api/revalidate", () => {
  it("revalidates every language of an unprefixed path, and the tags", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const response = await call({ paths: ["/product/riz-25kg"], tags: ["product:riz-25kg"] });

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toMatchObject({
      revalidated: true,
      paths: ["/product/riz-25kg", "/fr/product/riz-25kg", "/en/product/riz-25kg"],
      tags: ["product:riz-25kg"],
    });
    expect(revalidatePath.mock.calls.map(([path]) => path)).toEqual([
      "/product/riz-25kg",
      "/fr/product/riz-25kg",
      "/en/product/riz-25kg",
    ]);
    expect(revalidateTag).toHaveBeenCalledWith("product:riz-25kg", { expire: 0 });
    // The log line never carries the secret.
    expect(JSON.stringify(info.mock.calls)).not.toContain(SECRET);
  });

  it("revalidates only the language of a prefixed path", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const response = await call({ paths: ["/en/blog/hello/"] });

    expect(response.status).toBe(200);
    expect(revalidatePath.mock.calls.map(([path]) => path)).toEqual(["/en/blog/hello"]);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("refuses a missing or wrong secret without revalidating anything", async () => {
    for (const secret of [null, "", "wrong", `${SECRET}x`]) {
      const response = await call({ tags: ["products"] }, secret);
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: "unauthorized" });
    }
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("refuses every request when no secret is configured, and says so without the value", async () => {
    vi.stubEnv("REVALIDATE_SECRET", "");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const response = await call({ tags: ["products"] }, "");

    expect(response.status).toBe(401);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("REVALIDATE_SECRET is not set"));
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("answers 400 on a body that is not the expected JSON", async () => {
    for (const body of [
      "not json",
      "[]",
      {},
      { paths: [] },
      { paths: "/product/x" },
      { tags: [42] },
      { paths: ["product/x"] },
      { paths: ["/product/x?preview=1"] },
      { paths: ["/a/../account"] },
      { paths: ["//evil.test/x"] },
      { tags: ["with space"] },
      { tags: ["x".repeat(257)] },
      { tags: Array.from({ length: 101 }, (_, i) => `t${i}`) },
    ]) {
      const response = await call(body);
      expect(response.status, JSON.stringify(body).slice(0, 60)).toBe(400);
      expect(typeof (await response.json()).error).toBe("string");
    }
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("refuses an oversized body", async () => {
    const response = await call({ tags: ["a".repeat(40 * 1024)] });
    expect(response.status).toBe(400);
  });
});

describe("revalidate request helpers", () => {
  it("compares secrets in constant time and never matches an empty secret", () => {
    expect(secretMatches(SECRET, SECRET)).toBe(true);
    expect(secretMatches("short", SECRET)).toBe(false);
    expect(secretMatches(SECRET, undefined)).toBe(false);
    expect(secretMatches("", "")).toBe(false);
  });

  it("maps the home page to every language", () => {
    expect(cachePathsFor("/")).toEqual(["/", "/fr", "/en"]);
    expect(cachePathsFor("/en")).toEqual(["/en"]);
    // "/english" is not a language prefix.
    expect(cachePathsFor("/english")).toEqual(["/english", "/fr/english", "/en/english"]);
  });

  it("deduplicates paths and tags", () => {
    expect(parseRevalidateBody({ paths: ["/a", "/a"], tags: ["t", "t"] })).toEqual({
      paths: ["/a"],
      tags: ["t"],
    });
  });
});

/**
 * next.config — the image optimizer, the response fingerprint (audit P0-4)
 * and the security headers sent with every route (audit P1-12).
 *
 * AVIF is encoded only on a Next past the optimizer advisories (>= 16.4.3);
 * the optimizer only fetches from the hosts the site really serves images
 * from, and no response advertises the framework.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants";
import config from "../../next.config";
import nextPackage from "next/package.json";

const nextConfig = config(PHASE_DEVELOPMENT_SERVER);

const COMPLETE_BUILD_ENV = {
  NEXT_PUBLIC_API_BASE_URL: "https://api.mysugu.com",
  NEXT_PUBLIC_APP_URL: "https://feredia.com",
  NEXT_PUBLIC_GOOGLE_CLIENT_ID_WEB: "123-abc.apps.googleusercontent.com",
  NEXT_PUBLIC_REVERB_APP_KEY: "public-key",
  NEXT_PUBLIC_REVERB_HOST: "ws.mysugu.com",
  NEXT_PUBLIC_REVERB_PORT: "443",
  NEXT_PUBLIC_REVERB_SCHEME: "https",
};


afterEach(() => vi.unstubAllEnvs());

describe("next.config", () => {
  it("serves AVIF and WebP, AVIF only on a patched Next (>= 16.4.3)", () => {
    expect(nextConfig.images?.formats).toEqual(["image/avif", "image/webp"]);
    const [major, minor, patch] = nextPackage.version.split(".").map(Number);
    expect(major * 1_000_000 + minor * 1_000 + patch).toBeGreaterThanOrEqual(16_004_003);
  });

  it("only optimizes images from the CDN and the API host", () => {
    const hosts = nextConfig.images?.remotePatterns?.map((pattern) => pattern.hostname);
    expect(hosts).toEqual([
      "cdn.sugu.pro", "cdn.feredia.com", "api.mysugu.com", "api.myferedia.com", "api-zk47m.myferedia.com",
    ]);
  });

  it("sends the security headers with every route", async () => {
    const rules = await nextConfig.headers!();
    const everyRoute = rules.find((rule) => rule.source === "/:path*");
    expect(everyRoute?.headers.map((entry) => entry.key)).toEqual(
      expect.arrayContaining([
        "X-Content-Type-Options",
        "Referrer-Policy",
        "X-Frame-Options",
        "Permissions-Policy",
        "Content-Security-Policy-Report-Only",
      ]),
    );
  });

  it("applies the content cache rules to every language prefix", async () => {
    const rules = await nextConfig.headers!();
    const cacheControl = (source: string) =>
      rules
        .find((rule) => rule.source === source)
        ?.headers.find((entry) => entry.key === "Cache-Control")?.value;

    expect(cacheControl("/product/:slug*")).toBe("public, s-maxage=120, stale-while-revalidate=600");
    expect(cacheControl("/:locale(en)/product/:slug*")).toBe(cacheControl("/product/:slug*"));
    expect(cacheControl("/:locale(en)")).toBe(cacheControl("/"));
  });

  it("keeps the private pages out of the index in every language", async () => {
    const rules = await nextConfig.headers!();
    const noIndexed = rules
      .filter((rule) => rule.headers.some((entry) => entry.key === "X-Robots-Tag") && !rule.has)
      .map((rule) => rule.source);

    expect(noIndexed).toEqual(expect.arrayContaining(["/account/:path*", "/:locale(en)/account/:path*", "/:locale(en)/checkout/:path*"]));
    // The API has no language prefix.
    expect(noIndexed).toContain("/api/:path*");
    expect(noIndexed).not.toContain("/:locale(en)/api/:path*");
  });

  it("fixes the coming-soon flag at build time, off unless explicitly on", () => {
    expect(nextConfig.env?.COMING_SOON_ENABLED).toBe(
      process.env.COMING_SOON_ENABLED === "true" ? "true" : "false",
    );
  });

  it("does not announce the framework", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });

  it("fails a production build on an incomplete environment (audit P1-13)", () => {
    for (const [name, value] of Object.entries(COMPLETE_BUILD_ENV)) vi.stubEnv(name, value);
    expect(() => config(PHASE_PRODUCTION_BUILD)).not.toThrow();

    vi.stubEnv("NEXT_PUBLIC_GOOGLE_CLIENT_ID_WEB", "");
    expect(() => config(PHASE_PRODUCTION_BUILD)).toThrow(/NEXT_PUBLIC_GOOGLE_CLIENT_ID_WEB: is required/);
  });
});

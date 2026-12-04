/**
 * The proxy end to end: a legacy URL is redirected, an App Router path never
 * reaches the backend, the coming-soon wall sends the catalogue home and
 * serves the landing page in place of "/" (audit M2).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import proxy from "@/proxy";
import { __clearSeoRedirectCache } from "@/lib/routing/seo-redirects";

beforeEach(() => __clearSeoRedirectCache());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("proxy", () => {
  it.each(["/cart", "/checkout?session=existing", "/payments/success?ref=existing", "/payments/failed?ref=existing"])(
    "keeps an in-progress checkout on its original host at %s",
    async (path) => {
      const response = await proxy(new NextRequest(`https://sugu.pro${path}`));
      expect(response.headers.get("location")).toBeNull();
      // Servie en français, sans préfixe (réécrite vers le segment [locale]).
      expect(response.headers.get("x-middleware-rewrite")).toBe(`https://sugu.pro/fr${path}`);
    },
  );

  it.each(["sugu.pro", "www.sugu.pro", "www.feredia.com"])("keeps the path and query from %s", async (host) => {
    const request = new NextRequest("http://localhost:3000/product/pagne%20tisse?utm_source=a&ref=1&ref=2", {
      headers: { host },
    });
    const response = await proxy(request);
    expect(response.status).toBe(301);
    expect(response.headers.get("location")).toBe("https://feredia.com/product/pagne%20tisse?utm_source=a&ref=1&ref=2");
  });

  it("keeps API calls, posts, the historic CDN and staging on their own host", async () => {
    vi.stubEnv("COMING_SOON_ENABLED", "false");
    for (const request of [
      new NextRequest("https://sugu.pro/api/backend/cart"),
      new NextRequest("https://sugu.pro/", { method: "POST" }),
      new NextRequest("https://cdn.sugu.pro/p/logo.webp"),
      new NextRequest("https://zk47m.sugu.pro/"),
    ]) {
      expect((await proxy(request)).headers.get("location")).toBeNull();
    }
  });

  it("redirects a legacy URL to the backend's destination", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ match: true, to: "/category/fruits", status_code: 301 })),
    );

    const response = await proxy(new NextRequest("https://feredia.com/ancienne-categorie?p=2"));

    expect(response.status).toBe(301);
    expect(response.headers.get("location")).toBe("https://feredia.com/category/fruits?p=2");
  });

  it("asks the backend with the visitor's signed address, never the written chain", async () => {
    vi.stubEnv("SUGU_EDGE_SECRET", "0123456789abcdef0123456789abcdef");
    const fetchMock = vi.fn(async () => Response.json({ match: false }));
    vi.stubGlobal("fetch", fetchMock);

    await proxy(
      new NextRequest("https://feredia.com/vieille-page", {
        headers: { "x-forwarded-for": "198.18.0.9, 41.203.64.10" },
      }),
    );

    const sent = new Headers((fetchMock.mock.calls[0] as unknown as [URL, RequestInit])[1].headers);
    expect(sent.get("x-sugu-client-ip")).toBe("41.203.64.10");
    expect(sent.has("x-forwarded-for")).toBe(false);
  });

  it("serves an App Router path without asking the backend", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    for (const path of ["/", "/product/x", "/payments/success"]) {
      const response = await proxy(new NextRequest(`https://feredia.com${path}`));
      expect(response.headers.get("location")).toBeNull();
      expect(response.headers.get("x-middleware-rewrite")).toBe(`https://feredia.com/fr${path === "/" ? "" : path}`);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("walls the catalogue off while coming soon", async () => {
    vi.stubEnv("COMING_SOON_ENABLED", "true");

    const response = await proxy(new NextRequest("https://feredia.com/product/x"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://feredia.com/");
  });

  it("serves the landing page in place of the home while coming soon", async () => {
    vi.stubEnv("COMING_SOON_ENABLED", "true");

    const response = await proxy(new NextRequest("https://feredia.com/"));

    expect(response.headers.get("x-middleware-rewrite")).toBe("https://feredia.com/fr/coming-soon");
  });

  it("serves the home itself once launched", async () => {
    vi.stubEnv("COMING_SOON_ENABLED", "false");

    const response = await proxy(new NextRequest("https://feredia.com/"));

    expect(response.headers.get("x-middleware-rewrite")).toBe("https://feredia.com/fr");
  });

  it.each(["true", "false"])("never serves the landing page at its own address (%s)", async (flag) => {
    vi.stubEnv("COMING_SOON_ENABLED", flag);

    const response = await proxy(new NextRequest("https://feredia.com/coming-soon"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://feredia.com/");
  });

  describe("languages", () => {
    beforeEach(() => vi.stubEnv("COMING_SOON_ENABLED", "false"));

    it("serves English pages under /en without asking the backend", async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);

      for (const path of ["/en", "/en/product/x", "/en/cart"]) {
        const response = await proxy(new NextRequest(`https://feredia.com${path}`));
        expect(response.headers.get("location")).toBeNull();
        // Déjà au bon segment [locale] : servie telle quelle.
        const rewrite = response.headers.get("x-middleware-rewrite");
        expect(rewrite === null || rewrite === `https://feredia.com${path}`).toBe(true);
      }
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("never sets a cookie on a page response (CDN cache)", async () => {
      const response = await proxy(new NextRequest("https://feredia.com/en/product/x"));
      expect(response.headers.get("set-cookie")).toBeNull();
    });

    it("keeps French URLs without prefix: /fr/x goes to /x", async () => {
      const response = await proxy(new NextRequest("https://feredia.com/fr/product/x?q=1"));
      expect(response.status).toBeGreaterThanOrEqual(300);
      expect(response.headers.get("location")).toBe("https://feredia.com/product/x?q=1");
    });

    it("opens a French URL in the language the visitor chose", async () => {
      const response = await proxy(
        new NextRequest("https://feredia.com/product/x?q=1", { headers: { cookie: "NEXT_LOCALE=en" } }),
      );
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe("https://feredia.com/en/product/x?q=1");
    });

    it("ignores the browser language: no choice, no redirect", async () => {
      const response = await proxy(
        new NextRequest("https://feredia.com/product/x", { headers: { "accept-language": "en-US,en;q=0.9" } }),
      );
      expect(response.headers.get("location")).toBeNull();
    });

    it("does not redirect a visitor who chose French, nor an unknown cookie value", async () => {
      for (const cookie of ["NEXT_LOCALE=fr", "NEXT_LOCALE=xx"]) {
        const response = await proxy(new NextRequest("https://feredia.com/cart", { headers: { cookie } }));
        expect(response.headers.get("location")).toBeNull();
      }
    });

    it("keeps the language through a legacy redirect", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => Response.json({ match: true, to: "/category/fruits", status_code: 301 })),
      );

      const response = await proxy(new NextRequest("https://feredia.com/en/ancienne-categorie"));

      expect(response.status).toBe(301);
      expect(response.headers.get("location")).toBe("https://feredia.com/en/category/fruits");
    });

    it("walls the English catalogue off to the English home while coming soon", async () => {
      vi.stubEnv("COMING_SOON_ENABLED", "true");

      const wall = await proxy(new NextRequest("https://feredia.com/en/product/x"));
      expect(wall.headers.get("location")).toBe("https://feredia.com/en");

      const home = await proxy(new NextRequest("https://feredia.com/en"));
      expect(home.headers.get("x-middleware-rewrite")).toBe("https://feredia.com/en/coming-soon");
    });
  });
});

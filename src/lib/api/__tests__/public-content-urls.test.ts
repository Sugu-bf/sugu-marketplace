/**
 * P0-16 (audit 2026-10-29): blog, CMS pages, FAQ and branding called
 * `${API_BASE_URL}/v1/...`, a path Laravel does not serve (its routes live
 * under /api): the blog was empty, posts and pages answered 404 while listed
 * in the sitemap, the FAQ was empty and the branding never applied.
 *
 * Each of them now goes through publicUrl() (/api/v1/public/...), with a
 * timeout; a post or page is "not found" only on a 404 of the API.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { API_BASE_URL } from "@/lib/api/config";
import { queryFaqItems } from "@/features/faq/queries/faq-queries";
import { fetchBranding } from "@/lib/branding.service";
import { generateMetadata as blogPostMetadata } from "@/app/[locale]/(main)/blog/[slug]/page";
import { generateMetadata as cmsPageMetadata } from "@/app/[locale]/(main)/pages/[slug]/page";

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function calledUrl(): string {
  return String(fetchMock.mock.calls[0][0]);
}

function calledInit(): RequestInit {
  return fetchMock.mock.calls[0][1] as RequestInit;
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("public content URLs", () => {
  it("updates old official addresses from the FAQ and branding before rendering", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ faqs: [{ answer: "fraude@sugu.pro" }] }));
    expect(await queryFaqItems("en")).toEqual([{ answer: "fraude@feredia.com" }]);

    fetchMock.mockResolvedValueOnce(jsonResponse({ branding: { site: { support_email: "support@sugu.pro" } } }));
    expect((await fetchBranding("en")).site.support_email).toBe("support@feredia.com");
  });

  it("fetches the FAQ under /api/v1/public, with a timeout", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ faqs: [] }));

    await queryFaqItems("fr", "livraison");

    expect(calledUrl()).toBe(`${API_BASE_URL}/api/v1/public/help/faqs?category=livraison`);
    expect(calledInit().signal).toBeInstanceOf(AbortSignal);
  });

  it("fetches the branding under /api/v1/public, with a timeout", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));

    await fetchBranding();

    expect(calledUrl()).toBe(`${API_BASE_URL}/api/v1/public/marketplace-config`);
    expect(calledInit().signal).toBeInstanceOf(AbortSignal);
  });

  it("fetches a blog post under /api/v1/public, slug encoded", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Not found" }, 404));

    const metadata = await blogPostMetadata({ params: Promise.resolve({ slug: "a/../b", locale: "fr" as const }) });

    expect(calledUrl()).toBe(`${API_BASE_URL}/api/v1/public/blog/posts/a%2F..%2Fb`);
    expect(metadata.title).toBe("Article introuvable");
  });

  it("fetches a CMS page under /api/v1/public", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Not found" }, 404));

    const metadata = await cmsPageMetadata({ params: Promise.resolve({ slug: "cgv", locale: "fr" as const }) });

    expect(calledUrl()).toBe(`${API_BASE_URL}/api/v1/public/pages/cgv`);
    expect(metadata.title).toBe("Page introuvable");
  });

  it("does not turn an outage of the API into a missing post or page", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Server Error" }, 503));

    await expect(blogPostMetadata({ params: Promise.resolve({ slug: "x", locale: "fr" as const }) })).rejects.toThrow();
    await expect(cmsPageMetadata({ params: Promise.resolve({ slug: "x", locale: "fr" as const }) })).rejects.toThrow();
  });
});

describe("public content language", () => {
  function sentHeaders(call = 0): Headers {
    return new Headers((fetchMock.mock.calls[call][1] as RequestInit).headers);
  }

  it("asks every content read in the page's language", async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ message: "Not found" }, 404));

    await queryFaqItems("en");
    await fetchBranding("en");
    await blogPostMetadata({ params: Promise.resolve({ slug: "x", locale: "en" as const }) });
    await cmsPageMetadata({ params: Promise.resolve({ slug: "x", locale: "en" as const }) });

    expect(fetchMock).toHaveBeenCalledTimes(4);
    for (let call = 0; call < 4; call++) {
      expect(sentHeaders(call).get("X-Locale")).toBe("en");
      expect(sentHeaders(call).get("Accept-Language")).toBe("en");
    }
  });

  it("tags the cached reads so the backend can revalidate them", async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ message: "Not found" }, 404));

    await blogPostMetadata({ params: Promise.resolve({ slug: "hello", locale: "fr" as const }) });
    await cmsPageMetadata({ params: Promise.resolve({ slug: "cgv", locale: "fr" as const }) });

    const tags = (call: number) =>
      (fetchMock.mock.calls[call][1] as { next?: { tags?: string[] } }).next?.tags;
    expect(tags(0)).toContain("blog-post:hello");
    expect(tags(1)).toContain("cms-page:cgv");
  });
});

describe("indexing of translated content", () => {
  function post(contentTranslation: unknown) {
    return {
      post: {
        id: "1",
        title: "Hello",
        slug: "hello",
        published_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
        excerpt: null,
        reading_time: null,
        seo: { title: "", description: null, noindex: false, canonical_url: null, og_image_url: null },
        cover: null,
        categories: [],
        tags: [],
        author: null,
        content_format: "html",
        content: "<p>Hello</p>",
        content_translation: contentTranslation,
      },
    };
  }

  it("does not index a post served untranslated in another language", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(post({ locale: "en", source_locale: "fr", translated: false, machine: false })),
    );

    const metadata = await blogPostMetadata({ params: Promise.resolve({ slug: "hello", locale: "en" as const }) });

    expect(metadata.robots).toEqual({ index: false, follow: true });
    expect(metadata.alternates).toBeUndefined();
  });

  it("links a translated post to its original with hreflang", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(post({ locale: "en", source_locale: "fr", translated: true, machine: true, original: { title: "Bonjour" } })),
    );

    const metadata = await blogPostMetadata({ params: Promise.resolve({ slug: "hello", locale: "en" as const }) });

    expect(metadata.robots).toBeUndefined();
    expect(metadata.alternates?.canonical).toMatch(/\/en\/blog\/hello$/);
    expect(Object.keys(metadata.alternates?.languages ?? {})).toEqual(["fr", "en", "x-default"]);
  });
});

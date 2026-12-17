import { describe, expect, it, vi } from "vitest";
import { SITE_URL } from "@/lib/constants";
import { organizationJsonLd, productDescription, productJsonLd, safeJsonLd } from "../structured-data";
import { generateMetadata as categoryMetadata } from "@/app/[locale]/(main)/category/[slug]/page";
import { generateMetadata as storeMetadata } from "@/app/[locale]/(main)/store/[slug]/page";

const mocks = vi.hoisted(() => ({ category: vi.fn(), vendor: vi.fn() }));
vi.mock("next-intl/server", () => ({ getTranslations: async () => () => "Feredia" }));
vi.mock("@/features/category", () => ({
  queryCategoryPageData: mocks.category,
  parseCategorySearchParams: ({ sort }: { sort?: string }) => ({
    page: 1, subcats: [], priceMin: null, priceMax: null, ratingMin: null,
    inStock: false, sort: sort ?? "relevance", view: "grid",
  }),
}));
vi.mock("@/features/store/api/store.api", () => ({ fetchVendorPage: mocks.vendor }));

describe.each(["fr", "en"] as const)("catalogue SEO (%s)", (locale) => {
  const args = { params: Promise.resolve({ slug: "mode", locale }), searchParams: Promise.resolve({}) };
  const prefix = locale === "en" ? "/en" : "";

  it("uses the actual listing, including child products, instead of cached category counts", async () => {
    mocks.category.mockResolvedValueOnce({ category: { name: "Mode" }, products: [], totalProducts: 4 });
    const empty = await categoryMetadata(args);
    expect(empty.robots).toMatchObject({ index: false });
    expect(empty.alternates).toBeUndefined();

    mocks.category.mockResolvedValue({ category: { name: "Mode" }, products: [{}], totalProducts: 0 });
    const populated = await categoryMetadata(args);
    expect(populated.alternates?.canonical).toBe(SITE_URL + prefix + "/category/mode");
    const sorted = await categoryMetadata({ ...args, searchParams: Promise.resolve({ sort: "price_asc" }) });
    expect(sorted.robots).toMatchObject({ index: false });
  });

  it("only indexes a storefront when its unfiltered catalogue has a product", async () => {
    for (const items of [[], [{}]]) {
      mocks.vendor.mockResolvedValueOnce({
        data: { vendor: { name: "Mode", description: "" }, products: { items } },
      });
      const metadata = await storeMetadata(args);
      if (!items.length) {
        expect(metadata.robots).toMatchObject({ index: false });
        expect(metadata.alternates).toBeUndefined();
      } else {
        expect(metadata.alternates?.canonical).toBe(SITE_URL + prefix + "/store/mode");
      }
    }
  });

  it("links the real return policy and never promises free checkout-based shipping", () => {
    const org = organizationJsonLd(locale);
    expect(org.hasMerchantReturnPolicy.merchantReturnLink).toBe(SITE_URL + prefix + "/politique-livraison-retours");
    const conditions = org.hasShippingService.shippingConditions;
    expect(conditions.shippingDestination).toHaveLength(8);
    expect(conditions.transitTime.duration).toMatchObject({ minValue: 1, maxValue: 10, unitCode: "DAY" });
    expect(conditions).not.toHaveProperty("shippingRate");
  });

  it("keeps the description and localized offer when editorial fields are blank", () => {
    const product = {
      name: "Thé", slug: "the", price: 1200, image: "https://cdn.feredia.com/p/the.jpg",
      description: "<p>Thé &amp; café</p><p>en vrac</p>",
      _api: { seo: { title: "Thé", description: "  ", canonical: "/product/the" }, short_description: "<p>&nbsp;</p>" },
    };
    const description = productDescription(product, 500);
    expect(description).toBe("Thé & café en vrac");
    expect(productDescription({ ...product, description: "" }, 155)).toBe("Thé");
    const input = { ...product, locale, description, currency: "F" };
    const json = JSON.parse(safeJsonLd(productJsonLd({ ...input, rating: { count: 0, average: 0 } })));
    expect(json.description).toBe(description);
    expect(json.offers.priceCurrency).toBe("XOF");
    expect(productJsonLd({ ...input, currency: "EUR" }).offers.priceCurrency).toBe("EUR");
    expect(json.offers.url).toBe(SITE_URL + prefix + "/product/the");
    expect(json).not.toHaveProperty("review");
    expect(json).not.toHaveProperty("aggregateRating");
    const review = {
      id: 1, rating: 4, author: "Client", body: "Bien </script>", images: [],
      is_verified_purchase: true, helpful_count: 0,
    };
    const encoded = safeJsonLd(productJsonLd({
      ...input, rating: { count: 1, average: 4 },
      reviews: [review, { ...review, rating: 0 }, { ...review, body: " " }],
    }));
    expect(encoded).not.toContain("</script>");
    expect(JSON.parse(encoded).review).toHaveLength(1);
    expect(JSON.parse(encoded).aggregateRating.ratingValue).toBe(4);
  });
});

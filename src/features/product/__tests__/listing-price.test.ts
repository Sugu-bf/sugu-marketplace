import { describe, it, expect } from "vitest";
import { resolveListingPrice } from "../utils/listing-price";
import { normalizeProduct } from "@/features/search/api/search.api";
import { mapApiProductToListItem } from "@/features/category/api/category-listing.mappers";
import { SearchResponseSchema } from "@/features/search/api/search.schemas";

describe("resolveListingPrice (UAT-006)", () => {
  it("shows the regular price alone without any reduction", () => {
    expect(resolveListingPrice({ price: 3000 })).toEqual({ price: 3000, originalPrice: null, discount: null });
  });

  it("shows the active promotion with the regular price struck through", () => {
    expect(
      resolveListingPrice({ price: 3000, sale_price: null, compare_price: null, promo_price: 2400, promo_percent: 20 }),
    ).toEqual({ price: 2400, originalPrice: 3000, discount: 20 });
  });

  it("keeps the product's own sale price and compare-at price", () => {
    expect(resolveListingPrice({ price: 3000, sale_price: 2500 })).toEqual({
      price: 2500,
      originalPrice: 3000,
      discount: 17,
    });
    expect(resolveListingPrice({ price: 3000, compare_price: 4000 })).toEqual({
      price: 3000,
      originalPrice: 4000,
      discount: 25,
    });
  });

  it("reads the backend's promotion shape: sale_price = promo price, price struck through", () => {
    expect(
      resolveListingPrice({
        price: 3000,
        sale_price: 2400,
        compare_price: null,
        discount_percent: 20,
        promo_price: 2400,
        promo_percent: 20,
      }),
    ).toEqual({ price: 2400, originalPrice: 3000, discount: 20 });
    // Same display when only sale_price and discount_percent are sent.
    expect(resolveListingPrice({ price: 3000, sale_price: 2400, discount_percent: 20 })).toEqual({
      price: 2400,
      originalPrice: 3000,
      discount: 20,
    });
  });

  it("takes the lowest reduced price and the highest reference", () => {
    expect(
      resolveListingPrice({ price: 3000, compare_price: 4000, sale_price: 2700, promo_price: 2400, promo_percent: 20 }),
    ).toEqual({ price: 2400, originalPrice: 4000, discount: 40 });
  });

  it("ignores reductions that are not below the price", () => {
    expect(resolveListingPrice({ price: 3000, promo_price: 3000, sale_price: 0 })).toEqual({
      price: 3000,
      originalPrice: null,
      discount: null,
    });
  });
});

const promoProduct = {
  id: "01JPRODUCT00000000000000AA",
  name: "UAT Riz promo 250g",
  slug: "uat-riz-promo-250g",
  price: 3000,
  compare_price: null,
  sale_price: null,
  discount_percent: null,
  promo_price: 2400,
  promo_percent: 20,
  promo_ends_at: "2026-12-10T23:59:59.000000Z",
  thumbnail: null,
  avg_rating: 0,
  review_count: 0,
  total_stock: 10,
  sales_count: 0,
  store: { name: "UAT Alpha" },
  primary_category: null,
};

describe("listing mappers keep the promotion fields from /web-products", () => {
  it("search: the promotion survives schema parsing and reaches the card", () => {
    const parsed = SearchResponseSchema.parse({
      success: true,
      data: {
        products: [promoProduct],
        pagination: { current_page: 1, last_page: 1, per_page: 24, total: 1, from: 1, to: 1 },
        facets: [],
        filters_applied: {},
      },
    });
    const item = normalizeProduct(parsed.data.products[0]);
    expect(item.price).toBe(2400);
    expect(item.originalPrice).toBe(3000);
    expect(item.discount).toBe(20);
    // No production CDN placeholder: the local one.
    expect(item.thumbnail).toBe("/images/fallback-product.png");
  });

  it("category: same display", () => {
    const item = mapApiProductToListItem({ ...promoProduct, currency: "XOF" } as never);
    expect(item.price).toBe(2400);
    expect(item.originalPrice).toBe(3000);
    expect(item.discount).toBe(20);
  });
});

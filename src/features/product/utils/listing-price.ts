/**
 * Displayed price of a product in a listing (/web-products: search, category).
 *
 * The API answers in francs (ProductService::formatProductForSearch) with:
 * - `price`: the regular price;
 * - `sale_price`: a reduced price set on the product itself;
 * - `compare_price`: the "was" price set on the product;
 * - `discount_percent`: derived from compare_price and price;
 * - `promo_price` / `promo_percent`: the active marketing promotion, in the
 *   format formatProductForApi already uses (UAT-006: a 20 % promotion was
 *   applied at checkout while the card still showed the full price).
 *
 * The lowest valid reduced price wins; the struck-through price is the highest
 * reference above it. Nothing is recomputed from a percentage: the backend
 * remains the only source of amounts.
 */

export interface ListingPriceFields {
  price: number;
  sale_price?: number | null;
  compare_price?: number | null;
  discount_percent?: number | null;
  promo_price?: number | null;
  promo_percent?: number | null;
}

export interface ListingPrice {
  /** Price the buyer pays. */
  price: number;
  /** Struck-through price, only when above `price`. */
  originalPrice: number | null;
  /** Rounded percentage off, only with an originalPrice. */
  discount: number | null;
}

function positive(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

export function resolveListingPrice(raw: ListingPriceFields): ListingPrice {
  const regular = raw.price;

  const reduced = [raw.sale_price, raw.promo_price].filter(
    (value): value is number => positive(value) && value < regular,
  );
  const price = reduced.length > 0 ? Math.min(...reduced) : regular;

  const references = [raw.compare_price, regular].filter(
    (value): value is number => positive(value) && value > price,
  );
  const originalPrice = references.length > 0 ? Math.max(...references) : null;

  if (originalPrice === null) return { price, originalPrice: null, discount: null };

  const promoWins = positive(raw.promo_price) && raw.promo_price === price && originalPrice === regular;
  const discount =
    promoWins && positive(raw.promo_percent)
      ? Math.round(raw.promo_percent)
      : Math.round(((originalPrice - price) / originalPrice) * 100);

  return { price, originalPrice, discount: discount > 0 ? discount : null };
}

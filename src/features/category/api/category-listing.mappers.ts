/**
 * Category Listing — mappers from API shapes to existing UI types.
 *
 * RULES:
 * - No price recalculation — all values from backend. /web-products already
 *   answers in francs (ProductService::formatProductForSearch): no division.
 * - Ids are ULID strings, kept as such (cart, favorites, React keys).
 * - Maps to existing ProductListItem and Subcategory types
 * - Single source of truth for shape transformations
 */

import type { ProductListItem } from "@/features/product";
import { resolveListingPrice } from "@/features/product/utils/listing-price";
import type { Category, Subcategory } from "../models/category";
import type {
  ApiCategoryDetail,
  ApiCategoryChild,
  ApiProductListingItem,
} from "./category-listing.schemas";

// ─── Category → UI Category ─────────────────────────────────

export function mapApiCategoryToCategory(api: ApiCategoryDetail): Category {
  return {
    id: api.id,
    slug: api.slug,
    name: api.name,
    description: api.description ?? undefined,
    image: api.image ?? api.icon_url ?? "",
    parentId: api.parent?.id ?? null,
    productCount: api.product_count,
  };
}

// ─── Children → UI Subcategories ─────────────────────────────

export function mapApiChildToSubcategory(
  child: ApiCategoryChild,
  parentSlug: string
): Subcategory {
  return {
    id: child.id,
    slug: child.slug,
    name: child.name,
    image: child.image ?? child.icon_url ?? "",
    productCount: child.product_count,
    parentSlug,
  };
}

export function mapApiChildrenToSubcategories(
  children: ApiCategoryChild[],
  parentSlug: string
): Subcategory[] {
  return children.map((child) => mapApiChildToSubcategory(child, parentSlug));
}

// ─── Product Listing Item → UI ProductListItem ───────────────

export function mapApiProductToListItem(
  apiProduct: ApiProductListingItem
): ProductListItem {
  const thumbnail =
    apiProduct.thumbnail ??
    apiProduct.images?.[0]?.url ??
    "";
  // sale_price, compare_price and the active promotion (UAT-006).
  const { price, originalPrice, discount } = resolveListingPrice(apiProduct);

  return {
    id: apiProduct.id,
    slug: apiProduct.slug,
    name: apiProduct.name,
    price,
    originalPrice: originalPrice ?? undefined,
    discount: discount ?? undefined,
    thumbnail,
    rating: apiProduct.avg_rating,
    reviewCount: apiProduct.review_count,
    stock: apiProduct.total_stock,
    sold: apiProduct.sales_count,
    vendorName: apiProduct.store?.name ?? "",
    categoryName: apiProduct.primary_category?.name ?? "",
  };
}

export function mapApiProductsToListItems(
  apiProducts: ApiProductListingItem[]
): ProductListItem[] {
  return apiProducts.map(mapApiProductToListItem);
}

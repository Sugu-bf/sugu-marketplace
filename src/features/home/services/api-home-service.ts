/**
 * API Home Service — implements HomeRepository using real backend API.
 *
 * Transforms the *actual* API response shapes (nested pricing, rating, image
 * objects) into the flat front-end domain models expected by UI components.
 *
 * No stand-in content: when the API has nothing (or fails), a list is empty
 * and a single card is null; the page leaves the section out. Mock products,
 * deals and promises were served (and cached) as real ones.
 */

import type { HomeRepository } from "../repositories/home-repository";
import { normalizeImageSrc } from "@/lib/images/image-hosts";
import type {
  BannerSlide,
  HeroBanner,
  CategoryPill,
  FreshCategory,
  PromotionalDeal,
  Brand,
  TrustBadge,
  DailyDealCard,
  DailyBestSaleProduct,
  DailyBestSalesPromo,
  WeeklyDeal,
  ProductColumnItem,
  Tag,
} from "../models/home";
import type { ProductListItem } from "@/features/product";
import {
  fetchBannerSlot,
  fetchFeaturedCategories,
  fetchHomeBrands,
  fetchRecommended,
  fetchHotDeals,
  fetchProductLists,
  fetchDailyBestSells,
  HOME_RECOMMENDED_SLICES,
} from "../api/home.api";
import type {
  ApiBannerItem,
  ApiCategory,
  ApiRecommendedProduct,
  ApiProductListItem as ApiProdListItem,
  ApiDailyBestSellItem,
  ApiDealOfWeekProduct,
} from "../api/home.schemas";
import { TRUST_BADGES } from "../content/trust-badges";
import { marketplaceUrl } from "@/lib/marketplace-domains";

/**
 * Link of a banner (`cta_url`, set in the admin) → an href the page can use.
 *
 * Only a site path ("/…", not "//…") or an http(s) URL; anything else
 * (javascript:, data:, a protocol-relative URL) falls back. Dead / legacy
 * paths map to real marketplace routes.
 */
export function resolveHomeHref(url?: string | null, fallback = "/search"): string {
  const href = url?.trim();
  if (!href || href === "#" || href === "/deals" || href === "/shop") return fallback;
  if (href.startsWith("/")) return href.startsWith("//") || href.startsWith("/\\") ? fallback : href;
  try {
    const parsed = new URL(href);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? marketplaceUrl(parsed.href) : fallback;
  } catch {
    return fallback;
  }
}

// ─── Transform Helpers ───────────────────────────────────────

function bannerItemToSlide(item: ApiBannerItem, index: number): BannerSlide {
  return {
    id: Number(item.id) || index + 1,
    image: item.media?.url ?? "/banners/placeholder.png",
    // Empty: the page gives its own (translated) alternative text.
    alt: item.media?.alt ?? item.title ?? "",
    href: resolveHomeHref(item.cta_url, "/search"),
  };
}

function apiCategoryToPill(cat: ApiCategory, index = 0): CategoryPill {
  const iconName = typeof cat.icon === "object" && cat.icon !== null
    ? (cat.icon as { name?: string }).name ?? null
    : null;
  const defaultBgColors = ["#E8EDF3", "#EAF0E4", "#E3EEF0", "#F0EDE3", "#F0E8E3", "#E3F0EA"];
  return {
    name: cat.name,
    icon: iconName ?? "tag",
    slug: cat.slug,
    image: cat.image ?? undefined,
    bgColor: defaultBgColors[index % defaultBgColors.length],
    productCount: cat.product_count,
  };
}

/**
 * Transform recommended product (nested API shape) → flat ProductListItem.
 * API shape: { id, name, image:{url,alt}, pricing:{price,...}, rating:{avg,count}, store, category }
 */
function apiRecommendedToListItem(p: ApiRecommendedProduct): ProductListItem {
  return {
    id: String(p.id),
    slug: p.slug || "",
    name: p.name,
    price: Math.round((p.pricing?.price ?? 0) / 100),
    originalPrice: p.pricing?.compare_at_price ? Math.round(p.pricing.compare_at_price / 100) : undefined,
    discount: undefined,
    thumbnail: p.image?.url ?? "/products/placeholder.png",
    rating: p.rating?.avg ?? 0,
    reviewCount: p.rating?.count ?? 0,
    stock: p.stock?.available ?? ((p.stock?.in_stock ?? p.in_stock) ? 1 : 0),
    sold: 0,
    vendorName: p.store?.name ?? "",
    categoryName: p.category?.name ?? "",
    hasVariants: p.has_variants,
    defaultVariantId: p.default_variant_id,
    minOrderQuantity: p.min_order_quantity,
    isInStock: p.stock?.in_stock ?? p.in_stock,
  };
}

/**
 * Transform product-list item (nested API) → ProductColumnItem.
 * API shape: { id, name, image:{url,alt}, pricing:{price, compare_at_price}, rating:{avg, count} }
 */
function apiProdListToColumnItem(p: ApiProdListItem): ProductColumnItem {
  return {
    id: String(p.id),
    slug: p.slug || undefined,
    name: p.name,
    price: Math.round((p.pricing?.price ?? 0) / 100),
    originalPrice: p.pricing?.compare_at_price ? Math.round(p.pricing.compare_at_price / 100) : undefined,
    rating: p.rating?.avg ?? 0,
    reviews: p.rating?.count ?? 0,
    image: p.image?.url ?? undefined,
    hasVariants: p.has_variants,
    defaultVariantId: p.default_variant_id,
    minOrderQuantity: p.min_order_quantity,
    isInStock: p.stock?.in_stock ?? p.in_stock,
  };
}

/**
 * Transform daily-best-sell item (nested product wrapper) → DailyBestSaleProduct.
 * API shape: { deal_id, discount_percent, sold_qty, total_qty,
 *              product:{id,name,image}, store:{name}, pricing:{price,...}, rating }
 */
function apiDailyBestSellToProduct(p: ApiDailyBestSellItem): DailyBestSaleProduct {
  const price = Math.round((p.pricing?.price ?? 0) / 100);
  const compareAt = p.pricing?.compare_at_price ? Math.round(p.pricing.compare_at_price / 100) : undefined;
  return {
    id: String(p.product.id),
    slug: p.product.slug || undefined,
    name: p.product.name,
    price,
    originalPrice: compareAt ?? price,
    rating: p.rating?.avg ?? 0,
    reviews: p.rating?.count ?? 0,
    store: p.store?.name ?? "",
    soldCount: p.sold_qty ?? 0,
    totalStock: p.total_qty ?? 0,
    promoPercent: p.discount_percent ?? undefined,
    image: p.product.image?.url ?? undefined,
    hasVariants: p.has_variants,
    defaultVariantId: p.default_variant_id,
    minOrderQuantity: p.min_order_quantity,
    isInStock: p.stock?.in_stock ?? p.in_stock,
  };
}

// ─── ApiHomeService ──────────────────────────────────────────

export class ApiHomeService implements HomeRepository {
  async getBannerSlides(): Promise<BannerSlide[]> {
    const items = await fetchBannerSlot("marketplace.home.top");
    return items.map(bannerItemToSlide);
  }

  async getHeroBanners(): Promise<HeroBanner[]> {
    const items = await fetchBannerSlot("marketplace.home.hero");
    return items.flatMap((item) => {
      const image = normalizeImageSrc(item.media?.url);
      if (!image) return [];
      return [{
        id: String(item.id),
        image,
        alt: item.media?.alt?.trim() || item.title || "",
        href: resolveHomeHref(item.cta_url),
      }];
    });
  }

  async getCategoryPills(): Promise<CategoryPill[]> {
    const categories = await fetchFeaturedCategories();
    if (categories.length > 0) return categories.map(apiCategoryToPill);
    // Fallback: try all categories
    const all = await (await import("../api/home.api")).fetchAllCategories();
    return all.slice(0, 16).map(apiCategoryToPill);
  }

  async getFreshCategories(): Promise<FreshCategory[]> {
    // Fresh Categories are stored as banners in slot "marketplace.home.promotional"
    // Prefer structured meta: title_highlight (eyebrow), subtitle (category), title fallback
    const banners = await fetchBannerSlot("marketplace.home.promotional");

    const defaultBgColors = ["#E8EDF3", "#EAF0E4", "#E3EEF0", "#F0EDE3", "#F0E8E3", "#E3F0EA"];

    return banners.map((b, i) => {
      const highlight = (b.title_highlight ?? "").trim();
      const bannerTitle = (b.title ?? "").trim();
      const bannerSubtitle = (b.subtitle ?? "").trim();

      // Empty texts are replaced by the page's own (translated) defaults.
      let title = "";
      let subtitle = bannerSubtitle || bannerTitle || "";

      if (bannerSubtitle) {
        title = highlight || bannerTitle || title;
        subtitle = bannerSubtitle;
      } else if (highlight) {
        const parts = highlight.split(/\s+/);
        if (parts.length >= 3) {
          subtitle = parts[parts.length - 1]!;
          title = parts.slice(0, -1).join(" ");
        } else {
          title = highlight;
          subtitle = bannerTitle || subtitle;
        }
      } else if (bannerTitle) {
        title = bannerTitle;
      }

      const searchFallback = subtitle ? `/search?q=${encodeURIComponent(subtitle)}` : "/search";

      return {
        id: Number(b.id) || i + 1,
        title,
        subtitle,
        price: b.price ?? undefined,
        image: b.media?.url ?? "/categories/placeholder.png",
        bgColor: b.bg_color ?? defaultBgColors[i % defaultBgColors.length]!,
        href: resolveHomeHref(b.cta_url, searchFallback),
      };
    });
  }

  async getPromotionalDeals(): Promise<PromotionalDeal[]> {
    // One deal is shown, and the API keeps it apart from the other sections
    // only at the size the page shows.
    const result = await fetchHotDeals(1);
    if (result.items.length > 0 || result.banner) {
      // The end date, not a remaining time: computed at render time, it was
      // frozen in the ISR page and counted down from there in the browser.
      const endsAt = result.countdown?.ends_at ?? null;

      const deals: PromotionalDeal[] = [];

      if (result.banner) {
        // Prefer thumb_url (product thumbnail) over image_url (decorative shape)
        const bannerImage =
          result.banner.thumb_url ?? result.banner.image_url ?? "/promos/pasta.png";
        deals.push({
          id: 1,
          // Empty texts are replaced by the page's own (translated) defaults.
          title: result.banner.title ?? "",
          subtitle: result.banner.subtitle ?? "",
          image: bannerImage,
          variant: "light",
          endsAt,
          href: resolveHomeHref(result.banner.cta_url, "/search"),
        });
      }

      if (result.items.length > 0) {
        const firstItem = result.items[0]!;
        // Use real image if available, skip generic fallback-product.png
        const rawImage = firstItem.product.image?.url;
        const productImage =
          rawImage && !rawImage.includes("fallback-product")
            ? rawImage
            : "/promos/vegetables.png";
        deals.push({
          id: 2,
          title: firstItem.product.name,
          subtitle: "",
          image: productImage,
          variant: "dark",
          endsAt,
          href: firstItem.product.slug
            ? `/product/${firstItem.product.slug}`
            : "/search",
        });
      }

      return deals;
    }
    return [];
  }

  async getTrendingTags(): Promise<Tag[]> {
    const result = await fetchRecommended("all", 1);
    if (result.tabs.length > 1) {
      return result.tabs.map((t) => ({ label: t.label, slug: t.slug }));
    }
    return [];
  }

  async getTrendingProducts(): Promise<ProductListItem[]> {
    const { offset, limit } = HOME_RECOMMENDED_SLICES.trending;
    const result = await fetchRecommended("all", limit, offset);
    return result.products.map(apiRecommendedToListItem);
  }

  async getOrderNowProducts(): Promise<ProductListItem[]> {
    const { offset, limit } = HOME_RECOMMENDED_SLICES.orderNow;
    const result = await fetchRecommended("all", limit, offset);
    return result.products.slice(0, limit).map(apiRecommendedToListItem);
  }

  async getDailyDealCard(): Promise<DailyDealCard | null> {
    // Same request as getPromotionalDeals (deduplicated by Next): only the banner is used.
    const result = await fetchHotDeals(1);
    if (result.banner) {
      return {
        // Empty texts are replaced by the page's own (translated) defaults.
        category: result.banner.badge_label ?? "",
        title: result.banner.title ?? "",
        subtitle: result.banner.subtitle ?? "",
        endsAt: result.countdown?.ends_at ?? null,
        image:
          result.banner.thumb_url ??
          result.banner.image_url ??
          "/promos/grocery-basket.png",
        href: resolveHomeHref(result.banner.cta_url, "/search"),
        ctaLabel: result.banner.cta_label ?? undefined,
      };
    }
    return null;
  }

  async getBrands(): Promise<Brand[]> {
    const apiBrands = await fetchHomeBrands(12);
    return apiBrands.map((b, i) => ({
      id: Number(b.id) || i + 1,
      name: b.name,
      image: b.logo?.url ?? "/brands/placeholder.png",
      href: b.slug ? `/search?brand=${encodeURIComponent(b.slug)}` : undefined,
    }));
  }

  async getDailyBestSaleProducts(): Promise<DailyBestSaleProduct[]> {
    const result = await fetchDailyBestSells(6);
    return result.items.map(apiDailyBestSellToProduct);
  }

  async getDailyBestSalesPromo(): Promise<DailyBestSalesPromo | null> {
    const result = await fetchDailyBestSells(6);
    const banner = result.promoBanner;
    if (banner?.title) {
      return {
        title: banner.title,
        subtitle: banner.subtitle ?? banner.delivery_by_text ?? "",
        ctaLabel: banner.cta_label ?? "",
        href: resolveHomeHref(banner.cta_url, "/search"),
        image: banner.bg_image_url ?? undefined,
      };
    }
    return null;
  }

  async getProduitsVedettes(): Promise<ProductColumnItem[]> {
    const result = await fetchProductLists(6);
    return result.featured.items.map(apiProdListToColumnItem);
  }

  async getMeilleuresVentes(): Promise<ProductColumnItem[]> {
    const result = await fetchProductLists(6);
    if (result.topSelling.items.length > 0) return result.topSelling.items.map(apiProdListToColumnItem);
    return [];
  }

  async getEnPromotion(): Promise<ProductColumnItem[]> {
    const result = await fetchProductLists(6);
    return result.onSale.items.map(apiProdListToColumnItem);
  }

  async getWeeklyDeal(): Promise<WeeklyDeal | null> {
    const result = await fetchProductLists(6);
    if (result.dealOfWeek?.product) {
      const p = result.dealOfWeek.product as ApiDealOfWeekProduct;
      return {
        id: String(p.id),
        slug: p.slug || undefined,
        name: p.name,
        price: Math.round((p.pricing?.price ?? 0) / 100),
        originalPrice: p.pricing?.compare_at_price ? Math.round(p.pricing.compare_at_price / 100) : undefined,
        rating: p.rating?.avg ?? 5,
        reviews: p.rating?.count ?? 0,
        image: p.image?.url ?? undefined,
        hasVariants: p.has_variants,
        defaultVariantId: p.default_variant_id,
        minOrderQuantity: p.min_order_quantity,
        isInStock: p.in_stock,
      };
    }
    return null;
  }

  async getTrustBadges(): Promise<TrustBadge[]> {
    return TRUST_BADGES;
  }
}

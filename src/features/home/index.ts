// ─── Models ──────────────────────────────────────────────────
export type {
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
} from "./models/home";

// ─── Queries ─────────────────────────────────────────────────
export {
  queryBannerSlides,
  queryHeroBanners,
  queryCategoryPills,
  queryFreshCategories,
  queryPromotionalDeals,
  queryTrendingTags,
  queryTrendingProducts,
  queryOrderNowProducts,
  queryDailyDealCard,
  queryBrands,
  queryDailyBestSaleProducts,
  queryDailyBestSalesPromo,
  queryProduitsVedettes,
  queryMeilleuresVentes,
  queryEnPromotion,
  queryWeeklyDeal,
  queryTrustBadges,
} from "./queries/home-queries";

// ─── API Functions (for client-side use) ─────────────────────
export {
  addToCart,
  subscribeNewsletter,
  fetchRecommended,
  HOME_RECOMMENDED_SLICES,
} from "./api/home.api";
export type { AddToCartParams, AddToCartResult } from "./api/home.api";

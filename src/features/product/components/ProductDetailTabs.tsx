"use client";

import { useState, useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { formatDate } from "@/i18n/format";
import { Tabs } from "@/components/ui";
import { CheckCircle, Star } from "@/components/icons";
import type { Product } from "@/features/product";
import { fetchProductReviews, type ApiReview } from "@/features/product";
import { formatDescriptionHtml } from "../utils/description-html";
import { TranslatableHtml } from "@/features/content-translation";

interface ProductTabsProps {
  product: Product;
  /** Product slug for fetching reviews */
  slug?: string;
  initialReviews?: Awaited<ReturnType<typeof fetchProductReviews>>;
  /** Pre-rendered HTML description from backend */
  descriptionHtml?: string;
  /**
   * Original-language description of a machine-translated product (shown by
   * "Show original"): `description_html`, else `short_description`.
   */
  originalDescription?: { html?: string | null; text?: string | null };
}

/**
 * Product detail tabs — Description, Specifications, Reviews.
 *
 * Reuse the public server result, falling back to the API on the first tab visit.
 * Description and Specifications are rendered from product data.
 */
function ProductDetailTabs({ product, slug, initialReviews, descriptionHtml, originalDescription }: ProductTabsProps) {
  const t = useTranslations("catalog.product.tabs");
  const locale = useLocale();
  const [reviews, setReviews] = useState<ApiReview[]>(initialReviews?.reviews ?? []);
  const [reviewMeta, setReviewMeta] = useState<{ total: number; has_more: boolean; next_cursor: string | number | null }>(initialReviews?.meta ?? {
    total: 0, has_more: false, next_cursor: null,
  });
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);
  const [reviewsLoaded, setReviewsLoaded] = useState(Boolean(initialReviews));
  const [activeTab, setActiveTab] = useState("description");

  // Fetch reviews when tab is opened
  useEffect(() => {
    if (activeTab === "reviews" && !reviewsLoaded && slug) {
      setIsLoadingReviews(true);
      fetchProductReviews(slug, 10)
        .then(({ reviews: r, meta }) => {
          setReviews(r);
          setReviewMeta(meta);
          setReviewsLoaded(true);
        })
        .finally(() => setIsLoadingReviews(false));
    }
  }, [activeTab, reviewsLoaded, slug]);

  // Load more reviews
  const handleLoadMore = async () => {
    if (!slug || !reviewMeta.has_more || isLoadingReviews) return;
    setIsLoadingReviews(true);
    try {
      const { reviews: more, meta } = await fetchProductReviews(slug, 10, reviewMeta.next_cursor);
      setReviews((prev) => [...prev, ...more]);
      setReviewMeta(meta);
    } finally {
      setIsLoadingReviews(false);
    }
  };

  const formatReviewDate = (dateStr?: string | null) => {
    if (!dateStr) return "";
    return formatDate(dateStr, { locale }, { day: "numeric", month: "short", year: "numeric" }) || dateStr;
  };

  const reviewCountLabel = reviewsLoaded ? reviewMeta.total : product.reviewCount;

  // Sanitized HTML of the API, or else the plain-text description, escaped
  const formattedDescriptionHtml = formatDescriptionHtml(descriptionHtml, product.description);
  // The original goes through the very same sanitizer as the translation.
  const formattedOriginalHtml = originalDescription
    ? formatDescriptionHtml(originalDescription.html, originalDescription.text ?? "")
    : "";

  const tabs = [
    {
      id: "description",
      label: t("description"),
      content: (
        <TranslatableHtml
          className="prose prose-sm max-w-none text-muted-foreground leading-relaxed [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-2xl [&_img]:my-4 [&_img]:shadow-sm [&_img]:border [&_img]:border-border/80 [&_img]:bg-white [&_img]:p-2 [&_img]:object-contain [&_a]:text-primary [&_a]:underline [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-border [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_th]:align-top [&_td]:border [&_td]:border-border [&_td]:px-2.5 [&_td]:py-1.5 [&_td]:align-top"
          html={formattedDescriptionHtml}
          originalHtml={formattedOriginalHtml || null}
        />
      ),
    },
    {
      id: "specifications",
      label: t("specifications"),
      content: product.specifications ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
          {Object.entries(product.specifications).map(([key, value]) => (
            <div
              key={key}
              className="flex items-center justify-between border-b border-border-light pb-2 text-sm"
            >
              <span className="font-medium text-muted-foreground">{key}</span>
              <span className="font-semibold text-foreground">{value}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{t("noSpecifications")}</p>
      ),
    },
    {
      id: "reviews",
      label: t("reviews", { count: reviewCountLabel }),
      content: (
        <div className="space-y-4">
          {isLoadingReviews && reviews.length === 0 && (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="rounded-xl border border-border-light p-4 space-y-2 animate-pulse">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-muted" />
                    <div className="space-y-1">
                      <div className="h-3 w-24 bg-muted rounded" />
                      <div className="h-2 w-16 bg-muted rounded" />
                    </div>
                  </div>
                  <div className="h-3 w-full bg-muted rounded" />
                  <div className="h-3 w-3/4 bg-muted rounded" />
                </div>
              ))}
            </div>
          )}

          {!isLoadingReviews && reviews.length === 0 && reviewsLoaded && (
            <p className="text-sm text-muted-foreground py-4">
              {t("noReviews")}
            </p>
          )}

          {reviews.map((review) => (
            <article
              key={String(review.id)}
              className="rounded-xl border border-border/80 bg-white shadow-sm p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-50 text-sm font-bold text-primary">
                    {review.author.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {review.author}
                      {review.is_verified_purchase && (
                        <span className="ml-1.5 text-[10px] font-medium text-green-600 inline-flex items-center gap-0.5">
                          <CheckCircle size={10} /> {t("verifiedPurchase")}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">{formatReviewDate(review.created_at)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      size={12}
                      className={i < review.rating ? "text-amber-400 fill-amber-400" : "text-gray-200"}
                    />
                  ))}
                </div>
              </div>
              {review.title && (
                <p className="text-sm font-semibold text-foreground">{review.title}</p>
              )}
              <p className="text-sm text-muted-foreground leading-relaxed">
                {review.body}
              </p>
            </article>
          ))}

          {reviewMeta.has_more && (
            <button
              onClick={handleLoadMore}
              disabled={isLoadingReviews}
              className="w-full py-2 text-sm font-medium text-primary hover:text-primary-dark disabled:opacity-50"
            >
              {isLoadingReviews ? t("loading") : t("moreReviews")}
            </button>
          )}
        </div>
      ),
    },
  ];

  return <Tabs tabs={tabs} defaultTab="description" onChange={setActiveTab} />;
}

export { ProductDetailTabs };

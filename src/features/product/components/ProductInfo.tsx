import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Badge, StarRating } from "@/components/ui";
import { Store, CheckCircle, Leaf } from "@/components/icons";
import type { Product } from "@/features/product";
import { TranslatableText } from "@/features/content-translation";

interface ProductInfoProps {
  product: Product;
  /** Name in its original language, for "Show original" (machine translation). */
  originalName?: string | null;
}

/**
 * Product info header — badges, title, rating, and vendor.
 * Server Component — purely presentational.
 */
function ProductInfo({ product, originalName }: ProductInfoProps) {
  const t = useTranslations("catalog.product.info");
  const hasDiscount = product.originalPrice && product.originalPrice > product.price;
  const inStock = product.stock > 0;

  return (
    <div className="space-y-3">
      {/* Badges */}
      <div className="flex flex-wrap items-center gap-2">
        {product.tags.includes("bio") && (
          <Badge variant="success" size="sm" pill className="gap-1">
            <Leaf size={12} /> {t("organic")}
          </Badge>
        )}
        {hasDiscount && product.discount && (
          <Badge variant="primary" size="sm" pill>
            -{product.discount}%
          </Badge>
        )}
        {product.promoPrice && (
          <Badge variant="danger" size="sm" pill>
            {t("promo")}
          </Badge>
        )}
        {inStock ? (
          <Badge variant="success" size="xs" pill className="gap-1">
            <CheckCircle size={10} />
            {t("inStock")}
          </Badge>
        ) : (
          <Badge variant="danger" size="xs" pill>
            {t("outOfStock")}
          </Badge>
        )}
      </div>

      {/* Title */}
      <h1 className="text-2xl font-bold text-foreground sm:text-3xl leading-tight">
        <TranslatableText text={product.name} original={originalName} />
      </h1>

      {/* No "Automatically translated" notice on the product page (decision
          2026-12-10): the terms of use, 4.3, say listings may be machine-translated. */}
      {/* Rating */}
      <StarRating
        rating={product.rating}
        showValue
        reviewCount={product.reviewCount}
        size="md"
      />

      {/* Vendor */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted-foreground">
          {t.rich("soldBy", {
            vendor: () => <span className="font-semibold text-foreground">{product.vendorName}</span>,
          })}
        </span>
        {product.vendorSlug && (
          <Link
            href={`/store/${product.vendorSlug}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary-50 px-3 py-1 text-xs font-semibold text-primary transition-all duration-200 hover:bg-primary hover:text-white hover:border-primary"
          >
            <Store size={12} />
            {t("visitStore")}
          </Link>
        )}
      </div>
    </div>
  );
}

export { ProductInfo };

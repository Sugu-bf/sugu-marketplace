import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui";
import { CountdownTimer } from "@/components/ui/countdown-timer";
import type { Product } from "@/features/product";
import { Price, useMoney } from "@/features/currency/Price";

interface ProductPricingProps {
  product: Product;
}

/**
 * Product pricing section — regular price, promo price, savings, countdown.
 * Server Component with client countdown timer lazy loaded.
 */
function ProductPricing({ product }: ProductPricingProps) {
  const t = useTranslations("catalog.product.pricing");
  const money = useMoney();
  const hasPromo = product.promoPrice !== undefined && product.promoPrice < (product.originalPrice ?? product.price);
  const hasDiscount = product.originalPrice && product.originalPrice > product.price;
  const savings = hasDiscount ? product.originalPrice! - product.price : 0;

  return (
    <div className="rounded-xl bg-white p-4 space-y-3 border border-primary/20 shadow-sm">
      {/* Regular / Promo prices */}
      <div className="space-y-1">
        {hasDiscount && (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">{t("regular")}</span>
            <span className="text-muted-foreground line-through">
              <Price amountXof={product.originalPrice!} mode="browse" single />
            </span>
          </div>
        )}

        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm text-muted-foreground">
            {hasPromo ? t("promo") : t("price")}
          </span>
          <span className="text-2xl font-bold text-primary sm:text-3xl">
            <Price amountXof={product.price} mode="browse" />
          </span>
          {savings > 0 && (
            <Badge variant="success" size="sm" pill>
              {t("save", { amount: money.text(savings) })}
            </Badge>
          )}
        </div>
      </div>

      {/* Countdown timer */}
      {product.promoEndsAt && (
        <CountdownTimer
          targetDate={product.promoEndsAt}
          label={t("endsIn")}
        />
      )}
    </div>
  );
}

export { ProductPricing };

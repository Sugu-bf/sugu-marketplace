import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Star, Package } from "@/components/icons";
import type { BulkPriceTier } from "@/features/product";
import { Price } from "@/features/currency/Price";

interface BulkPriceTableProps {
  tiers: BulkPriceTier[];
  basePrice: number;
  className?: string;
}

/**
 * Bulk pricing table — shows volume discount tiers.
 * Server Component — purely presentational.
 */
function BulkPriceTable({ tiers, basePrice, className }: BulkPriceTableProps) {
  const t = useTranslations("catalog.product.bulk");
  if (!tiers.length) return null;

  return (
    <div className={cn("rounded-xl border border-border/80 bg-white shadow-sm overflow-hidden", className)}>
      <div className="bg-gray-50/80 px-4 py-2.5 border-b border-border-light">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
          <Package size={14} /> {t("title")}
        </h3>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs text-muted-foreground">
            <th className="px-4 py-2 font-medium">{t("quantity")}</th>
            <th className="px-4 py-2 font-medium">{t("unitPrice")}</th>
            <th className="px-4 py-2 font-medium text-right">{t("savings")}</th>
          </tr>
        </thead>
        <tbody>
          {tiers.map((tier, idx) => {
            const savingsPercent = basePrice > 0
              ? Math.round(((basePrice - tier.unitPrice) / basePrice) * 100)
              : 0;
            const isLastTier = idx === tiers.length - 1;
            const isBestDeal = isLastTier && tiers.length > 1;

            return (
              <tr
                key={idx}
                className={cn(
                  "border-b border-border last:border-b-0 transition-colors",
                  isBestDeal
                    ? "bg-green-50/70"
                    : savingsPercent > 0
                    ? "bg-green-50/30"
                    : "bg-white"
                )}
              >
                <td className="px-4 py-2.5 font-medium text-foreground">
                  {tier.maxQty
                    ? t("range", { min: tier.minQty, max: tier.maxQty })
                    : t("from", { min: tier.minQty })}
                </td>
                <td className="px-4 py-2.5 font-semibold text-foreground">
                  <Price amountXof={tier.unitPrice} mode="browse" />
                </td>
                <td className="px-4 py-2.5 text-right">
                  {savingsPercent > 0 ? (
                    <span className="inline-flex items-center gap-1">
                      <span className="text-green-600 font-semibold">-{savingsPercent}%</span>
                      {isBestDeal && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-700">
                          <Star size={8} className="fill-green-600 text-green-600" />
                          {t("bestPrice")}
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export { BulkPriceTable };

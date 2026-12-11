"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui";
import { AssuranceBadge } from "@/components/ui/assurance-badge";
import { Lock, Smartphone, Truck, RotateCcw, Tag, X, Loader2 } from "@/components/icons";
import { Price } from "@/features/currency/Price";
import type { CartTotalsUI } from "@/features/cart";
import { CART_UNEXPECTED_ERROR } from "../api/cart.api";

interface OrderSummaryProps {
  /** Totals from the backend — source of truth */
  totals: CartTotalsUI;
  /** Currently applied coupon code (if any) */
  couponCode: string | null;
  /** Apply a coupon code. Returns error string or null on success. */
  onApplyCoupon: (code: string) => Promise<string | null>;
  /** Remove the applied coupon */
  onRemoveCoupon: () => void;
  /** Start checkout flow */
  onCheckout: () => void;
  /** Start mobile money payment */
  onMobileMoneyPayment: () => void;
  /** Loading states */
  isApplyingCoupon: boolean;
  isCheckingOut: boolean;
  /** Success message from coupon operations */
  couponMessage: string | null;
}

/**
 * Order summary card — displays subtotal, discounts, shipping, coupon, and CTA.
 * Client component — handles coupon interaction.
 *
 * ALL totals come from the backend. The front does NOT compute prices.
 */
function OrderSummary({
  totals,
  couponCode,
  onApplyCoupon,
  onRemoveCoupon,
  onCheckout,
  onMobileMoneyPayment,
  isApplyingCoupon,
  isCheckingOut,
  couponMessage,
}: OrderSummaryProps) {
  const t = useTranslations("cart.summary");
  const tCart = useTranslations("cart");
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim() || isApplyingCoupon) return;
    setCouponError(null);

    const errorMsg = await onApplyCoupon(couponInput.trim());
    if (errorMsg) {
      setCouponError(errorMsg);
    } else {
      setCouponInput("");
    }
  };

  const handleRemoveCoupon = () => {
    setCouponError(null);
    onRemoveCoupon();
  };

  return (
    <div className="rounded-2xl border border-border/80 bg-white shadow-sm lg:sticky lg:top-24">
      {/* Orange top accent */}
      <div className="h-1 rounded-t-2xl bg-gradient-to-r from-primary to-primary-light" />

      <div className="p-6 space-y-5">
        {/* Title */}
        <h2 className="text-lg font-bold text-foreground">{t("title")}</h2>

        {/* Summary rows — ALL from backend */}
        <div className="space-y-3 text-sm">
          <SummaryRow
            label={t("subtotal", { count: totals.itemCount })}
            value={<Price amountXof={totals.subtotal} mode="browse" />}
          />
          {totals.discount > 0 && (
            <SummaryRow
              label={t("discount")}
              value={<Price amountXof={totals.discount} mode="browse" sign="-" />}
              valueClassName="text-green-600"
            />
          )}
          <SummaryRow
            label={t("shipping")}
            value={totals.shippingPending ? t("shippingPending") : <Price amountXof={totals.shipping} mode="browse" />}
            valueClassName={totals.shippingPending ? "text-muted-foreground font-normal" : undefined}
          />
        </div>

        {/* Divider */}
        <div className="border-t border-dashed border-border" />

        {/* Total — from backend. Without a delivery rate it is not final. */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-base font-bold text-foreground">
              {totals.shippingPending ? t("totalExcludingShipping") : t("total")}
            </span>
            <span className="text-xl font-bold text-primary sm:text-2xl">
              <Price amountXof={totals.total} mode="browse" />
            </span>
          </div>
          {totals.shippingPending && (
            <p className="text-xs text-muted-foreground">{t("shippingPendingHint")}</p>
          )}
        </div>

        {/* Coupon code */}
        <div className="space-y-2">
          {couponCode ? (
            <div className="flex items-center justify-between rounded-lg bg-green-50 px-3 py-2">
              <div className="flex items-center gap-2 text-sm text-green-700">
                <Tag size={14} />
                <span className="font-medium">{couponCode}</span>
              </div>
              <button
                onClick={handleRemoveCoupon}
                disabled={isApplyingCoupon}
                className="text-green-600 hover:text-green-800 transition-colors disabled:opacity-50"
                aria-label={t("removeCoupon")}
              >
                {isApplyingCoupon ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <X size={14} />
                )}
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <div className="flex-1">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value);
                    setCouponError(null);
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleApplyCoupon()}
                  placeholder={t("couponPlaceholder")}
                  disabled={isApplyingCoupon}
                  className={cn(
                    "w-full h-10 rounded-lg border bg-white px-3 text-sm transition-all duration-200",
                    "placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary",
                    "disabled:opacity-50 disabled:cursor-not-allowed",
                    couponError ? "border-error" : "border-border"
                  )}
                  aria-label={t("couponPlaceholder")}
                  aria-invalid={!!couponError}
                />
              </div>
              <Button
                variant="outline"
                size="md"
                onClick={handleApplyCoupon}
                disabled={isApplyingCoupon || !couponInput.trim()}
                className="flex-shrink-0"
              >
                {isApplyingCoupon ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  t("apply")
                )}
              </Button>
            </div>
          )}
          {couponError && (
            <p className="text-xs text-error" role="alert">
              {couponError === CART_UNEXPECTED_ERROR ? tCart("unexpectedError") : couponError}
            </p>
          )}
          {couponMessage && !couponError && (
            <p className="text-xs text-green-600" role="status">
              {couponMessage}
            </p>
          )}
        </div>

        {/* CTA Buttons */}
        <div className="space-y-3 pt-1">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            pill
            onClick={onCheckout}
            disabled={isCheckingOut}
            className="text-base font-bold shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30"
          >
            {isCheckingOut ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Lock size={16} />
            )}
            {isCheckingOut ? t("processing") : t("checkout")}
          </Button>

          <Button
            variant="accent"
            size="lg"
            fullWidth
            pill
            onClick={onMobileMoneyPayment}
            disabled={isCheckingOut}
            className="text-base"
          >
            {isCheckingOut ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Smartphone size={16} />
            )}
            {t("payMobileMoney")}
          </Button>
        </div>

        {/* Assurance badges */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <AssuranceBadge icon={<Lock size={16} />} label={t("assurance.securePayment")} />
          <AssuranceBadge icon={<Truck size={16} />} label={t("assurance.trackedDelivery")} />
          <AssuranceBadge icon={<RotateCcw size={16} />} label={t("assurance.returns")} />
        </div>
      </div>
    </div>
  );
}

// ─── Helper component ────────────────────────────────────────

function SummaryRow({
  label,
  value,
  valueClassName,
  icon,
}: {
  label: string;
  value: React.ReactNode;
  valueClassName?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("font-medium text-foreground flex items-center gap-1.5", valueClassName)}>
        {icon}
        {value}
      </span>
    </div>
  );
}

export { OrderSummary };

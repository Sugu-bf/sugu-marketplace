"use client";

import { useState } from "react";
import { SafeImage } from "@/components/ui/safe-image";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui";
import { AssuranceBadge } from "@/components/ui/assurance-badge";
import { ArrowRight, Lock, ShieldCheck, Truck, Tag, X, Smartphone, Loader2, Banknote, Wallet, Users } from "lucide-react";
import { formatPrice } from "@/lib/constants";
import { Badge } from "@/components/ui";
import type { OrderSummaryItem } from "@/features/checkout";

// ─── Props ───────────────────────────────────────────────────

interface CheckoutOrderSummaryProps {
  items: OrderSummaryItem[];
  subtotal: number;
  shippingCost: number;
  /**
   * No delivery rate chosen yet: the server's shipping amount is a
   * placeholder 0, not free delivery (UAT-007).
   */
  shippingPending?: boolean;
  discount: number;
  total: number;
  /** Added to the total when paying on delivery (server amount). */
  codFee?: number;
  /** The coupon the session carries (server truth). */
  couponCode: string | null;
  /** Whether the server applied it, and why not. */
  couponStatus?: { code: string; applied: boolean; reason: string | null } | null;
  /** The payment method chosen (owned by the page: preselected from the URL). */
  paymentMethod: "cod" | "ligdicash";
  onPaymentMethodChange: (method: "cod" | "ligdicash") => void;
  shippingLabel?: string;
  /** Apply coupon via API — returns success/error */
  onApplyCoupon?: (code: string) => Promise<{ success: boolean; error?: string }>;
  /** Remove coupon via API — returns success/error */
  onRemoveCoupon?: () => Promise<{ success: boolean; error?: string }>;
  /** Place order action */
  onPlaceOrder?: (paymentMethod: "cod" | "ligdicash") => Promise<void>;
  /** Whether an order placement is in progress */
  isPlacingOrder?: boolean;
  /**
   * Set when this checkout pays a member's part of a group buy: the group
   * price already applies and no promo code adds to it.
   */
  groupBuyCode?: string | null;
  /**
   * The order must be paid online (a group part that confirms the price):
   * cash on delivery is shown disabled, with the reason.
   */
  onlinePaymentRequired?: boolean;
}

/**
 * Checkout order summary — compact item list + pricing + coupon + CTA.
 * Client component — handles coupon interaction.
 *
 * RULE: All prices displayed here come from the backend (props).
 * This component NEVER calculates totals.
 */
function CheckoutOrderSummary({
  items,
  subtotal,
  shippingCost,
  shippingPending = false,
  discount,
  total,
  codFee = 0,
  couponCode: appliedCoupon,
  couponStatus = null,
  paymentMethod,
  onPaymentMethodChange,
  shippingLabel,
  onApplyCoupon,
  onRemoveCoupon,
  onPlaceOrder,
  isPlacingOrder = false,
  groupBuyCode = null,
  onlinePaymentRequired = false,
}: CheckoutOrderSummaryProps) {
  const [couponCode, setCouponCode] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  // A coupon the session carries but the server did not apply says why.
  const couponNotApplied = appliedCoupon && couponStatus && !couponStatus.applied
    ? couponStatus.reason ?? "Ce coupon ne s'applique pas à cette commande."
    : null;
  // Online only: whatever was asked before, the method is mobile money.
  const method: "cod" | "ligdicash" = onlinePaymentRequired ? "ligdicash" : paymentMethod;
  const payable = total + (method === "cod" ? codFee : 0);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;

    if (onApplyCoupon) {
      // Real API call
      setCouponLoading(true);
      setCouponError(null);
      try {
        const result = await onApplyCoupon(couponCode.trim());
        if (result.success) {
          setCouponCode("");
        } else {
          setCouponError(result.error || "Code promo invalide");
        }
      } catch {
        setCouponError("Erreur lors de l'application du coupon");
      } finally {
        setCouponLoading(false);
      }
    } else {
      // Fallback (no API connected)
      setCouponError("Code promo invalide");
    }
  };

  const handleRemoveCoupon = async () => {
    if (!onRemoveCoupon) return;
    setCouponLoading(true);
    setCouponError(null);
    try {
      const result = await onRemoveCoupon();
      if (!result.success) {
        setCouponError(result.error || "Erreur lors de la suppression du coupon");
      }
    } catch {
      setCouponError("Erreur lors de la suppression du coupon");
    } finally {
      setCouponLoading(false);
    }
  };

  const setPaymentMethod = (next: "cod" | "ligdicash") => {
    if (onlinePaymentRequired && next === "cod") return;
    onPaymentMethodChange(next);
  };

  const handlePlaceOrder = async () => {
    if (onPlaceOrder && !isPlacingOrder) {
      await onPlaceOrder(method);
    }
  };

  return (
    <div className="rounded-2xl border border-border-light bg-background shadow-sm lg:sticky lg:top-24">
      {/* Orange top accent */}
      <div className="h-1 rounded-t-2xl bg-gradient-to-r from-primary to-primary-light" />

      <div className="p-5 sm:p-6 space-y-5">
        {/* Title */}
        <h2 className="text-lg font-bold text-foreground">Résumé de la commande</h2>

        {/* Compact item list */}
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={`${item.productId}:${item.variantId ?? "default"}`}
              className="flex items-center gap-3"
            >
              {/* Thumbnail */}
              <div className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg bg-muted">
                {item.thumbnail && item.thumbnail !== "/products/default.png" ? (
                  <SafeImage
                    src={item.thumbnail}
                    alt={item.name}
                    fill
                    className="object-contain p-1"
                    sizes="48px"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-border">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <rect x="3" y="3" width="18" height="18" rx="2" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <path d="M21 15l-5-5L5 21" />
                    </svg>
                  </div>
                )}
              </div>

              {/* Name + quantity */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {item.name}
                </p>
                {item.quantity > 1 && (
                  <p className="text-xs text-muted-foreground">
                    × {item.quantity}
                  </p>
                )}
              </div>

              {/* Price */}
              <span className="flex-shrink-0 text-sm font-bold text-foreground">
                {formatPrice(item.price * item.quantity)}
              </span>
            </div>
          ))}
        </div>

        {/* Divider */}
        <div className="border-t border-border" />

        {/* Summary rows */}
        <div className="space-y-2.5 text-sm">
          <SummaryRow label="Sous-total" value={formatPrice(subtotal)} />
          <SummaryRow
            label="Livraison"
            value={
              shippingPending
                ? "Selon le tarif choisi"
                : shippingCost === 0
                  ? "Gratuite"
                  : formatPrice(shippingCost)
            }
            valueClassName={
              shippingPending
                ? "text-muted-foreground font-normal"
                : shippingCost === 0
                  ? "text-success"
                  : undefined
            }
            badge={shippingLabel}
          />
          {discount > 0 && (
            <SummaryRow
              label="Réduction"
              value={`-${formatPrice(discount)}`}
              valueClassName="text-success"
            />
          )}
          {method === "cod" && codFee > 0 && (
            <SummaryRow label="Frais de paiement à la livraison" value={formatPrice(codFee)} />
          )}
        </div>

        {/* Divider */}
        <div className="border-t border-dashed border-border" />

        {/* Total — not final until a delivery rate is chosen (UAT-007). */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-base font-bold text-foreground">
              {shippingPending ? "Total hors livraison" : "Total"}
            </span>
            <span className="text-xl font-bold text-primary sm:text-2xl">
              {formatPrice(payable)}
            </span>
          </div>
          {shippingPending && (
            <p className="text-xs text-muted-foreground">
              Choisissez un tarif de livraison pour connaître le total à payer.
            </p>
          )}
        </div>

        {/* Coupon code — none on a group part: the group price already applies. */}
        {groupBuyCode ? (
          <div className="flex items-start gap-2 rounded-lg bg-primary-50 px-3 py-2 text-xs text-primary-700">
            <Users size={14} className="mt-0.5 flex-shrink-0" />
            <span>
              Prix de groupe appliqué. Les codes promo ne s&apos;ajoutent pas à un achat groupé.
            </span>
          </div>
        ) : (
        <div className="space-y-2">
          {appliedCoupon ? (
            <div className="flex items-center justify-between rounded-lg bg-green-50 px-3 py-2">
              <div className="flex items-center gap-2 text-sm text-green-700">
                <Tag size={14} />
                <span className="font-medium">{appliedCoupon}</span>
              </div>
              <button
                onClick={handleRemoveCoupon}
                disabled={couponLoading}
                className="text-green-600 hover:text-green-800 transition-colors disabled:opacity-50"
                aria-label="Supprimer le code promo"
              >
                {couponLoading ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />}
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <div className="flex-1">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => {
                    setCouponCode(e.target.value);
                    setCouponError(null);
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleApplyCoupon()}
                  placeholder="Code promo"
                  disabled={couponLoading}
                  className={cn(
                    "w-full h-10 rounded-lg border bg-background px-3 text-sm transition-all duration-200",
                    "placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary",
                    "disabled:opacity-50",
                    couponError ? "border-error" : "border-border"
                  )}
                  aria-label="Code promo"
                  aria-invalid={!!couponError}
                />
              </div>
              <Button
                variant="primary"
                size="md"
                onClick={handleApplyCoupon}
                disabled={couponLoading || !couponCode.trim()}
                className="flex-shrink-0"
              >
                {couponLoading ? <Loader2 size={14} className="animate-spin" /> : "Appliquer"}
              </Button>
            </div>
          )}
          {couponNotApplied && (
            <p className="text-xs text-amber-700" role="status">
              Coupon non appliqué : {couponNotApplied}
            </p>
          )}
          {couponError && (
            <p className="text-xs text-error" role="alert">
              {couponError}
            </p>
          )}
        </div>
        )}

        {/* ── Payment Method Selector (WARN-01 fix) ── */}
        <div className="space-y-2.5">
          <p className="text-sm font-bold text-foreground">Moyen de paiement</p>
          <div className="space-y-2" role="radiogroup" aria-label="Moyen de paiement">
            {/* COD option — refused while a group price is being confirmed */}
            <button
              type="button"
              role="radio"
              aria-checked={method === "cod"}
              aria-disabled={onlinePaymentRequired || undefined}
              disabled={onlinePaymentRequired}
              onClick={() => setPaymentMethod("cod")}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all",
                onlinePaymentRequired
                  ? "cursor-not-allowed border-border bg-muted/40 opacity-70"
                  : method === "cod"
                    ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                    : "border-border hover:border-primary/40 bg-background"
              )}
            >
              <div className={cn(
                "flex h-9 w-9 items-center justify-center rounded-lg",
                method === "cod" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
              )}>
                <Banknote size={18} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">Paiement à la livraison</p>
                <p className="text-xs text-muted-foreground">
                  {onlinePaymentRequired
                    ? "Indisponible : pour confirmer le prix du groupe, votre part se paie en ligne."
                    : "Payez en espèces lors de la réception"}
                </p>
              </div>
              <div className={cn(
                "h-4 w-4 rounded-full border-2 transition-colors",
                method === "cod" ? "border-primary bg-primary" : "border-border"
              )}>
                {method === "cod" && (
                  <div className="h-full w-full rounded-full bg-white scale-[0.4]" />
                )}
              </div>
            </button>

            {/* Online (mobile money) payment option — provider chosen by the backend */}
            <button
              type="button"
              role="radio"
              aria-checked={method === "ligdicash"}
              onClick={() => setPaymentMethod("ligdicash")}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all",
                method === "ligdicash"
                  ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                  : "border-border hover:border-primary/40 bg-background"
              )}
            >
              <div className={cn(
                "flex h-9 w-9 items-center justify-center rounded-lg",
                method === "ligdicash" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
              )}>
                <Wallet size={18} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">Paiement mobile</p>
                <p className="text-xs text-muted-foreground">Orange Money, Moov Money, Wave</p>
              </div>
              <div className={cn(
                "h-4 w-4 rounded-full border-2 transition-colors",
                method === "ligdicash" ? "border-primary bg-primary" : "border-border"
              )}>
                {method === "ligdicash" && (
                  <div className="h-full w-full rounded-full bg-white scale-[0.4]" />
                )}
              </div>
            </button>
          </div>
        </div>

        {/* CTA */}
        <Button
          variant="primary"
          size="lg"
          fullWidth
          pill
          disabled={isPlacingOrder}
          onClick={handlePlaceOrder}
          className="text-base font-bold shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30"
        >
          {isPlacingOrder ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Traitement en cours...
            </>
          ) : (
            <>
              Procéder au paiement
              <ArrowRight size={18} />
            </>
          )}
        </Button>

        {/* Payment methods */}
        <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Lock size={12} />
            Paiement sécurisé
          </span>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#1A1F71]">VISA</span>
            <span className="font-semibold text-[#EB001B]">MC</span>
            <Smartphone size={14} className="text-accent-dark" />
          </div>
        </div>

        {/* Trust badges */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <AssuranceBadge icon={<ShieldCheck size={16} />} label="Fraîcheur garantie" />
          <AssuranceBadge icon={<Truck size={16} />} label="Suivi en temps réel" />
        </div>
      </div>
    </div>
  );
}

// ─── Helper ──────────────────────────────────────────────────

function SummaryRow({
  label,
  value,
  valueClassName,
  badge,
}: {
  label: string;
  value: string;
  valueClassName?: string;
  badge?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("font-medium text-foreground flex items-center gap-1.5", valueClassName)}>
        {value}
        {badge && (
          <Badge variant="success" size="xs" pill>
            {badge}
          </Badge>
        )}
      </span>
    </div>
  );
}

export { CheckoutOrderSummary };

"use client";

import React from "react";
import { SafeImage } from "@/components/ui/safe-image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { isApiError } from "@/lib/api";
import { Button, Badge, buttonVariants } from "@/components/ui";
import {
  Check,
  CheckCircle2,
  Headphones,
  Clock,
  AlertCircle,
  CreditCard,
  Truck,
  Package,
  ShieldCheck,
  ArrowRight,
  Banknote,
  MessageCircle,
  Undo2,
  RefreshCw,
} from "lucide-react";
import { useStartCourierConversation } from "@/features/messaging/hooks";
import { ContactSellerButton } from "@/features/messaging/components/ContactSellerButton";
import { openSupportChat } from "@/features/support-chat/launcher";
import { formatPrice } from "@/lib/constants";
import { canPrepayCodClassic, canRetryOnlinePayment } from "@/features/order";
import { safePaymentRedirectUrl } from "@/features/payment/utils/payment-redirect";
import { retryOrderPayment } from "@/features/payment/api/payment.api";
import { confirmOrderProducts, startOrderPayment } from "../queries/order-queries";
import { OrderAfterSaleActions } from "./OrderAfterSaleActions";
import type { OrderPaymentAction } from "../queries/order-queries";
import type { OrderItem, TrackedOrder } from "@/features/order";
import type { OrderStore } from "../models/order";

// ─── COD Mixte step labels ────────────────────────────────────

const COD_MIXTE_STEP_LABELS: Record<string, { label: string; description: string; icon: typeof Clock }> = {
  awaiting_vendor: {
    label: "En attente du vendeur",
    description: "Le vendeur vérifie la disponibilité de vos produits.",
    icon: Package,
  },
  // The agency has not accepted the delivery yet (agencyAccepted false);
  // once it has, see COD_MIXTE_COURIER_PENDING.
  awaiting_negotiation: {
    label: "En attente de l'agence de livraison",
    description: "L'agence de livraison examine votre commande.",
    icon: Truck,
  },
  awaiting_delivery_payment: {
    label: "Paiement livraison requis",
    description: "Payez les frais de livraison pour que le coursier se déplace.",
    icon: CreditCard,
  },
  awaiting_pickup: {
    label: "Collecte en cours",
    description: "Le coursier est en route pour récupérer vos produits.",
    icon: Truck,
  },
  awaiting_inspection: {
    label: "Inspection des produits",
    description: "Vérifiez les produits à la réception avant de payer.",
    icon: ShieldCheck,
  },
  awaiting_product_payment: {
    label: "Paiement produit requis",
    description: "Payez les produits pour recevoir votre code de livraison.",
    icon: CreditCard,
  },
  awaiting_code: {
    label: "Code de livraison",
    description: "Communiquez au coursier le code affiché sur cette page pour finaliser.",
    icon: ShieldCheck,
  },
  completed: {
    label: "Livraison terminée",
    description: "Tous les paiements confirmés. Bonne réception !",
    icon: CheckCircle2,
  },
};

/**
 * awaiting_negotiation once the agency accepted the delivery: what is left is
 * to assign a courier, nothing is negotiated with the buyer.
 */
const COD_MIXTE_COURIER_PENDING = {
  label: "Attribution d'un livreur",
  description: "L'agence va assigner un livreur à votre commande.",
  icon: Truck,
};

/** The label of a COD Mixte step, as the buyer reads it. */
function codMixteStepInfo(codMixte: Pick<NonNullable<TrackedOrder["codMixte"]>, "currentStep" | "agencyAccepted">) {
  if (codMixte.currentStep === "awaiting_negotiation" && codMixte.agencyAccepted) {
    return COD_MIXTE_COURIER_PENDING;
  }
  return COD_MIXTE_STEP_LABELS[codMixte.currentStep] ?? {
    label: "Commande en cours",
    description: "",
    icon: Clock,
  };
}

// ─── Errors of the order actions ──────────────────────────────

const PAYMENT_START_ERROR =
  "Le paiement n'a pas pu être lancé. Réessayez dans un instant ou contactez le support.";
const INSPECTION_ERROR =
  "Votre confirmation n'a pas pu être enregistrée. Réessayez dans un instant ou contactez le support.";
const NETWORK_ERROR = "Erreur réseau. Veuillez réessayer.";

/**
 * What the buyer is told when an action on the order fails: the connection,
 * or a message of the page. Never the backend's, which can name an internal
 * step of the order.
 */
function orderActionError(err: unknown, message: string): string {
  if (isApiError(err) && (err.code === "NETWORK_ERROR" || err.code === "TIMEOUT")) {
    return NETWORK_ERROR;
  }
  return message;
}

// ─── Props ────────────────────────────────────────────────────

interface TrackingOrderSummaryProps {
  orderId: string;
  /** The order's reference, offered as the subject of a support chat. */
  orderNumber?: string;
  items: OrderItem[];
  /** Stores of the order the buyer can write to about it. */
  stores?: OrderStore[];
  subtotal: number;
  shippingCost: number;
  shippingLabel: string | null;
  discount: number;
  total: number;
  paymentMethod: string;
  paymentStatus: TrackedOrder["paymentStatus"];
  /** Where the order stands: gates what is still offered (pay, cancel). */
  status?: TrackedOrder["status"];
  codMixte: TrackedOrder["codMixte"];
  codFlowType?: TrackedOrder["codFlowType"];
  codPrepaid?: TrackedOrder["codPrepaid"];
  shipmentId?: string | null;
  hasCourier?: boolean;
  /** The backend allows the buyer to cancel the order now. */
  canCancel?: boolean;
  /** The backend allows the buyer to ask for a return now. */
  canRequestReturn?: boolean;
  /** Called once the buyer changed the order (cancelled, return asked). */
  onOrderChanged?: () => void;
  className?: string;
}

/**
 * Order summary card for tracking page — supports both standard and COD Mixte flows.
 * Shows split payment progress for COD Mixte orders.
 */
function TrackingOrderSummary({
  orderId,
  orderNumber,
  items,
  stores = [],
  subtotal,
  shippingCost,
  shippingLabel,
  discount,
  total,
  paymentMethod,
  paymentStatus,
  status,
  codMixte,
  codFlowType,
  codPrepaid,
  shipmentId,
  hasCourier,
  canCancel = false,
  canRequestReturn = false,
  onOrderChanged,
  className,
}: TrackingOrderSummaryProps) {
  const isCodMixte = codMixte?.isCodMixte ?? false;
  // C2-paiement — COD classic can be prepaid online (cumulative). OPTION only:
  // the cash-at-delivery path stays available while not yet prepaid.
  const showCodClassicPay = canPrepayCodClassic({ codFlowType: codFlowType ?? null, codPrepaid: codPrepaid ?? false, total, paymentStatus, codMixte, status });
  // An online order whose payment did not go through can be paid again
  // until the order moves on (the backend refuses an order no longer payable).
  const showOnlinePaymentRetry = canRetryOnlinePayment({ codFlowType: codFlowType ?? null, codMixte, paymentStatus, status });
  const startCourierConv = useStartCourierConversation();
  const router = useRouter();
  // The live support chat of the page (SupportChatWidget, rendered by the
  // tracking page), about this order. A page without it: the chat page.
  const contactSupport = () => {
    const opened = openSupportChat({
      subject: orderNumber ? `Commande #${orderNumber}` : undefined,
      orderId,
    });
    if (!opened) router.push("/support-chat");
  };
  const canContactCourier = !!(shipmentId && hasCourier);

  return (
    <div
      className={cn(
        "rounded-2xl border border-border/80 bg-white shadow-sm lg:sticky lg:top-24",
        className
      )}
    >
      {/* Top accent — changes color based on payment status */}
      <div
        className={cn(
          "h-1 rounded-t-2xl bg-gradient-to-r",
          paymentStatus === "paid"
            ? "from-green-500 to-emerald-400"
            : paymentStatus === "partial"
              ? "from-amber-500 to-orange-400"
              : "from-primary to-primary-light"
        )}
      />

      <div className="p-5 sm:p-6 space-y-5">
        {/* Title */}
        <h2 className="text-lg font-bold text-foreground">
          Résumé de la commande
        </h2>

        {/* ═══ COD Mixte Flow Status Card ═══ */}
        {isCodMixte && codMixte && (
          <CodMixteStatusCard codMixte={codMixte} />
        )}

        {/* Items */}
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="flex items-center gap-3">
              <div className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg bg-muted">
                {item.image ? (
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    fill
                    className="object-contain p-1"
                    sizes="48px"
                    unoptimized
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Package size={20} className="text-muted-foreground/50" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {item.name}
                </p>
                {item.quantity > 1 && (
                  <p className="text-xs text-muted-foreground">
                    {item.quantity} × {formatPrice(item.price)}
                  </p>
                )}
              </div>
              {/* The line total: the sum of the lines is the subtotal below. */}
              <span className="flex-shrink-0 text-sm font-bold text-foreground">
                {formatPrice(item.total)}
              </span>
            </div>
          ))}
        </div>

        {/* Divider */}
        <div className="border-t border-border" />

        {/* Pricing — with split for COD Mixte */}
        <div className="space-y-2.5 text-sm">
          <SummaryRow label="Sous-total" value={formatPrice(subtotal)} />

          {isCodMixte && codMixte ? (
            <>
              {/* Delivery Fee with payment badge */}
              <SummaryRow
                label="Livraison"
                value={formatPrice(codMixte.deliveryFeeAmount)}
                badge={shippingLabel}
                statusBadge={
                  codMixte.deliveryFeePaid
                    ? { label: "Payé", variant: "success" as const }
                    : { label: "Non payé", variant: "warning" as const }
                }
              />
              {/* Product Fee with payment badge */}
              <SummaryRow
                label="Produits"
                value={formatPrice(codMixte.productFeeAmount)}
                statusBadge={
                  codMixte.productFeePaid
                    ? { label: "Payé", variant: "success" as const }
                    : { label: "Non payé", variant: "warning" as const }
                }
              />
            </>
          ) : (
            <SummaryRow
              label="Livraison"
              value={formatPrice(shippingCost)}
              badge={shippingLabel}
            />
          )}

          {discount > 0 && (
            <SummaryRow
              label="Réduction"
              value={`-${formatPrice(discount)}`}
              valueClassName="text-success"
            />
          )}
        </div>

        {/* Divider */}
        <div className="border-t border-dashed border-border" />

        {/* Total */}
        <div className="flex items-center justify-between">
          <span className="text-base font-bold text-foreground">Total</span>
          <span className="text-xl font-bold text-primary sm:text-2xl">
            {formatPrice(total)}
          </span>
        </div>

        {/* Payment status indicator */}
        <PaymentStatusBanner
          paymentStatus={paymentStatus}
          paymentMethod={paymentMethod}
          codMixte={codMixte}
          status={status}
        />

        {/* ═══ COD Mixte Payment Action Buttons ═══ */}
        {isCodMixte && codMixte && (
          <CodMixtePaymentActions codMixte={codMixte} orderId={orderId} onContactSupport={contactSupport} />
        )}

        {/* ═══ C2 — COD classic cumulative prepayment (OPTION) ═══ */}
        {showCodClassicPay && (
          <CodClassicPayAction orderId={orderId} total={total} />
        )}

        {/* ═══ Online payment that did not go through — pay again ═══ */}
        {showOnlinePaymentRetry && (
          <OnlinePaymentRetryAction orderId={orderId} total={total} />
        )}

        {/* ═══ Cancel before pickup / ask for a return once delivered ═══ */}
        <OrderAfterSaleActions
          orderId={orderId}
          items={items}
          canCancel={canCancel}
          canRequestReturn={canRequestReturn}
          onChanged={onOrderChanged}
        />

        {/* Support buttons — the help centre, and the live support chat of
            this page (SupportChatWidget, rendered by the tracking page) */}
        <div className="grid grid-cols-2 gap-2">
          <Link href="/help" className={cn(buttonVariants({ variant: "outline", size: "md" }), "text-xs")}>
            Besoin d&apos;aide ?
          </Link>
          <Button
            type="button"
            variant="primary"
            size="md"
            className="text-xs"
            onClick={contactSupport}
          >
            <Headphones size={14} />
            Contacter le support
          </Button>
        </div>

        {/* Contact courier button — shown only when courier is assigned */}
        {canContactCourier && (
          <button
            onClick={async () => {
              try {
                const conv = await startCourierConv.mutateAsync({
                  shipmentId: shipmentId!,
                });
                router.push(`/messages/${conv.id}`);
              } catch {
                // If unauthenticated, the API call fails gracefully
              }
            }}
            disabled={startCourierConv.isPending}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/5 py-2.5 text-xs font-semibold text-primary transition hover:bg-primary/10 disabled:opacity-60"
          >
            <MessageCircle size={14} />
            {startCourierConv.isPending ? "Connexion..." : "Contacter le livreur"}
          </button>
        )}

        {/* Write to the seller about this order — one per store of the order */}
        {stores.map((store) => (
          <ContactSellerButton
            key={store.id}
            storeId={store.id}
            orderId={orderId}
            loginRedirect={`/track-order?id=${orderId}`}
            label={stores.length > 1 ? `Contacter ${store.name}` : "Contacter le vendeur"}
            className="w-full justify-center rounded-xl px-4 py-2.5 text-xs font-semibold"
          />
        ))}
      </div>
    </div>
  );
}

// ─── COD Mixte Status Card ──────────────────────────────────────

function CodMixteStatusCard({ codMixte }: { codMixte: NonNullable<TrackedOrder["codMixte"]> }) {
  const stepInfo = codMixteStepInfo(codMixte);

  const StepIcon = stepInfo.icon;
  const isActionRequired =
    codMixte.currentStep === "awaiting_delivery_payment" ||
    codMixte.currentStep === "awaiting_product_payment";

  return (
    <div
      className={cn(
        "rounded-xl p-4 border transition-all",
        isActionRequired
          ? "bg-amber-50 border-amber-200 shadow-sm shadow-amber-100"
          : codMixte.currentStep === "completed"
            ? "bg-green-50 border-green-200"
            : "bg-blue-50 border-blue-200"
      )}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full",
            isActionRequired
              ? "bg-amber-100 text-amber-700"
              : codMixte.currentStep === "completed"
                ? "bg-green-100 text-green-700"
                : "bg-blue-100 text-blue-700"
          )}
        >
          <StepIcon size={18} />
        </div>
        <div className="flex-1 min-w-0">
          <p
            className={cn(
              "text-sm font-semibold",
              isActionRequired
                ? "text-amber-800"
                : codMixte.currentStep === "completed"
                  ? "text-green-800"
                  : "text-blue-800"
            )}
          >
            {stepInfo.label}
          </p>
          <p
            className={cn(
              "text-xs mt-0.5",
              isActionRequired
                ? "text-amber-600"
                : codMixte.currentStep === "completed"
                  ? "text-green-600"
                  : "text-blue-600"
            )}
          >
            {stepInfo.description}
          </p>
        </div>
      </div>

      {/* Split progress bar */}
      <div className="mt-3 flex gap-1">
        <ProgressSegment
          label="Livraison"
          filled={codMixte.deliveryFeePaid}
        />
        <ProgressSegment
          label="Produit"
          filled={codMixte.productFeePaid}
        />
      </div>
    </div>
  );
}

function ProgressSegment({ label, filled }: { label: string; filled: boolean }) {
  return (
    <div className="flex-1">
      <div
        className={cn(
          "h-1.5 rounded-full transition-colors duration-500",
          filled ? "bg-green-500" : "bg-gray-200"
        )}
      />
      <p className="text-[10px] text-muted-foreground mt-1 flex items-center justify-center gap-0.5">
        {label}
        {filled && <Check size={10} strokeWidth={3} className="text-green-600" aria-label="payé" />}
      </p>
    </div>
  );
}

// ─── C2 — COD classic cumulative prepayment (OPTION) ────────────

function CodClassicPayAction({
  orderId,
  total,
}: {
  orderId: string;
  total: number;
}) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handlePay = async () => {
    setLoading(true);
    setError(null);
    try {
      // Cumulative product + delivery in a single online payment. The backend
      // returns a provider checkout URL (flag-driven); we redirect to it.
      const data = await startOrderPayment(orderId, "pay-order");
      const paymentUrl = data.success ? safePaymentRedirectUrl(data.data?.payment_url) : null;
      if (paymentUrl) {
        window.location.href = paymentUrl;
      } else {
        setError(PAYMENT_START_ERROR);
        setLoading(false);
      }
    } catch (err) {
      setError(orderActionError(err, PAYMENT_START_ERROR));
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}
      <button
        onClick={handlePay}
        disabled={loading}
        className="flex items-center justify-center gap-2 w-full rounded-xl bg-gradient-to-r from-sugu-500 to-emerald-500 px-4 py-3 text-sm font-bold text-white shadow-lg transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
      >
        {loading ? (
          <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
        ) : (
          <CreditCard size={16} />
        )}
        {loading ? "Redirection..." : `Payer la commande — ${formatPrice(total)}`}
      </button>
      <p className="text-center text-[11px] text-muted-foreground">
        Optionnel — vous pouvez aussi régler en espèces à la livraison.
      </p>
    </div>
  );
}

// ─── Online payment that did not go through ─────────────────────

function retryPaymentError(err: unknown): string {
  if (isApiError(err)) {
    if (err.code === "NETWORK_ERROR" || err.code === "TIMEOUT") return NETWORK_ERROR;
    if (err.status === 409) {
      return "Cette commande ne peut plus être payée en ligne : elle est déjà payée, annulée ou en cours de vérification.";
    }
    if (err.status === 429) return "Trop de tentatives. Veuillez patienter un moment.";
  }
  return PAYMENT_START_ERROR;
}

function OnlinePaymentRetryAction({ orderId, total }: { orderId: string; total: number }) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleRetry = async () => {
    setLoading(true);
    setError(null);
    try {
      // Same as the checkout's « Réessayer le paiement »: a new provider
      // checkout for this order, the page goes to it.
      const result = await retryOrderPayment(orderId);
      const paymentUrl = safePaymentRedirectUrl(result.payment_url);
      if (paymentUrl) {
        window.location.href = paymentUrl;
        return;
      }
      setError(PAYMENT_START_ERROR);
    } catch (err) {
      setError(retryPaymentError(err));
    }
    setLoading(false);
  };

  return (
    <div className="space-y-2">
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700" role="alert">
          {error}
        </div>
      )}
      <button
        type="button"
        onClick={handleRetry}
        disabled={loading}
        className="flex items-center justify-center gap-2 w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white shadow-lg transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
      >
        {loading ? (
          <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
        ) : (
          <RefreshCw size={16} />
        )}
        {loading ? "Redirection..." : `Relancer le paiement — ${formatPrice(total)}`}
      </button>
    </div>
  );
}

// ─── COD Mixte Payment Actions ──────────────────────────────────

function CodMixtePaymentActions({
  codMixte,
  orderId,
  onContactSupport,
}: {
  codMixte: NonNullable<TrackedOrder["codMixte"]>;
  orderId: string;
  /** Opens the live support chat about this order. */
  onContactSupport: () => void;
}) {
  const [loading, setLoading] = React.useState<"delivery" | "product" | "inspection" | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [inspectionDone, setInspectionDone] = React.useState(false);

  // 6C-4 + C1-res (A6): the delivery-fee button requires agency acceptance. A missing
  // agencyAccepted must NEVER re-open payment, so it defaults to FALSE (a legacy order
  // has no Mixte delivery-payment step, so this does not gate its flow).
  const agencyAccepted = codMixte.agencyAccepted ?? false;
  const showDeliveryButton =
    codMixte.currentStep === "awaiting_delivery_payment" &&
    codMixte.payDeliveryFeeUrl &&
    !codMixte.deliveryFeePaid &&
    agencyAccepted;

  const showProductButton =
    codMixte.currentStep === "awaiting_product_payment" &&
    codMixte.payProductFeeUrl &&
    !codMixte.productFeePaid;

  // Trou n°2-bis fix: buyer confirms product reception → unblocks awaiting_product_payment.
  const showInspectionButton = codMixte.currentStep === "awaiting_inspection";

  if (!showDeliveryButton && !showProductButton && !showInspectionButton) return null;

  // Scope A: acceptance only. Rejection is handled via support (see support link below).
  const handleAcceptInspection = async () => {
    setLoading("inspection");
    setError(null);
    try {
      await confirmOrderProducts(orderId);
      // Success: the tracking poll will flip currentStep to
      // awaiting_product_payment within the next cycle, revealing the pay button.
      setInspectionDone(true);
    } catch (err) {
      setError(orderActionError(err, INSPECTION_ERROR));
    } finally {
      setLoading(null);
    }
  };

  const handlePayment = async (action: OrderPaymentAction, type: "delivery" | "product") => {
    setLoading(type);
    setError(null);
    try {
      const data = await startOrderPayment(orderId, action);
      const paymentUrl = data.success ? safePaymentRedirectUrl(data.data?.payment_url) : null;
      if (paymentUrl) {
        window.location.href = paymentUrl;
      } else {
        setError(PAYMENT_START_ERROR);
        setLoading(null);
      }
    } catch (err) {
      setError(orderActionError(err, PAYMENT_START_ERROR));
      setLoading(null);
    }
  };

  return (
    <div className="space-y-2">
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* 6C-4: show info block when waiting for agency acceptance */}
      {codMixte.currentStep === "awaiting_delivery_payment" &&
        !codMixte.deliveryFeePaid &&
        !agencyAccepted && (
          <div className="flex items-start gap-2 rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-sm text-blue-700">
            <Clock size={16} className="flex-shrink-0 mt-0.5" />
            <span>En attente de l&apos;acceptation de l&apos;agence de livraison. Le paiement sera disponible une fois confirmé.</span>
          </div>
        )}

      {showInspectionButton && (
        <div className="space-y-2">
          {inspectionDone ? (
            <div className="flex items-center gap-2 rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
              <CheckCircle2 size={16} />
              Réception confirmée. Préparation du paiement des produits…
            </div>
          ) : (
            <>
              <button
                onClick={handleAcceptInspection}
                disabled={loading !== null}
                className="flex items-center justify-center gap-2 w-full rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-green-500/25 hover:shadow-xl hover:shadow-green-500/30 transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
              >
                {loading === "inspection" ? (
                  <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                ) : (
                  <CheckCircle2 size={16} />
                )}
                {loading === "inspection" ? "Confirmation…" : "J'ai bien reçu mes produits"}
              </button>
              <button
                type="button"
                onClick={onContactSupport}
                className="block w-full text-center text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
              >
                Un problème avec ma commande ? Contactez le support
              </button>
            </>
          )}
        </div>
      )}

      {showDeliveryButton && (
        <button
          onClick={() => handlePayment("pay-delivery-fee", "delivery")}
          disabled={loading !== null}
          className="flex items-center justify-center gap-2 w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-amber-500/25 hover:shadow-xl hover:shadow-amber-500/30 transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
        >
          {loading === "delivery" ? (
            <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
          ) : (
            <CreditCard size={16} />
          )}
          {loading === "delivery" ? "Redirection..." : `Payer les frais de livraison — ${formatPrice(codMixte.deliveryFeeAmount)}`}
          {loading !== "delivery" && <ArrowRight size={14} />}
        </button>
      )}

      {showProductButton && (
        <button
          onClick={() => handlePayment("pay-product-fee", "product")}
          disabled={loading !== null}
          className="flex items-center justify-center gap-2 w-full rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-green-500/25 hover:shadow-xl hover:shadow-green-500/30 transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
        >
          {loading === "product" ? (
            <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
          ) : (
            <CreditCard size={16} />
          )}
          {loading === "product" ? "Redirection..." : `Payer les produits — ${formatPrice(codMixte.productFeeAmount)}`}
          {loading !== "product" && <ArrowRight size={14} />}
        </button>
      )}
    </div>
  );
}

// ─── Payment Status Banner ──────────────────────────────────────

function PaymentStatusBanner({
  paymentStatus,
  paymentMethod,
  codMixte,
  status,
}: {
  paymentStatus: string;
  paymentMethod: string;
  codMixte: TrackedOrder["codMixte"];
  status?: TrackedOrder["status"];
}) {
  const isCodMixte = codMixte?.isCodMixte ?? false;

  // For COD Mixte — show detailed split status
  if (isCodMixte && codMixte) {
    const bothPaid = codMixte.deliveryFeePaid && codMixte.productFeePaid;
    const onePaid = codMixte.deliveryFeePaid || codMixte.productFeePaid;

    if (bothPaid) {
      return (
        <div className="flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2.5">
          <CheckCircle2 size={18} className="text-green-600 flex-shrink-0" />
          <span className="text-sm font-medium text-green-700">
            Tout payé via Mobile Money
          </span>
        </div>
      );
    }

    if (onePaid) {
      return (
        <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2.5">
          <Clock size={18} className="text-amber-600 flex-shrink-0" />
          <span className="text-sm font-medium text-amber-700">
            Paiement partiel — {codMixte.deliveryFeePaid ? "livraison payée" : "produit payé"}
          </span>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2 rounded-lg bg-orange-50 px-3 py-2.5">
        <AlertCircle size={18} className="text-orange-600 flex-shrink-0" />
        <span className="text-sm font-medium text-orange-700">
          Paiement à la livraison (COD)
        </span>
      </div>
    );
  }

  // COD Legacy — cash on delivery, no online payment expected
  if (paymentStatus === "cod_pending") {
    // Delivered: the cash was handed over at the door, nothing is left to pay.
    if (status === "delivered") {
      return (
        <div className="flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2.5">
          <Banknote size={18} className="text-green-600 flex-shrink-0" />
          <span className="text-sm font-medium text-green-700">
            Réglé en espèces à la livraison
          </span>
        </div>
      );
    }
    // Ended without delivery: no cash will be asked.
    if (status === "cancelled" || status === "returned" || status === "failed") {
      return null;
    }
    return (
      <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2.5">
        <Banknote size={18} className="text-amber-700 flex-shrink-0" />
        <span className="text-sm font-medium text-amber-800">
          Paiement à la livraison — vous réglerez en espèces à la réception
        </span>
      </div>
    );
  }

  // Standard payment — existing logic
  if (paymentStatus === "paid") {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2.5">
        <CheckCircle2 size={18} className="text-success flex-shrink-0" />
        <span className="text-sm font-medium text-green-700">
          Payé via {paymentMethod}
        </span>
      </div>
    );
  }

  if (paymentStatus === "pending") {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2.5">
        <Clock size={18} className="text-amber-600 flex-shrink-0" />
        <span className="text-sm font-medium text-amber-700">
          Paiement en attente
        </span>
      </div>
    );
  }

  if (paymentStatus === "failed") {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2.5">
        <AlertCircle size={18} className="text-red-600 flex-shrink-0" />
        <span className="text-sm font-medium text-red-700">
          Paiement échoué
        </span>
      </div>
    );
  }

  if (paymentStatus === "refunded") {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2.5">
        <Undo2 size={18} className="text-muted-foreground flex-shrink-0" />
        <span className="text-sm font-medium text-foreground">
          Commande remboursée
        </span>
      </div>
    );
  }

  // Payment held for review: nothing is asked of the buyer meanwhile.
  if (paymentStatus === "hold") {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2.5">
        <Clock size={18} className="text-amber-600 flex-shrink-0" />
        <span className="text-sm font-medium text-amber-700">
          Paiement en cours de vérification
        </span>
      </div>
    );
  }

  return null;
}

// ─── Helper ──────────────────────────────────────────────────

function SummaryRow({
  label,
  value,
  valueClassName,
  badge,
  statusBadge,
}: {
  label: string;
  value: string;
  valueClassName?: string;
  badge?: string | null;
  statusBadge?: { label: string; variant: "success" | "warning" } | null;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground flex items-center gap-1.5">
        {label}
        {statusBadge && (
          <Badge
            variant={statusBadge.variant}
            size="xs"
            pill
          >
            {statusBadge.label}
          </Badge>
        )}
      </span>
      <span
        className={cn(
          "font-medium text-foreground flex items-center gap-1.5",
          valueClassName
        )}
      >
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

export { TrackingOrderSummary };

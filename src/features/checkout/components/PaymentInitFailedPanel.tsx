"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AlertCircle, CreditCard, Loader2, Package } from "@/components/icons";
import { Button, buttonVariants } from "@/components/ui";
import { isApiError } from "@/lib/api/errors";
import { retryOrderPayment } from "@/features/payment/api/payment.api";
import { safePaymentRedirectUrl } from "@/features/payment/utils/payment-redirect";
import { checkoutErrorMessage, type CheckoutErrorTranslator } from "../api/checkout.api";
import type { UnpaidOnlineOrder } from "../utils/place-order-next-step";

interface RetryFailure {
  message: string;
  /** False when retrying cannot succeed (order no longer payable, unknown). */
  canRetry: boolean;
}

type PanelKey = "outOfStock" | "notPayable" | "notFound" | "initFailed";

function retryFailure(
  error: unknown,
  t: (key: PanelKey) => string,
  tErrors: CheckoutErrorTranslator,
): RetryFailure {
  if (isApiError(error)) {
    if (error.status === 409 && error.details?.errorCode === "OUT_OF_STOCK") {
      return {
        message: t("outOfStock"),
        canRetry: false,
      };
    }
    if (error.status === 409) {
      return {
        message: t("notPayable"),
        canRetry: false,
      };
    }
    if (error.status === 404) {
      return { message: t("notFound"), canRetry: false };
    }
    if (error.status === 502) {
      return { message: t("initFailed"), canRetry: true };
    }
  }
  return { message: checkoutErrorMessage(error, tErrors), canRetry: true };
}

/**
 * Shown after an online order was created but its payment could not start.
 * The order exists, unpaid: the buyer retries the payment or leaves for its
 * orders — it is never told the order is paid.
 */
export function PaymentInitFailedPanel({ order }: { order: UnpaidOnlineOrder }) {
  const t = useTranslations("checkout.paymentInitFailed");
  const tErrors = useTranslations("checkout.errors");
  const [retrying, setRetrying] = useState(false);
  const [failure, setFailure] = useState<RetryFailure | null>(null);

  const handleRetry = async () => {
    setRetrying(true);
    setFailure(null);
    try {
      const result = await retryOrderPayment(order.id, order.guestOrderToken);
      const url = safePaymentRedirectUrl(result.payment_url);
      if (url) {
        window.location.href = url;
        return;
      }
      setFailure({ message: t("initFailed"), canRetry: true });
    } catch (error) {
      setFailure(retryFailure(error, t, tErrors));
    }
    setRetrying(false);
  };

  const canRetry = failure?.canRetry ?? true;

  return (
    <div className="flex flex-col items-center justify-center py-16 text-center" role="alert">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50 mb-6">
        <AlertCircle size={32} className="text-red-500" />
      </div>

      <h2 className="text-xl font-bold text-foreground mb-2">
        {t("title")}
      </h2>
      <p className="text-sm text-muted-foreground max-w-md mb-6">
        {t.rich("lead", {
          number: order.number,
          strong: (chunks) => <span className="font-semibold text-foreground">{chunks}</span>,
        })}
      </p>

      {failure && (
        <div className="mb-6 max-w-md rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {failure.message}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        {canRetry && (
          <Button variant="primary" size="lg" onClick={handleRetry} disabled={retrying}>
            {retrying ? <Loader2 size={16} className="animate-spin" /> : <CreditCard size={16} />}
            {retrying ? t("redirecting") : t("retry")}
          </Button>
        )}
        <Link
          href={`/track-order?order=${encodeURIComponent(order.id)}`}
          className={buttonVariants({ variant: canRetry ? "outline" : "primary", size: "lg" })}
        >
          <Package size={16} />
          {t("viewOrder")}
        </Link>
        <Link href="/account/orders" className={buttonVariants({ variant: "ghost", size: "lg" })}>
          {t("myOrders")}
        </Link>
      </div>
    </div>
  );
}

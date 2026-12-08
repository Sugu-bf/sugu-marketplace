"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { useOrderPolling } from "../hooks/useOrderPolling";
import { useDeliveryCode } from "../hooks/useDeliveryCode";
import { canRetryOnlinePayment } from "../models/order";
import type { TrackedOrder } from "../models/order";
import type { StepperStep } from "@/components/ui";

import { Stepper } from "@/components/ui";
import { TrackingMap } from "./TrackingMap";
import { DeliveryCodeCard } from "./DeliveryCodeCard";
import { DeliveryDetails } from "./DeliveryDetails";
import { TrackingTimeline } from "./TrackingTimeline";
import { TrackingOrderSummary } from "./TrackingOrderSummary";
import { EstimatedDeliveryCard } from "./EstimatedDeliveryCard";
import SupportChatWidget from "@/features/support-chat/SupportChatWidget";

/** Keys of `orders.statusMessage`. */
const END_STATUS_MESSAGES: Partial<Record<TrackedOrder["status"], "cancelled" | "returned" | "failed">> = {
  cancelled: "cancelled",
  returned: "returned",
  failed: "failed",
};

/** The delivery of an open order did not go as planned (keys of `orders.statusMessage`). */
const DELIVERY_ISSUE_MESSAGES = {
  failed: "deliveryFailed",
  returning: "parcelReturning",
  returned: "parcelReturned",
} as const satisfies Record<NonNullable<TrackedOrder["deliveryIssue"]>, string>;

interface TrackingLiveWrapperProps {
  orderId: string;
  initialData: TrackedOrder;
}

/**
 * Client wrapper that subscribes to polling updates and re-renders
 * only the data-driven sections. The layout/structure stays SSR.
 *
 * Zero UI changes — same components, same props.
 */
export function TrackingLiveWrapper({
  orderId,
  initialData,
}: TrackingLiveWrapperProps) {
  const t = useTranslations("orders");
  const { order, isPolling, error, refresh } = useOrderPolling(orderId, initialData);

  // Map tracking steps to Stepper format
  const stepperSteps: StepperStep[] = order.trackingSteps.map((s) => ({
    id: s.id,
    label: s.label,
    subLabel: s.dateLabel,
  }));

  const completedStepIds = order.trackingSteps
    .filter((s) => s.status === "completed")
    .map((s) => s.id);

  const currentStepId =
    order.trackingSteps.find((s) => s.status === "current")?.id ?? "";

  // What the tracking knows of the order: the delivery code is asked again
  // as soon as any of it changes, so a code of a past state never stays.
  const deliveryCodeSignal = [
    order.status,
    order.paymentStatus,
    order.timeline.length,
    order.driver?.name ?? "",
    order.codMixte?.currentStep ?? "",
    order.codMixte?.productFeePaid ? "paid" : "",
    order.deliveryIssue ?? "",
  ].join("|");

  // The delivery code answer also tells a failed attempt (same query as the
  // code card below: one request for both).
  const { deliveries } = useDeliveryCode(orderId, deliveryCodeSignal);
  const attemptFailed =
    order.deliveryIssue === "failed" || (deliveries ?? []).some((d) => d.state === "failed");

  // The code says the parcel was handed over while the tracking still shows
  // the order on its way (UAT-012): read the order again now instead of
  // waiting for the next poll, which may be 30 s away or stopped. Once per
  // handover: the refresh polls on until the order reads delivered.
  const codeUsed = (deliveries ?? []).some((d) => d.state === "delivered");
  const refreshedOnHandover = useRef(false);
  useEffect(() => {
    if (!codeUsed || order.status === "delivered" || refreshedOnHandover.current) return;
    refreshedOnHandover.current = true;
    refresh();
  }, [codeUsed, order.status, refresh]);

  // Determine map status message (a key of `orders.statusMessage`)
  const mapStatusKey = (() => {
    // An order that ended without delivery says so, whatever its COD step
    const endMessage = END_STATUS_MESSAGES[order.status];
    if (endMessage) return endMessage;

    // The parcel goes back, or the last attempt failed: never « en route ».
    if (order.deliveryIssue === "returning" || order.deliveryIssue === "returned") {
      return DELIVERY_ISSUE_MESSAGES[order.deliveryIssue];
    }
    if (attemptFailed && order.status !== "delivered") {
      return DELIVERY_ISSUE_MESSAGES.failed;
    }

    // An online order not paid yet is not « confirmée ».
    if (canRetryOnlinePayment(order)) {
      return order.paymentStatus === "failed" ? "paymentFailed" : "paymentPending";
    }

    // COD Mixte-specific messages
    if (order.codMixte?.isCodMixte) {
      switch (order.codMixte.currentStep) {
        case "awaiting_vendor":
          return "codAwaitingVendor";
        case "awaiting_negotiation":
          return order.codMixte.agencyAccepted
            ? "codCourierPending"
            : "codAwaitingAgency";
        case "awaiting_delivery_payment":
          return "codAwaitingDeliveryPayment";
        case "awaiting_pickup":
          return "codAwaitingPickup";
        case "awaiting_inspection":
          return "codAwaitingInspection";
        case "awaiting_product_payment":
          return "codAwaitingProductPayment";
        case "awaiting_code":
          return "codAwaitingCode";
        case "completed":
          return "codCompleted";
      }
    }

    // Standard flow messages
    switch (order.status) {
      case "shipping":
        return "shipping";
      case "delivered":
        return "delivered";
      case "preparing":
        return "preparing";
      default:
        return "confirmed" as const;
    }
  })();
  const mapStatusMessage = t(`statusMessage.${mapStatusKey}`);

  return (
    <>
      {/* Polling status indicator */}
      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Page Header — updates order number reactively */}
      <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
        {t("live.title")}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {t.rich("live.order", {
          number: order.orderNumber,
          ref: (chunks) => <span className="font-semibold text-foreground">{chunks}</span>,
        })}
        {isPolling && (
          <span className="ml-2 inline-flex items-center gap-1 text-xs text-primary">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            {t("live.polling")}
          </span>
        )}
      </p>

      {/* Two-column layout */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3 lg:gap-10">
        {/* ═══ Left Column ═══ */}
        <div className="lg:col-span-2 space-y-6">
          {/* Tracking Stepper */}
          <section className="rounded-2xl border border-border/80 bg-white shadow-sm p-5 sm:p-6">
            <Stepper
              steps={stepperSteps}
              currentStepId={currentStepId}
              completedStepIds={completedStepIds}
            />
          </section>

          {/* Delivery confirmation code — read by the customer, told to the courier */}
          <DeliveryCodeCard orderId={orderId} signal={deliveryCodeSignal} />

          {/* Live Tracking Map */}
          <TrackingMap statusMessage={mapStatusMessage} />

          {/* Delivery Details */}
          <DeliveryDetails
            agencyName={order.agencyName}
            agencyRating={order.agencyRating}
            shippingMethod={order.shippingMethod}
            deliveryAddress={order.deliveryAddress}
            driver={order.driver}
            shipments={order.shipments}
          />

          {/* Activity Timeline */}
          <TrackingTimeline events={order.timeline} />
        </div>

        {/* ═══ Right Column ═══ */}
        <div className="lg:col-span-1 space-y-6">
          {/* Order Summary */}
          <TrackingOrderSummary
            orderId={orderId}
            orderNumber={order.orderNumber}
            items={order.items}
            stores={order.stores}
            subtotal={order.subtotal}
            shippingCost={order.shippingCost}
            shippingLabel={order.shippingLabel}
            discount={order.discount}
            total={order.total}
            paymentMethod={order.paymentMethod}
            paymentStatus={order.paymentStatus}
            status={order.status}
            codMixte={order.codMixte}
            codFlowType={order.codFlowType}
            codPrepaid={order.codPrepaid}
            shipmentId={order.shipmentId}
            hasCourier={!!order.driver}
            canCancel={order.canCancel}
            canRequestReturn={order.canRequestReturn}
            onOrderChanged={refresh}
          />

          {/* Estimated Delivery */}
          <EstimatedDeliveryCard
            estimatedDate={order.estimatedDate}
            timeRange={order.estimatedTimeRange}
            progress={order.deliveryProgress}
          />
        </div>
      </div>

      {/* Live support chat — opened by « Contacter le support » above */}
      <SupportChatWidget />
    </>
  );
}

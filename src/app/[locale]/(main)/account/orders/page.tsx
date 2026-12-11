import { getTranslations } from "next-intl/server";
import { createMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/locales";
import { Breadcrumb, Badge, Button } from "@/components/ui";
import {
  queryOrders,
  orderStatusBadge,
  ORDER_STATUS_FILTERS,
  parseOrdersPage,
  ordersPageHref,
} from "@/features/account";
import { Eye, Package, CreditCard, Truck, CheckCircle2, Banknote, ChevronLeft, ChevronRight } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import { Price } from "@/features/currency/Price";
import { SafeImage } from "@/components/ui/safe-image";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return createMetadata({
    title: t("meta.orders.title"),
    description: t("meta.orders.description"),
    path: "/account/orders",
    noIndex: true,
    locale,
  });
}

type CodStepKey =
  | "awaitingVendor"
  | "awaitingNegotiation"
  | "awaitingDeliveryPayment"
  | "awaitingPickup"
  | "awaitingInspection"
  | "awaitingProductPayment"
  | "awaitingCode"
  | "completed"
  | "courierPending";

// COD Mixte step labels for the orders list (keys under account.orders.codSteps)
const COD_STEP_KEYS: Record<string, CodStepKey> = {
  awaiting_vendor: "awaitingVendor",
  // Before the agency accepted the delivery; after, see COD_COURIER_PENDING_KEY.
  awaiting_negotiation: "awaitingNegotiation",
  awaiting_delivery_payment: "awaitingDeliveryPayment",
  awaiting_pickup: "awaitingPickup",
  awaiting_inspection: "awaitingInspection",
  awaiting_product_payment: "awaitingProductPayment",
  awaiting_code: "awaitingCode",
  completed: "completed",
};

/** awaiting_negotiation once the agency accepted: a courier is being assigned. */
const COD_COURIER_PENDING_KEY: CodStepKey = "courierPending";

export default async function OrdersPage({
  searchParams,
}: {
  searchParams?: Promise<{ status?: string; page?: string }>;
}) {
  const t = await getTranslations("account");
  const params = await searchParams;
  const statusFilter = params?.status || undefined;
  const page = parseOrdersPage(params?.page);
  const { orders, pagination } = await queryOrders({ status: statusFilter, page });

  return (
    <div className="space-y-4 lg:space-y-6">
      <div>
        <Breadcrumb items={[{ label: t("breadcrumb.account"), href: "/account" }, { label: t("orders.title") }]} />
        <h1 className="text-lg font-bold text-foreground lg:text-2xl mt-3">{t("orders.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("orders.count", { count: pagination.total })}</p>
      </div>

      {/* ── Status filter tabs ── */}
      <div className="flex gap-2 flex-wrap">
        {ORDER_STATUS_FILTERS.map((f) => {
          const isActive = statusFilter === f.value;
          const href = ordersPageHref(f.value);
          return (
            <Link key={f.labelKey} href={href}>
              <Button
                variant={isActive ? "primary" : "ghost"}
                size="xs"
              >
                {t(`orders.filters.${f.labelKey}`)}
              </Button>
            </Link>
          );
        })}
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-border/80 bg-white shadow-sm p-8 lg:p-12 text-center">
          <Package size={48} className="text-muted-foreground mx-auto mb-4" />
          <p className="text-base font-semibold text-foreground lg:text-lg">{t("orders.emptyTitle")}</p>
          {pagination.total > 0 ? (
            <Link href={ordersPageHref(statusFilter)}>
              <Button variant="primary" size="md" className="mt-4">{t("orders.backToFirstPage")}</Button>
            </Link>
          ) : statusFilter ? (
            <p className="text-sm text-muted-foreground mt-1">{t("orders.emptyFiltered")}</p>
          ) : (
            <>
              <p className="text-sm text-muted-foreground mt-1">{t("orders.emptyText")}</p>
              <Link href="/">
                <Button variant="primary" size="md" className="mt-4">{t("orders.startShopping")}</Button>
              </Link>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-3 lg:space-y-4">
          {orders.map((order) => {
            const config = orderStatusBadge(order.statusCode, order.status);
            const statusLabel = config.labelKey ? t(`orders.status.${config.labelKey}`) : config.label;
            const isCodMixte = order.is_cod && order.cod_flow_type === "mixte";
            // Legacy COD awaiting cash: shown only when both signals agree, so the
            // indicator disappears the moment the cash payment lands (paymentStatusCode
            // transitions out of "cod_pending") and never overlaps with the Mixte badge.
            const isCodLegacyAwaitingCash =
              order.cod_flow_type === "legacy" &&
              order.paymentStatusCode === "cod_pending";
            const codStepKey =
              order.cod_current_step === "awaiting_negotiation" && order.agencyAccepted === true
                ? COD_COURIER_PENDING_KEY
                : order.cod_current_step
                  ? COD_STEP_KEYS[order.cod_current_step]
                  : undefined;
            const codStep = codStepKey ? t(`orders.codSteps.${codStepKey}`) : null;
            // C1-res — the « Payer livraison » indicator must NOT fire before the
            // agency has accepted (parity with the 6C-4 track-order gate); a missing
            // agencyAccepted defaults to false upstream, so it never re-opens payment.
            const isActionRequired =
              (order.cod_current_step === "awaiting_delivery_payment" &&
                order.agencyAccepted === true) ||
              order.cod_current_step === "awaiting_product_payment";

            return (
              <div key={order.id} className="rounded-2xl border border-border/80 bg-white shadow-sm p-4 lg:p-6 transition-all duration-200 lg:hover:shadow-md">
                {/* Order header */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3 lg:gap-3 lg:mb-4">
                  <div>
                    <p className="text-sm font-bold text-foreground">{order.displayId}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{order.date}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant={config.variant} size="sm" pill>{statusLabel}</Badge>
                    {/* COD Mixte payment badge */}
                    {isCodMixte && (
                      <CodMixteBadge
                        deliveryFeePaid={order.delivery_fee_paid ?? false}
                        productFeePaid={order.product_fee_paid ?? false}
                      />
                    )}
                    {/* COD Legacy — cash on delivery indicator */}
                    {isCodLegacyAwaitingCash && (
                      <Badge variant="warning" size="sm" pill>
                        <Banknote size={12} className="mr-1 inline-block" />
                        {t("orders.cashOnDelivery")}
                      </Badge>
                    )}
                    <Link href={`/track-order?id=${order.id}`}>
                      <Button variant="ghost" size="xs"><Eye size={14} /> {t("orders.details")}</Button>
                    </Link>
                  </div>
                </div>

                {/* COD Mixte step indicator */}
                {isCodMixte && codStep && (
                  <div className={`flex items-center gap-2 rounded-lg px-3 py-2 mb-3 text-xs font-medium ${
                    isActionRequired
                      ? "bg-amber-50 text-amber-700 border border-amber-200"
                      : order.cod_current_step === "completed"
                        ? "bg-green-50 text-green-700 border border-green-200"
                        : "bg-blue-50 text-blue-700 border border-blue-200"
                  }`}>
                    {isActionRequired ? (
                      <CreditCard size={14} />
                    ) : order.cod_current_step === "completed" ? (
                      <CheckCircle2 size={14} />
                    ) : (
                      <Truck size={14} />
                    )}
                    <span>{t("orders.codMixteStep", { step: codStep })}</span>
                    {/* Mini progress dots */}
                    <div className="ml-auto flex gap-1">
                      <span className={`inline-block h-1.5 w-1.5 rounded-full ${order.delivery_fee_paid ? "bg-green-500" : "bg-gray-300"}`} title={t("orders.deliveryDot")} />
                      <span className={`inline-block h-1.5 w-1.5 rounded-full ${order.product_fee_paid ? "bg-green-500" : "bg-gray-300"}`} title={t("orders.productDot")} />
                    </div>
                  </div>
                )}

                {/* Items preview */}
                <div className="space-y-2.5">
                  {order.items.map((item, i) => (
                    <div key={i} className="flex items-center gap-2 lg:gap-3">
                      <div className="relative h-8 w-8 flex-shrink-0 overflow-hidden rounded-lg bg-muted lg:h-10 lg:w-10">
                        {item.image ? (
                          <SafeImage src={item.image} alt={item.name} fill className="object-contain p-1" sizes="40px" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                            <Package size={16} />
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-foreground flex-1 truncate lg:text-sm">{item.name}</p>
                      <span className="text-xs text-muted-foreground">×{item.quantity}</span>
                    </div>
                  ))}
                </div>

                {/* Total */}
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-border-light lg:mt-4">
                  <span className="text-sm text-muted-foreground">{t("orders.total")}</span>
                  <span className="text-base font-bold text-primary"><Price amountXof={order.totalAmount} mode="pay" /></span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <OrdersPager
        labels={{
          nav: t("orders.pagerLabel"),
          previous: t("orders.previous"),
          next: t("orders.next"),
          pageOf: t("orders.pageOf", { current: pagination.currentPage, last: pagination.lastPage }),
        }}
        status={statusFilter}
        currentPage={pagination.currentPage}
        lastPage={pagination.lastPage}
      />
    </div>
  );
}

// ─── Pages of the list ──────────────────────────────────────────

function OrdersPager({
  labels,
  status,
  currentPage,
  lastPage,
}: {
  labels: { nav: string; previous: string; next: string; pageOf: string };
  status: string | undefined;
  currentPage: number;
  lastPage: number;
}) {
  if (lastPage <= 1 || currentPage > lastPage) return null;

  const linkClass =
    "inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary-50 hover:text-primary";

  return (
    <nav aria-label={labels.nav} className="flex items-center justify-between gap-3">
      {currentPage > 1 ? (
        <Link href={ordersPageHref(status, currentPage - 1)} className={linkClass} rel="prev">
          <ChevronLeft size={16} /> {labels.previous}
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-muted-foreground" aria-current="page">
        {labels.pageOf}
      </span>
      {currentPage < lastPage ? (
        <Link href={ordersPageHref(status, currentPage + 1)} className={linkClass} rel="next">
          {labels.next} <ChevronRight size={16} />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

// ─── COD Mixte Payment Badge ────────────────────────────────────

function CodMixteBadge({
  deliveryFeePaid,
  productFeePaid,
}: {
  deliveryFeePaid: boolean;
  productFeePaid: boolean;
}) {
  const bothPaid = deliveryFeePaid && productFeePaid;
  const onePaid = deliveryFeePaid || productFeePaid;

  if (bothPaid) {
    return (
      <Badge variant="success" size="sm" pill>
        COD ✓
      </Badge>
    );
  }

  if (onePaid) {
    return (
      <Badge variant="warning" size="sm" pill>
        COD ½
      </Badge>
    );
  }

  return (
    <Badge variant="secondary" size="sm" pill>
      COD
    </Badge>
  );
}

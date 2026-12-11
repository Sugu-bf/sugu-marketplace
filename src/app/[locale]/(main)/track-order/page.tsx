import { createMetadata } from "@/lib/metadata";
import { Container, Breadcrumb } from "@/components/ui";
import { AssuranceBadge } from "@/components/ui/assurance-badge";
import { queryTrackedOrder } from "@/features/order";
import { TrackingLiveWrapper } from "@/features/order/components/TrackingLiveWrapper";
import { Lock, Truck, ShieldCheck, AlertTriangle, Search } from "@/components/icons";
import { isApiError, type ApiErrorCode } from "@/lib/api";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";

// ─── SEO Metadata ────────────────────────────────────────────

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "orders.meta" });
  return createMetadata({
    title: t("title"),
    description: t("description"),
    path: "/track-order",
    noIndex: true,
    locale,
  });
}

// ─── Error UI ────────────────────────────────────────────────

async function TrackingError({
  title,
  message,
  code,
}: {
  title: string;
  message: string;
  code?: ApiErrorCode | "MISSING_TOKEN";
}) {
  const t = await getTranslations("orders.trackPage");
  const showLoginLink = code === "UNAUTHORIZED" || code === "FORBIDDEN";

  return (
    <main className="pb-12">
      <Container className="pt-4 pb-2">
        <Breadcrumb items={[{ label: t("breadcrumb") }]} />
      </Container>
      <Container className="py-16">
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
            {code === "NOT_FOUND" || code === "MISSING_TOKEN" ? (
              <Search size={28} className="text-red-500" />
            ) : (
              <AlertTriangle size={28} className="text-red-500" />
            )}
          </div>
          <h1 className="text-2xl font-bold text-foreground">{title}</h1>
          <p className="mt-2 text-muted-foreground">{message}</p>
          <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            {showLoginLink ? (
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark transition-colors"
              >
                {t("signIn")}
              </Link>
            ) : (
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark transition-colors"
              >
                {t("backHome")}
              </Link>
            )}
            <Link
              href="/account"
              className="inline-flex items-center justify-center rounded-xl border border-border px-6 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors"
            >
              {t("myOrders")}
            </Link>
          </div>
        </div>
      </Container>
    </main>
  );
}

// ─── Page Component (Server) ─────────────────────────────────

interface TrackOrderPageProps {
  searchParams: Promise<{ order?: string; id?: string }>;
}

export default async function TrackOrderPage({
  searchParams,
}: TrackOrderPageProps) {
  const params = await searchParams;
  const orderId = params.order || params.id;
  const t = await getTranslations("orders.trackPage");

  // ─ Validate token presence ─────────────────────────────────
  if (!orderId || orderId.trim().length === 0) {
    return (
      <TrackingError
        code="MISSING_TOKEN"
        title={t("errors.missingTitle")}
        message={t("errors.missingMessage")}
      />
    );
  }

  // ─ Validate token format (ULIDs are 26 chars, alphanumeric) ─
  if (!/^[0-9a-z]{20,30}$/i.test(orderId)) {
    return (
      <TrackingError
        code="MISSING_TOKEN"
        title={t("errors.invalidTitle")}
        message={t("errors.invalidMessage")}
      />
    );
  }

  // ─ Fetch order data (SSR, no-store) ────────────────────────
  let order: Awaited<ReturnType<typeof queryTrackedOrder>>;
  try {
    order = await queryTrackedOrder(orderId, { t: await getTranslations("orders.mapper") });
  } catch (error) {
    // ─ Handle specific API errors ──────────────────────────────
    if (isApiError(error)) {
      if (error.code === "NOT_FOUND") {
        return (
          <TrackingError
            code="NOT_FOUND"
            title={t("errors.notFoundTitle")}
            message={t("errors.notFoundMessage")}
          />
        );
      }

      if (error.code === "UNAUTHORIZED" || error.code === "FORBIDDEN") {
        return (
          <TrackingError
            code={error.code}
            title={t("errors.deniedTitle")}
            message={t("errors.deniedMessage")}
          />
        );
      }

      if (error.code === "RATE_LIMITED") {
        return (
          <TrackingError
            code="RATE_LIMITED"
            title={t("errors.rateLimitedTitle")}
            message={t("errors.rateLimitedMessage")}
          />
        );
      }
    }

    // ─ Generic error fallback ──────────────────────────────────
    return (
      <TrackingError
        title={t("errors.loadTitle")}
        message={t("errors.loadMessage")}
      />
    );
  }

  return (
    <main className="pb-12">
      {/* Breadcrumb */}
      <Container className="pt-4 pb-2">
        <Breadcrumb items={[{ label: t("breadcrumb") }]} />
      </Container>

      {/* Live tracking content */}
      <Container className="pb-6">
        <TrackingLiveWrapper orderId={orderId} initialData={order} />
      </Container>

      {/* Trust Badges */}
      <Container className="pt-10 mt-8 border-t border-border-light">
        <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10">
          <AssuranceBadge
            icon={<Lock size={16} />}
            label={t("trustSecurePayment")}
            className="border-none bg-transparent"
          />
          <AssuranceBadge
            icon={<Truck size={16} />}
            label={t("trustRealtime")}
            className="border-none bg-transparent"
          />
          <AssuranceBadge
            icon={<ShieldCheck size={16} />}
            label={t("trustFreshness")}
            className="border-none bg-transparent"
          />
        </div>
      </Container>
    </main>
  );
}

import { cookies } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { createMetadata } from "@/lib/metadata";
import { Container, Breadcrumb, Stepper } from "@/components/ui";
import type { StepperStep } from "@/components/ui";
import { getAuthState } from "@/lib/api/auth";
import { ServiceUnavailable } from "@/components/ServiceUnavailable";
import { queryCheckoutSession, createCheckoutSession } from "@/features/checkout";
import { CheckoutOrchestrator } from "@/features/checkout/components/CheckoutOrchestrator";
import { CheckoutError } from "@/features/checkout/components/CheckoutError";

// Checkout is user-specific (auth + session) — never prerender
export const dynamic = "force-dynamic";

// ─── SEO Metadata ────────────────────────────────────────────

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return createMetadata({
    title: t("meta.title"),
    description: t("meta.description"),
    path: "/checkout",
    noIndex: true,
    locale,
  });
}

// ─── Stepper config ──────────────────────────────────────────

const CHECKOUT_STEPS = [
  { id: "cart", labelKey: "steps.cart" },
  { id: "address", labelKey: "steps.address" },
  { id: "shipping", labelKey: "steps.shipping" },
  { id: "payment", labelKey: "steps.payment" },
] as const;

// ─── Derive step progress from session state ─────────────────

function getStepProgress(session: { totals: { shipping_amount: number } } | null) {
  if (!session) return { currentStepId: "cart" as const, completedStepIds: [] as string[] };

  const completedSteps: string[] = ["cart", "address"];
  let currentStep = "shipping";

  if (session.totals.shipping_amount > 0) {
    completedSteps.push("shipping");
    currentStep = "payment";
  }

  return { currentStepId: currentStep, completedStepIds: completedSteps };
}

// ─── Page Component (Server) ─────────────────────────────────

interface CheckoutPageProps {
  searchParams: Promise<{ session?: string; payment_method?: string; renewed?: string }>;
}

/** The cart token this browser mirrors in a first-party cookie (guest carts). */
const CART_TOKEN_COOKIE = "sugu_cart_token";

/** Opens a session on the current cart; null when there is nothing to buy. */
async function openSession(cartToken: string | null): Promise<string | null> {
  try {
    const created = await createCheckoutSession({}, cartToken);
    return created?.sessionId ?? null;
  } catch {
    return null;
  }
}

export default async function CheckoutPage({ searchParams }: CheckoutPageProps) {
  // ── AUTH GATE: Guests cannot checkout ──
  // They must create an account or login first.
  const auth = await getAuthState();
  const locale = await getLocale();
  const t = await getTranslations("checkout");

  if (auth.status === "unauthenticated") {
    // Redirect to login with return URL
    redirect({ href: "/login?redirect=/checkout", locale });
  }
  if (auth.status === "unavailable") {
    return <ServiceUnavailable retryHref="/checkout" />;
  }

  const params = await searchParams;
  const cartToken = (await cookies()).get(CART_TOKEN_COOKIE)?.value ?? null;
  const paymentQuery = params.payment_method === "ligdicash" ? "&payment_method=ligdicash" : "";

  // No session in the URL (redirected from login or direct nav): open one on
  // the cart and come back with its id, so a reload stays on that session.
  if (!params.session) {
    const opened = await openSession(cartToken);
    if (opened) {
      redirect({ href: `/checkout?session=${opened}${paymentQuery}`, locale });
    }

    return (
      <main className="pb-12">
        <Container className="pt-8">
          <CheckoutError
            title={t("page.missingSession.title")}
            message={t("page.missingSession.message")}
            linkHref="/cart"
            linkLabel={t("error.backToCart")}
          />
        </Container>
      </main>
    );
  }

  const sessionId = params.session;
  const result = await queryCheckoutSession(sessionId, cartToken);

  // A session already placed leads to its order, never to a second checkout.
  if (result.session?.order) {
    redirect({ href: `/track-order?order=${result.session.order.id}`, locale });
  }

  // A member's part of a group buy has no cart: when its session has expired,
  // the group page opens a fresh one at the group price. Opening a session on
  // the cart instead would quietly switch to other goods.
  const groupBuyCode = result.session?.group_buy_code ?? null;
  if (groupBuyCode && result.session?.is_active === false) {
    redirect({ href: `/groupe/${encodeURIComponent(groupBuyCode)}?expired=1`, locale });
  }

  // Expired, or opened before signing in: a new session is opened on the cart
  // and the page moves to it — once, never in a loop.
  if ((result.error || !result.session || result.session.is_active === false) && !params.renewed) {
    const opened = await openSession(cartToken);
    if (opened && opened !== sessionId) {
      redirect({ href: `/checkout?session=${opened}${paymentQuery}&renewed=1`, locale });
    }
  }

  // Error fetching session
  if (result.error || !result.session || result.session.is_active === false) {
    return (
      <main className="pb-12">
        <Container className="pt-8">
          <CheckoutError
            title={t("page.invalidSession.title")}
            message={t("page.invalidSession.message")}
            linkHref="/cart"
            linkLabel={t("error.backToCart")}
          />
        </Container>
      </main>
    );
  }

  const { currentStepId, completedStepIds } = getStepProgress(result.session);

  const breadcrumbItems = [
    groupBuyCode
      ? { label: t("page.breadcrumbGroupBuy"), href: `/groupe/${encodeURIComponent(groupBuyCode)}` }
      : { label: t("steps.cart"), href: "/cart" },
    { label: t("page.title") },
  ];

  const steps: StepperStep[] = CHECKOUT_STEPS.map((step) => ({ id: step.id, label: t(step.labelKey) }));

  return (
    <main className="pb-12">
      {/* Breadcrumb */}
      <Container className="pt-4 pb-2">
        <Breadcrumb items={breadcrumbItems} />
      </Container>

      {/* Page Header */}
      <Container className="pb-4">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
          {t("page.title")}
        </h1>
      </Container>

      {/* Checkout Stepper */}
      <Container className="pb-8">
        <Stepper
          steps={steps}
          currentStepId={currentStepId}
          completedStepIds={completedStepIds}
        />
      </Container>

      {/* Checkout Content */}
      <Container>
        <CheckoutOrchestrator
          session={result.session}
          partners={result.partners}
          zones={result.zones}
          sessionId={sessionId}
          initialPaymentMethod={params.payment_method === "ligdicash" ? "ligdicash" : "cod"}
        />
      </Container>
    </main>
  );
}

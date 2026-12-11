import { getTranslations } from "next-intl/server";
import { createMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/locales";
import { Breadcrumb, Button } from "@/components/ui";
import { CreditCard, ShoppingBag } from "@/components/icons";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return createMetadata({
    title: t("meta.payments.title"),
    description: t("meta.payments.description"),
    path: "/account/payments",
    noIndex: true,
    locale,
  });
}

/**
 * Payments page — placeholder.
 *
 * The backend doesn't support saved payment methods.
 * Payments are handled via the online redirect flow (mobile money) or COD.
 * This page informs users about the payment flow.
 */
export default async function PaymentsPage() {
  const t = await getTranslations("account");

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumb items={[{ label: t("breadcrumb.account"), href: "/account" }, { label: t("payments.title") }]} />
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl mt-3">{t("payments.title")}</h1>
      </div>

      <div className="rounded-2xl border border-border/80 bg-white shadow-sm p-8 lg:p-12 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary mx-auto mb-4">
          <CreditCard size={32} />
        </div>
        <p className="text-base font-semibold text-foreground lg:text-lg">{t("payments.headline")}</p>
        <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">{t("payments.text")}</p>
        <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">{t("payments.history")}</p>
        <Link href="/account/orders">
          <Button variant="primary" size="md" className="mt-6">
            <ShoppingBag size={16} /> {t("payments.cta")}
          </Button>
        </Link>
      </div>
    </div>
  );
}

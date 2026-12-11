import { getTranslations } from "next-intl/server";
import { createMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/locales";
import { Breadcrumb, Button } from "@/components/ui";
import { Tag, ShoppingCart } from "@/components/icons";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return createMetadata({
    title: t("meta.coupons.title"),
    description: t("meta.coupons.description"),
    path: "/account/coupons",
    noIndex: true,
    locale,
  });
}

/**
 * Coupons page — placeholder.
 *
 * There is no dedicated buyer-facing coupon list endpoint in the backend.
 * Coupons are applied during checkout (via the cart coupon flow).
 * This page informs users where to use their coupons.
 */
export default async function CouponsPage() {
  const t = await getTranslations("account");

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumb items={[{ label: t("breadcrumb.account"), href: "/account" }, { label: t("coupons.title") }]} />
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl mt-3">{t("coupons.title")}</h1>
      </div>

      <div className="rounded-2xl border border-border/80 bg-white shadow-sm p-8 lg:p-12 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary mx-auto mb-4">
          <Tag size={32} />
        </div>
        <p className="text-base font-semibold text-foreground lg:text-lg">{t("coupons.headline")}</p>
        <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">{t("coupons.text")}</p>
        <Link href="/cart">
          <Button variant="primary" size="md" className="mt-6">
            <ShoppingCart size={16} /> {t("coupons.cta")}
          </Button>
        </Link>
      </div>
    </div>
  );
}

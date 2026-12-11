import { getTranslations } from "next-intl/server";
import { createMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/locales";
import { Breadcrumb, Badge } from "@/components/ui";
import { Gift } from "@/components/icons";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return createMetadata({
    title: t("meta.referral.title"),
    description: t("meta.referral.description"),
    path: "/account/referral",
    noIndex: true,
    locale,
  });
}

/**
 * The referral programme is not open yet: no reward is paid, no referral is
 * recorded and the share link has no page. The page says so, and shows no
 * code, figure or reward until it is.
 */
export default async function ReferralPage() {
  const t = await getTranslations("account");

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumb items={[{ label: t("breadcrumb.account"), href: "/account" }, { label: t("referral.title") }]} />
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl mt-3">{t("referral.title")}</h1>
      </div>

      <div className="rounded-2xl border border-border/80 bg-white shadow-sm p-8 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary mx-auto mb-3">
          <Gift size={24} />
        </div>
        <Badge variant="secondary" size="sm" pill>{t("referral.badge")}</Badge>
        <p className="text-base font-semibold text-foreground mt-3">{t("referral.headline")}</p>
        <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">{t("referral.text")}</p>
      </div>
    </div>
  );
}

import { getTranslations } from "next-intl/server";
import { createMetadata } from "@/lib/metadata";
import { CONTACT } from "@/lib/constants";
import type { Locale } from "@/i18n/locales";
import { Breadcrumb } from "@/components/ui";
import { AssuranceBadge } from "@/components/ui/assurance-badge";
import { queryAccountPageData } from "@/features/account";
import { PersonalInfoCard } from "@/features/account/components/PersonalInfoCard";
import { SecurityCard } from "@/features/account/components/SecurityCard";
import { PreferencesCard } from "@/features/account/components/PreferencesCard";
import { Lock, ShieldCheck, Mail } from "@/components/icons";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return createMetadata({
    title: t("meta.account.title"),
    description: t("meta.account.description"),
    path: "/account",
    noIndex: true,
    locale,
  });
}

export default async function AccountPage() {
  const t = await getTranslations("account");
  const data = await queryAccountPageData();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Breadcrumb items={[{ label: t("breadcrumb.account") }]} />
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl mt-3">
          {t("overview.title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("overview.subtitle")}
        </p>
      </div>

      <PersonalInfoCard profile={data.profile} />
      <SecurityCard security={data.security} />
      <PreferencesCard initialPreferences={data.preferences} />

      {/* Trust badges */}
      <div className="pt-6 mt-2 border-t border-border-light">
        <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10">
          <AssuranceBadge icon={<Lock size={16} />} label={t("overview.trust.secureData")} className="border-none bg-transparent" />
          <AssuranceBadge icon={<ShieldCheck size={16} />} label={t("overview.trust.protectedAccount")} className="border-none bg-transparent" />
          <AssuranceBadge icon={<Mail size={16} />} label={t("overview.trust.help", { email: CONTACT.email })} className="border-none bg-transparent" />
        </div>
      </div>
    </div>
  );
}

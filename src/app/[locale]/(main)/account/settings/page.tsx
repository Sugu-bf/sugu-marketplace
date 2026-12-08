import { getTranslations } from "next-intl/server";
import { createMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/locales";
import { Breadcrumb } from "@/components/ui";
import { queryAccountPageData } from "@/features/account";
import { SecurityCard } from "@/features/account/components/SecurityCard";
import { PreferencesCard } from "@/features/account/components/PreferencesCard";
import { DataPrivacyCard } from "@/features/account/components/DataPrivacyCard";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return createMetadata({
    title: t("meta.settings.title"),
    description: t("meta.settings.description"),
    path: "/account/settings",
    noIndex: true,
    locale,
  });
}

export default async function SettingsPage() {
  const t = await getTranslations("account");
  const data = await queryAccountPageData();

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumb items={[{ label: t("breadcrumb.account"), href: "/account" }, { label: t("settings.breadcrumb") }]} />
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl mt-3">{t("settings.title")}</h1>
        <p className="text-sm text-muted-foreground mt-1">{t("settings.subtitle")}</p>
      </div>

      <SecurityCard security={data.security} />
      <PreferencesCard initialPreferences={data.preferences} />
      <DataPrivacyCard hasPassword={data.security.hasPassword} />
    </div>
  );
}

import { getTranslations } from "next-intl/server";
import { createMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/locales";
import { Breadcrumb } from "@/components/ui";
import { queryAddresses } from "@/features/account";
import { AddressListClient } from "@/features/account/components/AddressListClient";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return createMetadata({
    title: t("meta.addresses.title"),
    description: t("meta.addresses.description"),
    path: "/account/addresses",
    noIndex: true,
    locale,
  });
}

export default async function AddressesPage() {
  const t = await getTranslations("account");
  const addresses = await queryAddresses();

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: t("breadcrumb.account"), href: "/account" }, { label: t("addresses.breadcrumb") }]} />
      <AddressListClient initialAddresses={addresses} />
    </div>
  );
}

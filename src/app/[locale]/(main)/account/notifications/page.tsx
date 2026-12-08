import { getTranslations } from "next-intl/server";
import { createMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/locales";
import { Breadcrumb } from "@/components/ui";
import { queryNotifications } from "@/features/account";
import { NotificationsClient } from "@/features/account/components/NotificationsClient";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return createMetadata({
    title: t("meta.notifications.title"),
    description: t("meta.notifications.description"),
    path: "/account/notifications",
    noIndex: true,
    locale,
  });
}

export default async function NotificationsPage() {
  const t = await getTranslations("account");
  const notifData = await queryNotifications();

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: t("breadcrumb.account"), href: "/account" }, { label: t("notifications.breadcrumb") }]} />
      <NotificationsClient initialData={notifData} />
    </div>
  );
}

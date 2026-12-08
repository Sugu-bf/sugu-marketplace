import { getTranslations } from "next-intl/server";
import { Breadcrumb } from "@/components/ui";
import { createMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/locales";
import {
  fetchMyGroupBuyStanding,
  fetchMyGroupBuyStats,
  fetchMyGroupBuys,
} from "@/features/group-buy/api/group-buy.api";
import { MyGroupBuysClient } from "@/features/group-buy/components/MyGroupBuysClient";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return createMetadata({
    title: t("meta.groupBuys.title"),
    description: t("meta.groupBuys.description"),
    path: "/account/achats-groupes",
    noIndex: true,
    locale,
  });
}

/** The account layout already checked the session. */
export default async function MyGroupBuysPage() {
  const t = await getTranslations("account");
  const [stats, active, standing] = await Promise.all([
    fetchMyGroupBuyStats().catch(() => null),
    fetchMyGroupBuys("active").catch(() => null),
    fetchMyGroupBuyStanding().catch(() => null),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumb items={[{ label: t("breadcrumb.account"), href: "/account" }, { label: t("groupBuys.title") }]} />
        <h1 className="mt-3 text-2xl font-bold text-foreground sm:text-3xl">{t("groupBuys.title")}</h1>
        <p className="mt-1 text-sm text-foreground/70">{t("groupBuys.subtitle")}</p>
      </div>
      <MyGroupBuysClient stats={stats} initialActive={active} standing={standing} />
    </div>
  );
}

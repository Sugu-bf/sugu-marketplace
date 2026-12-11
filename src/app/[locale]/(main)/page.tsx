import { getTranslations } from "next-intl/server";
import { createMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/locales";
import HomePage from "./_home-page";

/**
 * The marketplace home. While COMING_SOON_ENABLED is on, the proxy serves
 * /coming-soon in place of "/" (see @/lib/coming-soon), so this page never
 * has to know about the pre-launch mode.
 */
export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  return createMetadata({
    title: { absolute: t("meta.title") },
    description: t("meta.description"),
    path: "/",
    locale,
  });
}

/**
 * ISR floor — the page is revalidated at most every 60 seconds.
 */
export const revalidate = 60;

export default function RootPage() {
  return <HomePage />;
}

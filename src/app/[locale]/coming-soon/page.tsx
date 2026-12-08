import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/locales";
import { createMetadata } from "@/lib/metadata";
import { ComingSoon } from "@/components/ComingSoon";

/**
 * The pre-launch landing page. Never linked: while COMING_SOON_ENABLED is on,
 * the proxy serves it in place of "/" (a rewrite, the address bar keeps "/"),
 * and it sends "/coming-soon" itself back to "/" (see src/proxy.ts).
 *
 * It sits outside the (main) group so it carries none of the marketplace
 * chrome: ComingSoon has its own nav and footer.
 */
export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "comingSoon" });
  return createMetadata({
    title: t("meta.title"),
    description: t("meta.description"),
    path: "/",
    locale,
  });
}

export default function ComingSoonPage() {
  return <ComingSoon />;
}

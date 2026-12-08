import { getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";
import { createMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/locales";
import { Container } from "@/components/ui";
import { Skeleton } from "@/components/ui/skeleton";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "content.banners" });
  return createMetadata({
    title: t("title"),
    description: t("metaDescription"),
    path: "/banners",
    locale,
    // Promo shell with no standalone content — kept out of the index, and aligned
    // with the X-Robots-Tag set for /banners in next.config.ts.
    noIndex: true,
  });
}

export default function BannersPage() {
  const t = useTranslations("content.banners");
  return (
    <Container as="section" className="py-8">
      <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
        {t("title")}
      </h1>
      <p className="mt-2 text-muted-foreground">
        {t("text")}
      </p>

      <div className="mt-8 space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[180px] sm:h-[220px] rounded-2xl" />
        ))}
      </div>
    </Container>
  );
}

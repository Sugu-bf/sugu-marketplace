import { Container, Breadcrumb } from "@/components/ui";
import { queryAllStores, queryTopRatedStores } from "@/features/store";
import { parseSupplierSearchParams } from "@/features/supplier/utils/queryState";
import { getTranslations } from "next-intl/server";
import { createMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/locales";
import StoresHeroBanner from "@/features/store/components/StoresHeroBanner";
import BecomeSellerCTA from "@/features/store/components/BecomeSellerCTA";
import StoresPageClient from "./StoresPageClient";

// ─── Metadata ────────────────────────────────────────────────

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "catalog.stores.meta" });
  return createMetadata({ title: t("title"), description: t("description"), path: "/stores", locale });
}

// ─── Page Component (Server) ─────────────────────────────────

export default async function StoresPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const state = parseSupplierSearchParams(await searchParams);
  const t = await getTranslations("catalog.stores");

  const [topRated, { stores, nextCursor }] = await Promise.all([
    queryTopRatedStores(),
    queryAllStores(state),
  ]);

  return (
    <>
      {/* Breadcrumb */}
      <Container className="py-3">
        <Breadcrumb items={[{ label: t("breadcrumb") }]} />
      </Container>

      {/* Hero banner */}
      <StoresHeroBanner />

      {/* Main content */}
      <Container as="section" className="py-6 sm:py-8">
        <StoresPageClient
          topRatedStores={state.cursor || state.q ? [] : topRated}
          stores={stores}
          nextCursor={nextCursor}
          state={state}
        />
      </Container>

      {/* CTA "Devenez vendeur" */}
      <Container className="pb-10">
        <BecomeSellerCTA />
      </Container>
    </>
  );
}

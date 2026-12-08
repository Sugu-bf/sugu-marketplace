import { getTranslations } from "next-intl/server";
import { createMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/locales";
import { Container, Breadcrumb } from "@/components/ui";
import { queryCart } from "@/features/cart/queries/cart-queries";
import { queryFeaturedProducts } from "@/features/product";
import { CartOrchestrator } from "@/features/cart/components/CartOrchestrator";
import { CartSuggestions } from "@/features/cart/components/CartSuggestions";

// ─── SEO Metadata ────────────────────────────────────────────

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "cart" });
  return createMetadata({
    title: t("meta.title"),
    description: t("meta.description"),
    path: "/cart",
    noIndex: true,
    locale,
  });
}

// ─── Page Component (Server) ─────────────────────────────────

export default async function CartPage() {
  const t = await getTranslations("cart");
  const [cart, suggestedProducts] = await Promise.all([
    queryCart(),
    queryFeaturedProducts(5),
  ]);

  const breadcrumbItems = [{ label: t("title") }];

  return (
    <main className="pb-12">
      {/* Breadcrumb */}
      <Container className="pt-4 pb-2">
        <Breadcrumb items={breadcrumbItems} />
      </Container>

      {/* Page Header */}
      <Container className="pb-6">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
          {t("title")}
        </h1>
      </Container>

      {/* Cart Content */}
      <Container>
        <CartOrchestrator initialCart={cart} />
      </Container>

      {/* Suggested Products */}
      <Container className="py-10 mt-8 border-t border-border-light">
        <CartSuggestions products={suggestedProducts} />
      </Container>
    </main>
  );
}

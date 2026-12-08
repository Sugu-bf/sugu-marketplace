/**
 * /account/wishlist — Server Component shell (Lot 5).
 *
 * This file intentionally contains ZERO logic: it is a pure SSR shell that:
 *  1. Declares metadata (noindex — private authenticated route), per language.
 *  2. Renders the page heading aligned with the account page pattern.
 *  3. Delegates all data fetching and interactivity to WishlistPageClient.
 *
 * WishlistPageClient is imported DIRECTLY (not via the wishlist barrel) to
 * avoid pulling client-only hooks into the RSC module graph.
 * cf. memory wishlist-barrel-rsc-boundary.
 *
 * Auth: inherited from the parent layout (src/app/(main)/account/layout.tsx)
 * which calls getAuthUser() + redirect('/login?redirect=/account') for guests.
 */
import { getTranslations } from "next-intl/server";
import { createMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/locales";
import { Breadcrumb } from "@/components/ui";
import { WishlistPageClient } from "@/features/wishlist/components/WishlistPageClient";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return createMetadata({
    title: t("meta.wishlist.title"),
    description: t("meta.wishlist.description"),
    path: "/account/wishlist",
    noIndex: true,
    locale,
  });
}

export default async function WishlistPage() {
  const t = await getTranslations("account");

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* ── Header ── */}
      <div>
        <Breadcrumb
          items={[
            { label: t("breadcrumb.account"), href: "/account" },
            { label: t("wishlist.title") },
          ]}
        />
        <h1 className="text-lg font-bold text-foreground lg:text-2xl mt-3">
          {t("wishlist.title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("wishlist.subtitle")}
        </p>
      </div>

      {/* ── Content (hydrated client component) ── */}
      <WishlistPageClient />
    </div>
  );
}

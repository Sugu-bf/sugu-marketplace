import { getTranslations } from "next-intl/server";
import { createMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/locales";
import { Container, Breadcrumb } from "@/components/ui";
import {
  fetchSearchResults,
  getStaticPriceRanges,
  parseSearchParams,
} from "@/features/search";
import type { SearchResultData } from "@/features/search";
import SearchPageClient from "./SearchPageClient";

/**
 * /search page — SSR Server Component.
 *
 * 1. Reads all filters/sort/page from URL query params (deep-linkable, SEO-stable).
 * 2. Fetches results server-side for initial render (indexable page 1).
 * 3. Passes everything to SearchPageClient for interactivity.
 *
 * Typesense: transparent. The backend decides engine based on SCOUT_DRIVER.
 */

interface SearchPageProps {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({
  params: routeParams,
  searchParams,
}: SearchPageProps) {
  const { locale } = await routeParams;
  const t = await getTranslations({ locale, namespace: "catalog.search.meta" });
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";

  return createMetadata({
    title: q ? t("titleFor", { query: q }) : t("title"),
    description: q ? t("descriptionFor", { query: q }) : t("description"),
    path: "/search",
    locale,
    // Internal search result URLs create effectively unlimited query/filter
    // combinations. Product and category pages are the canonical index targets.
    noIndex: true,
  });
}

export default async function SearchPage({ params, searchParams }: SearchPageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "catalog.search" });
  const rawParams = await searchParams;
  const state = parseSearchParams(rawParams);

  // SSR fetch — parallel where possible
  let searchData: SearchResultData;
  try {
    searchData = await fetchSearchResults(state);
  } catch (error) {
    console.error("[Search] SSR fetch failed:", (error as Error).message);
    // Graceful degradation — show empty state
    searchData = {
      products: [],
      pagination: { currentPage: 1, lastPage: 1, perPage: 24, total: 0 },
      filtersApplied: {},
      categoryFacets: [],
    };
  }

  const priceRanges = getStaticPriceRanges(locale);
  const query = state.q;

  return (
    <Container as="section" className="py-6">
      {/* Breadcrumb */}
      <Breadcrumb
        items={[
          { label: t("breadcrumb"), href: "/search" },
          ...(query ? [{ label: query }] : []),
        ]}
        className="mb-4"
      />

      {/* Page Heading */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
          {query
            ? t.rich("headingFor", { query: () => <span className="text-primary">&ldquo;{query}&rdquo;</span> })
            : t("heading")}
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {t("foundCount", { count: searchData.pagination.total })}
        </p>
      </div>

      {/* Client-side interactive search UI */}
      <SearchPageClient
        initialState={state}
        initialProducts={searchData.products}
        initialPagination={searchData.pagination}
        initialCategoryFacets={searchData.categoryFacets}
        priceRanges={priceRanges}
      />
    </Container>
  );
}

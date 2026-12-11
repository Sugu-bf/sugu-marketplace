import { ArrowRight, Store } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import { fetchSupplierMatches } from "@/features/supplier/api/supplier.api";
import { buildSupplierListingUrl } from "@/features/supplier/utils/queryState";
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
  const [{ locale }, rawParams] = await Promise.all([params, searchParams]);
  const state = parseSearchParams(rawParams);
  const query = state.q;
  // Filters and pagination apply only to products. Never hide a user's active filters.
  const includeSuppliers = query.length >= 2 && state.page === 1 &&
    !state.categories.length && state.price_min === null && state.price_max === null &&
    state.rating_min === null && !state.in_stock;
  const [t, tNav, matches, searchData] = await Promise.all([
    getTranslations({ locale, namespace: "catalog.search" }),
    getTranslations({ locale, namespace: "nav.search" }),
    includeSuppliers ? fetchSupplierMatches(query).catch(() => []) : [],
    searchProducts(state),
  ]);
  const onlySuppliers = matches.length > 0 && searchData.pagination.total === 0;
  const priceRanges = getStaticPriceRanges(locale);

  return (
    <Container as="section" className="py-6">
      <Breadcrumb
        items={[
          { label: t("breadcrumb"), href: "/search" },
          ...(query ? [{ label: query }] : []),
        ]}
        className="mb-4"
      />

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
          {query
            ? t.rich("headingFor", { query: () => <span className="text-primary">&ldquo;{query}&rdquo;</span> })
            : t("heading")}
        </h1>
        {!onlySuppliers && (
          <p className="mt-1.5 text-sm text-muted-foreground">
            {t("foundCount", { count: searchData.pagination.total })}
          </p>
        )}
      </div>

      {matches.length > 0 && (
        <section aria-label={tNav("suppliers")} className="mb-6 rounded-2xl border border-border bg-white p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <h2 className="font-bold">{tNav("suppliers")}</h2>
            <Link href={buildSupplierListingUrl({ q: query })} className="text-sm font-semibold text-primary-700 hover:underline">
              {tNav("allSuppliers")}
            </Link>
          </div>
          <div className="grid gap-2 md:grid-cols-3">
            {matches.map(supplier => (
              <Link key={supplier.id} href={`/store/${encodeURIComponent(supplier.slug)}`}
                className="flex min-w-0 items-center gap-3 rounded-xl bg-gray-50 p-3 text-sm font-semibold transition-colors hover:bg-primary-50">
                <Store size={19} className="shrink-0 text-primary-dark" />
                <span className="flex-1 truncate">{supplier.name}</span>
                <ArrowRight size={16} className="shrink-0" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {!onlySuppliers && (
        <SearchPageClient
          initialState={state}
          initialProducts={searchData.products}
          initialPagination={searchData.pagination}
          initialCategoryFacets={searchData.categoryFacets}
          priceRanges={priceRanges}
        />
      )}
    </Container>
  );
}

async function searchProducts(state: ReturnType<typeof parseSearchParams>): Promise<SearchResultData> {
  try {
    return await fetchSearchResults(state);
  } catch (error) {
    console.error("[Search] SSR fetch failed:", (error as Error).message);
    // Graceful degradation — show empty state
    return {
      products: [],
      pagination: { currentPage: 1, lastPage: 1, perPage: 24, total: 0 },
      filtersApplied: {},
      categoryFacets: [],
    };
  }
}

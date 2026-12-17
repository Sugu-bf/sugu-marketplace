/**
 * JSON-LD Structured Data helpers — SEO module.
 *
 * Generates JSON-LD structured data for Google rich results.
 * Used via <script type="application/ld+json"> in pages.
 */

import type { ApiProductDetail, ApiReview, Product } from "@/features/product";
import type { Locale } from "@/i18n/locales";
import { localizedPath } from "@/lib/metadata";
import { stripHtml } from "@/lib/html-utils";
import { CURRENCY, SITE_NAME, SITE_URL, CONTACT, PUBLISHER } from "@/lib/constants";

// ─── Organization (site-wide) ────────────────────────────────

function servicePeriod(minValue: number, maxValue: number) {
  return {
    "@type": "ServicePeriod",
    duration: { "@type": "QuantitativeValue", minValue, maxValue, unitCode: "DAY" },
  };
}

export function organizationJsonLd(locale: Locale = "fr") {
  const policy = SITE_URL + localizedPath("/politique-livraison-retours", locale);
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/favicon.png`,
    },
    parentOrganization: publisherJsonLd(),
    // The policy covers exceptions such as fresh food. A single return window
    // on every offer would contradict it. Freight is quoted at checkout.
    hasMerchantReturnPolicy: {
      "@type": "MerchantReturnPolicy",
      merchantReturnLink: policy,
    },
    hasShippingService: {
      "@type": "ShippingService",
      url: policy,
      name: locale === "en" ? "Feredia delivery" : "Livraison Feredia",
      fulfillmentType: "https://schema.org/FulfillmentTypeDelivery",
      handlingTime: servicePeriod(0, 2),
      shippingConditions: {
        "@type": "ShippingConditions",
        shippingDestination: ["BF", "ML", "NE", "CI", "SN", "TG", "BJ", "GW"].map(
          (addressCountry) => ({ "@type": "DefinedRegion", addressCountry }),
        ),
        // From seller confirmation to delivery, including rural destinations.
        transitTime: servicePeriod(1, 10),
      },
    },
    contactPoint: {
      "@type": "ContactPoint",
      email: CONTACT.email,
      contactType: "customer service",
      areaServed: "BF",
      availableLanguage: "French",
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: CONTACT.address,
      addressCountry: "BF",
    },
  };
}

// ─── WebSite (site name and publisher identity) ──────────────

export function publisherJsonLd() {
  return {
    "@type": "Organization",
    "@id": `${PUBLISHER.url}#organization`,
    name: PUBLISHER.name,
    url: PUBLISHER.url,
  };
}

export function webSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    alternateName: "feredia.com",
    url: SITE_URL,
    inLanguage: "fr-BF",
    publisher: publisherJsonLd(),
  };
}

// ─── Product ─────────────────────────────────────────────────

/** Tolerate missing editorial fields and old API responses with an empty SEO string. */
export function productDescription(
  product: Pick<Product, "name" | "description"> & { _api?: Pick<ApiProductDetail, "seo" | "short_description"> },
  maxLength: number,
) {
  for (const value of [product._api?.seo?.description, product._api?.short_description, product.description, product.name]) {
    const text = stripHtml(value ?? "", maxLength);
    if (text) return text;
  }
  return undefined;
}

/** ProductDetailService formats XOF as "F" for display. Metadata needs the ISO code. */
export function productCurrency(currency?: string) {
  const code = currency?.trim().toUpperCase();
  return code && /^[A-Z]{3}$/.test(code) ? code : CURRENCY.code;
}

export interface ProductJsonLdInput {
  name: string;
  description?: string;
  slug: string;
  image: string | string[];
  price: number;
  currency?: string;
  availability?: "InStock" | "OutOfStock" | "PreOrder";
  brand?: string;
  sku?: string;
  rating?: { average: number; count: number };
  reviews?: ApiReview[];
  locale?: Locale;
  seller?: { name: string; url: string };
  priceValidUntil?: string;
}

function validRating(value: number) {
  return value >= 1 && value <= 5;
}

export function productJsonLd(product: ProductJsonLdInput) {
  const url = SITE_URL + localizedPath(`/product/${product.slug}`, product.locale ?? "fr");
  const rating = product.rating;
  const reviews = product.reviews?.flatMap((review) => {
    const author = review.author.trim();
    const body = review.body?.trim();
    if (!author || !body || !validRating(review.rating)) return [];
    return [{
      "@type": "Review",
      author: { "@type": "Person", name: author },
      reviewBody: body,
      datePublished: review.created_at?.slice(0, 10),
      reviewRating: { "@type": "Rating", ratingValue: review.rating, bestRating: 5, worstRating: 1 },
    }];
  });

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.image,
    url,
    sku: product.sku,
    brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
    offers: {
      "@type": "Offer",
      url,
      price: product.price,
      priceCurrency: productCurrency(product.currency),
      availability: `https://schema.org/${product.availability ?? "InStock"}`,
      itemCondition: "https://schema.org/NewCondition",
      priceValidUntil: product.priceValidUntil,
      seller: { "@type": "Organization", ...(product.seller ?? { name: SITE_NAME }) },
    },
    aggregateRating: rating && rating.count > 0 && validRating(rating.average)
      ? {
          "@type": "AggregateRating",
          ratingValue: rating.average,
          reviewCount: rating.count,
          bestRating: 5,
          worstRating: 1,
        }
      : undefined,
    review: reviews?.length ? reviews : undefined,
  };
}

// ─── BreadcrumbList ──────────────────────────────────────────

export interface BreadcrumbItem {
  name: string;
  href: string;
}

export function breadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.href}`,
    })),
  };
}

// ─── Blog Article ────────────────────────────────────────────

export interface ArticleJsonLdInput {
  title: string;
  description: string;
  slug: string;
  publishedAt: string;
  modifiedAt?: string;
  author?: string;
  image?: string;
}

export function articleJsonLd(article: ArticleJsonLdInput) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: article.description,
    datePublished: article.publishedAt,
    dateModified: article.modifiedAt ?? article.publishedAt,
    url: `${SITE_URL}/blog/${article.slug}`,
    author: article.author
      ? { "@type": "Person", name: article.author }
      : undefined,
    image: article.image,
    publisher: publisherJsonLd(),
  };
}

// ─── FAQ Page ────────────────────────────────────────────────

export interface FaqJsonLdItem {
  question: string;
  answer: string;
}

export function faqPageJsonLd(items: FaqJsonLdItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

// ─── Serialization ───────────────────────────────────────────

const JSON_LD_UNSAFE_CHARS: Record<string, string> = {
  "<": "\\u003c",
  ">": "\\u003e",
  "&": "\\u0026",
  "\u2028": "\\u2028",
  "\u2029": "\\u2029",
};

/**
 * Serialize JSON-LD for the body of a `<script type="application/ld+json">`.
 *
 * The only way to serialize structured data into a page: product, store and
 * blog fields come from sellers and admins, and a `</script>` in them would
 * close the tag and run what follows. `<`, `>` and `&` are written as JSON
 * escapes (same value once parsed), and so are U+2028/U+2029.
 *
 * @example
 * <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(data) }} />
 */
export function safeJsonLd(data: unknown): string {
  return (JSON.stringify(data) ?? "null").replace(/[<>&\u2028\u2029]/g, (char) => JSON_LD_UNSAFE_CHARS[char]);
}

import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/i18n/format";
import type { Locale } from "@/i18n/locales";
import { languageAlternates, localizedPath } from "@/lib/metadata";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock } from "@/components/icons";
import { SITE_URL, SEO } from "@/lib/constants";
import { publisherJsonLd, safeJsonLd } from "@/lib/seo/structured-data";
import { API_CONTENT_TIMEOUT_MS } from "@/lib/api/config";
import { publicUrl } from "@/lib/api/endpoints";
import { readPublicContent } from "@/lib/marketplace-domains";
import { contentLocaleHeaders } from "@/lib/api/content-locale";
import { CacheTags } from "@/lib/api/cache";
import {
  ContentTranslationProvider,
  TranslatableHtml,
  TranslatableText,
  contentIndexing,
  machineTranslation,
  originalField,
  parseContentTranslation,
} from "@/features/content-translation";
import { Container, Breadcrumb } from "@/components/ui";

// ─── Types ───────────────────────────────────────────────

interface BlogPostData {
  id: string;
  title: string;
  slug: string;
  published_at: string;
  updated_at: string;
  excerpt: string | null;
  reading_time: number | null;
  seo: {
    title: string;
    description: string | null;
    noindex: boolean;
    canonical_url: string | null;
    og_image_url: string | null;
  };
  cover: {
    url: string;
    thumb_url: string;
    card_url: string;
    alt: string;
  } | null;
  categories: { name: string; slug: string }[];
  tags: { name: string; slug: string }[];
  author: { name: string } | null;
  content_format: string;
  content: string;
  /** Translation state (title / excerpt / content), see features/content-translation. */
  content_translation?: unknown;
}

interface BlogPostResponse {
  post: BlogPostData;
}

// ─── Data Fetching ───────────────────────────────────────

/**
 * The post, or null when the API says it does not exist. Any other failure
 * throws: a passing outage must not be served (and cached) as a 404.
 */
async function fetchPost(slug: string, locale: Locale): Promise<BlogPostData | null> {
  // In the page's language: one cached copy per language (headers are part
  // of the data cache key).
  const res = await fetch(publicUrl(`blog/posts/${encodeURIComponent(slug)}`), {
    headers: contentLocaleHeaders(locale),
    next: { revalidate: 300, tags: [CacheTags.blogPost(slug), CacheTags.blogPosts()] },
    signal: AbortSignal.timeout(API_CONTENT_TIMEOUT_MS),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`[Blog] API answered ${res.status} for a post`);
  const data: BlogPostResponse = await readPublicContent(res);
  return data.post;
}

function formatLongDate(iso: string, locale: Locale) {
  return formatDate(iso, { locale }, { day: "numeric", month: "long", year: "numeric" });
}

// ─── Dynamic Metadata ────────────────────────────────────

type MetadataProps = { params: Promise<{ slug: string; locale: Locale }> };

export async function generateMetadata({
  params,
}: MetadataProps): Promise<Metadata> {
  const { slug, locale } = await params;
  const post = await fetchPost(slug, locale);

  if (!post) {
    const t = await getTranslations({ locale, namespace: "content.blog" });
    return { title: t("notFound") };
  }
  const postPath = `/blog/${post.slug}`;
  const postUrl = `${SITE_URL}${localizedPath(postPath, locale)}`;
  // Not translated into this language: noindex, follow (no canonical either).
  const indexing = contentIndexing(parseContentTranslation(post.content_translation), locale);

  const title = post.seo.title || post.title;
  const description =
    post.seo.description || post.excerpt || SEO.defaultDescription;

  return {
    title,
    description,
    robots: post.seo.noindex
      ? { index: false, follow: false }
      : indexing.noIndex
        ? { index: false, follow: true }
        : undefined,
    alternates: post.seo.canonical_url
      ? { canonical: post.seo.canonical_url }
      : indexing.noIndex
        ? undefined
        : { canonical: postUrl, languages: languageAlternates(postPath, indexing.alternateLocales) },
    openGraph: {
      title,
      description,
      url: postUrl,
      type: "article",
      publishedTime: post.published_at,
      modifiedTime: post.updated_at,
      authors: post.author ? [post.author.name] : undefined,
      ...(post.seo.og_image_url
        ? {
            images: [{ url: post.seo.og_image_url, width: 1200, height: 630 }],
          }
        : post.cover
          ? {
              images: [{ url: post.cover.url, width: 1200, height: 630 }],
            }
          : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(post.seo.og_image_url
        ? { images: [post.seo.og_image_url] }
        : post.cover
          ? { images: [post.cover.url] }
          : {}),
    },
  };
}

// ─── Page Component ──────────────────────────────────────

type PageProps = { params: Promise<{ slug: string; locale: Locale }> };

export default async function BlogPostPage({ params }: PageProps) {
  const { slug, locale } = await params;
  const t = await getTranslations({ locale, namespace: "content.blog" });
  const post = await fetchPost(slug, locale);

  if (!post) {
    notFound();
  }

  const translationState = parseContentTranslation(post.content_translation);
  const originalTitle = originalField(translationState, "title");

  return (
    <ContentTranslationProvider translation={machineTranslation(translationState)}>
    <article className="min-h-screen bg-background">
      <Container className="py-3">
        <Breadcrumb
          items={[
            { label: t("breadcrumb"), href: "/blog" },
            { label: post.title },
          ]}
        />
      </Container>

      {/* Cover */}
      {post.cover && (
        <Container className="pb-2">
          <div className="relative overflow-hidden rounded-2xl border border-border-light bg-muted shadow-sm h-[240px] sm:h-[360px] md:h-[420px]">
            <Image
              src={post.cover.url}
              alt={post.cover.alt}
              fill
              className="object-cover"
              priority
              sizes="(max-width: 1400px) 100vw, 1400px"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 md:p-10">
              {post.categories.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-2">
                  {post.categories.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/blog?category=${cat.slug}`}
                      className="rounded-full bg-white/20 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm hover:bg-white/30 transition-colors"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}
              <h1 className="max-w-3xl text-2xl sm:text-3xl md:text-4xl font-extrabold text-white leading-tight drop-shadow-sm">
                <TranslatableText text={post.title} original={originalTitle} />
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/85">
                {post.author && (
                  <span className="font-medium">{post.author.name}</span>
                )}
                <time dateTime={post.published_at}>
                  {formatLongDate(post.published_at, locale)}
                </time>
                {post.reading_time != null && (
                  <span className="inline-flex items-center gap-1">
                    <Clock size={14} />
                    {t("readingTimeLong", { minutes: post.reading_time })}
                  </span>
                )}
              </div>
            </div>
          </div>
        </Container>
      )}

      <Container className="py-8 md:py-12">
        <div className="mx-auto max-w-3xl">
          {!post.cover && (
            <header className="mb-8">
              {post.categories.length > 0 && (
                <div className="mb-4 flex flex-wrap gap-2">
                  {post.categories.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/blog?category=${cat.slug}`}
                      className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary hover:bg-primary hover:text-white transition-colors"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-foreground leading-tight">
                <TranslatableText text={post.title} original={originalTitle} />
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                {post.author && (
                  <span className="font-medium text-foreground/80">
                    {post.author.name}
                  </span>
                )}
                <time dateTime={post.published_at}>
                  {formatLongDate(post.published_at, locale)}
                </time>
                {post.reading_time != null && (
                  <span className="inline-flex items-center gap-1">
                    <Clock size={14} />
                    {t("readingTimeLong", { minutes: post.reading_time })}
                  </span>
                )}
              </div>
            </header>
          )}

          <TranslatableHtml
            className="prose prose-lg max-w-none
              prose-headings:font-bold prose-headings:text-foreground
              prose-p:text-foreground/80 prose-p:leading-relaxed
              prose-a:text-primary prose-a:no-underline hover:prose-a:underline
              prose-img:rounded-xl prose-img:border prose-img:border-border-light
              prose-blockquote:border-l-primary prose-blockquote:bg-primary-50/50 prose-blockquote:py-1 prose-blockquote:rounded-r-lg
              prose-th:bg-muted
              prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm
              prose-li:marker:text-primary"
            html={post.content}
            // Sanitized by the backend like the translation, rendered the same way.
            originalHtml={originalField(translationState, "content")}
          />

          {post.tags.length > 0 && (
            <div className="mt-10 border-t border-border-light pt-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("tags")}
                </span>
                {post.tags.map((tag) => (
                  <Link
                    key={tag.slug}
                    href={`/blog?tag=${tag.slug}`}
                    className="rounded-full border border-border bg-white px-3 py-1 text-xs font-medium text-muted-foreground hover:border-primary/40 hover:text-primary transition-colors"
                  >
                    #{tag.name}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="mt-10 flex flex-col gap-3 border-t border-border-light pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              {t("lastUpdated", { date: formatLongDate(post.updated_at || post.published_at, locale) })}
            </p>
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary-dark transition-colors"
            >
              <ArrowLeft size={16} />
              {t("backToBlog")}
            </Link>
          </div>
        </div>
      </Container>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: post.title,
            description: post.excerpt || post.seo.description,
            datePublished: post.published_at,
            dateModified: post.updated_at,
            author: post.author
              ? { "@type": "Person", name: post.author.name }
              : undefined,
            image: post.cover?.url || post.seo.og_image_url,
            url: `${SITE_URL}${localizedPath(`/blog/${post.slug}`, locale)}`,
            publisher: publisherJsonLd(),
          }),
        }}
      />
    </article>
    </ContentTranslationProvider>
  );
}

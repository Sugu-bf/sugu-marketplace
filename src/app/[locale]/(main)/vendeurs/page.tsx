import { EcosystemPage, ecosystemMeta } from "@/components/marketing/EcosystemPage";
import { ecosystemPages } from "@/lib/ecosystem-pages";
import { createMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/locales";

const content = ecosystemPages.vendeurs;
// Canonicalised to Sugu Pro: pro.feredia.com/vendeurs targets the same query and is
// where a seller actually signs up. Keeping both self-canonical made the two
// domains compete for the same result.
export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const { title, description } = await ecosystemMeta(content, locale);
  return createMetadata({
    title,
    description,
    path: content.path,
    canonicalUrl: "https://pro.feredia.com/vendeurs",
    locale,
  });
}

export default async function SellOnSuguPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return <EcosystemPage content={content} locale={locale} />;
}

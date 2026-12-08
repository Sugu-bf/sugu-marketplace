import { EcosystemPage, ecosystemMeta } from "@/components/marketing/EcosystemPage";
import { ecosystemPages } from "@/lib/ecosystem-pages";
import { createMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/locales";

const content = ecosystemPages["agences-de-livraison"];
// See /vendeurs — canonicalised to the Sugu Pro page targeting the same query.
export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const { title, description } = await ecosystemMeta(content, locale);
  return createMetadata({
    title,
    description,
    path: content.path,
    canonicalUrl: "https://pro.feredia.com/agences-de-livraison",
    locale,
  });
}

export default async function DeliveryAgenciesPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return <EcosystemPage content={content} locale={locale} />;
}

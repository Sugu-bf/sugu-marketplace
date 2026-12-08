import { EcosystemPage, ecosystemMeta } from "@/components/marketing/EcosystemPage";
import { ecosystemPages } from "@/lib/ecosystem-pages";
import { createMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/locales";

const content = ecosystemPages.sugupay;
export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const { title, description } = await ecosystemMeta(content, locale);
  return createMetadata({
    title,
    description,
    path: content.path,
    locale,
  });
}

export default async function SuguPayEcosystemPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return <EcosystemPage content={content} locale={locale} />;
}

import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/locales";
import { createMetadata } from "@/lib/metadata";
import { RegisterPageClient } from "@/features/auth/components/RegisterPageClient";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.meta" });
  return createMetadata({
    title: t("register.title"),
    description: t("register.description"),
    path: "/register",
    noIndex: true,
    locale,
  });
}

/**
 * Register page — Server Component shell.
 * Suspense requis car RegisterPageClient utilise useSearchParams() (Next.js 15).
 */
export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterPageClient />
    </Suspense>
  );
}

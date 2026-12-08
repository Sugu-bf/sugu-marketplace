import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/locales";
import { createMetadata } from "@/lib/metadata";
import { querySocialProviders } from "@/features/auth";
import { LoginPageClient } from "@/features/auth/components/LoginPageClient";
import LoginLoading from "./loading";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.meta" });
  return createMetadata({
    title: t("login.title"),
    description: t("login.description"),
    path: "/login",
    noIndex: true,
    locale,
  });
}

/**
 * Login page — Server Component.
 * Le Suspense est requis car LoginPageClient utilise useSearchParams()
 * pour lire le redirect param (Next.js 15).
 */
export default async function LoginPage() {
  const socialProviders = await querySocialProviders();

  return (
    <Suspense fallback={<LoginLoading />}>
      <LoginPageClient socialProviders={socialProviders} />
    </Suspense>
  );
}

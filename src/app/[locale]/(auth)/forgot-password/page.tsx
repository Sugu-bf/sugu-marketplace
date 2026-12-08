import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/locales";
import { createMetadata } from "@/lib/metadata";
import { ForgotPasswordPageClient } from "@/features/auth/components/ForgotPasswordPageClient";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.meta" });
  return createMetadata({
    title: t("forgotPassword.title"),
    description: t("forgotPassword.description"),
    path: "/forgot-password",
    noIndex: true,
    locale,
  });
}

/**
 * Forgot Password page — Server Component shell.
 */
export default function ForgotPasswordPage() {
  return <ForgotPasswordPageClient />;
}

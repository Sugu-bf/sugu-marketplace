import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";

/**
 * Onboarding page — redirects to /register.
 * Kept for backward compatibility with old links.
 */
export default async function OnboardingPage() {
  const locale = await getLocale();
  redirect({ href: "/register", locale });
}

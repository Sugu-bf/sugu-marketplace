import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { isLocale } from "@/i18n/locales";
import { getAuthUser } from "@/lib/api/auth";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : "fr";
  const t = await getTranslations({ locale, namespace: "messaging" });
  return {
    title: t("meta.title"),
    description: t("meta.description"),
  };
}

/**
 * Messages layout — auth guard + full-height container.
 * Does NOT use the account sidebar — chat fills the full width, and the
 * height left under the header by the (chat) layout.
 */
export default async function MessagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getAuthUser();
  if (!user) {
    return redirect({ href: "/login?redirect=/messages", locale: await getLocale() });
  }

  return (
    <div className="h-full overflow-hidden">
      {children}
    </div>
  );
}

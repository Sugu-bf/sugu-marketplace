import { getTranslations } from "next-intl/server";
import { createMetadata } from "@/lib/metadata";
import { CONTACT } from "@/lib/constants";
import type { Locale } from "@/i18n/locales";
import { Container, Breadcrumb, buttonVariants } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { queryFaqItems, groupFaqsByCategory } from "@/features/faq";
import { FaqSection } from "@/features/faq/components/FaqSection";
import { cn } from "@/lib/utils";
import { Headphones, Mail } from "@/components/icons";
import { faqPageJsonLd, safeJsonLd } from "@/lib/seo/structured-data";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "content.help.meta" });
  return createMetadata({ title: t("title"), description: t("description"), path: "/help", locale });
}

export default async function HelpCenterPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "content.help" });
  const faqItems = await queryFaqItems(locale);
  const categories = groupFaqsByCategory(faqItems);

  // FAQ JSON-LD, rendered with the page so crawlers read it without running scripts
  const faqJsonLd = faqItems.length > 0 ? faqPageJsonLd(faqItems) : null;

  return (
    <main className="pb-12">
      {/* FAQ JSON-LD Structured Data */}
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }}
        />
      )}

      <Container className="pt-4 pb-2">
        <Breadcrumb items={[{ label: t("title") }]} />
      </Container>

      <Container className="pb-8">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{t("title")}</h1>
        <p className="text-sm text-muted-foreground mt-1">{t("subtitle")}</p>
      </Container>

      <Container>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* FAQ */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-2xl border border-border-light bg-background p-5 sm:p-6">
              <h2 className="text-lg font-bold text-foreground mb-5">{t("faqTitle")}</h2>
              <FaqSection items={faqItems} categories={categories} />
            </div>
          </div>

          {/* Contact sidebar — only real ways to reach Sugu */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-border-light bg-background p-5 sm:p-6">
              <h2 className="text-base font-bold text-foreground mb-4">{t("contactTitle")}</h2>
              <div className="space-y-3">
                <ContactRow icon={<Mail size={16} />} label={t("email")} value={CONTACT.email} href={`mailto:${CONTACT.email}`} />
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-primary to-primary-light p-6 text-white text-center">
              <Headphones size={32} className="mx-auto mb-3 opacity-80" />
              <p className="text-base font-bold">{t("needHelp")}</p>
              <p className="text-sm opacity-80 mt-1">{t("chatText")}</p>
              <Link
                href="/support-chat"
                className={cn(
                  buttonVariants({ variant: "secondary", size: "md", fullWidth: true }),
                  "mt-4 bg-white/20 text-white border-white/30 hover:bg-white/30"
                )}
              >
                {t("openChat")}
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </main>
  );
}

function ContactRow({ icon, label, value, href }: { icon: React.ReactNode; label: string; value: string; href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border border-border-light hover:bg-primary-50 hover:border-primary/20 transition-all group">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
        {icon}
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium text-foreground">{value}</p>
      </div>
    </a>
  );
}

import { getTranslations } from "next-intl/server";
import { createMetadata } from "@/lib/metadata";
import { Link } from "@/i18n/navigation";
import { isLocale } from "@/i18n/locales";
import { Container, Breadcrumb, buttonVariants } from "@/components/ui";
import { SupportChatWidget } from "@/features/support-chat";
import { OpenSupportChatButton } from "@/features/support-chat/OpenSupportChatButton";
import { cn } from "@/lib/utils";
import { Headphones, BookOpen } from "@/components/icons";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : "fr";
  const t = await getTranslations({ locale, namespace: "messaging" });
  return createMetadata({
    title: t("supportPage.meta.title"),
    description: t("supportPage.meta.description"),
    path: "/support-chat",
    noIndex: true,
    locale,
  });
}

/**
 * The live support chat, and only what is true of it: how to open it, what
 * helps the agent, and the help centre. No phone, no address, no promise of
 * availability or response time the page cannot keep.
 */
export default async function SupportChatPage() {
  const t = await getTranslations("messaging.supportPage");
  return (
    <main className="pb-12">
      <Container className="pt-4 pb-2">
        <Breadcrumb items={[{ label: t("breadcrumbHelp"), href: "/help" }, { label: t("breadcrumbChat") }]} />
      </Container>

      <Container className="pb-6">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("subtitle")}
        </p>
      </Container>

      <Container>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main content — instructions */}
          <div className="lg:col-span-2 space-y-6">
            {/* Getting started card */}
            <div className="rounded-2xl border border-border-light bg-background p-6 sm:p-8">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-light text-white mx-auto mb-5">
                <Headphones size={32} />
              </div>
              <h2 className="text-lg font-bold text-foreground text-center">
                {t("startTitle")}
              </h2>
              <p className="text-sm text-muted-foreground text-center mt-2 max-w-md mx-auto">
                {t("startDescription")}
              </p>
              <div className="mt-5 flex flex-col items-center gap-2">
                <OpenSupportChatButton />
                <p className="text-xs text-muted-foreground">
                  {t("signedInOnly")}
                </p>
              </div>

              {/* Steps */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8">
                <StepCard number={1} title={t("steps.open.title")} description={t("steps.open.description")} />
                <StepCard number={2} title={t("steps.describe.title")} description={t("steps.describe.description")} />
                <StepCard number={3} title={t("steps.talk.title")} description={t("steps.talk.description")} />
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4 lg:col-span-1">
            {/* Help centre */}
            <div className="rounded-2xl border border-border-light bg-background p-5">
              <div className="flex items-center gap-2 mb-2">
                <BookOpen size={18} className="text-primary" />
                <h3 className="text-sm font-bold text-foreground">{t("helpTitle")}</h3>
              </div>
              <p className="text-xs text-muted-foreground">
                {t("helpDescription")}
              </p>
              <Link href="/help" className={cn(buttonVariants({ variant: "outline", size: "sm", fullWidth: true }), "mt-3 text-xs")}>
                {t("helpLink")}
              </Link>
            </div>

            {/* Tips */}
            <div className="rounded-2xl border border-border-light bg-background p-5">
              <h3 className="text-sm font-bold text-foreground mb-3">{t("tipsTitle")}</h3>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  {t("tips.detail")}
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  {t("tips.order")}
                </li>
              </ul>
            </div>
          </div>
        </div>
      </Container>

      {/* The real floating chat widget from features/support-chat */}
      <SupportChatWidget />
    </main>
  );
}

// ─── Helpers ─────────────────────────────────────────────────

function StepCard({ number, title, description }: { number: number; title: string; description: string }) {
  return (
    <div className="text-center p-4 rounded-xl bg-muted/30 border border-border-light">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white text-sm font-bold mx-auto mb-2">
        {number}
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="text-xs text-muted-foreground mt-1">{description}</p>
    </div>
  );
}

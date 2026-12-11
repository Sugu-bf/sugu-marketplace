import { Link } from "@/i18n/navigation";
import { ArrowRight, CheckCircle2 } from "@/components/icons";
import { Breadcrumb, Container } from "@/components/ui";
import { getTranslations } from "next-intl/server";
import { SITE_URL } from "@/lib/constants";
import { safeJsonLd } from "@/lib/seo/structured-data";
import { LOCALE_META, type Locale } from "@/i18n/locales";
import { localizedPath } from "@/lib/metadata";
import type { Messages } from "@/i18n/catalog";

type EcosystemPageKey = keyof Messages["ecosystem"]["pages"];

/** Structure of an ecosystem page; its texts are in ecosystem.pages.<key>. */
export interface EcosystemPageContent {
  key: EcosystemPageKey;
  path: string;
  /** Keys of ecosystem.pages.<key>.features. */
  features: readonly string[];
  cta: { href: string; external?: boolean };
  secondaryCta?: { href: string; external?: boolean };
}

interface Action {
  label: string;
  href: string;
  external?: boolean;
}

/** Metadata texts of an ecosystem page, in the given language. */
export async function ecosystemMeta(content: EcosystemPageContent, locale: Locale) {
  const t = await getTranslations({ locale, namespace: "ecosystem.pages" });
  return { title: t(`${content.key}.metaTitle`), description: t(`${content.key}.description`) };
}

function ActionLink({ action, primary = false }: { action: Action; primary?: boolean }) {
  const className = primary
    ? "inline-flex items-center gap-2 rounded-full bg-primary px-7 py-4 font-bold text-white shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary-600"
    : "inline-flex items-center gap-2 rounded-full border border-border bg-white px-7 py-4 font-bold text-foreground transition hover:border-primary/30 hover:text-primary";

  if (action.external) {
    return <a href={action.href} className={className}>{action.label}<ArrowRight className="h-5 w-5" aria-hidden="true" /></a>;
  }

  return <Link href={action.href} className={className}>{action.label}<ArrowRight className="h-5 w-5" aria-hidden="true" /></Link>;
}

export async function EcosystemPage({ content, locale }: { content: EcosystemPageContent; locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "ecosystem" });
  // Feature keys come from the page structure (ecosystem-pages.ts), hence the untyped call.
  const tPage = (key: string) => (t as unknown as (k: string) => string)(`pages.${content.key}.${key}`);
  const eyebrow = tPage("eyebrow");
  const title = tPage("title");
  const description = tPage("description");
  const cta: Action = { ...content.cta, label: tPage("cta") };
  const secondaryCta: Action | undefined = content.secondaryCta
    ? { ...content.secondaryCta, label: tPage("secondaryCta") }
    : undefined;
  const features = content.features.map((feature) => ({
    key: feature,
    title: tPage(`features.${feature}.title`),
    description: tPage(`features.${feature}.description`),
  }));
  const url = `${SITE_URL}${localizedPath(content.path, locale)}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        name: title,
        description,
        url,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        about: { "@id": `${SITE_URL}/#organization` },
        inLanguage: LOCALE_META[locale].intl,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Feredia", item: `${SITE_URL}${localizedPath("/", locale)}` },
          { "@type": "ListItem", position: 2, name: eyebrow, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-br from-orange-50 via-white to-emerald-50">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
        <Container className="relative py-16 sm:py-20 lg:py-28">
          <Breadcrumb items={[{ label: eyebrow }]} className="mb-8" />
          <div className="max-w-4xl">
            <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-foreground sm:text-6xl lg:text-7xl">{title}</h1>
            <p className="mt-7 max-w-3xl text-lg leading-8 text-muted-foreground sm:text-xl">{description}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ActionLink action={cta} primary />
              {secondaryCta && <ActionLink action={secondaryCta} />}
            </div>
          </div>
        </Container>
      </section>

      <section className="bg-background">
        <Container className="py-16 sm:py-20 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-[.8fr_1.2fr]">
            <div>
              <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-emerald-700">{t("shared.whyEyebrow")}</p>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">{t("shared.whyTitle")}</h2>
              <p className="mt-6 text-base leading-8 text-muted-foreground sm:text-lg">{tPage("intro")}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {features.map((feature) => (
                <article key={feature.key} className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                  <CheckCircle2 className="h-7 w-7 text-primary" aria-hidden="true" />
                  <h3 className="mt-5 text-xl font-bold text-foreground">{feature.title}</h3>
                  <p className="mt-3 leading-7 text-muted-foreground">{feature.description}</p>
                </article>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <section className="bg-slate-950 text-white">
        <Container className="flex flex-col gap-8 py-14 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-orange-300">{t("shared.ecosystemEyebrow")}</p>
            <h2 className="mt-3 max-w-3xl text-3xl font-extrabold tracking-tight">{t("shared.ecosystemTitle")}</h2>
          </div>
          <ActionLink action={cta} primary />
        </Container>
      </section>
    </>
  );
}

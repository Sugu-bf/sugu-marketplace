import { useTranslations } from "next-intl";
import { Scale, ShoppingCart, Truck, Shield, AlertTriangle, Ban, CreditCard, MessageSquare, FileText, Gavel, Globe, Clock, UserCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import {
  LegalLastUpdated,
  LegalTranslationNotice,
  externalLink,
  legalMetadata,
  legalTags,
} from "./_legal/legal-text";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return legalMetadata("terms", "/conditions-generales", locale);
}

/* ── Section Component ── */
function Section({
  icon: Icon,
  title,
  id,
  children,
}: {
  icon: React.ElementType;
  title: string;
  id: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <div className="flex items-center gap-3 mb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#F15412]">
          <Icon size={20} />
        </div>
        <h2 className="text-xl md:text-2xl font-bold text-gray-900">{title}</h2>
      </div>
      <div className="pl-0 md:pl-[52px] space-y-4 text-gray-700 leading-relaxed text-[15px]">
        {children}
      </div>
    </section>
  );
}

/* ── Sub-section ── */
function Sub({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="font-semibold text-gray-900">{title}</h3>
      {children}
    </div>
  );
}

const HERO_PATTERN =
  "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")";

/* ── Table of Contents ── */
const tocItems = [
  { id: "objet", key: "objet" },
  { id: "definitions", key: "definitions" },
  { id: "inscription", key: "inscription" },
  { id: "marketplace", key: "marketplace" },
  { id: "commandes", key: "commandes" },
  { id: "prix", key: "prix" },
  { id: "livraison", key: "livraison" },
  { id: "wallet", key: "wallet" },
  { id: "litiges", key: "litiges" },
  { id: "obligations-vendeur", key: "obligationsVendeur" },
  { id: "obligations-acheteur", key: "obligationsAcheteur" },
  { id: "obligations-livreur", key: "obligationsLivreur" },
  { id: "interdictions", key: "interdictions" },
  { id: "propriete", key: "propriete" },
  { id: "responsabilite", key: "responsabilite" },
  { id: "resiliation", key: "resiliation" },
  { id: "droit-applicable", key: "droitApplicable" },
  { id: "modifications-cgu", key: "modificationsCgu" },
] as const;

const definitionRows = ["platform", "buyer", "seller", "store", "agency", "courier", "cod", "wallet", "deliveryCode"] as const;

const payoutItems = ["min", "max", "daily", "pending", "fees", "delay", "verified", "reserved"] as const;

const externalRecourses = ["consumer", "court", "regulator", "ccja", "regional"] as const;

const forbiddenProducts = [
  "weapons",
  "drugs",
  "medicines",
  "counterfeit",
  "stolen",
  "animals",
  "tobacco",
  "adult",
  "expired",
  "organs",
] as const;

const references = [
  { key: "ohada", items: ["ohada.items.i1", "ohada.items.i2", "ohada.items.i3"] },
  { key: "uemoa", items: ["uemoa.items.i1", "uemoa.items.i2"] },
  { key: "panAfrican", items: ["panAfrican.items.i1", "panAfrican.items.i2"] },
  { key: "cedeao", items: ["cedeao.items.i1", "cedeao.items.i2", "cedeao.items.i3"] },
  { key: "aes", items: ["aes.items.i1", "aes.items.i2"] },
  { key: "national", items: ["national.items.i1", "national.items.i2", "national.items.i3", "national.items.i4"] },
] as const;

const termsTags = { ...legalTags, site: externalLink("https://feredia.com") };

export default function TermsPage() {
  const t = useTranslations("legal.terms");
  const tc = useTranslations("legal.common");

  return (
    <article className="min-h-screen bg-white">
      {/* ── Hero ── */}
      <div className="relative bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: HERO_PATTERN }} />
        <div className="relative max-w-4xl mx-auto px-4 py-16 md:py-24 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-sm text-white/80 text-sm mb-6">
            <Scale size={14} />
            <LegalLastUpdated />
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-4 tracking-tight">
            {t("hero.title")}
          </h1>
          <p className="text-lg text-gray-300 max-w-2xl mx-auto leading-relaxed">
            {t("hero.intro")}
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-10 md:py-16">
        <LegalTranslationNotice />

        {/* ── TOC ── */}
        <nav className="mb-12 p-6 rounded-2xl bg-gray-50 border border-gray-100" aria-label={tc("toc")}>
          <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">{tc("toc")}</h2>
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {tocItems.map((item, i) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className="flex items-center gap-2.5 text-sm text-gray-600 hover:text-[#F15412] transition-colors group"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-white border border-gray-200 text-xs font-semibold text-gray-400 group-hover:border-orange-200 group-hover:text-[#F15412] transition-colors">
                    {i + 1}
                  </span>
                  {t(`toc.${item.key}`)}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/* ── Content ── */}
        <div className="space-y-12">

          {/* 1 — Objet */}
          <Section icon={FileText} title={t("objet.title")} id="objet">
            <p>{t.rich("objet.p1", termsTags)}</p>
            <p>{t.rich("objet.p2", termsTags)}</p>
            <p>{t("objet.p3")}</p>
          </Section>

          {/* 2 — Définitions */}
          <Section icon={FileText} title={t("definitions.title")} id="definitions">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="text-left py-3 pr-4 font-semibold text-gray-900 w-1/3">{t("definitions.term")}</th>
                    <th className="text-left py-3 font-semibold text-gray-900">{t("definitions.definition")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {definitionRows.map((key) => (
                    <tr key={key}>
                      <td className="py-2.5 pr-4 font-medium">{t(`definitions.rows.${key}.term`)}</td>
                      <td className="py-2.5">{t(`definitions.rows.${key}.definition`)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          {/* 3 — Inscription */}
          <Section icon={UserCheck} title={t("inscription.title")} id="inscription">
            {(["conditions", "data", "security", "identity"] as const).map((key) => (
              <Sub key={key} title={t(`inscription.${key}.title`)}>
                <p>{t.rich(`inscription.${key}.p1`, termsTags)}</p>
              </Sub>
            ))}
          </Section>

          {/* 4 — Marketplace */}
          <Section icon={Globe} title={t("marketplace.title")} id="marketplace">
            {(["role", "commission", "catalog"] as const).map((key) => (
              <Sub key={key} title={t(`marketplace.${key}.title`)}>
                <p>{t.rich(`marketplace.${key}.p1`, termsTags)}</p>
              </Sub>
            ))}
          </Section>

          {/* 5 — Commandes */}
          <Section icon={ShoppingCart} title={t("commandes.title")} id="commandes">
            {(["placing", "confirmation", "snapshot", "cancellation"] as const).map((key) => (
              <Sub key={key} title={t(`commandes.${key}.title`)}>
                <p>{t.rich(`commandes.${key}.p1`, termsTags)}</p>
              </Sub>
            ))}
          </Section>

          {/* 6 — Prix et paiements */}
          <Section icon={CreditCard} title={t("prix.title")} id="prix">
            {(["currency", "methods", "tax"] as const).map((key) => (
              <Sub key={key} title={t(`prix.${key}.title`)}>
                <p>{t.rich(`prix.${key}.p1`, termsTags)}</p>
              </Sub>
            ))}
          </Section>

          {/* 7 — Livraison */}
          <Section icon={Truck} title={t("livraison.title")} id="livraison">
            <Sub title={t("livraison.delays.title")}>
              <p>{t("livraison.delays.p1")}</p>
            </Sub>
            <Sub title={t("livraison.check.title")}>
              <p>{t.rich("livraison.check.p1", termsTags)}</p>
            </Sub>
            <Sub title={t("livraison.cod.title")}>
              <p>{t("livraison.cod.p1")}</p>
            </Sub>
            <Sub title={t("livraison.code.title")}>
              <p>{t.rich("livraison.code.p1", termsTags)}</p>
              <div className="bg-amber-50 rounded-xl p-4 border border-amber-200 text-sm">
                <p className="font-semibold text-amber-900 mb-1 flex items-center gap-1.5">
                  <AlertTriangle size={14} aria-hidden="true" />
                  {t("livraison.code.warningTitle")}
                </p>
                <p className="text-amber-800">{t("livraison.code.warning")}</p>
              </div>
            </Sub>
            <Sub title={t("livraison.proof.title")}>
              <p>{t("livraison.proof.p1")}</p>
            </Sub>
          </Section>

          {/* 8 — Wallet */}
          <Section icon={CreditCard} title={t("wallet.title")} id="wallet">
            <Sub title={t("wallet.credit.title")}>
              <p>{t.rich("wallet.credit.p1", termsTags)}</p>
            </Sub>
            <Sub title={t("wallet.payout.title")}>
              <p>{t("wallet.payout.intro")}</p>
              <ul className="list-disc pl-5 space-y-1">
                {payoutItems.map((key) => (
                  <li key={key}>{t.rich(`wallet.payout.items.${key}`, termsTags)}</li>
                ))}
              </ul>
            </Sub>
            <Sub title={t("wallet.security.title")}>
              <p>{t("wallet.security.p1")}</p>
            </Sub>
          </Section>

          {/* 9 — Litiges */}
          <Section icon={MessageSquare} title={t("litiges.title")} id="litiges">
            <Sub title={t("litiges.claims.title")}>
              <p>{t.rich("litiges.claims.p1", termsTags)}</p>
              <p>{t.rich("litiges.claims.p2", termsTags)}</p>
            </Sub>
            <Sub title={t("litiges.mediation.title")}>
              <p>{t.rich("litiges.mediation.p1", termsTags)}</p>
            </Sub>
            <Sub title={t("litiges.refund.title")}>
              <p>{t("litiges.refund.p1")}</p>
            </Sub>
            <Sub title={t("litiges.external.title")}>
              <p>{t("litiges.external.intro")}</p>
              <ul className="list-disc pl-5 space-y-1">
                {externalRecourses.map((key) => (
                  <li key={key}>{t.rich(`litiges.external.items.${key}`, termsTags)}</li>
                ))}
              </ul>
            </Sub>
          </Section>

          {/* 10 — Obligations vendeurs */}
          <Section icon={ShoppingCart} title={t("obligationsVendeur.title")} id="obligations-vendeur">
            <ul className="list-disc pl-5 space-y-2">
              {(["i1", "i2", "i3", "i4", "i5", "i6", "i7", "i8", "i9"] as const).map((k) => (
                <li key={k}>{t.rich(`obligationsVendeur.items.${k}`, termsTags)}</li>
              ))}
            </ul>
          </Section>

          {/* 11 — Obligations acheteurs */}
          <Section icon={UserCheck} title={t("obligationsAcheteur.title")} id="obligations-acheteur">
            <ul className="list-disc pl-5 space-y-2">
              {(["i1", "i2", "i3", "i4", "i5", "i6", "i7", "i8"] as const).map((k) => (
                <li key={k}>{t.rich(`obligationsAcheteur.items.${k}`, termsTags)}</li>
              ))}
            </ul>
          </Section>

          {/* 12 — Obligations livreurs */}
          <Section icon={Truck} title={t("obligationsLivreur.title")} id="obligations-livreur">
            <ul className="list-disc pl-5 space-y-2">
              {(["i1", "i2", "i3", "i4", "i5", "i6", "i7", "i8"] as const).map((k) => (
                <li key={k}>{t.rich(`obligationsLivreur.items.${k}`, termsTags)}</li>
              ))}
            </ul>
          </Section>

          {/* 13 — Interdictions */}
          <Section icon={Ban} title={t("interdictions.title")} id="interdictions">
            <Sub title={t("interdictions.products.title")}>
              <p>{t("interdictions.products.intro")}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                {forbiddenProducts.map((key) => (
                  <div key={key} className="flex items-center gap-2 text-sm bg-red-50 rounded-lg p-2.5 border border-red-100">
                    <Ban size={12} className="text-red-500 flex-shrink-0" />
                    <span className="text-red-800">{t(`interdictions.products.items.${key}`)}</span>
                  </div>
                ))}
              </div>
            </Sub>
            <Sub title={t("interdictions.behaviours.title")}>
              <ul className="list-disc pl-5 space-y-1">
                {(["i1", "i2", "i3", "i4", "i5", "i6"] as const).map((k) => (
                  <li key={k}>{t(`interdictions.behaviours.items.${k}`)}</li>
                ))}
              </ul>
            </Sub>
          </Section>

          {/* 14 — Propriété intellectuelle */}
          <Section icon={Shield} title={t("propriete.title")} id="propriete">
            <p>{t.rich("propriete.p1", termsTags)}</p>
            <p>{t("propriete.p2")}</p>
            <p>{t("propriete.p3")}</p>
          </Section>

          {/* 15 — Limitation de responsabilité */}
          <Section icon={AlertTriangle} title={t("responsabilite.title")} id="responsabilite">
            <p>{t("responsabilite.intro")}</p>
            <ul className="list-disc pl-5 space-y-2">
              {(["i1", "i2", "i3", "i4"] as const).map((k) => (
                <li key={k}>{t.rich(`responsabilite.items.${k}`, termsTags)}</li>
              ))}
            </ul>
            <p>{t("responsabilite.p2")}</p>
          </Section>

          {/* 16 — Résiliation */}
          <Section icon={Ban} title={t("resiliation.title")} id="resiliation">
            <Sub title={t("resiliation.byUser.title")}>
              <p>{t("resiliation.byUser.p1")}</p>
            </Sub>
            <Sub title={t("resiliation.byFeredia.title")}>
              <p>{t("resiliation.byFeredia.intro")}</p>
              <ul className="list-disc pl-5 space-y-1">
                {(["i1", "i2", "i3", "i4", "i5"] as const).map((k) => (
                  <li key={k}>{t(`resiliation.byFeredia.items.${k}`)}</li>
                ))}
              </ul>
              <p>{t("resiliation.byFeredia.p2")}</p>
            </Sub>
          </Section>

          {/* 17 — Droit applicable */}
          <Section icon={Gavel} title={t("droitApplicable.title")} id="droit-applicable">
            <p>{t.rich("droitApplicable.p1", termsTags)}</p>
            <p>{t("droitApplicable.p2")}</p>
            <p>{t.rich("droitApplicable.p3", termsTags)}</p>
            <p>{t.rich("droitApplicable.p4", termsTags)}</p>
          </Section>

          {/* 18 — Modifications */}
          <Section icon={Clock} title={t("modificationsCgu.title")} id="modifications-cgu">
            <p>{t.rich("modificationsCgu.p1", termsTags)}</p>
            <p>{t("modificationsCgu.p2")}</p>
          </Section>
        </div>

        {/* ── Legal references ── */}
        <div className="mt-16 pt-8 border-t border-gray-200">
          <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">{tc("legalReferences")}</h3>
          <ul className="space-y-1.5 text-xs text-gray-500">
            {references.map((group, gi) => [
              <li key={group.key} className={gi > 0 ? "pt-2" : undefined}>
                <strong className="text-gray-700">{t(`references.${group.key}.title`)}</strong>
              </li>,
              ...group.items.map((item) => (
                <li key={item}>• {t(`references.${item}`)}</li>
              )),
            ])}
          </ul>
        </div>

        {/* ── Cross-links ── */}
        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <Link
            href="/politique-de-confidentialite"
            className="flex-1 flex items-center gap-3 p-4 rounded-xl bg-gray-50 border border-gray-100 hover:border-orange-200 hover:bg-orange-50/30 transition-all group"
          >
            <Shield size={20} className="text-gray-400 group-hover:text-[#F15412] transition-colors" />
            <div>
              <p className="text-sm font-semibold text-gray-900">{t("crossLinks.privacyTitle")}</p>
              <p className="text-xs text-gray-500">{t("crossLinks.privacyText")}</p>
            </div>
          </Link>
        </div>
      </div>
    </article>
  );
}

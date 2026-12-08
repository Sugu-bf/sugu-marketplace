import { useTranslations } from "next-intl";
import { ShieldAlert, Eye, Lock, BarChart3, Bell, Shield, Fingerprint, Ban, AlertTriangle, Mail, Store, ShoppingCart, Truck, Info, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import {
  LegalLastUpdated,
  LegalTranslationNotice,
  legalMetadata,
  legalTags,
  pageLink,
} from "../conditions-generales/_legal/legal-text";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return legalMetadata("antiFraud", "/politique-anti-fraude", locale);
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

function Sub({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="font-semibold text-gray-900">{title}</h3>
      {children}
    </div>
  );
}

const tocItems = [
  { id: "engagement", key: "engagement" },
  { id: "types-fraude", key: "typesFraude" },
  { id: "scoring", key: "scoring" },
  { id: "verification", key: "verification" },
  { id: "securite-paiements", key: "securitePaiements" },
  { id: "securite-comptes", key: "securiteComptes" },
  { id: "sanctions", key: "sanctions" },
  { id: "signalement", key: "signalement" },
  { id: "protection-donnees", key: "protectionDonnees" },
  { id: "contact-fraude", key: "contactFraude" },
] as const;

const FRAUD_ITEMS = {
  seller: ["i1", "i2", "i3", "i4", "i5"],
  buyer: ["i1", "i2", "i3", "i4", "i5"],
  courier: ["i1", "i2", "i3", "i4"],
} as const;

export default function AntiFraudPolicyPage() {
  const t = useTranslations("legal");
  const tags = {
    ...legalTags,
    privacy: pageLink("/politique-de-confidentialite", "text-[#F15412] hover:underline font-medium"),
  };
  const s = "antiFraud.sections" as const;

  return (
    <article className="min-h-screen bg-white">
      {/* ── Hero ── */}
      <div className="relative bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }} />
        <div className="relative max-w-4xl mx-auto px-4 py-16 md:py-24 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-sm text-white/80 text-sm mb-6">
            <ShieldAlert size={14} />
            <LegalLastUpdated />
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-4 tracking-tight">
            {t("antiFraud.hero.title")}
          </h1>
          <p className="text-lg text-gray-300 max-w-2xl mx-auto leading-relaxed">
            {t("antiFraud.hero.intro")}
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-10 md:py-16">
        <LegalTranslationNotice />

        {/* ── TOC ── */}
        <nav className="mb-12 p-6 rounded-2xl bg-gray-50 border border-gray-100" aria-label={t("common.toc")}>
          <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">{t("common.toc")}</h2>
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
                  {t(`antiFraud.toc.${item.key}`)}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/* ── Content ── */}
        <div className="space-y-12">

          {/* 1 — Engagement */}
          <Section icon={Shield} title={t(`${s}.engagement.title`)} id="engagement">
            <p>{t(`${s}.engagement.p1`)}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {([
                { icon: Eye, key: "monitoring" },
                { icon: BarChart3, key: "scoring" },
                { icon: Lock, key: "secure" },
              ] as const).map((item) => (
                <div key={item.key} className="bg-gray-50 rounded-xl p-4 border border-gray-100 text-center">
                  <item.icon size={24} className="text-[#F15412] mx-auto mb-2" />
                  <p className="font-semibold text-gray-900 text-sm">{t(`${s}.engagement.cards.${item.key}.label`)}</p>
                  <p className="text-xs text-gray-500 mt-1">{t(`${s}.engagement.cards.${item.key}.desc`)}</p>
                </div>
              ))}
            </div>
          </Section>

          {/* 2 — Types de fraude */}
          <Section icon={AlertTriangle} title={t(`${s}.typesFraude.title`)} id="types-fraude">
            <p>{t(`${s}.typesFraude.intro`)}</p>

            <div className="space-y-3 mt-2">
              <div className="bg-red-50 rounded-xl p-4 border border-red-100">
                <h4 className="font-semibold text-red-900 mb-1 text-sm flex items-center gap-1.5">
                  <Store size={14} aria-hidden="true" />
                  {t(`${s}.typesFraude.seller.title`)}
                </h4>
                <ul className="list-disc pl-5 space-y-1 text-sm text-red-800">
                  {FRAUD_ITEMS.seller.map((k) => <li key={k}>{t(`${s}.typesFraude.seller.items.${k}`)}</li>)}
                </ul>
              </div>

              <div className="bg-orange-50 rounded-xl p-4 border border-orange-100">
                <h4 className="font-semibold text-orange-900 mb-1 text-sm flex items-center gap-1.5">
                  <ShoppingCart size={14} aria-hidden="true" />
                  {t(`${s}.typesFraude.buyer.title`)}
                </h4>
                <ul className="list-disc pl-5 space-y-1 text-sm text-orange-800">
                  {FRAUD_ITEMS.buyer.map((k) => <li key={k}>{t(`${s}.typesFraude.buyer.items.${k}`)}</li>)}
                </ul>
              </div>

              <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
                <h4 className="font-semibold text-purple-900 mb-1 text-sm flex items-center gap-1.5">
                  <Truck size={14} aria-hidden="true" />
                  {t(`${s}.typesFraude.courier.title`)}
                </h4>
                <ul className="list-disc pl-5 space-y-1 text-sm text-purple-800">
                  {FRAUD_ITEMS.courier.map((k) => <li key={k}>{t(`${s}.typesFraude.courier.items.${k}`)}</li>)}
                </ul>
              </div>
            </div>
          </Section>

          {/* 3 — Scoring */}
          <Section icon={BarChart3} title={t(`${s}.scoring.title`)} id="scoring">
            <p>{t.rich(`${s}.scoring.p1`, tags)}</p>

            <Sub title={t(`${s}.scoring.seller.title`)}>
              <p>{t(`${s}.scoring.seller.intro`)}</p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b-2 border-gray-200">
                      <th className="text-left py-3 pr-4 font-semibold text-gray-900">{t(`${s}.scoring.seller.metric`)}</th>
                      <th className="text-left py-3 font-semibold text-gray-900">{t(`${s}.scoring.seller.impact`)}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {(["r1", "r2", "r3", "r4", "r5"] as const).map((r) => (
                      <tr key={r}>
                        <td className="py-2.5 pr-4">{t(`${s}.scoring.seller.rows.${r}.metric`)}</td>
                        <td className="py-2.5">{t(`${s}.scoring.seller.rows.${r}.impact`)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-2 mt-4">
                <div className="flex items-center gap-3 bg-green-50 rounded-xl p-3 border border-green-100">
                  <span className="h-3 w-3 rounded-full bg-green-500 flex-shrink-0" />
                  <div className="text-sm">
                    <strong className="text-green-900">{t(`${s}.scoring.seller.levels.normal.label`)}</strong>
                    <span className="text-green-700"> — {t(`${s}.scoring.seller.levels.normal.desc`)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 bg-amber-50 rounded-xl p-3 border border-amber-100">
                  <span className="h-3 w-3 rounded-full bg-amber-500 flex-shrink-0" />
                  <div className="text-sm">
                    <strong className="text-amber-900">{t(`${s}.scoring.seller.levels.warning.label`)}</strong>
                    <span className="text-amber-700"> — {t(`${s}.scoring.seller.levels.warning.desc`)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 bg-red-50 rounded-xl p-3 border border-red-100">
                  <span className="h-3 w-3 rounded-full bg-red-500 flex-shrink-0" />
                  <div className="text-sm">
                    <strong className="text-red-900">{t(`${s}.scoring.seller.levels.suspension.label`)}</strong>
                    <span className="text-red-700"> — {t(`${s}.scoring.seller.levels.suspension.desc`)}</span>
                  </div>
                </div>
              </div>
            </Sub>

            <Sub title={t(`${s}.scoring.buyer.title`)}>
              <p>{t(`${s}.scoring.buyer.intro`)}</p>
              <ul className="list-disc pl-5 space-y-1">
                {(["i1", "i2", "i3", "i4"] as const).map((k) => <li key={k}>{t(`${s}.scoring.buyer.items.${k}`)}</li>)}
              </ul>
            </Sub>

            <div className="bg-blue-50 rounded-xl p-4 border border-blue-200 text-sm">
              <p className="font-semibold text-blue-900 mb-1 flex items-center gap-1.5">
                <Info size={14} aria-hidden="true" />
                {t(`${s}.scoring.transparency.title`)}
              </p>
              <p className="text-blue-800">{t.rich(`${s}.scoring.transparency.body`, tags)}</p>
            </div>
          </Section>

          {/* 4 — Vérification livraison */}
          <Section icon={Fingerprint} title={t(`${s}.verification.title`)} id="verification">
            <p>{t.rich(`${s}.verification.intro`, tags)}</p>
            <div className="space-y-3">
              {([
                { step: "1", key: "s1" },
                { step: "2", key: "s2" },
                { step: "3", key: "s3" },
              ] as const).map((item) => (
                <div key={item.step} className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F15412] text-white text-xs font-bold">
                      {item.step}
                    </span>
                    <h4 className="font-bold text-gray-900 text-sm">{t(`${s}.verification.steps.${item.key}.title`)}</h4>
                  </div>
                  <p className="text-sm text-gray-700 mb-1">{t(`${s}.verification.steps.${item.key}.desc`)}</p>
                  <p className="text-xs text-green-700 font-medium flex items-center gap-1">
                    <ShieldCheck size={12} className="flex-shrink-0" aria-hidden="true" />
                    {t(`${s}.verification.steps.${item.key}.protection`)}
                  </p>
                </div>
              ))}
            </div>

            <p>{t.rich(`${s}.verification.attempts`, tags)}</p>
          </Section>

          {/* 5 — Sécurité paiements */}
          <Section icon={Lock} title={t(`${s}.securitePaiements.title`)} id="securite-paiements">
            <p>{t(`${s}.securitePaiements.intro`)}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(["atomic", "idempotency", "limits", "audit", "roles", "integrity"] as const).map((k) => (
                <div key={k} className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <p className="font-semibold text-gray-900 text-sm mb-1">{t(`${s}.securitePaiements.items.${k}.label`)}</p>
                  <p className="text-xs text-gray-600">{t(`${s}.securitePaiements.items.${k}.desc`)}</p>
                </div>
              ))}
            </div>
          </Section>

          {/* 6 — Sécurité comptes */}
          <Section icon={Fingerprint} title={t(`${s}.securiteComptes.title`)} id="securite-comptes">
            <ul className="list-disc pl-5 space-y-2">
              {(["i1", "i2", "i3", "i4", "i5", "i6"] as const).map((k) => (
                <li key={k}>{t.rich(`${s}.securiteComptes.items.${k}`, tags)}</li>
              ))}
            </ul>
          </Section>

          {/* 7 — Sanctions */}
          <Section icon={Ban} title={t(`${s}.sanctions.title`)} id="sanctions">
            <p>{t(`${s}.sanctions.intro`)}</p>
            <div className="space-y-2 mt-2">
              {([
                { key: "l1", color: "bg-amber-50 border-amber-200 text-amber-900" },
                { key: "l2", color: "bg-orange-50 border-orange-200 text-orange-900" },
                { key: "l3", color: "bg-red-50 border-red-200 text-red-900" },
                { key: "l4", color: "bg-red-100 border-red-300 text-red-900" },
              ] as const).map((item) => (
                <div key={item.key} className={`rounded-xl p-4 border ${item.color}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold">{t(`${s}.sanctions.levels.${item.key}.level`)}</span>
                    <span className="font-semibold text-sm">— {t(`${s}.sanctions.levels.${item.key}.action`)}</span>
                  </div>
                  <p className="text-sm opacity-80">{t(`${s}.sanctions.levels.${item.key}.desc`)}</p>
                </div>
              ))}
            </div>

            <p className="mt-4">{t.rich(`${s}.sanctions.automatic`, tags)}</p>

            <p>{t.rich(`${s}.sanctions.appeal`, tags)}</p>
          </Section>

          {/* 8 — Signalement */}
          <Section icon={Bell} title={t(`${s}.signalement.title`)} id="signalement">
            <p>{t(`${s}.signalement.intro`)}</p>
            <div className="space-y-3">
              {(["app", "email", "chat"] as const).map((k) => (
                <div key={k} className="flex gap-3 items-start bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <div className="h-2 w-2 rounded-full bg-[#F15412] mt-1.5 flex-shrink-0" />
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">{t(`${s}.signalement.methods.${k}.method`)}</p>
                    <p className="text-sm text-gray-600">{t.rich(`${s}.signalement.methods.${k}.desc`, tags)}</p>
                  </div>
                </div>
              ))}
            </div>

            <p>{t.rich(`${s}.signalement.confidential`, tags)}</p>
          </Section>

          {/* 9 — Protection données */}
          <Section icon={Eye} title={t(`${s}.protectionDonnees.title`)} id="protection-donnees">
            <p>{t.rich(`${s}.protectionDonnees.p1`, tags)}</p>
            <ul className="list-disc pl-5 space-y-1">
              {(["i1", "i2", "i3", "i4"] as const).map((k) => (
                <li key={k}>{t.rich(`${s}.protectionDonnees.items.${k}`, tags)}</li>
              ))}
            </ul>
          </Section>

          {/* 10 — Contact */}
          <Section icon={Mail} title={t(`${s}.contactFraude.title`)} id="contact-fraude">
            <p>{t(`${s}.contactFraude.intro`)}</p>
            <div className="bg-gray-50 rounded-xl p-5 border border-gray-100 space-y-1.5 text-sm">
              <p><strong>{t(`${s}.contactFraude.team`)}</strong></p>
              <p>{t.rich(`${s}.contactFraude.email`, tags)}</p>
              <p>{t.rich(`${s}.contactFraude.dpo`, tags)}</p>
              <p>{t.rich(`${s}.contactFraude.chat`, tags)}</p>
            </div>
          </Section>
        </div>

        {/* ── Cross-links ── */}
        <div className="mt-16 pt-8 border-t border-gray-200">
          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              href="/politique-de-confidentialite"
              className="flex-1 flex items-center gap-3 p-4 rounded-xl bg-gray-50 border border-gray-100 hover:border-orange-200 hover:bg-orange-50/30 transition-all group"
            >
              <Shield size={20} className="text-gray-400 group-hover:text-[#F15412] transition-colors" />
              <div>
                <p className="text-sm font-semibold text-gray-900">{t("antiFraud.crossLinks.privacy.title")}</p>
                <p className="text-xs text-gray-500">{t("antiFraud.crossLinks.privacy.desc")}</p>
              </div>
            </Link>
            <Link
              href="/politique-livraison-retours"
              className="flex-1 flex items-center gap-3 p-4 rounded-xl bg-gray-50 border border-gray-100 hover:border-orange-200 hover:bg-orange-50/30 transition-all group"
            >
              <AlertTriangle size={20} className="text-gray-400 group-hover:text-[#F15412] transition-colors" />
              <div>
                <p className="text-sm font-semibold text-gray-900">{t("antiFraud.crossLinks.delivery.title")}</p>
                <p className="text-xs text-gray-500">{t("antiFraud.crossLinks.delivery.desc")}</p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

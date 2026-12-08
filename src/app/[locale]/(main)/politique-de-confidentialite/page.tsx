import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Shield, Lock, Eye, Database, UserCheck, Bell, FileText, Scale } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import {
  LEGAL_LINK,
  LegalLastUpdated,
  LegalTranslationNotice,
  externalLink,
  legalMetadata,
  legalTags,
  mailLink,
} from "../conditions-generales/_legal/legal-text";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return legalMetadata("privacy", "/politique-de-confidentialite", locale);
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

/* ── Table of Contents ── */
const tocItems = [
  { id: "responsable", key: "responsable" },
  { id: "collecte", key: "collecte" },
  { id: "finalites", key: "finalites" },
  { id: "base-legale", key: "baseLegale" },
  { id: "partage", key: "partage" },
  { id: "securite", key: "securite" },
  { id: "duree", key: "duree" },
  { id: "droits", key: "droits" },
  { id: "cookies", key: "cookies" },
  { id: "mineurs", key: "mineurs" },
  { id: "modifications", key: "modifications" },
  { id: "contact", key: "contact" },
] as const;

const dataGroups = [
  { key: "identification", box: "bg-orange-50/50 rounded-xl p-5 border border-orange-100", items: ["privacy.sections.collecte.identification.i1", "privacy.sections.collecte.identification.i2", "privacy.sections.collecte.identification.i3", "privacy.sections.collecte.identification.i4", "privacy.sections.collecte.identification.i5"] },
  { key: "orders", box: "bg-blue-50/50 rounded-xl p-5 border border-blue-100", items: ["privacy.sections.collecte.orders.i1", "privacy.sections.collecte.orders.i2", "privacy.sections.collecte.orders.i3", "privacy.sections.collecte.orders.i4", "privacy.sections.collecte.orders.i5"] },
  { key: "technical", box: "bg-green-50/50 rounded-xl p-5 border border-green-100", items: ["privacy.sections.collecte.technical.i1", "privacy.sections.collecte.technical.i2", "privacy.sections.collecte.technical.i3", "privacy.sections.collecte.technical.i4"] },
  { key: "sellers", box: "bg-purple-50/50 rounded-xl p-5 border border-purple-100", items: ["privacy.sections.collecte.sellers.i1", "privacy.sections.collecte.sellers.i2", "privacy.sections.collecte.sellers.i3", "privacy.sections.collecte.sellers.i4"] },
] as const;

const purposeRows = ["r1", "r2", "r3", "r4", "r5", "r6", "r7", "r8", "r9"] as const;
const securityMeasures = ["tls", "hash", "locking", "token", "pii", "rateLimit", "audit", "idempotency"] as const;
const retentionRows = ["r1", "r2", "r3", "r4", "r5", "r6", "r7", "r8"] as const;
const rights = ["access", "rectification", "erasure", "objection", "portability", "withdrawal"] as const;
const aesAuthorities = ["bf", "ml", "ne"] as const;
const cedeaoAuthorities = ["ci", "sn", "bj", "tg", "gw"] as const;
const cookieRows = ["essential", "analytics", "marketing"] as const;

const tags = {
  ...legalTags,
  bw: (chunks: ReactNode) => <strong className="text-white">{chunks}</strong>,
  mailStrong: mailLink(`${LEGAL_LINK} font-medium`),
  cil: externalLink("https://www.cil.bf", LEGAL_LINK, true),
  artci: externalLink("https://www.artci.ci", LEGAL_LINK, true),
  cdp: externalLink("https://www.cdp.sn", LEGAL_LINK, true),
  apdp: externalLink("https://apdp.bj", LEGAL_LINK, true),
  ipdcp: externalLink("https://ipdcp.tg", LEGAL_LINK, true),
};

export default function PrivacyPolicyPage() {
  const t = useTranslations("legal");
  const p = (key: Parameters<typeof t.rich>[0]) => t.rich(key, tags);

  return (
    <article className="min-h-screen bg-white">
      {/* ── Hero ── */}
      <div className="relative bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }} />
        <div className="relative max-w-4xl mx-auto px-4 py-16 md:py-24 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-sm text-white/80 text-sm mb-6">
            <Shield size={14} />
            <LegalLastUpdated />
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-4 tracking-tight">
            {t("privacy.hero.title")}
          </h1>
          <p className="text-lg text-gray-300 max-w-2xl mx-auto leading-relaxed">
            {p("privacy.hero.intro")}
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-10 md:py-16">
        <LegalTranslationNotice />

        {/* ── Table of Contents ── */}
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
                  {t(`privacy.toc.${item.key}`)}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/* ── Content ── */}
        <div className="space-y-12">
          {/* 1 — Responsable */}
          <Section icon={UserCheck} title={t("privacy.sections.responsable.title")} id="responsable">
            <p>{p("privacy.sections.responsable.p1")}</p>
            <div className="bg-gray-50 rounded-xl p-5 border border-gray-100 space-y-1.5">
              <p className="font-semibold text-gray-900">{t("privacy.sections.responsable.company")}</p>
              <p>{p("privacy.sections.responsable.address")}</p>
              <p>{p("privacy.sections.responsable.zone")}</p>
              <p>{p("privacy.sections.responsable.dpo")}</p>
            </div>
            <p>{p("privacy.sections.responsable.p2")}</p>
          </Section>

          {/* 2 — Données collectées */}
          <Section icon={Database} title={t("privacy.sections.collecte.title")} id="collecte">
            <p>{t("privacy.sections.collecte.intro")}</p>

            <div className="space-y-4">
              {dataGroups.map((group) => (
                <div key={group.key} className={group.box}>
                  <h3 className="font-semibold text-gray-900 mb-2">{t(`privacy.sections.collecte.${group.key}.title`)}</h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm">
                    {group.items.map((item) => (
                      <li key={item}>{p(item)}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Section>

          {/* 3 — Finalités */}
          <Section icon={Eye} title={t("privacy.sections.finalites.title")} id="finalites">
            <p>{t("privacy.sections.finalites.intro")}</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="text-left py-3 pr-4 font-semibold text-gray-900">{t("privacy.sections.finalites.headPurpose")}</th>
                    <th className="text-left py-3 pr-4 font-semibold text-gray-900">{t("privacy.sections.finalites.headBasis")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {purposeRows.map((row) => (
                    <tr key={row}>
                      <td className="py-2.5 pr-4">{t(`privacy.sections.finalites.rows.${row}.purpose`)}</td>
                      <td className="py-2.5">{t(`privacy.sections.finalites.rows.${row}.basis`)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          {/* 4 — Base légale */}
          <Section icon={Scale} title={t("privacy.sections.baseLegale.title")} id="base-legale">
            <p>{p("privacy.sections.baseLegale.intro")}</p>
            <ul className="list-disc pl-5 space-y-2">
              {(["i1", "i2", "i3", "i4"] as const).map((item) => (
                <li key={item}>{p(`privacy.sections.baseLegale.${item}`)}</li>
              ))}
            </ul>
          </Section>

          {/* 5 — Partage */}
          <Section icon={UserCheck} title={t("privacy.sections.partage.title")} id="partage">
            <p>{p("privacy.sections.partage.intro")}</p>
            <ul className="list-disc pl-5 space-y-2">
              {(["i1", "i2", "i3", "i4"] as const).map((item) => (
                <li key={item}>{p(`privacy.sections.partage.${item}`)}</li>
              ))}
            </ul>
            <div className="bg-amber-50 rounded-xl p-4 border border-amber-200 text-sm">
              <p className="font-semibold text-amber-900 mb-1 flex items-center gap-1.5">
                <Lock size={14} aria-hidden="true" />
                {t("privacy.sections.partage.transfersTitle")}
              </p>
              <p className="text-amber-800">{p("privacy.sections.partage.transfersText")}</p>
            </div>
          </Section>

          {/* 6 — Sécurité */}
          <Section icon={Lock} title={t("privacy.sections.securite.title")} id="securite">
            <p>{t("privacy.sections.securite.intro")}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {securityMeasures.map((key) => (
                <div key={key} className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <p className="font-semibold text-gray-900 text-sm mb-1">{t(`privacy.sections.securite.measures.${key}.label`)}</p>
                  <p className="text-xs text-gray-600">{t(`privacy.sections.securite.measures.${key}.desc`)}</p>
                </div>
              ))}
            </div>
          </Section>

          {/* 7 — Durée de conservation */}
          <Section icon={FileText} title={t("privacy.sections.duree.title")} id="duree">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="text-left py-3 pr-4 font-semibold text-gray-900">{t("privacy.sections.duree.headCategory")}</th>
                    <th className="text-left py-3 font-semibold text-gray-900">{t("privacy.sections.duree.headDuration")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {retentionRows.map((row) => (
                    <tr key={row}>
                      <td className="py-2.5 pr-4">{t(`privacy.sections.duree.rows.${row}.category`)}</td>
                      <td className="py-2.5">{t(`privacy.sections.duree.rows.${row}.duration`)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          {/* 8 — Droits */}
          <Section icon={UserCheck} title={t("privacy.sections.droits.title")} id="droits">
            <p>{p("privacy.sections.droits.intro")}</p>
            <div className="space-y-3">
              {rights.map((key) => (
                <div key={key} className="flex gap-3 items-start bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <div className="h-2 w-2 rounded-full bg-[#F15412] mt-1.5 flex-shrink-0" />
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">{t(`privacy.sections.droits.rights.${key}.right`)}</p>
                    <p className="text-sm text-gray-600">{t(`privacy.sections.droits.rights.${key}.desc`)}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-gray-50 rounded-xl p-5 border border-gray-100 mt-4 space-y-2">
              <p className="font-semibold text-gray-900 text-sm">{t("privacy.sections.droits.howTitle")}</p>
              <p className="text-sm">{t.rich("privacy.sections.droits.howText", { ...tags, mail: tags.mailStrong })}</p>
              <p className="text-sm">{p("privacy.sections.droits.authority")}</p>
              <p className="text-xs font-semibold text-gray-700 mt-2">{t("privacy.sections.droits.aesTitle")}</p>
              <ul className="text-sm text-gray-600 space-y-1">
                {aesAuthorities.map((key) => (
                  <li key={key}>• {p(`privacy.sections.droits.aes.${key}`)}</li>
                ))}
              </ul>
              <p className="text-xs font-semibold text-gray-700 mt-3">{t("privacy.sections.droits.cedeaoTitle")}</p>
              <ul className="text-sm text-gray-600 space-y-1">
                {cedeaoAuthorities.map((key) => (
                  <li key={key}>• {p(`privacy.sections.droits.cedeao.${key}`)}</li>
                ))}
              </ul>
            </div>
          </Section>

          {/* 9 — Cookies */}
          <Section icon={Eye} title={t("privacy.sections.cookies.title")} id="cookies">
            <p>{t("privacy.sections.cookies.p1")}</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="text-left py-3 pr-4 font-semibold text-gray-900">{t("privacy.sections.cookies.headType")}</th>
                    <th className="text-left py-3 pr-4 font-semibold text-gray-900">{t("privacy.sections.cookies.headPurpose")}</th>
                    <th className="text-left py-3 font-semibold text-gray-900">{t("privacy.sections.cookies.headDuration")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {cookieRows.map((row) => (
                    <tr key={row}>
                      <td className="py-2.5 pr-4">{t(`privacy.sections.cookies.rows.${row}.type`)}</td>
                      <td className="py-2.5 pr-4">{t(`privacy.sections.cookies.rows.${row}.purpose`)}</td>
                      <td className="py-2.5">{t(`privacy.sections.cookies.rows.${row}.duration`)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>{t("privacy.sections.cookies.p2")}</p>
          </Section>

          {/* 10 — Mineurs */}
          <Section icon={Shield} title={t("privacy.sections.mineurs.title")} id="mineurs">
            <p>{p("privacy.sections.mineurs.p1")}</p>
          </Section>

          {/* 11 — Modifications */}
          <Section icon={Bell} title={t("privacy.sections.modifications.title")} id="modifications">
            <p>{p("privacy.sections.modifications.p1")}</p>
            <p>{t("privacy.sections.modifications.p2")}</p>
          </Section>

          {/* 12 — Contact */}
          <Section icon={UserCheck} title={t("privacy.sections.contact.title")} id="contact">
            <p>{t("privacy.sections.contact.intro")}</p>
            <div className="bg-gray-50 rounded-xl p-5 border border-gray-100 space-y-1.5 text-sm">
              <p><strong>{t("privacy.sections.contact.dpoTitle")}</strong></p>
              <p>{p("privacy.sections.contact.email")}</p>
              <p>{t("privacy.sections.contact.address")}</p>
            </div>
          </Section>
        </div>

        {/* ── Legal references ── */}
        <div className="mt-16 pt-8 border-t border-gray-200">
          <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">{t("common.legalReferences")}</h3>
          <ul className="space-y-1.5 text-xs text-gray-500">
            <li><strong className="text-gray-700">{t("privacy.references.panAfricanTitle")}</strong></li>
            <li>• {t("privacy.references.malabo")}</li>
            <li>• {t("privacy.references.audcg")}</li>
            <li className="pt-2"><strong className="text-gray-700">{t("privacy.references.cedeaoTitle")}</strong></li>
            <li>• {t("privacy.references.cedeaoData")}</li>
            <li>• {t("privacy.references.cedeaoTransactions")}</li>
            <li className="pt-2"><strong className="text-gray-700">{t("privacy.references.aesTitle")}</strong></li>
            <li>• {t("privacy.references.aesTreaty")}</li>
            <li>• {t("privacy.references.aesNational")}</li>
            <li className="pt-2"><strong className="text-gray-700">{t("privacy.references.nationalTitle")}</strong></li>
            <li>• {t("privacy.references.nationalAes")}</li>
            <li>• {t("privacy.references.nationalCedeao")}</li>
          </ul>
        </div>
      </div>
    </article>
  );
}

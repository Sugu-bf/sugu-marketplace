import { useTranslations } from "next-intl";
import { Truck, Package, RotateCcw, Clock, MapPin, Shield, AlertTriangle, CreditCard, CheckCircle, XCircle, Mail, Globe, ClipboardList, Lightbulb } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import {
  LegalLastUpdated,
  LegalTranslationNotice,
  legalMetadata,
  legalTags,
} from "../conditions-generales/_legal/legal-text";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return legalMetadata("delivery", "/politique-livraison-retours", locale);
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

const HERO_PATTERN =
  "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")";

const tocItems = [
  { id: "zones", key: "zones" },
  { id: "delais", key: "delais" },
  { id: "frais", key: "frais" },
  { id: "suivi", key: "suivi" },
  { id: "reception", key: "reception" },
  { id: "code-livraison", key: "codeLivraison" },
  { id: "retours", key: "retours" },
  { id: "remboursements", key: "remboursements" },
  { id: "cas-speciaux", key: "casSpeciaux" },
  { id: "contact-livraison", key: "contact" },
] as const;

const zoneRows = [
  { key: "bf", bloc: "aes" },
  { key: "ml", bloc: "aes" },
  { key: "ne", bloc: "aes" },
  { key: "ci", bloc: "cedeao" },
  { key: "sn", bloc: "cedeao" },
  { key: "tg", bloc: "cedeao" },
  { key: "bj", bloc: "cedeao" },
  { key: "gw", bloc: "cedeao" },
  { key: "secondary", bloc: null },
  { key: "rural", bloc: null },
] as const;

const BLOC_CLASS = { aes: "text-orange-700", cedeao: "text-blue-700" } as const;

const statuses = [
  { key: "pending", color: "bg-gray-100 text-gray-700" },
  { key: "confirmed", color: "bg-blue-100 text-blue-700" },
  { key: "processing", color: "bg-indigo-100 text-indigo-700" },
  { key: "packed", color: "bg-purple-100 text-purple-700" },
  { key: "shipped", color: "bg-orange-100 text-orange-700" },
  { key: "delivered", color: "bg-green-100 text-green-700" },
] as const;

const returnReasons = ["wrong", "damaged", "quantity", "nonCompliant"] as const;

export default function DeliveryPolicyPage() {
  const t = useTranslations("legal.delivery");
  const tc = useTranslations("legal.common");

  return (
    <article className="min-h-screen bg-white">
      {/* ── Hero ── */}
      <div className="relative bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: HERO_PATTERN }} />
        <div className="relative max-w-4xl mx-auto px-4 py-16 md:py-24 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-sm text-white/80 text-sm mb-6">
            <Truck size={14} />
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

          {/* 1 — Zones */}
          <Section icon={MapPin} title={t("zones.title")} id="zones">
            <p>{t.rich("zones.p1", legalTags)}</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="text-left py-3 pr-4 font-semibold text-gray-900">{t("zones.table.country")}</th>
                    <th className="text-left py-3 pr-4 font-semibold text-gray-900">{t("zones.table.bloc")}</th>
                    <th className="text-left py-3 pr-4 font-semibold text-gray-900">{t("zones.table.zone")}</th>
                    <th className="text-left py-3 pr-4 font-semibold text-gray-900">{t("zones.table.coverage")}</th>
                    <th className="text-left py-3 font-semibold text-gray-900">{t("zones.table.delay")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {zoneRows.map((row) => (
                    <tr key={row.key}>
                      <td className="py-2.5 pr-4">{t(`zones.rows.${row.key}.country`)}</td>
                      <td className="py-2.5 pr-4">
                        {row.bloc ? (
                          <span className={`text-xs font-semibold ${BLOC_CLASS[row.bloc]}`}>{t(`zones.blocs.${row.bloc}`)}</span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-2.5 pr-4">{t(`zones.rows.${row.key}.zone`)}</td>
                      <td className="py-2.5 pr-4">{t(`zones.rows.${row.key}.coverage`)}</td>
                      <td className="py-2.5">{t(`zones.rows.${row.key}.delay`)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-gray-500">{t("zones.availability")}</p>
            <div className="bg-blue-50 rounded-xl p-4 border border-blue-200 text-sm">
              <p className="font-semibold text-blue-900 mb-1 flex items-center gap-1.5">
                <Globe size={14} aria-hidden="true" />
                {t("zones.crossBorder.title")}
              </p>
              <p className="text-blue-800">{t.rich("zones.crossBorder.text", legalTags)}</p>
            </div>
          </Section>

          {/* 2 — Délais */}
          <Section icon={Clock} title={t("delais.title")} id="delais">
            <p>{t.rich("delais.p1", legalTags)}</p>
            <div className="bg-blue-50 rounded-xl p-4 border border-blue-200 text-sm">
              <p className="font-semibold text-blue-900 mb-1 flex items-center gap-1.5">
                <ClipboardList size={14} aria-hidden="true" />
                {t("delais.reminder.title")}
              </p>
              <p className="text-blue-800">{t.rich("delais.reminder.text", legalTags)}</p>
            </div>
            <p>{t("delais.p2")}</p>
            <p>{t.rich("delais.p3", legalTags)}</p>
          </Section>

          {/* 3 — Frais */}
          <Section icon={CreditCard} title={t("frais.title")} id="frais">
            <p>{t("frais.intro")}</p>
            <ul className="list-disc pl-5 space-y-1">
              {(["i1", "i2", "i3", "i4"] as const).map((k) => (
                <li key={k}>{t.rich(`frais.items.${k}`, legalTags)}</li>
              ))}
            </ul>
            <p>{t.rich("frais.p1", legalTags)}</p>
            <div className="bg-green-50 rounded-xl p-4 border border-green-200 text-sm">
              <p className="font-semibold text-green-900 mb-1 flex items-center gap-1.5">
                <Lightbulb size={14} aria-hidden="true" />
                {t("frais.tip.title")}
              </p>
              <p className="text-green-800">{t.rich("frais.tip.text", legalTags)}</p>
            </div>
          </Section>

          {/* 4 — Suivi */}
          <Section icon={Package} title={t("suivi.title")} id="suivi">
            <p>{t.rich("suivi.p1", legalTags)}</p>
            <ul className="list-disc pl-5 space-y-1">
              {(["i1", "i2", "i3"] as const).map((k) => (
                <li key={k}>{t.rich(`suivi.items.${k}`, legalTags)}</li>
              ))}
            </ul>
            <p>{t("suivi.statusesIntro")}</p>
            <div className="space-y-2 mt-2">
              {statuses.map((item) => (
                <div key={item.key} className="flex items-center gap-3">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${item.color}`}>
                    {t(`suivi.statuses.${item.key}.label`)}
                  </span>
                  <span className="text-sm text-gray-600">{t(`suivi.statuses.${item.key}.desc`)}</span>
                </div>
              ))}
            </div>
          </Section>

          {/* 5 — Réception et vérification */}
          <Section icon={CheckCircle} title={t("reception.title")} id="reception">
            <p>{t.rich("reception.intro", legalTags)}</p>

            <div className="space-y-4 mt-4">
              <div className="bg-orange-50 rounded-xl p-5 border border-orange-200">
                <div className="flex items-center gap-2 mb-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F15412] text-white text-xs font-bold">1</span>
                  <h4 className="font-bold text-gray-900">{t("reception.step1.title")}</h4>
                </div>
                <p className="text-sm text-gray-700">{t.rich("reception.step1.text", legalTags)}</p>
                <div className="mt-3 flex gap-3 text-sm">
                  <div className="flex items-center gap-1.5 text-green-700">
                    <CheckCircle size={14} />
                    <span>{t("reception.step1.accept")}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-red-600">
                    <XCircle size={14} />
                    <span>{t("reception.step1.refuse")}</span>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 rounded-xl p-5 border border-blue-200">
                <div className="flex items-center gap-2 mb-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-white text-xs font-bold">2</span>
                  <h4 className="font-bold text-gray-900">{t("reception.step2.title")}</h4>
                </div>
                <p className="text-sm text-gray-700">{t.rich("reception.step2.text", legalTags)}</p>
              </div>

              <div className="bg-green-50 rounded-xl p-5 border border-green-200">
                <div className="flex items-center gap-2 mb-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-green-600 text-white text-xs font-bold">3</span>
                  <h4 className="font-bold text-gray-900">{t("reception.step3.title")}</h4>
                </div>
                <p className="text-sm text-gray-700">{t.rich("reception.step3.text", legalTags)}</p>
              </div>
            </div>

            <div className="bg-amber-50 rounded-xl p-4 border border-amber-200 text-sm mt-4">
              <p className="font-semibold text-amber-900 mb-1 flex items-center gap-1.5">
                <AlertTriangle size={14} aria-hidden="true" />
                {t("reception.warning.title")}
              </p>
              <p className="text-amber-800">{t.rich("reception.warning.text", legalTags)}</p>
            </div>
          </Section>

          {/* 6 — Code de livraison */}
          <Section icon={Shield} title={t("codeLivraison.title")} id="code-livraison">
            <p>{t("codeLivraison.intro")}</p>
            <ul className="list-disc pl-5 space-y-2">
              {(["i1", "i2", "i3", "i4", "i5"] as const).map((k) => (
                <li key={k}>{t.rich(`codeLivraison.items.${k}`, legalTags)}</li>
              ))}
            </ul>
          </Section>

          {/* 7 — Retours */}
          <Section icon={RotateCcw} title={t("retours.title")} id="retours">
            <Sub title={t("retours.reasons.title")}>
              <p>{t("retours.reasons.intro")}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                {returnReasons.map((key) => (
                  <div key={key} className="bg-red-50 rounded-xl p-3 border border-red-100">
                    <p className="font-semibold text-red-900 text-sm">{t(`retours.reasons.${key}.label`)}</p>
                    <p className="text-xs text-red-700">{t(`retours.reasons.${key}.desc`)}</p>
                  </div>
                ))}
              </div>
            </Sub>

            <Sub title={t("retours.procedure.title")}>
              <p>{t("retours.procedure.intro")}</p>
              <ol className="list-decimal pl-5 space-y-2">
                {(["i1", "i2", "i3", "i4", "i5"] as const).map((k) => (
                  <li key={k}>{t.rich(`retours.procedure.items.${k}`, legalTags)}</li>
                ))}
              </ol>
            </Sub>

            <Sub title={t("retours.deadline.title")}>
              <p>{t.rich("retours.deadline.text", legalTags)}</p>
            </Sub>

            <Sub title={t("retours.nonReturnable.title")}>
              <p>{t("retours.nonReturnable.intro")}</p>
              <ul className="list-disc pl-5 space-y-1">
                {(["i1", "i2", "i3", "i4"] as const).map((k) => (
                  <li key={k}>{t(`retours.nonReturnable.items.${k}`)}</li>
                ))}
              </ul>
            </Sub>
          </Section>

          {/* 8 — Remboursements */}
          <Section icon={CreditCard} title={t("remboursements.title")} id="remboursements">
            <Sub title={t("remboursements.process.title")}>
              <p>{t("remboursements.process.intro")}</p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b-2 border-gray-200">
                      <th className="text-left py-3 pr-4 font-semibold text-gray-900">{t("remboursements.process.table.initial")}</th>
                      <th className="text-left py-3 pr-4 font-semibold text-gray-900">{t("remboursements.process.table.refund")}</th>
                      <th className="text-left py-3 font-semibold text-gray-900">{t("remboursements.process.table.delay")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {(["cod", "momo"] as const).map((k) => (
                      <tr key={k}>
                        <td className="py-2.5 pr-4">{t(`remboursements.process.rows.${k}.initial`)}</td>
                        <td className="py-2.5 pr-4">{t(`remboursements.process.rows.${k}.refund`)}</td>
                        <td className="py-2.5">{t(`remboursements.process.rows.${k}.delay`)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Sub>

            <Sub title={t("remboursements.amount.title")}>
              <p>{t.rich("remboursements.amount.text", legalTags)}</p>
            </Sub>
          </Section>

          {/* 9 — Cas spéciaux */}
          <Section icon={AlertTriangle} title={t("casSpeciaux.title")} id="cas-speciaux">
            <Sub title={t("casSpeciaux.absent.title")}>
              <p>{t("casSpeciaux.absent.text")}</p>
            </Sub>

            <Sub title={t("casSpeciaux.damaged.title")}>
              <p>{t.rich("casSpeciaux.damaged.text", legalTags)}</p>
            </Sub>

            <Sub title={t("casSpeciaux.change.title")}>
              <p>{t.rich("casSpeciaux.change.text", legalTags)}</p>
            </Sub>
          </Section>

          {/* 10 — Contact */}
          <Section icon={Mail} title={t("contact.title")} id="contact-livraison">
            <p>{t("contact.intro")}</p>
            <div className="bg-gray-50 rounded-xl p-5 border border-gray-100 space-y-1.5 text-sm">
              <p><strong>{t("contact.team")}</strong></p>
              <p>{t.rich("contact.email", legalTags)}</p>
              <p>{t.rich("contact.chat", legalTags)}</p>
            </div>
          </Section>
        </div>

        {/* ── Cross-links ── */}
        <div className="mt-16 pt-8 border-t border-gray-200">
          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              href="/conditions-generales"
              className="flex-1 flex items-center gap-3 p-4 rounded-xl bg-gray-50 border border-gray-100 hover:border-orange-200 hover:bg-orange-50/30 transition-all group"
            >
              <Shield size={20} className="text-gray-400 group-hover:text-[#F15412] transition-colors" />
              <div>
                <p className="text-sm font-semibold text-gray-900">{t("crossLinks.terms.title")}</p>
                <p className="text-xs text-gray-500">{t("crossLinks.terms.desc")}</p>
              </div>
            </Link>
            <Link
              href="/politique-anti-fraude"
              className="flex-1 flex items-center gap-3 p-4 rounded-xl bg-gray-50 border border-gray-100 hover:border-orange-200 hover:bg-orange-50/30 transition-all group"
            >
              <AlertTriangle size={20} className="text-gray-400 group-hover:text-[#F15412] transition-colors" />
              <div>
                <p className="text-sm font-semibold text-gray-900">{t("crossLinks.antiFraud.title")}</p>
                <p className="text-xs text-gray-500">{t("crossLinks.antiFraud.desc")}</p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

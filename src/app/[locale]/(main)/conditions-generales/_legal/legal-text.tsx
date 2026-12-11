/**
 * Outils partagés par les quatre pages juridiques (conditions générales,
 * confidentialité, anti-fraude, livraison et retours).
 *
 * Les textes vivent dans l'espace de noms « legal » (messages/<langue>/legal.json),
 * rendus avec t.rich et les balises ci-dessous :
 *   <b>…</b>     gras
 *   <code>…</code> code (numéro de commande…)
 *   <mail>adresse@feredia.com</mail>  lien mailto: vers l'adresse écrite
 *   <chat>…</chat>  lien vers le chat support
 * Une page ajoute ses propres liens avec pageLink / externalLink.
 */
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Globe } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/i18n/format";
import type { Locale } from "@/i18n/locales";
import { createMetadata } from "@/lib/metadata";

export const LEGAL_LINK = "text-[#F15412] hover:underline";

/** Date de dernière mise à jour des textes juridiques (8 mars 2026). */
export const LEGAL_LAST_UPDATED = "2026-03-08T12:00:00Z";

function plainText(chunks: ReactNode): string {
  if (Array.isArray(chunks)) return chunks.map(plainText).join("");
  return typeof chunks === "string" || typeof chunks === "number" ? String(chunks) : "";
}

/** Lien interne localisé (Link de @/i18n/navigation). */
export function pageLink(href: string, className = LEGAL_LINK) {
  function PageLink(chunks: ReactNode) {
    return (
      <Link href={href} className={className}>
        {chunks}
      </Link>
    );
  }
  return PageLink;
}

/** Lien vers un autre site. */
export function externalLink(href: string, className = LEGAL_LINK, newTab = false) {
  function ExternalLink(chunks: ReactNode) {
    return (
      <a href={href} className={className} {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {chunks}
      </a>
    );
  }
  return ExternalLink;
}

/** Lien mailto: vers l'adresse écrite entre les balises. */
export function mailLink(className = LEGAL_LINK) {
  function MailLink(chunks: ReactNode) {
    return (
      <a href={`mailto:${plainText(chunks)}`} className={className}>
        {chunks}
      </a>
    );
  }
  return MailLink;
}

/** Balises communes à tous les textes juridiques. */
export const legalTags = {
  b: (chunks: ReactNode) => <strong>{chunks}</strong>,
  code: (chunks: ReactNode) => <code className="bg-gray-100 px-1.5 py-0.5 rounded text-sm">{chunks}</code>,
  mail: mailLink(),
  chat: pageLink("/support-chat"),
};

/** « Dernière mise à jour : 8 mars 2026 » dans la langue de la page. */
export function LegalLastUpdated() {
  const t = useTranslations("legal.common");
  const locale = useLocale();
  return <span>{t("lastUpdated", { date: formatDate(LEGAL_LAST_UPDATED, { locale }) })}</span>;
}

/** Avertissement affiché uniquement hors français : la version française fait foi. */
export function LegalTranslationNotice() {
  const t = useTranslations("legal.common");
  const locale = useLocale();
  if (locale === "fr") return null;
  return (
    <p
      role="note"
      className="mb-8 flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900"
    >
      <Globe size={16} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
      <span>{t("translationNotice")}</span>
    </p>
  );
}

type LegalPage = "terms" | "privacy" | "antiFraud" | "delivery";

/** Métadonnées d'une page juridique : legal.<page>.meta.{title,description,ogTitle,ogDescription}. */
export async function legalMetadata(page: LegalPage, path: string, locale: Locale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "legal" });
  const base = createMetadata({
    title: t(`${page}.meta.title`),
    description: t(`${page}.meta.description`),
    path,
    locale,
    type: "article",
  });
  return {
    ...base,
    openGraph: {
      ...base.openGraph,
      title: t(`${page}.meta.ogTitle`),
      description: t(`${page}.meta.ogDescription`),
      type: "article",
    },
  };
}

"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LanguageSwitcher } from "@/features/i18n/LanguageSwitcher";
import { ConsentPreferencesButton } from "@/features/consent/components/ConsentBanner";
import { META_PIXEL_ID } from "@/lib/constants";
import {
  Mail,
  ArrowUp,
  ChevronDown,
} from "@/components/icons";
import { CONTACT } from "@/lib/constants";

/** Labels are keys of nav.footer (translated at render). */
const footerColumns = [
  {
    title: "about.title",
    links: [
      { label: "about.stores", href: "/stores" },
      { label: "about.suppliers", href: "/fournisseurs" },
      { label: "about.sellerSpace", href: "/vendeurs" },
      { label: "about.deliveryAgencies", href: "/agences-de-livraison" },
      { label: "about.becomeCourier", href: "/coursiers" },
      { label: "about.sugupay", href: "/sugupay" },
      { label: "about.contact", href: "/help" },
    ],
  },
  {
    title: "support.title",
    links: [
      { label: "support.helpCenter", href: "/help" },
      { label: "support.chat", href: "/support-chat" },
      { label: "support.contact", href: "/help" },
      { label: "support.reportAbuse", href: "/help" },
      { label: "support.reportOrder", href: "/help" },
      { label: "support.shippingReturns", href: "/politique-livraison-retours" },
    ],
  },
  {
    title: "account.title",
    links: [
      { label: "account.account", href: "/account" },
      { label: "account.orders", href: "/account/orders" },
      { label: "account.cart", href: "/cart" },
      { label: "account.addresses", href: "/account/addresses" },
      { label: "account.payments", href: "/account/payments" },
      { label: "account.coupons", href: "/account/coupons" },
      { label: "account.wishlist", href: "/account/wishlist" },
    ],
  },
  {
    title: "info.title",
    links: [
      { label: "info.terms", href: "/conditions-generales" },
      { label: "info.privacy", href: "/politique-de-confidentialite" },
      { label: "info.shippingReturns", href: "/politique-livraison-retours" },
      { label: "info.antiFraud", href: "/politique-anti-fraude" },
      { label: "info.becomeSeller", href: "/vendeurs" },
    ],
  },
] as const;

type FooterColumnDef = (typeof footerColumns)[number];
type FooterLink = FooterColumnDef["links"][number];

const socialLinks = [
  { name: "Facebook", icon: "f", href: "https://facebook.com/sugu" },
  { name: "Twitter", icon: "𝕏", href: "https://twitter.com/sugu" },
  { name: "Google", icon: "G", href: "https://google.com/search?q=sugu" },
  { name: "LinkedIn", icon: "in", href: "https://linkedin.com/company/sugu" },
];

const paymentMethods = [
  { name: "Wave", src: "/payments/wave.png" },
  { name: "Orange Money", src: "/payments/orange.png" },
  { name: "Moov Money", src: "/payments/moov.png" },
  { name: "Telecel Money", src: "/payments/telecel.png" },
];

/* ── Collapsible Link Column (mobile accordion) ── */

function FooterColumn({ title, links }: { title: FooterColumnDef["title"]; links: readonly FooterLink[] }) {
  const t = useTranslations("nav.footer");
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-gray-100 md:border-b-0">
      {/* Header — clickable on mobile, static on md+ */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between py-3 md:py-0 md:mb-4 md:cursor-default"
        aria-expanded={open}
      >
        <h4 className="text-sm font-bold text-gray-900">{t(title)}</h4>
        <ChevronDown
          size={16}
          className={`text-gray-400 transition-transform duration-300 md:hidden ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Links — toggle on mobile, always visible on md+ */}
      <ul
        className={`space-y-2.5 overflow-hidden transition-all duration-300 md:!max-h-none md:!opacity-100 md:!pb-0 ${
          open ? "max-h-[500px] opacity-100 pb-4" : "max-h-0 opacity-0"
        }`}
      >
        {links.map((link) => (
          <li key={link.label}>
            <Link
              href={link.href}
              className="text-sm text-gray-500 hover:text-[#F15412] transition-colors duration-200"
            >
              {t(link.label)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── Footer Component ── */

export default function Footer() {
  const t = useTranslations("nav.footer");
  const [loaded, setLoaded] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const handleScroll = useCallback(() => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(scrollTop / docHeight, 1) : 0;
    setScrollProgress(progress);
    setShowScrollTop(scrollTop > 300);
  }, []);

  useEffect(() => {
    setLoaded(true);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer
      className={`bg-white transition-all duration-700 ${
        loaded ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* ── Main Footer ── */}
      <div className="mx-auto max-w-[1400px] px-4 pt-10 pb-6 sm:pt-12 sm:pb-8 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-0 md:gap-8 lg:gap-6">
          {/* Brand Column */}
          <div className="lg:col-span-2 mb-6 md:mb-0">
            {/* Logo */}
            <div className="flex items-center gap-2 mb-4">
              <span className="text-lg font-extrabold text-gray-900 tracking-tight">
                Feredia
              </span>
            </div>

            <p className="text-sm text-gray-500 leading-relaxed mb-5 max-w-[280px]">
              {t("tagline")}
            </p>

            {/* Contact info */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <Mail size={14} className="text-[#F15412] flex-shrink-0" />
                <a href={`mailto:${CONTACT.email}`} className="text-sm text-gray-600 hover:text-[#F15412]">
                  {CONTACT.email}
                </a>
              </div>
            </div>

            {/* Social Icons — below contact on mobile, separate row on md+ */}
            <div className="flex items-center gap-2.5 mt-6">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F15412] text-white text-xs font-bold transition-all duration-200 hover:bg-[#d94a0f] hover:scale-110 active:scale-95"
                  title={social.name}
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Link Columns — accordion on mobile, grid on md+ */}
          <div className="md:contents">
            {/* Divider above links on mobile */}
            <div className="border-t border-gray-100 md:hidden" />

            {footerColumns.map((col) => (
              <FooterColumn key={col.title} title={col.title} links={col.links} />
            ))}
          </div>
        </div>
      </div>

      {/* ── Bottom Bar ── */}
      <div className="border-t border-gray-200">
        <div className="mx-auto max-w-[1400px] px-4 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Left — copyright */}
          <p className="text-xs text-gray-400 text-center sm:text-left">
            {t("legal", { year: 2026 })}
            {META_PIXEL_ID && (
              <>
                {" · "}
                <ConsentPreferencesButton className="underline hover:text-gray-600" />
              </>
            )}
          </p>

          <LanguageSwitcher variant="full" className="text-xs" />

          {/* Center — (Logo removed) */}
          {/* <div className="hidden sm:flex relative flex-shrink-0">
            <span className="text-sm font-extrabold text-gray-900 tracking-tight">
              Sugu
            </span>
          </div> */}

          {/* Right — payment methods */}
          <div className="flex items-center gap-2 flex-wrap justify-center">
            <span className="text-xs text-gray-400">{t("weAccept")}</span>
            <div className="flex items-center gap-2">
              {paymentMethods.map((pm) => (
                <div
                  key={pm.name}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm border border-gray-200 overflow-hidden transition-all duration-300 hover:scale-110 hover:border-[#F15412]/30"
                  title={pm.name}
                >
                  <Image
                    src={pm.src}
                    alt={pm.name}
                    fill
                    className="object-contain p-1.5"
                    sizes="40px"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Fixed Floating Scroll-to-Top Button ── */}
      <button
        onClick={scrollToTop}
        className={`fixed bottom-6 right-4 sm:right-6 z-50 flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-lg transition-all duration-300 hover:scale-110 active:scale-95 ${
          showScrollTop
            ? "opacity-100 translate-y-0"
            : "opacity-0 translate-y-4 pointer-events-none"
        }`}
        aria-label={t("backToTop")}
      >
        {/* SVG Progress Ring */}
        <svg
          className="absolute inset-0 -rotate-90"
          width="44"
          height="44"
          viewBox="0 0 44 44"
        >
          {/* Background circle */}
          <circle
            cx="22"
            cy="22"
            r="20"
            fill="none"
            stroke="#e5e7eb"
            strokeWidth="2"
          />
          {/* Progress arc */}
          <circle
            cx="22"
            cy="22"
            r="20"
            fill="none"
            stroke="#F15412"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={`${2 * Math.PI * 20}`}
            strokeDashoffset={`${2 * Math.PI * 20 * (1 - scrollProgress)}`}
            className="transition-all duration-150"
          />
        </svg>
        <ArrowUp size={16} className="text-[#F15412] relative z-10" />
      </button>
    </footer>
  );
}

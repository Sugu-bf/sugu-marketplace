import { ArrowRight, Store } from "@/components/icons";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

/**
 * CTA banner encouraging visitors to become sellers on SUGU.
 * Server component.
 */
export default function BecomeSellerCTA() {
  const t = useTranslations("catalog.stores.becomeSeller");
  return (
    <div className="rounded-2xl bg-gradient-to-r from-primary to-primary-dark p-8 sm:p-10 animate-fade-slide-up">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Store size={22} className="text-white" />
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              {t("title")}
            </h2>
          </div>
          <p className="text-sm text-white/80 mt-1">
            {t("text")}
          </p>
        </div>
        <Link
          href="/vendor/register"
          className="rounded-full bg-white text-foreground px-6 py-3 text-sm font-bold hover:bg-gray-100 transition-colors inline-flex items-center gap-2 flex-shrink-0"
        >
          {t("cta")}
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}

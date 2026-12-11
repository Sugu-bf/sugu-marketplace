import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { MapPin, ArrowRight } from "@/components/icons";
import type { SupplierListItem } from "../models/supplier";
import { getSectorIcon } from "../utils/sectorIcons";

interface SupplierCardProps {
  supplier: SupplierListItem;
  className?: string;
}

/**
 * Supplier card for the listing grid — no ratings, marketplace card language.
 */
export default function SupplierCard({ supplier, className }: SupplierCardProps) {
  const t = useTranslations("catalog.suppliers.card");
  const tStore = useTranslations("catalog.stores.card");
  return (
    <div
      className={`rounded-2xl border border-border-light bg-white p-4 sm:p-5 shadow-sm transition-all duration-300 hover:shadow-md hover:border-primary/20 ${className ?? ""}`}
    >
      <div className="flex items-start gap-4">
        <div
          className="flex-shrink-0 h-[56px] w-[56px] sm:h-[64px] sm:w-[64px] rounded-xl flex items-center justify-center text-white text-base sm:text-lg font-black shadow-sm"
          style={{ backgroundColor: supplier.logoColor }}
        >
          {supplier.logoInitials}
        </div>

        <div className="flex-1 min-w-0">
          <Link
            href={`/store/${supplier.slug}`}
            className="text-base font-bold text-foreground hover:text-primary transition-colors line-clamp-1"
          >
            {supplier.name}
          </Link>

          {supplier.tagline && (
            <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
              {supplier.tagline}
            </p>
          )}

          <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
            <MapPin size={12} className="flex-shrink-0" />
            <span className="truncate">{supplier.location}</span>
          </div>

          {supplier.memberSince && (
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {t("wholesalerSince", { date: supplier.memberSince })}
            </p>
          )}

          {supplier.sectors.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {supplier.sectors.slice(0, 4).map((sec) => {
                const Icon = getSectorIcon(sec.icon);
                return (
                  <span
                    key={sec.name}
                    className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground"
                  >
                    <Icon size={11} strokeWidth={1.5} className="flex-shrink-0" />
                    {sec.name}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex-shrink-0 flex flex-col items-end gap-1.5">
          <p className="text-xs text-muted-foreground text-right">
            {tStore("products", { count: supplier.totalProducts })}
          </p>
          <p className="text-xs text-muted-foreground text-right">
            {tStore("sales", { count: supplier.totalSales })}
          </p>
          <Link
            href={`/store/${supplier.slug}`}
            className="mt-1 rounded-full bg-primary text-white px-3 py-1.5 text-xs font-semibold hover:bg-primary-dark transition-colors inline-flex items-center gap-1"
          >
            {t("viewShort")}
            <ArrowRight size={12} />
          </Link>
        </div>
      </div>
    </div>
  );
}

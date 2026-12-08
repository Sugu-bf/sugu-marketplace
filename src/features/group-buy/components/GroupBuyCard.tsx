import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { SafeImage } from "@/components/ui/safe-image";
import { Package, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GroupBuySummary } from "../api/group-buy.schemas";
import { nextStepLabel, centimesToXof } from "../lib/group-buy-format";
import { useMoney } from "@/features/currency/Price";
import { GroupBuyCountdown } from "./GroupBuyCountdown";
import { GroupBuyProgress } from "./GroupBuyProgress";
import { Price } from "@/features/currency/Price";

export function GroupBuyThumb({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  return (
    <div className={cn("relative flex-shrink-0 overflow-hidden rounded-xl border border-border-light bg-white", className)}>
      {src ? (
        <SafeImage src={src} alt={alt} fill sizes="96px" className="object-contain p-1.5 mix-blend-multiply" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-primary-50/60 text-primary/40">
          <Package size={28} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

interface GroupBuyCardProps {
  group: GroupBuySummary;
  /** Server time minus device time. */
  offset?: number;
  className?: string;
}

/** One open group, for the lists and the home strip. */
export function GroupBuyCard({ group, offset = 0, className }: GroupBuyCardProps) {
  const t = useTranslations("groupBuy");
  const locale = useLocale();
  const money = useMoney();
  const name = group.product?.name ?? t("productFallback");
  const discounted = group.current_unit_price < group.base_unit_price;
  const bestSaving = Math.round(
    group.tiers.reduce((best, tier) => Math.max(best, tier.saving_percent), 0),
  );

  return (
    <Link
      href={`/groupe/${group.code}`}
      className={cn(
        "group flex flex-col rounded-2xl border border-border-light bg-white p-3.5 shadow-sm transition-all duration-300",
        "hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        className,
      )}
      aria-label={t("card.ariaLabel", { name, count: group.members_count })}
    >
      <div className="flex gap-3">
        <GroupBuyThumb src={group.product?.image_url ?? null} alt={name} className="h-20 w-20" />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm font-semibold leading-snug text-foreground group-hover:text-primary">
            {name}
          </p>
          <p className="mt-0.5 truncate text-xs text-foreground/60">
            {group.store?.name}
            {group.city ? ` · ${group.city}` : ""}
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <span className="text-base font-bold text-primary"><Price amountXof={centimesToXof(group.current_unit_price)} mode="browse" /></span>
            {discounted && (
              <span className="text-xs text-foreground/50 line-through"><Price amountXof={centimesToXof(group.base_unit_price)} mode="browse" single /></span>
            )}
          </div>
        </div>
        {bestSaving > 0 && (
          <span className="h-fit flex-shrink-0 rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-white">
            {t("saving", { percent: bestSaving })}
          </span>
        )}
      </div>

      <GroupBuyProgress tiers={group.tiers} reservedQty={group.reserved_qty} size="sm" className="mt-3" />

      <p className="mt-2 text-xs font-semibold text-primary-700">{nextStepLabel(group, t, locale, (c) => money.text(centimesToXof(c)))}</p>

      <div className="mt-2 flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1 text-foreground/70">
          <Users size={14} aria-hidden="true" />
          {t("card.counts", { members: group.members_count, reserved: group.reserved_qty })}
        </span>
        {group.status === "open" && <GroupBuyCountdown target={group.closes_at} offset={offset} className="text-xs" />}
      </div>
    </Link>
  );
}

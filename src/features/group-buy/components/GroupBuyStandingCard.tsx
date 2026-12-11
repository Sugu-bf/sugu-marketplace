import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Ban, CircleCheck, Gauge, ShieldAlert, ShieldCheck, Wallet } from "@/components/icons";
import { Badge } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { MyGroupBuyStanding } from "../api/group-buy.schemas";
import { formatDay, centimesToXof } from "../lib/group-buy-format";
import { useMoney } from "@/features/currency/Price";

/** Dates of the record are calendar days in Ouagadougou, like the server's messages. */
const TZ = "Africa/Ouagadougou";

/**
 * "Ma fiabilité": the customer's level and how much they may hold reserved,
 * their strikes and what they cost — said plainly, so a sanction never
 * comes as a surprise.
 */
export function GroupBuyStandingCard({ standing }: { standing: MyGroupBuyStanding }) {
  const t = useTranslations("groupBuy");
  const locale = useLocale();
  const money = useMoney();
  const day = (iso: string | null | undefined) => formatDay(iso, { locale, timeZone: TZ });
  const rules = standing.rules ?? null;
  const active = standing.strikes.filter((strike) => !strike.voided);
  const voided = standing.strikes.filter((strike) => strike.voided);
  const until = day(standing.suspended_until);
  const used =
    standing.max_amount && standing.max_amount > 0
      ? Math.min(100, Math.round((standing.reserved_amount / standing.max_amount) * 100))
      : 0;

  return (
    <section className="rounded-2xl border border-border-light bg-white p-4 shadow-sm sm:p-5" aria-labelledby="gb-standing">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="gb-standing" className="inline-flex items-center gap-2 text-base font-bold text-foreground">
          <ShieldCheck size={18} className="text-primary" aria-hidden="true" />
          {t("standing.title")}
        </h2>
        <Badge variant={standing.active_strikes > 0 ? "warning" : "success"} size="sm" pill>
          {t("standing.level", { level: standing.level_label })}
        </Badge>
      </div>

      <p className="mt-1 text-xs text-foreground/70">
        {t("standing.delivered", { count: standing.delivered_orders })}
      </p>

      {/* ── Ceiling ── */}
      <div className="mt-3 rounded-xl bg-muted/60 p-3">
        {standing.max_amount === null ? (
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <Gauge size={16} className="text-primary" aria-hidden="true" /> {t("standing.noCeiling")}
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <Gauge size={16} className="text-primary" aria-hidden="true" />{" "}
                {t("standing.ceiling", { amount: money.text(centimesToXof(standing.max_amount), "pay") })}
              </span>
              <span className="text-foreground/70">
                {t("standing.reserved", { amount: money.text(centimesToXof(standing.reserved_amount), "pay") })}
              </span>
            </div>
            <div
              className="mt-2 h-2 overflow-hidden rounded-full bg-white"
              role="progressbar"
              aria-label={t("standing.ceilingUsedLabel")}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={used}
            >
              <div className={cn("h-full rounded-full", used >= 100 ? "bg-amber-500" : "bg-primary")} style={{ width: `${used}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-foreground/70">
              {t("standing.available", { amount: money.text(centimesToXof(standing.available_amount ?? 0), "pay") })}
            </p>
          </>
        )}
      </div>

      {/* ── Sanctions ── */}
      {standing.banned && (
        <Callout tone="danger" icon={<Ban size={16} />}>
          {t("blocks.banned")}
        </Callout>
      )}
      {!standing.banned && standing.suspended_until && (
        <Callout tone="warning" icon={<ShieldAlert size={16} />}>
          {until ? t("standing.suspendedUntil", { date: until }) : t("standing.suspendedNow")}
        </Callout>
      )}
      {!standing.banned && standing.prepay_required && (
        <Callout tone="warning" icon={<Wallet size={16} />}>
          {t("standing.prepay")}
        </Callout>
      )}

      {/* ── Strikes ── */}
      <div className="mt-4">
        <p className="text-sm font-semibold text-foreground">
          {active.length === 0 ? t("standing.noStrikes") : t("standing.activeStrikes", { count: active.length })}
        </p>
        {active.length === 0 && (
          <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-green-700">
            <CircleCheck size={14} aria-hidden="true" /> {t("standing.thanks")}
          </p>
        )}
        {standing.strikes.length > 0 && (
          <ul className="mt-2 divide-y divide-border-light rounded-xl border border-border-light">
            {[...active, ...voided].map((strike) => (
              <li key={strike.id} className="flex flex-wrap items-start justify-between gap-x-3 gap-y-0.5 px-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className={cn("font-medium", strike.voided ? "text-foreground/50 line-through" : "text-foreground")}>
                    {strike.label}
                  </p>
                  <p className="text-xs text-foreground/60">
                    {day(strike.at) ? t("standing.strikeOn", { date: day(strike.at)! }) : null}
                    {strike.group_code && (
                      <>
                        {" · "}
                        <Link href={`/groupe/${strike.group_code}`} className="font-semibold text-primary hover:underline">
                          {t("standing.strikeGroup", { code: strike.group_code })}
                        </Link>
                      </>
                    )}
                  </p>
                </div>
                <span className="text-xs text-foreground/60">
                  {strike.voided
                    ? t("standing.strikeVoided")
                    : strike.counts_until
                      ? t("standing.strikeCountsUntil", { date: day(strike.counts_until) ?? "" })
                      : null}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {rules && (
        <p className="mt-4 text-xs leading-relaxed text-foreground/70">
          {t("standing.rules", {
            windowDays: rules.strike_window_days,
            suspendAfter: rules.suspend_after_strikes,
            suspensionDays: rules.suspension_days,
            prepayAfter: rules.prepay_after_strikes,
            longSuspensionDays: rules.long_suspension_days,
          })}
        </p>
      )}
    </section>
  );
}

const TONES = {
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  danger: "border-red-200 bg-red-50 text-red-800",
} as const;

function Callout({ tone, icon, children }: { tone: keyof typeof TONES; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={cn("mt-3 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-sm", TONES[tone])} role="status">
      <span className="mt-0.5 flex-shrink-0" aria-hidden="true">
        {icon}
      </span>
      <div>{children}</div>
    </div>
  );
}

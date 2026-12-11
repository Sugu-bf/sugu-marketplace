"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Clock, Loader2, PiggyBank, Rocket, ShoppingBag, UserPlus, Users, Wallet } from "@/components/icons";
import { Badge, Button, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";
import { useToast } from "@/features/toast/toast-store";
import { fetchMyGroupBuys, openGroupBuyCheckout } from "../api/group-buy.api";
import type { MyGroupBuy, MyGroupBuyStanding, MyGroupBuyStats, MyGroupBuysResponse } from "../api/group-buy.schemas";
import { clockOffsetFrom, refusalOf, statusKey, type GroupBuyT, centimesToXof } from "../lib/group-buy-format";
import { useMoney } from "@/features/currency/Price";
import { GroupBuyThumb } from "./GroupBuyCard";
import { GroupBuyCountdown } from "./GroupBuyCountdown";
import { GroupBuyDeadline } from "./GroupBuyDeadline";
import { GroupBuyStandingCard } from "./GroupBuyStandingCard";

interface MyGroupBuysClientProps {
  stats: MyGroupBuyStats | null;
  initialActive: MyGroupBuysResponse | null;
  /** Level, ceiling and strikes; null when it could not be read. */
  standing?: MyGroupBuyStanding | null;
}

const STATUS_BADGE: Record<MyGroupBuy["status"], "success" | "secondary" | "warning" | "muted"> = {
  open: "secondary",
  confirming: "warning",
  locked: "success",
  failed: "muted",
  finished: "muted",
  cancelled: "muted",
};

type Scope = "active" | "past";

const MEMBER_LABEL_KEYS = {
  reserved: "mine.memberStatus.reserved",
  ordered: "mine.memberStatus.ordered",
  left: "mine.memberStatus.left",
  expired: "mine.memberStatus.expired",
  removed: "mine.memberStatus.removed",
} as const satisfies Record<MyGroupBuy["my_membership"]["status"], string>;

/**
 * The member's status read with the group's: when a group fails or is
 * cancelled the server closes the places too, which says nothing about the
 * member.
 */
function memberLabel(group: Pick<MyGroupBuy, "status" | "my_membership">, t: GroupBuyT): string {
  const status = group.my_membership.status;
  if (group.status === "failed" && status === "expired") return t("mine.memberStatus.tierMissed");
  if (group.status === "cancelled" && status === "removed") return t("mine.memberStatus.groupCancelled");
  return t(MEMBER_LABEL_KEYS[status]);
}

/** The customer's groups: what they saved, and what each group waits for. */
export function MyGroupBuysClient({ stats, initialActive, standing = null }: MyGroupBuysClientProps) {
  const t = useTranslations("groupBuy");
  const money = useMoney();
  const [scope, setScope] = useState<Scope>("active");
  const router = useRouter();
  const toast = useToast();
  const [ordering, setOrdering] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["group-buys", "mine", scope],
    queryFn: () => fetchMyGroupBuys(scope),
    initialData: scope === "active" && initialActive ? initialActive : undefined,
    refetchInterval: scope === "active" ? 60_000 : false,
    staleTime: 15_000,
  });

  const items = query.data?.data.items ?? [];
  const offset = clockOffsetFrom(query.data?.server_now, query.dataUpdatedAt || undefined);

  const order = async (code: string) => {
    if (ordering) return;
    setOrdering(code);
    try {
      const sessionId = await openGroupBuyCheckout(code);
      router.push(`/checkout?session=${encodeURIComponent(sessionId)}`);
    } catch (err) {
      toast.error(refusalOf(err, t("errors.generic")).message);
      setOrdering(null);
    }
  };

  return (
    <div className="space-y-6">
      {stats && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            icon={<PiggyBank size={18} />}
            label={t("mine.stats.saved")}
            value={money.text(centimesToXof(stats.saved_amount))}
            highlight
          />
          <StatCard icon={<Users size={18} />} label={t("mine.stats.joined")} value={String(stats.groups_joined)} />
          <StatCard icon={<Rocket size={18} />} label={t("mine.stats.launched")} value={String(stats.groups_launched)} />
          <StatCard icon={<UserPlus size={18} />} label={t("mine.stats.invited")} value={String(stats.people_invited)} />
        </div>
      )}

      {standing && <GroupBuyStandingCard standing={standing} />}

      <div className="flex gap-2" role="tablist" aria-label={t("mine.tabsLabel")}>
        {(["active", "past"] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={scope === value}
            onClick={() => setScope(value)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
              scope === value ? "border-primary bg-primary text-white" : "border-border bg-white text-foreground hover:border-primary/40",
            )}
          >
            {value === "active" ? t("mine.tabs.active") : t("mine.tabs.past")}
          </button>
        ))}
      </div>

      {query.isPending ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : query.isError ? (
        <div className="rounded-2xl border border-border-light bg-white p-6 text-center text-sm text-foreground/70">
          {t("mine.loadError")}{" "}
          <button type="button" onClick={() => void query.refetch()} className="font-semibold text-primary hover:underline">
            {t("mine.retry")}
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-border-light bg-white px-6 py-10 text-center shadow-sm">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary">
            <Users size={24} aria-hidden="true" />
          </span>
          <p className="mt-3 text-base font-semibold text-foreground">
            {scope === "active" ? t("mine.emptyActive") : t("mine.emptyPast")}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-foreground/70">
            {t("mine.emptyText")}
          </p>
          <Link
            href="/achats-groupes"
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
          >
            {t("mine.seeOpen")} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((group) => (
            <MyGroupRow
              key={group.code}
              group={group}
              offset={offset}
              ordering={ordering === group.code}
              disabled={ordering !== null}
              onOrder={() => void order(group.code)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function MyGroupRow({
  group,
  offset,
  ordering,
  disabled,
  onOrder,
}: {
  group: MyGroupBuy;
  offset: number;
  ordering: boolean;
  disabled: boolean;
  onOrder: () => void;
}) {
  const t = useTranslations("groupBuy");
  const money = useMoney();
  const mine = group.my_membership;
  const name = group.product?.name ?? t("productFallback");
  const confirming = group.status === "confirming";
  // Pays first, online, before the others: the row says so and how long is left.
  const payFirst = confirming && mine.status === "reserved" && mine.must_confirm === true && mine.can_order;
  const waiting = confirming && mine.status === "reserved" && !mine.must_confirm;

  return (
    <li className="rounded-2xl border border-border-light bg-white p-4 shadow-sm">
      <div className="flex gap-3">
        <GroupBuyThumb src={group.product?.image_url ?? null} alt={name} className="h-16 w-16 sm:h-20 sm:w-20" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={STATUS_BADGE[group.status]} size="xs" pill>
              {t(statusKey(group.status))}
            </Badge>
            <Badge variant="outline" size="xs" pill>
              {memberLabel(group, t)}
            </Badge>
            {mine.is_initiator && (
              <Badge variant="primary" size="xs" pill>
                {t("initiator")}
              </Badge>
            )}
          </div>
          <Link href={`/groupe/${group.code}`} className="mt-1 line-clamp-1 text-sm font-semibold text-foreground hover:text-primary">
            {name}
          </Link>
          <p className="text-xs text-foreground/60">
            {t("mine.rowLine", {
              qty: mine.qty,
              price: money.text(centimesToXof(group.current_unit_price)),
              share: money.text(centimesToXof(mine.my_share_amount)),
            })}
          </p>
          {group.status === "open" && (
            <GroupBuyCountdown target={group.closes_at} offset={offset} prefix={t("countdown.closesIn")} className="mt-1 text-xs" />
          )}
          {group.status === "locked" && mine.can_order && (
            <GroupBuyCountdown
              target={mine.order_deadline_at ?? group.order_deadline_at}
              offset={offset}
              prefix={t("countdown.still")}
              suffix={t("countdown.toOrder")}
              expiredLabel={t("countdown.ordersClosed")}
              className="mt-1 text-xs"
            />
          )}
          {payFirst && (
            <GroupBuyCountdown
              target={mine.order_deadline_at ?? group.confirm_deadline_at ?? null}
              offset={offset}
              prefix={t("countdown.still")}
              suffix={t("countdown.toPay")}
              expiredLabel={t("countdown.payDeadlinePassed")}
              className="mt-1 text-xs"
            />
          )}
        </div>
      </div>

      {payFirst && (
        <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <Wallet size={14} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
          <span>
            {t.rich("mine.payFirstNote", {
              deadline: () => <GroupBuyDeadline at={mine.order_deadline_at ?? group.confirm_deadline_at} offset={offset} />,
            })}
          </span>
        </p>
      )}
      {waiting && (
        <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-800">
          <Clock size={14} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
          <span>
            {t.rich("confirmingWait", {
              deadline: () => <GroupBuyDeadline at={group.confirm_deadline_at} offset={offset} />,
            })}
          </span>
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {mine.can_order && (
          <Button variant="primary" size="sm" pill onClick={onOrder} disabled={disabled}>
            {ordering ? (
              <Loader2 size={14} className="animate-spin" />
            ) : payFirst ? (
              <Wallet size={14} aria-hidden="true" />
            ) : (
              <ShoppingBag size={14} aria-hidden="true" />
            )}
            {payFirst
              ? t("actions.payShare", { amount: money.text(centimesToXof(mine.my_share_amount), "pay") })
              : group.delivery_mode === "grouped"
                ? t("actions.orderForGroup")
                : t("actions.orderMyShare")}
          </Button>
        )}
        {mine.order && (
          <Link
            href={`/track-order?order=${encodeURIComponent(mine.order.id)}`}
            className="inline-flex h-8 items-center rounded-full border-2 border-border px-3 text-sm font-semibold text-foreground hover:border-primary/40 hover:text-primary"
          >
            {t("mine.trackOrder")}
          </Link>
        )}
        <Link
          href={`/groupe/${group.code}`}
          className="inline-flex h-8 items-center gap-1 rounded-full px-3 text-sm font-semibold text-primary hover:bg-primary-50"
        >
          {t("mine.seeGroup")} <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </li>
  );
}

function StatCard({
  icon,
  label,
  value,
  highlight = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-4 shadow-sm",
        highlight ? "col-span-2 border-primary/20 bg-gradient-to-br from-primary to-primary-dark text-white lg:col-span-1" : "border-border-light bg-white",
      )}
    >
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-lg",
          highlight ? "bg-white/15 text-white" : "bg-primary-50 text-primary",
        )}
        aria-hidden="true"
      >
        {icon}
      </span>
      <p className={cn("mt-2 text-xl font-extrabold tabular-nums", highlight ? "text-white" : "text-foreground")}>{value}</p>
      <p className={cn("text-xs", highlight ? "text-white/85" : "text-foreground/60")}>{label}</p>
    </div>
  );
}

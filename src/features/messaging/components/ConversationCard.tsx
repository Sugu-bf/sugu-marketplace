"use client";

import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { formatDate } from "@/i18n/format";
import type { Conversation } from "@/lib/messaging/types";
import { ReadReceipt } from "./ReadReceipt";
import { safeSrc } from "../security";
import type { MessagingTranslator } from "../contact-policy";

interface ConversationCardProps {
  conversation: Conversation;
  isActive: boolean;
  onClick: (id: string) => void;
}

function formatRelativeTime(dateStr: string | null | undefined, t: MessagingTranslator, locale: string): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "";
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);
  const diffMonth = Math.floor(diffDay / 30);

  if (diffSec < 10) return t("relativeTime.justNow");
  if (diffSec < 60) return t("relativeTime.seconds", { count: diffSec });
  if (diffMin < 60) return t("relativeTime.minutes", { count: diffMin });
  if (diffHour < 24) return t("relativeTime.hours", { count: diffHour });
  if (diffDay < 30) return t("relativeTime.days", { count: diffDay });
  if (diffMonth < 12) return t("relativeTime.months", { count: diffMonth });
  return formatDate(date, { locale }, { day: "numeric", month: "short" });
}

type RoleBadgeKey = "roles.seller" | "roles.agency" | "roles.support" | "roles.courier";

function getRoleBadge(conversation: Conversation): RoleBadgeKey | null {
  // Find the other participant's role
  const otherParticipant = conversation.participants?.find(
    (p) => p.type !== "customer"
  );
  if (!otherParticipant) return null;

  switch (otherParticipant.type?.toLowerCase()) {
    case "seller":
    case "vendor":
    case "store":
      return "roles.seller";
    case "agency":
      return "roles.agency";
    case "admin":
    case "support":
      return "roles.support";
    case "courier":
    case "driver":
      return "roles.courier";
    default:
      return null;
  }
}

/**
 * ConversationCard — individual conversation preview in the list.
 */
export function ConversationCard({
  conversation,
  isActive,
  onClick,
}: ConversationCardProps) {
  const t = useTranslations("messaging");
  const locale = useLocale();
  const store = conversation.store;
  const otherParticipant = conversation.participants?.find(
    (p) => p.type !== "customer"
  );
  // The other side, never the buyer's own name.
  const displayName =
    store?.name ??
    otherParticipant?.name ??
    t("conversationCard.fallbackName");
  const avatarUrl = store?.logo_url ?? null;
  const isOnline = store?.is_online ?? false;
  const totalUnread = conversation.unread_count ?? 0;
  const roleBadge = getRoleBadge(conversation);

  const initials = (displayName ?? "")
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const lastMessage = conversation.last_message;
  const isOwnLastMessage = lastMessage?.sender_type === "customer";

  return (
    <button
      type="button"
      onClick={() => onClick(conversation.id)}
      className={cn(
        "flex items-center gap-3 w-full px-4 py-3 text-left transition-all duration-150",
        "border-b border-border-light",
        "hover:bg-primary-50/50",
        isActive && "bg-primary-50 border-l-2 border-l-primary"
      )}
      id={`conversation-${conversation.id}`}
    >
      {/* Avatar with online dot */}
      <div className="relative flex-shrink-0">
        {avatarUrl ? (
          <img
            src={safeSrc(avatarUrl)}
            alt={displayName}
            className="w-12 h-12 rounded-full object-cover"
          />
        ) : (
          <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center text-sm font-bold text-primary">
            {initials}
          </div>
        )}
        {isOnline && (
          <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-success border-2 border-white animate-pulse" />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-foreground truncate">
            {displayName}
          </span>
          <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
            {lastMessage
              ? formatRelativeTime(lastMessage.created_at, t, locale)
              : formatRelativeTime(conversation.updated_at ?? conversation.created_at, t, locale)}
          </span>
        </div>

        {/* Last message preview */}
        <div className="flex items-center gap-1 mt-0.5">
          {isOwnLastMessage && lastMessage && (
            <ReadReceipt status={conversation.unread_count === 0 ? "read" : "sent"} />
          )}
          <p className="text-xs text-muted-foreground truncate flex-1">
            {lastMessage?.is_hidden
              ? t("conversationCard.hiddenMessage")
              : lastMessage?.body ?? t("conversationCard.startConversation")}
          </p>
          {totalUnread > 0 && (
            <span className="flex-shrink-0 min-w-[20px] h-5 px-1.5 bg-primary text-white text-[10px] font-bold rounded-full flex items-center justify-center">
              {totalUnread > 99 ? "99+" : totalUnread}
            </span>
          )}
        </div>

        {/* Role badge */}
        {roleBadge && (
          <span className="text-xs text-muted-foreground mt-0.5 block">
            {t(roleBadge)}
          </span>
        )}
      </div>
    </button>
  );
}

"use client";

import { MessageSquare } from "@/components/icons";
import { useTranslations } from "next-intl";

interface EmptyStateProps {
  title?: string;
  subtitle?: string;
}

/**
 * EmptyState — large icon + message for empty conversation list.
 */
export function EmptyState({
  title: titleProp,
  subtitle: subtitleProp,
}: EmptyStateProps) {
  const t = useTranslations("messaging.emptyState");
  const title = titleProp ?? t("title");
  const subtitle = subtitleProp ?? t("subtitle");
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center animate-fade-slide-up">
      <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
        <MessageSquare size={36} className="text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-[260px]">{subtitle}</p>
    </div>
  );
}

"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatDate } from "@/i18n/format";
import type { MessagingTranslator } from "../contact-policy";

/**
 * DateSeparator — centered pill showing "Aujourd'hui", "Hier", or a formatted date.
 */

interface DateSeparatorProps {
  date: string; // ISO date string
}

function formatDateLabel(dateStr: string, t: MessagingTranslator, locale: string): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msgDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.floor(
    (today.getTime() - msgDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays === 0) return t("dateSeparator.today");
  if (diffDays === 1) return t("dateSeparator.yesterday");

  return formatDate(date, { locale }, {
    day: "numeric",
    month: "long",
    year:
      date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

export function DateSeparator({ date }: DateSeparatorProps) {
  const t = useTranslations("messaging");
  const locale = useLocale();
  return (
    <div className="flex items-center justify-center py-3">
      <span className="bg-muted text-muted-foreground text-xs px-3 py-1 rounded-full font-medium">
        {formatDateLabel(date, t, locale)}
      </span>
    </div>
  );
}

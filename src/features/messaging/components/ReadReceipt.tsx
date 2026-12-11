"use client";

import { Check, CheckCheck } from "@/components/icons";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface ReadReceiptProps {
  status: "sent" | "read";
  className?: string;
}

/**
 * ReadReceipt — shows ✓ (sent) or ✓✓ blue (read).
 */
export function ReadReceipt({ status, className }: ReadReceiptProps) {
  const t = useTranslations("messaging.readReceipt");
  if (status === "read") {
    return (
      <CheckCheck
        size={14}
        className={cn("text-info flex-shrink-0", className)}
        aria-label={t("read")}
      />
    );
  }

  return (
    <Check
      size={14}
      className={cn("text-muted-foreground flex-shrink-0", className)}
      aria-label={t("sent")}
    />
  );
}

"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Minus, Plus } from "@/components/icons";
import { useTranslations } from "next-intl";

interface QuantitySelectorProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeStyles = {
  sm: {
    button: "h-7 w-7",
    text: "min-w-8 text-sm",
    icon: 12,
  },
  md: {
    button: "h-9 w-9",
    text: "min-w-10 text-base",
    icon: 14,
  },
  lg: {
    button: "h-11 w-11",
    text: "min-w-12 text-lg",
    icon: 16,
  },
} as const;

/**
 * Reusable quantity selector with increment/decrement buttons and a field the
 * buyer can type a quantity in (a bulk order of 1 000 units is not 999 clicks).
 * What is typed is kept between `min` and `max` once the field is left or
 * Enter is pressed. Client component — requires state management.
 */
function QuantitySelector({
  value,
  onChange,
  min = 1,
  max = 999,
  size = "md",
  className,
}: QuantitySelectorProps) {
  const t = useTranslations("catalog.quantity");
  const styles = sizeStyles[size];
  const canDecrement = value > min;
  const canIncrement = value < max;
  // What is being typed, until the field is left: null shows the value.
  const [draft, setDraft] = useState<string | null>(null);
  // Wide enough for the largest quantity allowed, in digits.
  const digits = Math.max(String(Math.max(max, value)).length, 2);

  const commit = () => {
    if (draft === null) return;
    setDraft(null);
    const typed = Number.parseInt(draft, 10);
    if (Number.isNaN(typed)) return;
    const clamped = Math.min(max, Math.max(min, typed));
    if (clamped !== value) onChange(clamped);
  };

  return (
    <div
      className={cn(
        "inline-flex items-center gap-0 rounded-xl border-2 border-border bg-background overflow-hidden",
        className
      )}
      role="group"
      aria-label={t("selector")}
    >
      <button
        type="button"
        onClick={() => canDecrement && onChange(value - 1)}
        disabled={!canDecrement}
        className={cn(
          "flex items-center justify-center transition-colors duration-200",
          "hover:bg-primary/10 hover:text-primary active:scale-95",
          "disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-foreground",
          styles.button
        )}
        aria-label={t("decrease")}
      >
        <Minus size={styles.icon} />
      </button>

      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        value={draft ?? String(value)}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 7))}
        onFocus={(e) => e.target.select()}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          } else if (e.key === "Escape") {
            setDraft(null);
          }
        }}
        className={cn(
          "self-stretch bg-transparent text-center font-semibold text-foreground border-x border-border tabular-nums",
          "focus:outline-none focus:bg-primary/5",
          styles.text
        )}
        style={{ width: `${digits + 2}ch` }}
        aria-label={t("label")}
      />

      <button
        type="button"
        onClick={() => canIncrement && onChange(value + 1)}
        disabled={!canIncrement}
        className={cn(
          "flex items-center justify-center transition-colors duration-200",
          "hover:bg-primary/10 hover:text-primary active:scale-95",
          "disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-foreground",
          styles.button
        )}
        aria-label={t("increase")}
      >
        <Plus size={styles.icon} />
      </button>
    </div>
  );
}

export { QuantitySelector };
export type { QuantitySelectorProps };

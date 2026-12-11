"use client";

/**
 * CartItemList — DEPRECATED. Kept for backward compatibility.
 * The CartOrchestrator now handles all cart list logic directly.
 * This file is no longer imported anywhere.
 */

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ArrowLeft, ShoppingBag } from "@/components/icons";
import { Button } from "@/components/ui";
import type { CartLineUI } from "@/features/cart";
import { CartItemCard } from "./CartItemCard";

interface CartItemListProps {
  initialItems: CartLineUI[];
}

function CartItemList({ initialItems }: CartItemListProps) {
  const t = useTranslations("cart");
  const [items, setItems] = useState<CartLineUI[]>(initialItems);

  const handleUpdateQuantity = (lineId: number, quantity: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === lineId ? { ...item, qty: quantity } : item
      )
    );
  };

  const handleRemove = (lineId: number) => {
    setItems((prev) => prev.filter((item) => item.id !== lineId));
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary-50">
          <ShoppingBag size={36} className="text-primary" />
        </div>
        <h2 className="text-xl font-bold text-foreground">{t("empty.title")}</h2>
        <p className="text-sm text-muted-foreground max-w-sm">
          {t("empty.textShort")}
        </p>
        <Link href="/">
          <Button variant="primary" size="lg" pill>
            {t("empty.cta")}
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-muted-foreground">
          {t("itemCount", { count: items.length })}
        </h2>
        <button
          onClick={() => setItems([])}
          className="text-xs font-medium text-error hover:underline transition-colors"
        >
          {t("clear")}
        </button>
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <CartItemCard
            key={item.id}
            line={item}
            onUpdateQuantity={(qty) => handleUpdateQuantity(item.id, qty)}
            onRemove={() => handleRemove(item.id)}
          />
        ))}
      </div>

      <div className="pt-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft size={16} />
          {t("continueShopping")}
        </Link>
      </div>
    </div>
  );
}

export { CartItemList };

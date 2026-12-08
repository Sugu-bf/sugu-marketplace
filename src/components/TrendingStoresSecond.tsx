"use client";

import { useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { SafeImage } from "@/components/ui/safe-image";
import { ShoppingCart, Camera, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Container } from "@/components/ui";
import { addToCart } from "@/features/home";
import type { ProductColumnItem, WeeklyDeal } from "@/features/home";
import { emitCartChanged } from "@/features/cart/events/cart-events";
import { Price } from "@/features/currency/Price";

interface TrendingStoresSecondProps {
  produitsVedettes: ProductColumnItem[];
  meilleuresVentes: ProductColumnItem[];
  enPromotion: ProductColumnItem[];
  weeklyDeal: WeeklyDeal | null;
}

/* ── Small product row used in the first 3 columns ──── */

function ProductRow({ product, index }: { product: ProductColumnItem; index: number }) {
  const hasImage = product.image && !product.image.includes("fallback-product");

  const href = product.slug ? `/product/${product.slug}` : "#";

  return (
    <Link
      href={href}
      className="flex items-center gap-3 py-3 border-b border-border-light last:border-b-0 cursor-pointer group transition-colors duration-200 hover:bg-muted/60 px-1 -mx-1 rounded-lg"
      style={{
        animation: `fadeSlideUp 0.4s ease-out ${300 + index * 60}ms both`,
      }}
    >
      {/* Thumbnail */}
      <div className="flex-shrink-0 w-[52px] h-[52px] rounded-xl bg-white border border-border-light/60 flex items-center justify-center overflow-hidden relative">
        {hasImage ? (
          <SafeImage
            src={product.image!}
            alt={product.name}
            fill
            className="object-contain p-0.5 mix-blend-multiply"
            sizes="52px"
          />
        ) : (
          <Camera size={18} className="text-border" />
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors duration-200">
          {product.name}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-sm font-bold text-foreground"><Price amountXof={product.price} mode="browse" /></span>
          {product.originalPrice && (
            <span className="text-xs text-muted-foreground line-through"><Price amountXof={product.originalPrice} mode="browse" single /></span>
          )}
        </div>
      </div>
    </Link>
  );
}

/* ── Column card ──────────────────────────────────── */

function ProductColumn({
  title,
  products,
  delay = 0,
}: {
  title: string;
  products: ProductColumnItem[];
  delay?: number;
}) {
  if (products.length === 0) return null;

  return (
    <div
      className="rounded-2xl border border-border-light bg-white p-5 shadow-sm transition-all duration-500 hover:shadow-md"
      style={{
        animation: `fadeSlideUp 0.5s ease-out ${delay}ms both`,
      }}
    >
      {/* Title with orange left border */}
      <h3 className="text-base font-bold text-foreground mb-4 pl-3 border-l-[3px] border-primary">
        {title}
      </h3>

      <div>
        {products.map((product, index) => (
          <ProductRow key={product.id} product={product} index={index} />
        ))}
      </div>
    </div>
  );
}

/* ── Main component ─────────────────────────────────── */

export default function TrendingStoresSecond({
  produitsVedettes,
  meilleuresVentes,
  enPromotion,
  weeklyDeal,
}: TrendingStoresSecondProps) {
  const t = useTranslations("home.weekly");
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [cartFeedback, setCartFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();

  const hasWeeklyImage = weeklyDeal?.image && !weeklyDeal.image.includes("fallback-product");

  async function handleAddToCart() {
    if (!weeklyDeal || isAddingToCart) return; // Anti double-click
    if (weeklyDeal.hasVariants) {
      router.push(weeklyDeal.slug ? `/product/${weeklyDeal.slug}` : "#");
      return;
    }
    if (weeklyDeal.isInStock === false) {
      setCartFeedback({ ok: false, text: t("outOfStock") });
      return;
    }
    setIsAddingToCart(true);
    setCartFeedback(null);

    try {
      const result = await addToCart({
        product_id: weeklyDeal.id,
        qty: Math.max(1, weeklyDeal.minOrderQuantity ?? 1),
      });

      if (result.success) {
        setCartFeedback({ ok: true, text: t("added") });
        emitCartChanged({ action: "add" });
      } else {
        setCartFeedback({ ok: false, text: result.message || t("error") });
      }
    } catch {
      setCartFeedback({ ok: false, text: t("addError") });
    } finally {
      setIsAddingToCart(false);
      // Clear feedback after 3s
      setTimeout(() => setCartFeedback(null), 3000);
    }
  }

  return (
    <Container
      as="section"
      className="py-8"
      style={{ animation: "fadeSlideUp 0.5s ease-out 200ms both" }}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <ProductColumn title={t("featured")} products={produitsVedettes} delay={150} />
        <ProductColumn title={t("bestSellers")} products={meilleuresVentes} delay={250} />
        <ProductColumn title={t("onSale")} products={enPromotion} delay={350} />

        {/* Column 4 – Offres de la semaine (only when the API has one) */}
        {weeklyDeal && (
          <div
            className="rounded-2xl border border-border-light bg-white p-5 shadow-sm transition-all duration-500 hover:shadow-md flex flex-col"
            style={{ animation: "fadeSlideUp 0.5s ease-out 450ms both" }}
          >
            <h3 className="text-lg font-bold text-foreground italic mb-1">
              {t("title")}
            </h3>
            <p className="text-xs text-muted-foreground mb-5">
              {t("subtitle")}
            </p>

            {/* Featured product image */}
            <Link href={weeklyDeal.slug ? `/product/${weeklyDeal.slug}` : "#"} className="block">
              <div className="relative w-full aspect-square rounded-2xl bg-white border border-border-light/60 flex items-center justify-center mb-4 overflow-hidden shadow-xs">
                {hasWeeklyImage ? (
                  <SafeImage
                    src={weeklyDeal.image!}
                    alt={weeklyDeal.name}
                    fill
                    className="object-contain p-2 mix-blend-multiply transition-transform duration-500 hover:scale-105"
                    sizes="300px"
                  />
                ) : (
                  <Camera size={36} className="text-border" />
                )}
              </div>

              {/* Product name */}
              <p className="text-sm font-bold text-foreground mb-1.5 leading-snug hover:text-primary transition-colors">
                {weeklyDeal.name}
              </p>

              {/* Price */}
              <div className="flex items-center gap-2 mb-3">
                <span className="text-lg font-bold text-primary"><Price amountXof={weeklyDeal.price} mode="browse" /></span>
                {weeklyDeal.originalPrice && (
                  <span className="text-sm text-muted-foreground line-through"><Price amountXof={weeklyDeal.originalPrice} mode="browse" single /></span>
                )}
              </div>
            </Link>

            {/* Cart feedback */}
            {cartFeedback && (
              <p
                className={`text-xs font-medium mb-2 ${
                  cartFeedback.ok
                    ? "text-green-600"
                    : "text-error"
                }`}
              >
                {cartFeedback.text}
              </p>
            )}

            {/* Add to cart */}
            <button
              onClick={handleAddToCart}
              disabled={isAddingToCart || weeklyDeal.isInStock === false}
              className="mt-auto group flex items-center justify-center gap-2 w-full rounded-full bg-primary py-3 text-sm font-semibold text-white transition-all duration-300 hover:bg-primary-dark hover:shadow-lg hover:shadow-primary/25 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isAddingToCart ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  {t("adding")}
                </>
              ) : (
                <>
                  {t("addToCart")}
                  <ShoppingCart size={15} className="transition-transform duration-300 group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </Container>
  );
}

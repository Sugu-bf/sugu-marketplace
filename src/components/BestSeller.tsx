"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { Container, SectionHeader, ScrollArrows, ViewAllButton, ProductCard } from "@/components/ui";
import type { ProductListItem } from "@/features/product";

interface BestSellerProps {
  products: ProductListItem[];
}

export default function BestSeller({ products }: BestSellerProps) {
  const t = useTranslations("home");
  const tCommon = useTranslations("common");
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <Container
      as="section"
      className="pt-8"
      style={{ animation: "fadeSlideUp 0.5s ease-out 400ms both" }}
    >
      {/* Section Header */}
      <SectionHeader
        title={t("bestSeller.title")}
        action={
          <div className="flex items-center gap-3">
            <ViewAllButton label={tCommon("viewAll")} count={40} href="/search" />
            <div className="hidden sm:block">
              <ScrollArrows scrollRef={scrollRef} />
            </div>
          </div>
        }
      />

      {/* Products Scroll */}
      <div
        ref={scrollRef}
        className="flex gap-3 sm:gap-4 overflow-x-auto scrollbar-hide scroll-smooth pb-2 -mx-4 px-4 lg:mx-0 lg:px-0"
      >
        {products.map((product, index) => (
          <div
            key={product.id}
            style={{
              animation: `fadeSlideUp 0.5s ease-out ${500 + index * 100}ms both`,
            }}
          >
            <ProductCard product={product} showSaleBadge />
          </div>
        ))}
      </div>
    </Container>
  );
}

import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { ShoppingCart } from "@/components/icons";
import { useLocale, useTranslations } from "next-intl";
import { formatDate } from "@/i18n/format";
import { Container, ProductCard } from "@/components/ui";
import type { ProductListItem } from "@/features/product";
import type { DailyDealCard } from "@/features/home";

interface OrderNowBannerProps {
  products: ProductListItem[];
  dealCard: DailyDealCard | null;
}

export default function OrderNowBanner({ products, dealCard }: OrderNowBannerProps) {
  const t = useTranslations("home");
  const locale = useLocale();

  return (
    <Container
      as="section"
      className="py-8"
      style={{ animation: "fadeSlideUp 0.5s ease-out 200ms both" }}
    >
      <div className="flex flex-col lg:flex-row gap-6 items-stretch">
        {/* Left side - Product Cards (horizontal scroll) */}
        <div className="flex gap-3 sm:gap-4 flex-1 overflow-x-auto scrollbar-hide scroll-smooth pb-2 -mx-4 px-4 lg:mx-0 lg:px-0">
          {products.map((product, index) => (
            <div
              key={product.id}
              className="flex-shrink-0"
              style={{
                animation: `fadeSlideUp 0.5s ease-out ${300 + index * 100}ms both`,
              }}
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>

        {/* Right side - Offres du jour (only when the API has one) */}
        {dealCard && (
          <Link
            href={dealCard.href || "/search"}
            className="lg:w-[380px] flex-shrink-0 relative overflow-hidden rounded-3xl bg-primary block group"
            style={{
              minHeight: "340px",
              animation: "fadeSlideUp 0.6s ease-out 500ms both",
            }}
          >
            {/* Content */}
            <div className="relative z-10 p-7">
              {/* Category badge */}
              <span className="inline-block rounded-md bg-accent px-3 py-1.5 text-xs font-bold text-foreground mb-4">
                {dealCard.category || t("orderNow.dealsOfTheDay")}
              </span>

              <h2 className="text-3xl font-extrabold text-white mb-2 leading-tight">
                {dealCard.title || t("orderNow.dealsOfTheDay")}
              </h2>

              <p className="text-sm text-white/90 mb-4">
                {dealCard.subtitle}
              </p>

              <p className="text-sm text-white/70 italic mb-5">
                {dealCard.endsAt
                  ? t("orderNow.expiresOn", { date: formatDate(dealCard.endsAt, { locale }, { day: "2-digit", month: "2-digit", year: "numeric" }) })
                  : t("orderNow.limitedOffer")}
              </p>

              <span className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-foreground transition-all duration-300 group-hover:shadow-lg group-hover:shadow-black/10 group-hover:scale-105">
                {dealCard.ctaLabel || t("orderNow.exploreStore")}
                <ShoppingCart size={16} className="transition-transform duration-300 group-hover:translate-x-0.5" />
              </span>
            </div>

            {/* Grocery basket image */}
            <div className="absolute bottom-0 right-0 w-[55%] h-[60%]">
              <Image
                src={dealCard.image}
                alt={dealCard.title || t("orderNow.dealsOfTheDay")}
                fill
                className="object-contain object-bottom-right"
                sizes="250px"
              />
            </div>
          </Link>
        )}
      </div>

      {/* Bottom divider */}
      <div className="mt-10 border-t border-border" />
    </Container>
  );
}

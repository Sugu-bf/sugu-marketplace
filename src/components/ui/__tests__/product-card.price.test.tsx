// @vitest-environment jsdom
/**
 * The catalogue card shows a promotion as the promo price plus the regular
 * price struck through (UAT-006), and an image on an undeclared host does not
 * stop the card from rendering (UAT-005).
 */
import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen } from "@/test/render";
import { formatPrice } from "@/lib/constants";
import { ProductCard } from "../product-card";

vi.mock("@/features/auth/services/auth-service", () => ({ hasAuthSession: vi.fn(() => false) }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={typeof href === "string" ? href : "#"}>{children}</a>
  ),
}));

/** Intl inserts narrow no-break spaces; compare on plain spaces. */
const plain = (text: string | null | undefined) => (text ?? "").replace(/\s/g, " ");

const base = {
  id: "01JPRODUCT00000000000000AA",
  slug: "uat-riz-promo-250g",
  name: "UAT Riz promo 250g",
  rating: 0,
  reviewCount: 0,
  stock: 10,
  sold: 0,
  vendorName: "UAT Alpha",
  categoryName: "",
};

describe("ProductCard pricing and image", () => {
  it("shows the promo price and the regular price struck through", () => {
    renderWithProviders(
      <ProductCard
        product={{ ...base, price: 2400, originalPrice: 3000, discount: 20, thumbnail: "/images/fallback-product.png" }}
      />,
    );
    const struck = document.querySelector(".line-through");
    expect(plain(struck?.textContent)).toBe(plain(formatPrice(3000)));
    expect(plain(document.body.textContent)).toContain(plain(formatPrice(2400)));
    expect(screen.getByText("-20%")).toBeInTheDocument();
  });

  it("shows a single price without a promotion", () => {
    renderWithProviders(
      <ProductCard product={{ ...base, price: 3000, thumbnail: "/images/fallback-product.png" }} />,
    );
    expect(plain(document.body.textContent)).toContain(plain(formatPrice(3000)));
    expect(document.querySelector(".line-through")).toBeNull();
  });

  it("renders a photo stored on an undeclared host directly", () => {
    const photo = "http://localhost:9000/sugu-uat/products/riz.png";
    renderWithProviders(<ProductCard product={{ ...base, price: 3000, thumbnail: photo }} />);
    expect(screen.getByRole("img", { name: base.name })).toHaveAttribute("src", photo);
  });
});

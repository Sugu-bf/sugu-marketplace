// @vitest-environment jsdom
/**
 * SafeImage renders the real next/image: an undeclared host used to throw
 * "Invalid src prop … hostname is not configured" during render and take the
 * whole /search page down (UAT-005). Next skips that host check when
 * NODE_ENV is "test", so these tests assert the cause instead: an undeclared
 * host never goes through the loader (/_next/image), where the check lives.
 */
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SafeImage } from "../safe-image";
import { PRODUCT_FALLBACK_IMAGE } from "@/lib/images/image-hosts";

describe("SafeImage", () => {
  it("renders an image on an undeclared host unoptimized instead of throwing", () => {
    const src = "http://localhost:9000/sugu-uat/products/riz.png";
    render(<SafeImage src={src} alt="Riz" width={200} height={200} />);
    const img = screen.getByRole("img", { name: "Riz" });
    // Loaded directly by the browser, not through /_next/image.
    expect(img).toHaveAttribute("src", src);
  });

  it("sends declared production hosts through the optimizer", () => {
    render(<SafeImage src="https://cdn.sugu.pro/p/riz.png" alt="Riz" width={200} height={200} />);
    expect(screen.getByRole("img", { name: "Riz" }).getAttribute("src")).toContain("/_next/image?url=" + encodeURIComponent("https://cdn.feredia.com/p/riz.png"));
  });

  it("shows the local placeholder when the URL is missing or unusable", () => {
    const { rerender } = render(<SafeImage src={null} alt="Sans photo" width={100} height={100} />);
    expect(screen.getByRole("img", { name: "Sans photo" }).getAttribute("src")).toContain(
      encodeURIComponent(PRODUCT_FALLBACK_IMAGE),
    );

    rerender(<SafeImage src="photo-sans-slash.png" alt="Sans photo" width={100} height={100} />);
    expect(screen.getByRole("img", { name: "Sans photo" }).getAttribute("src")).toContain(
      encodeURIComponent(PRODUCT_FALLBACK_IMAGE),
    );
  });

  it("falls back to the placeholder when the image fails to load, and retries a new src", () => {
    const { rerender } = render(
      <SafeImage src="https://unknown.example/broken.png" alt="Produit" width={100} height={100} />,
    );
    fireEvent.error(screen.getByRole("img", { name: "Produit" }));
    expect(screen.getByRole("img", { name: "Produit" }).getAttribute("src")).toContain(
      encodeURIComponent(PRODUCT_FALLBACK_IMAGE),
    );

    rerender(<SafeImage src="https://unknown.example/other.png" alt="Produit" width={100} height={100} />);
    expect(screen.getByRole("img", { name: "Produit" })).toHaveAttribute(
      "src",
      "https://unknown.example/other.png",
    );
  });
});

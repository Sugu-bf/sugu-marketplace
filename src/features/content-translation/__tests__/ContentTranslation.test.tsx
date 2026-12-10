// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import userEvent from "@testing-library/user-event";
import { render, screen } from "@/test/render";
import { setTestLocale } from "@/test/intl";
import { ProductInfo } from "@/features/product/components/ProductInfo";
import type { Product } from "@/features/product";
import {
  ContentTranslationProvider,
  TranslatableHtml,
  TranslatableText,
  TranslationNotice,
} from "@/features/content-translation";

function Page({ translation }: { translation: Parameters<typeof ContentTranslationProvider>[0]["translation"] }) {
  return (
    <ContentTranslationProvider translation={translation}>
      <h1>
        <TranslatableText text="Scented rice" original="Riz parfumé" />
      </h1>
      <TranslationNotice />
      <TranslatableHtml html="<p>Long grain rice.</p>" originalHtml="<p>Riz long grain.</p>" />
    </ContentTranslationProvider>
  );
}

describe("machine translation transparency", () => {
  it("labels the translation and switches every field to the original", async () => {
    setTestLocale("en");
    const { container } = render(<Page translation={{ sourceLocale: "fr", canShowOriginal: true }} />);

    expect(screen.getByText("Automatically translated (original: Français)")).toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: "Show original" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("heading")).toHaveTextContent("Scented rice");

    await userEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Original text (Français)")).toBeInTheDocument();
    expect(screen.getByRole("heading")).toHaveTextContent("Riz parfumé");
    expect(screen.getByText("Riz parfumé")).toHaveAttribute("lang", "fr");
    expect(container.querySelector('div[lang="fr"]')?.innerHTML).toBe("<p>Riz long grain.</p>");

    await userEvent.click(toggle);
    expect(screen.getByRole("heading")).toHaveTextContent("Scented rice");
    expect(container.querySelector("[lang]")).toBeNull();
  });

  it("speaks French on a French page", () => {
    render(<Page translation={{ sourceLocale: "en", canShowOriginal: true }} />);

    expect(screen.getByText("Traduit automatiquement (original : English)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Voir l'original" })).toBeInTheDocument();
  });

  it("shows the label without a toggle when the original was not sent", () => {
    setTestLocale("en");
    render(<Page translation={{ sourceLocale: "fr", canShowOriginal: false }} />);

    expect(screen.getByText(/Automatically translated/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders nothing extra for content that is not machine-translated", () => {
    const { container } = render(<Page translation={null} />);

    expect(screen.queryByText(/Traduit automatiquement/)).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("heading")).toHaveTextContent("Scented rice");
    expect(container.querySelector("[lang]")).toBeNull();
  });

  it("shows the translated product title with no notice (terms of use, 4.3)", () => {
    setTestLocale("en");
    const product = {
      id: 1,
      name: "Scented rice",
      tags: [],
      price: 1000,
      stock: 3,
      rating: 4,
      reviewCount: 2,
      vendorName: "Shop",
      vendorSlug: "shop",
    } as unknown as Product;

    render(
      <ContentTranslationProvider translation={{ sourceLocale: "fr", canShowOriginal: true }}>
        <ProductInfo product={product} originalName="Riz parfumé" />
      </ContentTranslationProvider>,
    );

    expect(screen.queryByRole("button", { name: "Show original" })).toBeNull();
    expect(screen.queryByText(/Automatically translated/)).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Scented rice");
  });
});

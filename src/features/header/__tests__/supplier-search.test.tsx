// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { renderWithProviders, screen } from "@/test/render";
import SearchBar from "../components/SearchBar";
import SearchPage from "@/app/[locale]/(main)/search/page";

const { push, get, products } = vi.hoisted(() => ({ push: vi.fn(), get: vi.fn(), products: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/api", async importOriginal => ({
  ...await importOriginal<typeof import("@/lib/api")>(),
  api: { get },
}));
vi.mock("@/features/search", async importOriginal => ({
  ...await importOriginal<typeof import("@/features/search")>(),
  fetchSearchResults: products,
}));
vi.mock("@/app/[locale]/(main)/search/SearchPageClient", () => ({
  default: () => <div>Product listing and filters</div>,
}));

const vendor = { id: "v1", name: "Maison & Cie", slug: "maison-et-cie" };
const vendorResult = { data: { success: true, items: [vendor] } };
const emptyProducts = { data: { success: true, data: { products: [] } } };
const input = () => screen.getByRole("textbox", { name: "Rechercher un produit ou un fournisseur" });

beforeEach(() => {
  push.mockReset();
  get.mockReset().mockImplementation(async (url: string) =>
    url.includes("/vendors?") ? vendorResult : emptyProducts);
  products.mockReset().mockResolvedValue({
    products: [], pagination: { currentPage: 1, lastPage: 1, total: 0, perPage: 24 }, categoryFacets: [],
  });
});

describe("supplier search", () => {
  it("uses the correct parameters for both APIs and opens the store from the keyboard", async () => {
    renderWithProviders(<SearchBar popularSearches={[]} />);
    await userEvent.type(input(), "Maison");
    const row = await screen.findByRole("button", { name: "Maison & Cie" });
    const urls = get.mock.calls.map(([url]) => new URL(url, "https://example.org"));
    expect(urls.find(u => u.pathname.endsWith("/vendors"))?.searchParams.get("q")).toBe("Maison");
    expect(urls.find(u => u.pathname.endsWith("/web-products"))?.searchParams.get("search")).toBe("Maison");
    await userEvent.keyboard("{ArrowDown}");
    expect(row).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(push).toHaveBeenCalledWith("/store/maison-et-cie");
  });

  it("keeps suppliers available if product suggestions fail and escapes the directory query", async () => {
    get.mockImplementation(async (url: string) => {
      if (url.includes("/vendors?")) return vendorResult;
      throw new Error("products offline");
    });
    renderWithProviders(<SearchBar popularSearches={[]} />);
    await userEvent.type(input(), "Maison & Cie");
    await userEvent.click(await screen.findByRole("button", { name: "Voir tous les fournisseurs" }));
    expect(push).toHaveBeenCalledWith("/fournisseurs?q=Maison+%26+Cie");
  });

  it("submits the combined search straight away, without waiting for suggestions", async () => {
    renderWithProviders(<SearchBar popularSearches={[]} />);
    await userEvent.type(input(), "Maison & Cie{Enter}");
    expect(push).toHaveBeenCalledWith("/search?q=Maison%20%26%20Cie");
  });

  it("shows the actual store instead of the empty product screen on a supplier-only match", async () => {
    renderWithProviders(await SearchPage({
      params: Promise.resolve({ locale: "fr" }), searchParams: Promise.resolve({ q: "Maison" }),
    }));
    expect(screen.getByRole("link", { name: "Maison & Cie" })).toHaveAttribute("href", "/store/maison-et-cie");
    expect(screen.queryByText(/0 produits trouvés/)).not.toBeInTheDocument();
    expect(screen.queryByText("Product listing and filters")).not.toBeInTheDocument();
  });

  it("keeps product filters available, even if a supplier has the same name", async () => {
    renderWithProviders(await SearchPage({
      params: Promise.resolve({ locale: "fr" }), searchParams: Promise.resolve({ q: "Maison", in_stock: "1" }),
    }));
    expect(get).not.toHaveBeenCalled();
    expect(screen.getByText("Product listing and filters")).toBeInTheDocument();
  });
});

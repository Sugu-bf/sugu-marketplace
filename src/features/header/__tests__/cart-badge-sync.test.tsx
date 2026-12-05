// @vitest-environment jsdom
/**
 * UAT-017: after an order, /cart said « Votre panier est vide » (0 lines in
 * the database) while the header badge still showed 2: the badge came from
 * the local preview of the items added, which an empty server cart never
 * cleared.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { emitCartChanged } from "@/features/cart/events/cart-events";
import { getCartItems, setCartItems } from "@/features/cart/events/cart-storage";

const { fetchCartPreview } = vi.hoisted(() => ({ fetchCartPreview: vi.fn() }));
vi.mock("../api/header.api", () => ({ fetchCartPreview }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import CartDropdown from "../components/CartDropdown";

const EMPTY = { items: [], totals: { subtotal: 0, total: 0, item_count: 0, qty_total: 0 } };

const badge = () => screen.queryByRole("link", { name: /Panier/ });

function storeTwoItems() {
  setCartItems([
    { id: "p1", name: "Riz", slug: "riz", thumbnail: "/x.png", price: 2500, qty: 1 },
    { id: "p2", name: "T-shirt", slug: "t-shirt", thumbnail: "/y.png", price: 6000, qty: 1 },
  ]);
}

beforeEach(() => {
  localStorage.clear();
  fetchCartPreview.mockReset();
});

describe("header cart badge", () => {
  it("drops a stored preview the server's empty cart contradicts", async () => {
    storeTwoItems();
    fetchCartPreview.mockResolvedValue(EMPTY);

    render(<CartDropdown />);

    await waitFor(() => expect(badge()).toHaveAttribute("aria-label", "Panier"));
    expect(getCartItems()).toEqual([]);
  });

  it("keeps the preview when the server cannot be read", async () => {
    storeTwoItems();
    fetchCartPreview.mockResolvedValue(null);

    render(<CartDropdown />);

    await waitFor(() => expect(fetchCartPreview).toHaveBeenCalled());
    expect(badge()).toHaveAttribute("aria-label", "Panier (2 articles)");
  });

  it("reads the cart again after an order is placed", async () => {
    fetchCartPreview.mockResolvedValue(EMPTY);
    render(<CartDropdown />);

    act(() => {
      emitCartChanged({ action: "add", item: { id: "p1", name: "Riz", slug: "riz", thumbnail: "/x.png", price: 2500, qty: 2 } });
    });
    expect(badge()).toHaveAttribute("aria-label", "Panier (2 articles)");

    act(() => emitCartChanged({ action: "update" }));

    await waitFor(() => expect(badge()).toHaveAttribute("aria-label", "Panier"));
    expect(fetchCartPreview).toHaveBeenCalledTimes(1);
  });

  it("takes the count the cart page read from the server", () => {
    storeTwoItems();
    fetchCartPreview.mockReturnValue(new Promise(() => {}));
    render(<CartDropdown />);

    act(() => emitCartChanged({ action: "update", count: 0 }));

    expect(badge()).toHaveAttribute("aria-label", "Panier");
    expect(getCartItems()).toEqual([]);
  });
});

describe("the cart page tells the header what the server holds", () => {
  it("emits the server's count once the cart is read", async () => {
    vi.resetModules();
    vi.doMock("@/features/cart/api/cart.api", async (importOriginal) => ({
      ...(await importOriginal<typeof import("@/features/cart/api/cart.api")>()),
      fetchCart: vi.fn().mockResolvedValue({
        lines: [],
        totals: {
          subtotal: 0, discount: 0, shipping: 0, shippingDiscount: 0, fees: 0, total: 0,
          itemCount: 0, qtyTotal: 0, currency: "XOF", shippingPending: true,
        },
        couponCode: null,
        warnings: [],
        isEmpty: true,
      }),
    }));
    const { renderHook } = await import("@testing-library/react");
    const { useCart } = await import("@/features/cart/hooks/use-cart");
    const { onCartChanged } = await import("@/features/cart/events/cart-events");
    const seen = vi.fn();
    const stop = onCartChanged(seen);

    const stale = {
      lines: [],
      totals: {
        subtotal: 8500, discount: 0, shipping: 0, shippingDiscount: 0, fees: 0, total: 8500,
        itemCount: 2, qtyTotal: 2, currency: "XOF", shippingPending: true,
      },
      couponCode: null,
      warnings: [],
      isEmpty: false,
    };
    renderHook(() => useCart(stale));

    await waitFor(() => expect(seen).toHaveBeenCalledWith({ action: "update", count: 0 }));
    stop();
    vi.doUnmock("@/features/cart/api/cart.api");
  });
});

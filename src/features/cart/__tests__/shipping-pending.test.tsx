// @vitest-environment jsdom
/**
 * UAT-007: the cart announced "Livraison Gratuite" (and a final-looking total)
 * before any delivery rate was chosen; the checkout then added 1 500 FCFA.
 * The cart's shipping 0 is GetCartAction's placeholder, not free delivery.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { OrderSummary } from "../components/OrderSummary";
import { CheckoutOrderSummary } from "@/features/checkout/components/CheckoutOrderSummary";
import type { CartTotalsUI } from "../api/cart.types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const totals: CartTotalsUI = {
  subtotal: 2500,
  discount: 0,
  shipping: 0,
  shippingDiscount: 0,
  fees: 0,
  total: 2500,
  itemCount: 1,
  qtyTotal: 1,
  currency: "XOF",
  shippingPending: true,
};

function renderCart(overrides: Partial<CartTotalsUI> = {}) {
  return render(
    <OrderSummary
      totals={{ ...totals, ...overrides }}
      couponCode={null}
      onApplyCoupon={vi.fn()}
      onRemoveCoupon={vi.fn()}
      onCheckout={vi.fn()}
      onMobileMoneyPayment={vi.fn()}
      isApplyingCoupon={false}
      isCheckingOut={false}
      couponMessage={null}
    />,
  );
}

describe("cart summary before a delivery rate is chosen", () => {
  it("says the delivery is calculated at the next step, never free", () => {
    renderCart();
    expect(screen.getByText("Calculée à l'étape suivante")).toBeInTheDocument();
    expect(screen.queryByText(/Gratuite/)).not.toBeInTheDocument();
  });

  it("does not present the total as final", () => {
    renderCart();
    expect(screen.getByText("Total hors livraison")).toBeInTheDocument();
    expect(screen.queryByText(/^Total$/)).not.toBeInTheDocument();
  });

  it("shows the amount once the backend prices the delivery", () => {
    renderCart({ shipping: 1500, total: 4000, shippingPending: false });
    expect(screen.queryByText("Calculée à l'étape suivante")).not.toBeInTheDocument();
    expect(screen.getByText(/^Total$/)).toBeInTheDocument();
  });
});

describe("checkout summary before a delivery rate is chosen", () => {
  const base = {
    items: [],
    subtotal: 2500,
    shippingCost: 0,
    discount: 0,
    total: 2500,
    couponCode: null,
    paymentMethod: "cod" as const,
    onPaymentMethodChange: vi.fn(),
  };

  it("asks for a rate instead of announcing free delivery", () => {
    render(<CheckoutOrderSummary {...base} shippingPending />);
    expect(screen.getByText("Selon le tarif choisi")).toBeInTheDocument();
    expect(screen.queryByText("Gratuite")).not.toBeInTheDocument();
    expect(screen.getByText("Total hors livraison")).toBeInTheDocument();
  });

  it("keeps the server's free delivery once a rate is chosen", () => {
    render(<CheckoutOrderSummary {...base} shippingPending={false} />);
    expect(screen.getByText("Gratuite")).toBeInTheDocument();
    expect(screen.getByText(/^Total$/)).toBeInTheDocument();
  });
});

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sessionQueryKey } from "@/hooks/use-session";
import { type Cart, cartKeys } from "@/lib/cart";
import { featureKeys } from "@/lib/features";
import { orderKeys } from "@/lib/orders";
import es from "../../../messages/es.json";
import { CheckoutView } from "./checkout-view";

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => "/es/checkout",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const cart = (acceptsQr: boolean): Cart => ({
  total_units: 1,
  groups: [
    {
      seller: { id: "s1", name: "Tienda Uno" },
      accepts_qr: acceptsQr,
      pickup: null,
      items: [
        {
          product: "p1",
          name: "Mate",
          image: null,
          unit_price: "10.00",
          currency: "BOB",
          quantity: 1,
          stock: 5,
          subtotal: "10.00",
          unavailable: false,
          over_stock: false,
        },
      ],
      subtotals: [{ currency: "BOB", amount: "10.00" }],
      can_checkout: true,
    },
  ],
});

function renderCheckout({
  payments,
  acceptsQr,
}: {
  payments: boolean;
  acceptsQr: boolean;
}) {
  const client = new QueryClient();
  client.setQueryData(sessionQueryKey, {
    authenticated: true,
    user: { id: "u1" },
  });
  client.setQueryData(featureKeys.all, { payments, orders: true });
  client.setQueryData(cartKeys.cart, cart(acceptsQr));
  client.setQueryData(orderKeys.lastDelivery, null);
  return render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="es" messages={es}>
        <CheckoutView />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

afterEach(cleanup);

describe("CheckoutView payment options", () => {
  it("offers the seller's QR while payments are on", () => {
    renderCheckout({ payments: true, acceptsQr: true });
    const qr = screen.getByRole("radio", { name: /QR al vendedor/ });
    expect(qr).toBeTruthy();
    expect((qr as HTMLInputElement).checked).toBe(true);
  });

  it("shows only cash, with no QR hint, when payments are off", () => {
    renderCheckout({ payments: false, acceptsQr: true });
    expect(screen.queryByRole("radio", { name: /QR al vendedor/ })).toBeNull();
    expect(screen.queryByText(es.checkout.qrUnavailable)).toBeNull();
    expect(screen.queryByText(es.checkout.qrHint)).toBeNull();
    const cash = screen.getByRole("radio", { name: /Efectivo/ });
    expect((cash as HTMLInputElement).checked).toBe(true);
  });
});

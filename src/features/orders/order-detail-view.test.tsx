import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { featureKeys } from "@/lib/features";
import { type OrderDetail, orderKeys } from "@/lib/orders";
import es from "../../../messages/es.json";
import { OrderDetailView } from "./order-detail-view";

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => "/es/orders/o1",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
}));

// A QR order still waiting for payment, placed before the switch.
const order: OrderDetail = {
  id: "o1",
  code: "OR-000001",
  status: "pending_payment",
  seller: { id: "s1", name: "Tienda Uno" },
  buyer: { id: "u1", name: "Ana" },
  currency: "BOB",
  total: "10.00",
  units: 1,
  payment_method: "qr",
  delivery_method: "delivery",
  has_receipt: false,
  created_at: "2026-11-01T10:00:00Z",
  items: [
    {
      product: "p1",
      product_name: "Mate",
      unit_price: "10.00",
      quantity: 1,
      subtotal: "10.00",
    },
  ],
  payment_qr_url: "https://cdn.test/qr.png",
  receipt_url: null,
  recipient_name: "Ana",
  phone: "71234567",
  address: "Calle 1",
  reference: "",
  pickup_address: "",
  pickup_notes: "",
  buyer_note: "",
  confirmed_at: null,
  shipped_at: null,
  ready_at: null,
  delivered_at: null,
  delivered_by: "",
  fulfilment_note: "",
  expires_at: "2099-01-01T00:00:00Z",
  buyer_can_cancel: true,
  cancelled_at: null,
  cancelled_by: "",
  cancel_reason: "",
  updated_at: "2026-11-01T10:00:00Z",
};

function renderOrder(payments: boolean) {
  const client = new QueryClient();
  client.setQueryData(featureKeys.all, { payments });
  client.setQueryData(orderKeys.detail(order.id), {
    ...order,
    // The API sends no QR while payments are off.
    payment_qr_url: payments ? order.payment_qr_url : null,
  });
  return render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="es" messages={es}>
        <OrderDetailView orderId={order.id} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

afterEach(cleanup);

describe("OrderDetailView with a QR order awaiting payment", () => {
  it("shows the seller's QR and the receipt upload while payments are on", () => {
    renderOrder(true);
    expect(screen.getByRole("img", { name: /QR de pago/ })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: es.orders.qr.attach }),
    ).toBeTruthy();
    expect(screen.getByText(es.orders.status.pending_payment)).toBeTruthy();
  });

  it("hides every payment step when payments are off, keeping cancel", () => {
    renderOrder(false);
    expect(screen.queryByRole("img", { name: /QR de pago/ })).toBeNull();
    expect(
      screen.queryByRole("button", { name: es.orders.qr.attach }),
    ).toBeNull();
    expect(screen.queryByText(es.orders.qr.title)).toBeNull();
    expect(screen.queryByText(/adjunta tu comprobante/)).toBeNull();
    expect(screen.getByText(es.orders.detail.sellerWillConfirm)).toBeTruthy();
    expect(screen.getByText(es.orders.status.awaiting_seller)).toBeTruthy();
    expect(
      screen.getByRole("button", { name: es.orders.cancel.button }),
    ).toBeTruthy();
  });
});

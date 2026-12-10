import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { featureKeys } from "@/lib/features";
import { type Dispute, type OrderDetail, orderKeys } from "@/lib/orders";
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
  dispute: null,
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
  delivery_code: null,
  can_dispute: false,
  dispute_deadline: null,
};

function renderOrder(
  payments: boolean,
  changes: Partial<OrderDetail> = {},
  dispute?: Dispute,
  orders = true,
) {
  const client = new QueryClient();
  client.setQueryData(featureKeys.all, { payments, orders });
  client.setQueryData(orderKeys.detail(order.id), {
    ...order,
    // The API sends no QR while payments are off.
    payment_qr_url: payments ? order.payment_qr_url : null,
    ...changes,
  });
  if (dispute) client.setQueryData(orderKeys.dispute(order.id), dispute);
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

const delivered: Partial<OrderDetail> = {
  status: "delivered",
  payment_method: "cash",
  payment_qr_url: null,
  expires_at: null,
  buyer_can_cancel: false,
  delivered_at: "2026-11-03T10:00:00Z",
  delivered_by: "code",
};

describe("Delivery code and problem reports", () => {
  it("shows the delivery code only while the API sends it", () => {
    renderOrder(true, {
      status: "shipped",
      payment_method: "cash",
      expires_at: null,
      delivery_code: "042917",
    });
    expect(screen.getByTestId("delivery-code").textContent).toBe("042917");
    expect(screen.getByText(es.orders.code.hint)).toBeTruthy();
    cleanup();
    renderOrder(true);
    expect(screen.queryByTestId("delivery-code")).toBeNull();
  });

  it("says a delivered order was confirmed with the code and offers a report until the deadline", () => {
    renderOrder(true, {
      ...delivered,
      can_dispute: true,
      dispute_deadline: "2026-11-06T10:00:00Z",
    });
    expect(screen.getByText(es.orders.detail.deliveredWithCode)).toBeTruthy();
    const report = screen.getByRole("button", {
      name: es.orders.dispute.report,
    });
    fireEvent.click(report);
    const submit = screen.getByRole("button", {
      name: es.orders.dispute.submit,
    }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    fireEvent.click(screen.getByLabelText(es.orders.dispute.reasons.damaged));
    fireEvent.change(screen.getByLabelText(es.orders.dispute.description), {
      target: { value: "Llegó con la tapa rota." },
    });
    expect(submit.disabled).toBe(false);
    expect(screen.getByText(es.orders.dispute.mediation)).toBeTruthy();
  });

  it("hides the report button when the window has passed", () => {
    renderOrder(true, { ...delivered, can_dispute: false });
    expect(
      screen.queryByRole("button", { name: es.orders.dispute.report }),
    ).toBeNull();
  });

  it("shows the thread and the staff note of a closed report", () => {
    const dispute: Dispute = {
      id: "d1",
      status: "closed",
      reason: "damaged",
      opened_at: "2026-11-03T12:00:00Z",
      order: { id: "o1", code: "OR-000001", status: "delivered" },
      last_message_at: "2026-11-04T12:00:00Z",
      closed_at: "2026-11-05T12:00:00Z",
      closed_by_role: "staff",
      resolution_note: "El vendedor repuso el producto.",
      messages: [
        {
          id: 1,
          author_role: "buyer",
          author_name: "Ana",
          body: "Llegó con la tapa rota.",
          photos: [],
          created_at: "2026-11-03T12:00:00Z",
        },
        {
          id: 2,
          author_role: "seller",
          author_name: "Tienda Uno",
          body: "Te envío otro mañana.",
          photos: ["https://cdn.test/p.png"],
          created_at: "2026-11-04T12:00:00Z",
        },
      ],
    };
    renderOrder(
      true,
      {
        ...delivered,
        dispute: {
          id: "d1",
          status: "closed",
          reason: "damaged",
          opened_at: dispute.opened_at,
        },
      },
      dispute,
    );
    expect(screen.getByText("Llegó con la tapa rota.")).toBeTruthy();
    expect(screen.getByText("Te envío otro mañana.")).toBeTruthy();
    expect(
      screen.getByRole("img", { name: es.orders.dispute.photoAlt }),
    ).toBeTruthy();
    expect(screen.getByText(/El vendedor repuso el producto\./)).toBeTruthy();
    expect(screen.queryByLabelText(es.orders.dispute.reply)).toBeNull();
  });
});

describe("OrderDetailView while orders are off (catalog mode)", () => {
  it("shows a pending QR order without paying, deadline or cancel", () => {
    renderOrder(true, {}, undefined, false);
    expect(screen.getByText(es.orders.status.pending_payment)).toBeTruthy();
    expect(screen.getByText(/Mate/)).toBeTruthy();
    expect(screen.queryByRole("img", { name: /QR de pago/ })).toBeNull();
    expect(
      screen.queryByRole("button", { name: es.orders.qr.attach }),
    ).toBeNull();
    expect(screen.queryByText(es.orders.detail.sellerWillConfirm)).toBeNull();
    expect(
      screen.queryByRole("button", { name: es.orders.cancel.button }),
    ).toBeNull();
  });

  it("hides the delivery code and the received button", () => {
    renderOrder(
      true,
      {
        status: "shipped",
        payment_method: "cash",
        expires_at: null,
        buyer_can_cancel: false,
        delivery_code: "042917",
      },
      undefined,
      false,
    );
    expect(
      screen.getAllByText(es.orders.status.shipped).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByTestId("delivery-code")).toBeNull();
    expect(
      screen.queryByRole("button", { name: es.orders.received.button }),
    ).toBeNull();
  });

  it("offers no report or rating on a delivered order", () => {
    renderOrder(
      true,
      { ...delivered, can_dispute: true, dispute_deadline: "2099-01-01" },
      undefined,
      false,
    );
    expect(
      screen.queryByRole("button", { name: es.orders.dispute.report }),
    ).toBeNull();
    expect(screen.queryByText(es.reviews.rate.title)).toBeNull();
  });

  it("keeps an open report readable without reply or withdraw", () => {
    const dispute: Dispute = {
      id: "d1",
      status: "open",
      reason: "damaged",
      opened_at: "2026-11-03T12:00:00Z",
      order: { id: "o1", code: "OR-000001", status: "delivered" },
      last_message_at: "2026-11-03T12:00:00Z",
      closed_at: null,
      closed_by_role: null,
      resolution_note: "",
      messages: [
        {
          id: 1,
          author_role: "buyer",
          author_name: "Ana",
          body: "Llegó con la tapa rota.",
          photos: [],
          created_at: "2026-11-03T12:00:00Z",
        },
      ],
    };
    renderOrder(
      true,
      {
        ...delivered,
        dispute: {
          id: "d1",
          status: "open",
          reason: "damaged",
          opened_at: dispute.opened_at,
        },
      },
      dispute,
      false,
    );
    expect(screen.getByText("Llegó con la tapa rota.")).toBeTruthy();
    expect(screen.queryByLabelText(es.orders.dispute.reply)).toBeNull();
    expect(
      screen.queryByRole("button", { name: es.orders.dispute.withdraw }),
    ).toBeNull();
  });
});

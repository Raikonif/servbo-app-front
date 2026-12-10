import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { featureKeys } from "@/lib/features";
import { type OrderSummary, orderKeys } from "@/lib/orders";
import es from "../../../messages/es.json";
import { OrdersView } from "./orders-view";

const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => "/es/orders",
  useSearchParams: () => new URLSearchParams("placed=OR-000001"),
  useRouter: () => ({
    push: vi.fn(),
    replace,
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const order: OrderSummary = {
  id: "o1",
  code: "OR-000001",
  status: "delivered",
  seller: { id: "s1", name: "Tienda Uno" },
  buyer: { id: "u1", name: "Ana" },
  currency: "BOB",
  total: "10.00",
  units: 1,
  payment_method: "cash",
  delivery_method: "delivery",
  has_receipt: false,
  dispute: null,
  created_at: "2026-11-01T10:00:00Z",
};

function renderOrders(orders: boolean, results: OrderSummary[]) {
  const client = new QueryClient();
  client.setQueryData(featureKeys.all, {
    payments: false,
    credits: false,
    orders,
  });
  client.setQueryData(orderKeys.list(1), {
    count: results.length,
    next: null,
    previous: null,
    results,
  });
  render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="es" messages={es}>
        <OrdersView />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("OrdersView while orders are off", () => {
  it("sends users without orders to their activity", async () => {
    renderOrders(false, []);
    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(replace.mock.calls[0][0]).toBe("/es/activity");
    expect(screen.queryByText(es.orders.empty)).toBeNull();
  });

  it("lists past orders without the order-placed banner", () => {
    renderOrders(false, [order]);
    expect(screen.getByText("OR-000001")).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });

  it("keeps the banner and the empty list while orders are on", () => {
    renderOrders(true, []);
    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.getByText(es.orders.empty)).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });
});

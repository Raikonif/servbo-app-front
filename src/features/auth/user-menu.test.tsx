import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sessionQueryKey } from "@/hooks/use-session";
import { featureKeys } from "@/lib/features";
import { orderKeys } from "@/lib/orders";
import es from "../../../messages/es.json";
import { UserMenu } from "./user-menu";

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => "/es",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
}));

function openMenu(
  credits: boolean,
  { orders = true, orderCount }: { orders?: boolean; orderCount?: number } = {},
) {
  const client = new QueryClient();
  client.setQueryData(sessionQueryKey, {
    authenticated: true,
    user: { id: "u1", email: "ana@example.com", is_seller: false },
  });
  client.setQueryData(featureKeys.all, { payments: true, credits, orders });
  if (orderCount !== undefined)
    client.setQueryData(orderKeys.count, orderCount);
  render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="es" messages={es}>
        <UserMenu />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: es.auth.userMenu.open }));
}

afterEach(cleanup);

describe("UserMenu", () => {
  it("links to billing while credits are on", () => {
    openMenu(true);
    expect(
      screen.getByRole("link", { name: es.auth.userMenu.billing }),
    ).toBeTruthy();
  });

  it("has no billing link while credits are off", () => {
    openMenu(false);
    expect(
      screen.queryByRole("link", { name: es.auth.userMenu.billing }),
    ).toBeNull();
    expect(
      screen.getByRole("link", { name: es.auth.userMenu.profile }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: es.auth.userMenu.becomeSeller }),
    ).toBeTruthy();
  });

  it("links to the orders while orders are on", () => {
    openMenu(true);
    expect(
      screen.getByRole("link", { name: es.auth.userMenu.orders }),
    ).toBeTruthy();
  });

  it("keeps the order history for buyers who ordered while orders are off", () => {
    openMenu(false, { orders: false, orderCount: 3 });
    expect(
      screen.getByRole("link", { name: es.auth.userMenu.orders }),
    ).toBeTruthy();
  });

  it("has no orders link for buyers without orders while orders are off", () => {
    openMenu(false, { orders: false, orderCount: 0 });
    expect(
      screen.queryByRole("link", { name: es.auth.userMenu.orders }),
    ).toBeNull();
    expect(
      screen.getByRole("link", { name: es.auth.userMenu.activity }),
    ).toBeTruthy();
  });
});

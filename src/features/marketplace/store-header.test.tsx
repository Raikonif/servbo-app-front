import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sessionQueryKey } from "@/hooks/use-session";
import { featureKeys } from "@/lib/features";
import es from "../../../messages/es.json";
import { StoreHeader } from "./store-header";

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

// Reads the system theme (matchMedia), which jsdom lacks.
vi.mock("./theme-toggle", () => ({ ThemeToggle: () => null }));

function renderHeader(orders: boolean) {
  const client = new QueryClient();
  client.setQueryData(sessionQueryKey, { authenticated: false, user: null });
  client.setQueryData(featureKeys.all, {
    payments: false,
    credits: false,
    orders,
  });
  render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="es" messages={es}>
        <StoreHeader />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

const sections = [
  es.header.products,
  es.header.services,
  es.header.buy,
  es.header.stores,
];

afterEach(cleanup);

describe("StoreHeader", () => {
  it("has no cart while orders are off and keeps the four sections", () => {
    renderHeader(false);
    expect(screen.queryByRole("link", { name: es.cart.linkLabel })).toBeNull();
    const nav = screen.getByRole("navigation", { name: es.header.nav });
    for (const label of sections) {
      expect(nav.textContent).toContain(label);
    }
  });

  it("shows the cart while orders are on", () => {
    renderHeader(true);
    expect(screen.getByRole("link", { name: es.cart.linkLabel })).toBeTruthy();
  });
});

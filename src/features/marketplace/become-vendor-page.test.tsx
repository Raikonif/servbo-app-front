import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { billingKeys, type SellerSubscriptionState } from "@/lib/billing";
import { featureKeys } from "@/lib/features";
import es from "../../../messages/es.json";
import { BecomeVendorPage } from "./become-vendor-page";

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => "/es/become-a-vendor",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const state: SellerSubscriptionState = {
  is_seller: false,
  credits: { free: 0, free_resets_at: null, paid: 0, total: 0 },
  pricing: { free_credits: 6, period_days: 30, publish_cost: 1, edit_cost: 1 },
  products: { published: 0, drafts: 0 },
  pending_payment: null,
  last_purchase: null,
};

function renderPage(
  { payments, credits }: { payments: boolean; credits: boolean },
  subscription: SellerSubscriptionState = state,
) {
  const client = new QueryClient();
  client.setQueryData(featureKeys.all, { payments, credits });
  client.setQueryData(billingKeys.sellerSubscription, subscription);
  client.setQueryData(billingKeys.creditPacks, [
    {
      id: "pack1",
      name: "Básico",
      description: "",
      credits: 10,
      price_amount: 20,
      currency: "BOB",
    },
  ]);
  return render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="es" messages={es}>
        <BecomeVendorPage />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

afterEach(cleanup);

describe("BecomeVendorPage", () => {
  it("offers packs and promotion codes while payments and credits are on", () => {
    renderPage({ payments: true, credits: true });
    expect(screen.getByRole("radio", { name: /Básico/ })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: es.becomeSeller.promo.haveCode }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: es.becomeSeller.billingLink }),
    ).toBeTruthy();
  });

  it("keeps only free activation when payments are off", () => {
    renderPage({ payments: false, credits: true });
    expect(screen.queryByRole("radio", { name: /Básico/ })).toBeNull();
    expect(
      screen.queryByRole("button", { name: es.becomeSeller.promo.haveCode }),
    ).toBeNull();
    expect(screen.queryByText(es.becomeSeller.steps.more)).toBeNull();
    expect(screen.getByText(es.becomeSeller.introFree)).toBeTruthy();
    expect(
      screen.getByRole("button", { name: es.credits.becomeSellerCard.cta }),
    ).toBeTruthy();
  });

  it("sells free publishing, with no credit wording, when credits are off", () => {
    // Payments on: credits alone switch the packs, codes and wallet off.
    const { container } = renderPage({ payments: true, credits: false });
    expect(screen.queryByRole("radio")).toBeNull();
    expect(
      screen.queryByRole("button", { name: es.becomeSeller.promo.haveCode }),
    ).toBeNull();
    expect(
      screen.queryByRole("link", { name: es.becomeSeller.billingLink }),
    ).toBeNull();
    expect(screen.getByText(es.becomeSeller.introCatalog)).toBeTruthy();
    expect(screen.getByText(es.becomeSeller.steps.publishCatalog)).toBeTruthy();
    expect(
      screen.getByText(es.credits.becomeSellerCard.introCatalog),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: es.credits.becomeSellerCard.cta }),
    ).toBeTruthy();
    expect(container.textContent).not.toMatch(/cr[eé]dito|paquete|QR/i);
  });

  it("shows a seller no wallet or credit history when credits are off", () => {
    const { container } = renderPage(
      { payments: true, credits: false },
      {
        ...state,
        is_seller: true,
        credits: { free: 4, free_resets_at: null, paid: 3, total: 7 },
        products: { published: 2, drafts: 1 },
      },
    );
    expect(screen.getByText(es.credits.sellerCard.title)).toBeTruthy();
    expect(screen.getByText(es.credits.sellerCard.publishFree)).toBeTruthy();
    expect(screen.queryByText(es.credits.history)).toBeNull();
    expect(container.textContent).not.toMatch(/cr[eé]dito|paquete/i);
  });
});

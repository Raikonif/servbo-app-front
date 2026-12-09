import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it } from "vitest";
import type { SellerSubscriptionState } from "@/lib/billing";
import { featureKeys } from "@/lib/features";
import es from "../../../messages/es.json";
import { BecomeSellerCard, SellerCreditsCard } from "./seller-credits";

const state: SellerSubscriptionState = {
  is_seller: true,
  credits: {
    free: 4,
    free_resets_at: "2026-12-01T00:00:00Z",
    paid: 3,
    total: 7,
  },
  pricing: { free_credits: 6, period_days: 30, publish_cost: 1, edit_cost: 1 },
  products: { published: 2, drafts: 1 },
  pending_payment: null,
  last_purchase: null,
};

function renderWith(payments: boolean, ui: React.ReactNode, credits = true) {
  const client = new QueryClient();
  client.setQueryData(featureKeys.all, { payments, credits });
  return render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="es" messages={es}>
        {ui}
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

afterEach(cleanup);

describe("seller credit cards", () => {
  it("show balances and costs while payments are on", () => {
    renderWith(true, <SellerCreditsCard state={state} />);
    expect(screen.getByText(es.credits.free)).toBeTruthy();
    expect(screen.getByText(es.credits.paid)).toBeTruthy();
    expect(screen.queryByText(es.credits.freeForNow)).toBeNull();
  });

  it("say publishing is free, with no balances, when payments are off", () => {
    renderWith(false, <SellerCreditsCard state={state} />);
    expect(screen.queryByText(es.credits.free)).toBeNull();
    expect(screen.queryByText(es.credits.paid)).toBeNull();
    expect(screen.queryByText(/cuesta/)).toBeNull();
    expect(screen.getByText(es.credits.freeForNow)).toBeTruthy();
  });

  it("keep free activation, without credit wording, when payments are off", () => {
    renderWith(
      false,
      <BecomeSellerCard state={{ ...state, is_seller: false }} />,
    );
    expect(
      screen.getByText(es.credits.becomeSellerCard.introFree),
    ).toBeTruthy();
    expect(screen.queryByText(/créditos gratis cada/)).toBeNull();
    expect(
      screen.getByRole("button", { name: es.credits.becomeSellerCard.cta }),
    ).toBeTruthy();
  });

  it("drop balances, credit history and credit words when credits are off", () => {
    const { container } = renderWith(
      true,
      <SellerCreditsCard state={state} />,
      false,
    );
    expect(screen.queryByText(es.credits.free)).toBeNull();
    expect(screen.queryByText(es.credits.history)).toBeNull();
    expect(screen.getByText(es.credits.sellerCard.publishFree)).toBeTruthy();
    expect(screen.getByText(es.credits.openCreator)).toBeTruthy();
    expect(container.textContent).not.toMatch(/cr[eé]dito/i);
  });

  it("offer free activation with no credit words when credits are off", () => {
    const { container } = renderWith(
      true,
      <BecomeSellerCard state={{ ...state, is_seller: false }} />,
      false,
    );
    expect(
      screen.getByText(es.credits.becomeSellerCard.introCatalog),
    ).toBeTruthy();
    expect(container.textContent).not.toMatch(/cr[eé]dito/i);
  });
});

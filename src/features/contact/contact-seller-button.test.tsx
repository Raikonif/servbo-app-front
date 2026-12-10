import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sessionQueryKey } from "@/hooks/use-session";
import {
  catalogKeys,
  type SellerContactHint,
  type SellerDetail,
} from "@/lib/catalog";
import es from "../../../messages/es.json";
import { ContactSellerButton } from "./contact-seller-button";

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => "/es/products/p1",
}));

const listing = {
  id: "p1",
  kind: "product" as const,
  name: "Mate de calabaza",
  seller: "s1",
};
const url = "https://servbo.test/es/products/p1";
const message = `Hola, vi «${listing.name}» en Servbo: ${url}`;

function renderButton(
  contact: SellerContactHint,
  {
    userId = null,
    seller,
  }: { userId?: string | null; seller?: Partial<SellerDetail> } = {},
) {
  const client = new QueryClient();
  client.setQueryData(sessionQueryKey, {
    authenticated: Boolean(userId),
    user: userId ? { id: userId, email: "ana@example.com" } : null,
  });
  if (seller) client.setQueryData(catalogKeys.seller("s1"), seller);
  return render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="es" messages={es}>
        <ContactSellerButton
          contact={contact}
          listing={listing}
          listingUrl={url}
        />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

const whatsappLink = () =>
  screen.getByRole("link", { name: es.contact.listing.button });

afterEach(cleanup);

describe("ContactSellerButton", () => {
  it("opens a public WhatsApp with the listing's name and URL", () => {
    renderButton({ whatsapp: "public", wa_link: "https://wa.me/59170000001" });
    const link = whatsappLink();
    expect(link.getAttribute("href")).toBe(
      `https://wa.me/59170000001?text=${encodeURIComponent(message)}`,
    );
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
  });

  it("sends signed-out visitors to sign in for a members-only number", () => {
    renderButton({ whatsapp: "members", wa_link: null });
    expect(whatsappLink().getAttribute("href")).toBe(
      `/es/login?next=${encodeURIComponent("/products/p1")}`,
    );
    expect(screen.getByText(es.contact.listing.signInHint)).toBeTruthy();
  });

  it("gives signed-in users the members-only number from the seller", () => {
    renderButton(
      { whatsapp: "members", wa_link: null },
      {
        userId: "u1",
        seller: {
          id: "s1",
          contacts: {
            phone: null,
            whatsapp: "+59170000002",
            wa_link: "https://wa.me/59170000002",
            address: null,
          },
        },
      },
    );
    expect(whatsappLink().getAttribute("href")).toBe(
      `https://wa.me/59170000002?text=${encodeURIComponent(message)}`,
    );
  });

  it("leads to the seller's profile when there is no reachable number", () => {
    renderButton({ whatsapp: null, wa_link: null }, { userId: "u1" });
    expect(
      screen
        .getByRole("link", { name: es.contact.listing.profile })
        .getAttribute("href"),
    ).toBe("/es/sellers/s1");
    expect(
      screen.queryByRole("link", { name: es.contact.listing.button }),
    ).toBeNull();
  });

  it("shows nothing on the seller's own listing", () => {
    renderButton(
      { whatsapp: "public", wa_link: "https://wa.me/59170000001" },
      { userId: "s1" },
    );
    expect(screen.queryByRole("link")).toBeNull();
  });
});

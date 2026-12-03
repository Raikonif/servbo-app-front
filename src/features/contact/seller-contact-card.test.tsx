import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it } from "vitest";
import type { SellerContacts, SellerLinks } from "@/lib/catalog";
import es from "../../../messages/es.json";
import { placeLabel, SellerContactCard } from "./seller-contact-card";

const noLinks: SellerLinks = {
  facebook: null,
  instagram: null,
  tiktok: null,
  youtube: null,
  website: null,
};
const noContacts: SellerContacts = {
  phone: null,
  whatsapp: null,
  wa_link: null,
  address: null,
};

const renderCard = (props: Partial<Parameters<typeof SellerContactCard>[0]>) =>
  render(
    <NextIntlClientProvider locale="es" messages={es}>
      <SellerContactCard
        city=""
        contacts={noContacts}
        departmentName={null}
        links={noLinks}
        {...props}
      />
    </NextIntlClientProvider>,
  );

afterEach(cleanup);

describe("SellerContactCard", () => {
  it("says when the seller shared nothing", () => {
    renderCard({});
    expect(screen.getByText(/todavía no compartió/)).toBeTruthy();
  });

  it("shows location, the contacts it was given and safe links", () => {
    renderCard({
      city: "El Alto",
      departmentName: "La Paz",
      contacts: {
        phone: "+59171234567",
        whatsapp: "+59170000001",
        wa_link: "https://wa.me/59170000001",
        address: "Av. 6 de Marzo",
      },
      links: {
        ...noLinks,
        instagram: "https://www.instagram.com/ana",
        website: "javascript:alert(1)",
      },
    });
    expect(screen.getByText("El Alto, La Paz")).toBeTruthy();
    expect(screen.getByText("Av. 6 de Marzo")).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: "Llamar al +59171234567" })
        .getAttribute("href"),
    ).toBe("tel:+59171234567");
    expect(
      screen.getByRole("link", { name: /WhatsApp/ }).getAttribute("href"),
    ).toBe("https://wa.me/59170000001");
    expect(
      screen.getByRole("link", { name: /Instagram/ }).getAttribute("href"),
    ).toBe("https://www.instagram.com/ana");
    expect(screen.queryByText(/alert/)).toBeNull();
  });

  it("leaves the WhatsApp button to the store header", () => {
    renderCard({
      contacts: { ...noContacts, wa_link: "https://wa.me/59170000001" },
      showWhatsapp: false,
    });
    expect(screen.queryByRole("link", { name: /WhatsApp/ })).toBeNull();
  });

  it("treats a cached payload without links or contacts as empty", () => {
    render(
      <NextIntlClientProvider locale="es" messages={es}>
        <SellerContactCard city="Sucre" departmentName="Chuquisaca" />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText("Sucre, Chuquisaca")).toBeTruthy();
  });

  it("does not repeat a capital's name", () => {
    expect(placeLabel("La Paz", "La Paz")).toBe("La Paz");
    expect(placeLabel("Montero", "Santa Cruz")).toBe("Montero, Santa Cruz");
  });
});

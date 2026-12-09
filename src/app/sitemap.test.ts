import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/catalog", async (original) => ({
  ...(await original<typeof import("@/lib/catalog")>()),
  getProducts: vi.fn(async (query: { kind: string }) => ({
    count: 1,
    next: null,
    previous: null,
    results: [
      {
        id: query.kind === "service" ? "s1" : "p1",
        updated_at: "2026-10-01T00:00:00Z",
        main_image: null,
      },
    ],
  })),
}));
const features = vi.hoisted(() => ({ payments: true, credits: true }));
vi.mock("@/lib/features", async (original) => ({
  ...(await original<typeof import("@/lib/features")>()),
  getServerFeatures: vi.fn(async () => ({ ...features })),
}));
vi.mock("@/lib/stores", () => ({
  getStores: vi.fn(async () => ({
    count: 1,
    next: null,
    previous: null,
    results: [{ slug: "tienda-uno", banner: null }],
  })),
}));
vi.mock("@/lib/site", () => ({
  absoluteUrl: (path: string) => new URL(path, "https://servbo.test").href,
}));

const { default: sitemap } = await import("./sitemap");

describe("sitemap", () => {
  it("lists every page in both languages with their alternates", async () => {
    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);
    expect(urls).toEqual(
      expect.arrayContaining([
        "https://servbo.test/es",
        "https://servbo.test/en",
        "https://servbo.test/es/pricing",
        "https://servbo.test/en/sellers",
        "https://servbo.test/es/products/p1",
        "https://servbo.test/en/products/p1",
        "https://servbo.test/es/services",
        "https://servbo.test/en/buy",
        "https://servbo.test/es/stores",
        "https://servbo.test/es/services/s1",
        "https://servbo.test/en/stores/tienda-uno",
      ]),
    );
    const product = entries.find(
      (entry) => entry.url === "https://servbo.test/en/products/p1",
    );
    expect(product?.alternates?.languages).toEqual({
      es: "https://servbo.test/es/products/p1",
      en: "https://servbo.test/en/products/p1",
      "x-default": "https://servbo.test/",
    });
  });

  it("leaves /pricing out while payments are switched off", async () => {
    features.payments = false;
    const urls = (await sitemap()).map((entry) => entry.url);
    features.payments = true;
    expect(urls).not.toContain("https://servbo.test/es/pricing");
    expect(urls).toContain("https://servbo.test/es/sellers");
  });

  it("leaves /pricing out while credits are switched off", async () => {
    features.credits = false;
    const urls = (await sitemap()).map((entry) => entry.url);
    features.credits = true;
    expect(urls).not.toContain("https://servbo.test/es/pricing");
    expect(urls).not.toContain("https://servbo.test/en/pricing");
    expect(urls).toContain("https://servbo.test/es/stores");
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { creditPacksOnSale, getFeatures, getServerFeatures } from "./features";

// A fresh Response per call: a body can be read only once.
const respond = (status: number, body: unknown) =>
  vi.fn().mockImplementation(
    async () =>
      new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
      }),
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("features", () => {
  it("reads the switches from the envelope", async () => {
    vi.stubGlobal(
      "fetch",
      respond(200, {
        success: true,
        data: { payments: true, credits: true },
        errors: null,
      }),
    );
    expect(await getFeatures()).toEqual({ payments: true, credits: true });
    expect(await getServerFeatures()).toEqual({
      payments: true,
      credits: true,
    });
  });

  it("hides payments and credits when the switches are off", async () => {
    vi.stubGlobal(
      "fetch",
      respond(200, {
        success: true,
        data: { payments: false, credits: false },
        errors: null,
      }),
    );
    expect(await getFeatures()).toEqual({ payments: false, credits: false });
    expect(await getServerFeatures()).toEqual({
      payments: false,
      credits: false,
    });
  });

  it("reads each switch on its own and only a strict true as on", async () => {
    vi.stubGlobal(
      "fetch",
      respond(200, { success: true, data: { payments: true, credits: "yes" } }),
    );
    expect(await getFeatures()).toEqual({ payments: true, credits: false });

    // An older API without the credits switch: credits stay hidden.
    vi.stubGlobal("fetch", respond(200, { data: { payments: true } }));
    expect(await getServerFeatures()).toEqual({
      payments: true,
      credits: false,
    });
  });

  it("hides everything when the API fails or is unreachable", async () => {
    const off = { payments: false, credits: false };
    vi.stubGlobal("fetch", respond(500, { success: false, errors: "X" }));
    expect(await getFeatures()).toEqual(off);
    expect(await getServerFeatures()).toEqual(off);

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("down")));
    expect(await getFeatures()).toEqual(off);
    expect(await getServerFeatures()).toEqual(off);
  });

  it("sells credit packs only with payments and credits both on", () => {
    expect(creditPacksOnSale({ payments: true, credits: true })).toBe(true);
    expect(creditPacksOnSale({ payments: true, credits: false })).toBe(false);
    expect(creditPacksOnSale({ payments: false, credits: true })).toBe(false);
  });
});

describe("getServerFeatures caching", () => {
  it("caches for 5 minutes by default and skips the cache when fresh", async () => {
    const fetchMock = respond(200, { data: { payments: true } });
    vi.stubGlobal("fetch", fetchMock);
    await getServerFeatures();
    await getServerFeatures({ fresh: true });
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      next: { revalidate: 300 },
    });
    expect(fetchMock.mock.calls[0][1]).not.toHaveProperty("cache");
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ cache: "no-store" });
    expect(fetchMock.mock.calls[1][1]).not.toHaveProperty("next");
  });
});

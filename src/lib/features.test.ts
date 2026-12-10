import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthError } from "@/lib/auth/errors";
import {
  creditPacksOnSale,
  getFeatures,
  getServerFeatures,
  isSwitchedOffError,
} from "./features";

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
        data: { payments: true, credits: true, orders: true },
        errors: null,
      }),
    );
    const on = { payments: true, credits: true, orders: true };
    expect(await getFeatures()).toEqual(on);
    expect(await getServerFeatures()).toEqual(on);
  });

  it("hides payments and credits when the switches are off", async () => {
    vi.stubGlobal(
      "fetch",
      respond(200, {
        success: true,
        data: { payments: false, credits: false, orders: false },
        errors: null,
      }),
    );
    const off = { payments: false, credits: false, orders: false };
    expect(await getFeatures()).toEqual(off);
    expect(await getServerFeatures()).toEqual(off);
  });

  it("reads each switch on its own and only a strict true as on", async () => {
    vi.stubGlobal(
      "fetch",
      respond(200, {
        success: true,
        data: { payments: true, credits: "yes", orders: 1 },
      }),
    );
    expect(await getFeatures()).toEqual({
      payments: true,
      credits: false,
      orders: false,
    });

    // An older API without the credits and orders switches: both stay hidden.
    vi.stubGlobal("fetch", respond(200, { data: { payments: true } }));
    expect(await getServerFeatures()).toEqual({
      payments: true,
      credits: false,
      orders: false,
    });

    vi.stubGlobal(
      "fetch",
      respond(200, { data: { payments: false, credits: false, orders: true } }),
    );
    expect(await getFeatures()).toEqual({
      payments: false,
      credits: false,
      orders: true,
    });
  });

  it("hides everything when the API fails or is unreachable", async () => {
    const off = { payments: false, credits: false, orders: false };
    vi.stubGlobal("fetch", respond(500, { success: false, errors: "X" }));
    expect(await getFeatures()).toEqual(off);
    expect(await getServerFeatures()).toEqual(off);

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("down")));
    expect(await getFeatures()).toEqual(off);
    expect(await getServerFeatures()).toEqual(off);
  });

  it("sells credit packs only with payments and credits both on", () => {
    const orders = false;
    expect(creditPacksOnSale({ payments: true, credits: true, orders })).toBe(
      true,
    );
    expect(creditPacksOnSale({ payments: true, credits: false, orders })).toBe(
      false,
    );
    expect(creditPacksOnSale({ payments: false, credits: true, orders })).toBe(
      false,
    );
  });

  it("recognizes the codes of a switch turned off since the page loaded", () => {
    expect(isSwitchedOffError(new AuthError("ORDERS_DISABLED"))).toBe(true);
    expect(isSwitchedOffError(new AuthError("CREDITS_DISABLED"))).toBe(true);
    expect(isSwitchedOffError(new AuthError("THROTTLED"))).toBe(false);
    expect(isSwitchedOffError(new Error("ORDERS_DISABLED"))).toBe(false);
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

import { afterEach, describe, expect, it, vi } from "vitest";
import { getFeatures, getServerFeatures } from "./features";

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
  it("reads the payments switch from the envelope", async () => {
    vi.stubGlobal(
      "fetch",
      respond(200, { success: true, data: { payments: true }, errors: null }),
    );
    expect(await getFeatures()).toEqual({ payments: true });
    expect(await getServerFeatures()).toEqual({ payments: true });
  });

  it("hides payments when the switch is off", async () => {
    vi.stubGlobal(
      "fetch",
      respond(200, { success: true, data: { payments: false }, errors: null }),
    );
    expect(await getFeatures()).toEqual({ payments: false });
    expect(await getServerFeatures()).toEqual({ payments: false });
  });

  it("hides payments when the API fails or is unreachable", async () => {
    vi.stubGlobal("fetch", respond(500, { success: false, errors: "X" }));
    expect(await getFeatures()).toEqual({ payments: false });
    expect(await getServerFeatures()).toEqual({ payments: false });

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("down")));
    expect(await getFeatures()).toEqual({ payments: false });
    expect(await getServerFeatures()).toEqual({ payments: false });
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

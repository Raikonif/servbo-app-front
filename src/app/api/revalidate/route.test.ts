import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidateTag = vi.fn();
vi.mock("next/cache", () => ({ revalidateTag }));

const { POST } = await import("./route");

const call = (tags: unknown) =>
  POST(
    new Request("http://localhost/api/revalidate", {
      method: "POST",
      headers: { "x-revalidate-secret": "s3cret" },
      body: JSON.stringify({ tags }),
    }),
  );

describe("POST /api/revalidate", () => {
  beforeEach(() => {
    vi.stubEnv("REVALIDATE_SECRET", "s3cret");
    revalidateTag.mockClear();
  });

  it("accepts the tags a store change sends", async () => {
    const tags = [
      "stores",
      "store:tienda-don-pepe",
      "products",
      "seller:8d2f6c1e-1b2a-4c3d-9e8f-0a1b2c3d4e5f",
    ];
    const response = await call(tags);
    expect(response.status).toBe(200);
    expect(revalidateTag.mock.calls.map(([tag]) => tag)).toEqual(tags);
  });

  it("rejects the whole batch when one tag is unknown", async () => {
    const response = await call(["stores", "store:bad slug"]);
    expect(response.status).toBe(400);
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});

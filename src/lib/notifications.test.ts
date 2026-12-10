import { describe, expect, it } from "vitest";
import { type NotificationItem, notificationPath } from "./notifications";

const base: NotificationItem = {
  id: "n1",
  kind: "order_shipped",
  audience: "buyer",
  title: "Pedido enviado",
  body: "",
  order: "o1",
  order_code: "OR-000001",
  subscription: null,
  link: null,
  read_at: null,
  created_at: "2026-12-01T10:00:00Z",
};

describe("notificationPath", () => {
  it("follows the API link, without its locale", () => {
    const item = { ...base, link: "https://servbo.test/es/buy/b1?tab=offers" };
    expect(notificationPath(item, true)).toBe("/buy/b1?tab=offers");
    expect(notificationPath(item, false)).toBe("/buy/b1?tab=offers");
  });

  it("falls back to the order only while orders are on", () => {
    expect(notificationPath(base, true)).toBe("/orders/o1");
    expect(notificationPath({ ...base, order: null }, true)).toBe("/orders");
    expect(notificationPath(base, false)).toBeNull();
    expect(notificationPath({ ...base, order: null }, false)).toBeNull();
  });

  it("sends access notices to become-a-vendor either way", () => {
    const item = { ...base, kind: "credits_added", order: null };
    expect(notificationPath(item, false)).toBe("/become-a-vendor");
  });
});

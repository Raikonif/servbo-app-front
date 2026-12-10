import { request } from "@/lib/auth/client";
import { AuthError } from "@/lib/auth/errors";
import type { Page } from "@/lib/catalog";

// QR orders start awaiting payment; cash orders start confirmed (paid on
// delivery or pickup). Delivery orders ship, pickup orders become ready.
export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "shipped"
  | "ready_for_pickup"
  | "delivered"
  | "cancelled";
export type PaymentMethod = "qr" | "cash";
export type DeliveryMethod = "delivery" | "pickup";

export type OrderSummary = {
  id: string;
  code: string; // "OR-000123"
  status: OrderStatus;
  seller: { id: string; name: string };
  buyer: { id: string; name: string };
  currency: string;
  total: string;
  units: number;
  payment_method: PaymentMethod;
  delivery_method: DeliveryMethod;
  has_receipt: boolean;
  dispute: DisputeSummary | null;
  created_at: string;
};

// Order disputes (openspec order-disputes-and-delivery-proof): ServBo mediates,
// it never moves money.
export type DisputeReason =
  | "not_received"
  | "not_as_described"
  | "damaged"
  | "wrong_item"
  | "other";
export type DisputeStatus = "open" | "closed" | "withdrawn";
export const DISPUTE_REASONS: DisputeReason[] = [
  "not_received",
  "not_as_described",
  "damaged",
  "wrong_item",
  "other",
];
export const DISPUTE_MAX_PHOTOS = 4;
export const DISPUTE_PHOTO_MAX_BYTES = 5 * 1024 * 1024;

export type DisputeSummary = {
  id: string;
  status: DisputeStatus;
  reason: DisputeReason;
  opened_at: string;
};

export type DisputeMessage = {
  id: number;
  author_role: "buyer" | "seller" | "staff";
  author_name: string | null; // null for staff: they speak as ServBo
  body: string;
  photos: string[];
  created_at: string;
};

export type Dispute = DisputeSummary & {
  order: { id: string; code: string; status: OrderStatus };
  last_message_at: string;
  closed_at: string | null;
  closed_by_role: "staff" | "buyer" | null;
  resolution_note: string;
  messages: DisputeMessage[];
};

export type OrderDetail = OrderSummary & {
  items: {
    product: string | null;
    product_name: string;
    unit_price: string;
    quantity: number;
    subtotal: string;
  }[];
  payment_qr_url: string | null; // only while a QR order awaits payment
  receipt_url: string | null;
  recipient_name: string;
  phone: string;
  address: string;
  reference: string;
  pickup_address: string;
  pickup_notes: string;
  buyer_note: string;
  confirmed_at: string | null;
  shipped_at: string | null;
  ready_at: string | null;
  delivered_at: string | null;
  // system: auto-delivered after 7 days; code: the seller entered the buyer's code
  delivered_by: "buyer" | "system" | "code" | "";
  fulfilment_note: string; // from the seller: courier, tracking, when to come
  expires_at: string | null; // unpaid QR orders without a receipt only
  buyer_can_cancel: boolean;
  cancelled_at: string | null;
  cancelled_by: "buyer" | "seller" | "system" | ""; // system: payment expired
  cancel_reason: string;
  updated_at: string;
  // Only while confirmed, shipped or ready: give it to the seller on receipt.
  delivery_code: string | null;
  can_dispute: boolean;
  dispute_deadline: string | null; // delivered orders: until when a problem can be reported
};

export type DeliveryDetails = {
  recipient_name: string;
  phone: string;
  address: string;
  reference: string;
};

export type CheckoutGroup = DeliveryDetails & {
  seller: string;
  payment_method: PaymentMethod;
  delivery_method: DeliveryMethod;
  note: string;
  items: { product: string; unit_price: string }[];
};

// 409: stock or price changed; nothing was created.
export type CheckoutProblem = {
  product: string;
  name: string;
  code: "unavailable" | "over_stock" | "price_changed";
  message: string;
  stock?: number;
  price?: string;
};

// 400: a choice is not possible, per seller and field.
export type CheckoutFieldErrors = Record<string, Record<string, string[]>>;

// kind "changed" / "fields" carry no API text: the view shows its own
// translated message; "other" shows the API's (already localized) message.
export class CheckoutError extends Error {
  constructor(
    message: string,
    readonly problems: CheckoutProblem[] = [],
    readonly fieldErrors: CheckoutFieldErrors = {},
    readonly kind: "changed" | "fields" | "other" = "other",
  ) {
    super(message);
    this.name = "CheckoutError";
  }
}

export const orderKeys = {
  all: ["orders"] as const,
  list: (page: number) => ["orders", "list", page] as const,
  detail: (id: string) => ["orders", "detail", id] as const,
  dispute: (id: string) => ["orders", "dispute", id] as const,
  lastDelivery: ["orders", "last-delivery"] as const,
  count: ["orders", "count"] as const,
};

export async function placeOrders(groups: CheckoutGroup[]) {
  try {
    const data = await request<{ orders: OrderSummary[] }>("/api/checkout/", {
      method: "POST",
      body: { groups },
      raw: true,
    });
    return data?.orders ?? [];
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    const payload = (error.payload ?? {}) as {
      problems?: CheckoutProblem[];
      groups?: CheckoutFieldErrors | string[];
    };
    if (error.status === 409 && payload.problems) {
      throw new CheckoutError(
        "checkout_changed",
        payload.problems,
        {},
        "changed",
      );
    }
    if (error.status === 400 && payload.groups) {
      const groups = payload.groups;
      throw Array.isArray(groups)
        ? new CheckoutError(groups[0] ?? error.message)
        : new CheckoutError("checkout_fields", [], groups, "fields");
    }
    throw error;
  }
}

export const getOrders = async (page = 1) =>
  (await request<Page<OrderSummary>>(`/api/orders/?page=${page}`, {
    raw: true,
  })) ?? { count: 0, next: null, previous: null, results: [] };

// How many orders the buyer ever placed: one tiny page, its `count` only.
export const getOrderCount = async () =>
  (
    await request<Page<OrderSummary>>("/api/orders/?page_size=1", {
      raw: true,
    })
  )?.count ?? 0;

export const getOrder = (id: string) =>
  request<OrderDetail>(`/api/orders/${encodeURIComponent(id)}/`, {
    raw: true,
  });

export const getLastDelivery = () =>
  request<DeliveryDetails | null>("/api/orders/last-delivery/", { raw: true });

export const uploadReceipt = (id: string, file: File) => {
  const body = new FormData();
  body.append("receipt", file);
  return request<OrderDetail>(
    `/api/orders/${encodeURIComponent(id)}/receipt/`,
    { method: "POST", body, raw: true },
  );
};

export const cancelOrder = (id: string) =>
  request<OrderDetail>(`/api/orders/${encodeURIComponent(id)}/cancel/`, {
    method: "POST",
    body: {},
    raw: true,
  });

// Allowed while the order is shipped or ready for pickup.
export const markReceived = (id: string) =>
  request<OrderDetail>(`/api/orders/${encodeURIComponent(id)}/received/`, {
    method: "POST",
    raw: true,
  });

export const orderHref = (id: string) => `/orders/${encodeURIComponent(id)}`;

// Status, payment and delivery labels live in messages (orders.status.*,
// orders.payment.*, orders.delivery.*).

// ---------- Disputes ----------

const disputeUrl = (id: string) =>
  `/api/orders/${encodeURIComponent(id)}/dispute/`;

export const getDispute = (orderId: string) =>
  request<Dispute>(disputeUrl(orderId), { raw: true });

function withPhotos(fields: Record<string, string>, photos: File[]) {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) body.append(key, value);
  for (const photo of photos) body.append("photos", photo);
  return body;
}

export const openDispute = (
  orderId: string,
  reason: DisputeReason,
  description: string,
  photos: File[],
) =>
  request<Dispute>(disputeUrl(orderId), {
    method: "POST",
    body: withPhotos({ reason, description }, photos),
    raw: true,
  });

export const postDisputeMessage = (
  orderId: string,
  text: string,
  photos: File[],
) =>
  request<Dispute>(`${disputeUrl(orderId)}messages/`, {
    method: "POST",
    body: withPhotos({ body: text }, photos),
    raw: true,
  });

export const withdrawDispute = (orderId: string, note: string) =>
  request<Dispute>(`${disputeUrl(orderId)}withdraw/`, {
    method: "POST",
    body: { note },
    raw: true,
  });

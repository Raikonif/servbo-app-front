import { request, type SessionUser } from "@/lib/auth/client";
import { type ListingKind, type Page, serverGet, toPage } from "@/lib/catalog";
import type { Contact } from "@/lib/contact";

// Buy requests ("Compro / Busco") and the offers on them (openspec
// marketplace-sections D3). Free: no credits anywhere.

// "expired" is computed by the API: an open request past expires_at.
export type BuyRequestStatus = "open" | "fulfilled" | "closed" | "expired";
export type Condition = "new" | "used" | "any";
export type OfferStatus = "pending" | "accepted" | "declined" | "withdrawn";

export const CONDITIONS: Condition[] = ["any", "new", "used"];

export type Offer = {
  id: string;
  price: string;
  currency: string;
  message: string;
  status: OfferStatus;
  offerer_name: string;
  created_at: string;
  listing: {
    id: string;
    name: string;
    main_thumbnail: string | null;
    kind: ListingKind;
  } | null;
  contact: Contact | null; // the counterpart, once accepted
};

export type SentOffer = Offer & {
  request: { id: string; title: string; status: BuyRequestStatus };
};

export type BuyRequest = {
  id: string;
  title: string;
  description: string;
  kind: ListingKind;
  category: { id: number; name: string } | null;
  quantity: number;
  budget_max: string | null;
  currency: string;
  condition: Condition;
  city: string;
  status: BuyRequestStatus;
  expires_at: string;
  offer_count: number;
  buyer_name: string;
  is_mine: boolean;
  created_at: string;
  offers?: Offer[]; // the owner only
  my_offer?: Offer | null; // a signed-in non-owner
};

export const MAX_TITLE = 120;
export const MAX_DESCRIPTION = 2000;
export const MAX_OFFER_MESSAGE = 1000;

// Pending or accepted: one per offerer and request.
export const isLiveOffer = (offer: Offer | null | undefined) =>
  offer?.status === "pending" || offer?.status === "accepted";

// ---------- Address (the public list) ----------

export const BUY_ORDERINGS = ["newest", "budget", "-budget"] as const;
export type BuyOrdering = (typeof BUY_ORDERINGS)[number];

export type BuyQuery = {
  q?: string;
  kind?: ListingKind;
  category?: number;
  city?: string;
  ordering: BuyOrdering;
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export function parseBuyQuery(params: RawParams): BuyQuery {
  const kind = first(params.kind);
  const category = Number(first(params.category));
  const ordering = first(params.ordering);
  const page = Number(first(params.page));
  const validKind = kind === "product" || kind === "service" ? kind : undefined;
  return {
    q: first(params.q)?.trim().slice(0, 100) || undefined,
    kind: validKind,
    // Categories belong to one kind: only with a kind.
    category:
      validKind && Number.isInteger(category) && category > 0
        ? category
        : undefined,
    city: first(params.city)?.trim().slice(0, 60) || undefined,
    ordering: BUY_ORDERINGS.find((value) => value === ordering) ?? "newest",
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

const queryParams = (query: BuyQuery) => {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.kind) params.set("kind", query.kind);
  if (query.category) params.set("category", String(query.category));
  if (query.city) params.set("city", query.city);
  if (query.ordering !== "newest") params.set("ordering", query.ordering);
  if (query.page > 1) params.set("page", String(query.page));
  return params;
};

export const buyHref = (query: BuyQuery, change: Partial<BuyQuery> = {}) => {
  // Any change goes back to page 1 unless it names a page.
  const params = queryParams({ ...query, ...change, page: change.page ?? 1 });
  return params.size ? `/buy?${params}` : "/buy";
};

export const buyRequestHref = (id: string) => `/buy/${encodeURIComponent(id)}`;

export const isBuyFiltered = (query: BuyQuery) =>
  Boolean(query.q || query.kind || query.category || query.city) ||
  query.ordering !== "newest";

// ---------- Server (public data) ----------

// Offers arrive all the time and the API doesn't revalidate these: a short
// cache window instead of tags.
const BUY_REVALIDATE_SECONDS = 30;

export async function getBuyRequests(
  query: BuyQuery,
  locale: string,
): Promise<Page<BuyRequest>> {
  const params = queryParams(query);
  // The address says `q`, the API `search`.
  if (query.q) {
    params.delete("q");
    params.set("search", query.q);
  }
  return toPage(
    await serverGet<Page<BuyRequest>>(
      `/api/buy-requests/${params.size ? `?${params}` : ""}`,
      [],
      locale,
      BUY_REVALIDATE_SECONDS,
    ),
  );
}

// The public view (open requests only); the page refetches in the browser
// for the owner's offers or the visitor's own offer.
export const getPublicBuyRequest = (id: string, locale: string) =>
  serverGet<BuyRequest>(
    `/api/buy-requests/${encodeURIComponent(id)}/`,
    [],
    locale,
    BUY_REVALIDATE_SECONDS,
  );

// ---------- Browser (signed-in, cookies + CSRF) ----------

export const buyKeys = {
  all: ["buying"] as const,
  detail: (id: string) => ["buying", "request", id] as const,
  mine: (page: number) => ["buying", "mine", page] as const,
  sentOffers: (page: number) => ["buying", "offers-sent", page] as const,
};

export const getBuyRequest = (id: string) =>
  request<BuyRequest>(`/api/buy-requests/${encodeURIComponent(id)}/`, {
    raw: true,
  });

export const getMyBuyRequests = async (page = 1) =>
  toPage(
    await request<Page<BuyRequest>>(`/api/buy-requests/mine/?page=${page}`, {
      raw: true,
    }),
  );

export type NewBuyRequest = {
  title: string;
  description: string;
  kind: ListingKind;
  category?: number | null;
  quantity: number;
  budget_max?: string | null;
  currency: string;
  condition: Condition;
  city: string;
  whatsapp?: string;
};

export const createBuyRequest = (body: NewBuyRequest) =>
  request<BuyRequest>("/api/buy-requests/", {
    method: "POST",
    body,
    raw: true,
  });

const requestAction = (id: string, action: "close" | "renew") =>
  request<BuyRequest>(
    `/api/buy-requests/${encodeURIComponent(id)}/${action}/`,
    { method: "POST", raw: true },
  );
export const closeBuyRequest = (id: string) => requestAction(id, "close");
export const renewBuyRequest = (id: string) => requestAction(id, "renew");

export type NewOffer = {
  price: string;
  message: string;
  listing?: string | null;
  whatsapp?: string;
};

export const createOffer = (requestId: string, body: NewOffer) =>
  request<Offer>(`/api/buy-requests/${encodeURIComponent(requestId)}/offers/`, {
    method: "POST",
    body,
    raw: true,
  });

export const getSentOffers = async (page = 1) =>
  toPage(
    await request<Page<SentOffer>>(`/api/offers/sent/?page=${page}`, {
      raw: true,
    }),
  );

export const acceptOffer = (id: string, whatsapp?: string) =>
  request<Offer>(`/api/offers/${encodeURIComponent(id)}/accept/`, {
    method: "POST",
    body: whatsapp ? { whatsapp } : {},
    raw: true,
  });

export const declineOffer = (id: string) =>
  request<Offer>(`/api/offers/${encodeURIComponent(id)}/decline/`, {
    method: "POST",
    raw: true,
  });

export const withdrawOffer = (id: string) =>
  request<Offer>(`/api/offers/${encodeURIComponent(id)}/withdraw/`, {
    method: "POST",
    raw: true,
  });

// Free and idempotent; answers with the session user (is_buyer: true) in
// the {success, message, data} envelope.
export const activateBuyer = () =>
  request<SessionUser>("/api/account/buyer/", { method: "POST" });

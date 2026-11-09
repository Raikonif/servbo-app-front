import { cacheTags, type Page, serverGet, toPage } from "@/lib/catalog";

// Branded seller pages (openspec marketplace-sections D5). Public reads are
// tagged; the API revalidates `stores` and `store:<slug>` on every change.
export type StoreCard = {
  slug: string;
  name: string;
  tagline: string;
  city: string;
  logo: string | null;
  banner: string | null;
  product_count: number;
  service_count: number;
  rating_avg: string | null;
  rating_count: number;
};

export type Store = StoreCard & {
  id: string;
  owner: string; // the seller's user id: lists their listings
  description: string;
  whatsapp: string;
  wa_link: string | null;
  website: string;
  status: "pending" | "active" | "rejected" | "suspended";
  review_note: string;
  created_at: string;
};

export type StoreQuery = { q?: string; city?: string; page: number };

type RawParams = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export function parseStoreQuery(params: RawParams): StoreQuery {
  const page = Number(first(params.page));
  return {
    q: first(params.q)?.trim().slice(0, 100) || undefined,
    city: first(params.city)?.trim().slice(0, 60) || undefined,
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

export const storesHref = (
  query: StoreQuery,
  change: Partial<StoreQuery> = {},
) => {
  // Any change goes back to page 1 unless it names a page.
  const next = { ...query, ...change, page: change.page ?? 1 };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.city) params.set("city", next.city);
  if (next.page > 1) params.set("page", String(next.page));
  return params.size ? `/stores?${params}` : "/stores";
};

export async function getStores(
  query: StoreQuery,
  locale: string,
): Promise<Page<StoreCard>> {
  const params = new URLSearchParams();
  if (query.q) params.set("search", query.q);
  if (query.city) params.set("city", query.city);
  if (query.page > 1) params.set("page", String(query.page));
  return toPage(
    await serverGet<Page<StoreCard>>(
      `/api/stores/${params.size ? `?${params}` : ""}`,
      [cacheTags.stores],
      locale,
    ),
  );
}

export const getStore = (slug: string, locale: string) =>
  serverGet<Store>(
    `/api/stores/${encodeURIComponent(slug)}/`,
    [cacheTags.stores, cacheTags.store(slug)],
    locale,
  );

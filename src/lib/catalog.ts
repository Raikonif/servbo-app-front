import { request, type SessionUser } from "@/lib/auth/client";
import { type CatalogQuery, toApiParams } from "@/lib/catalog-query";

// Server components fetch public catalog data straight from the API:
// BACKEND_URL is the in-network address (backend:8000 in containers, the
// service binding on Vercel). Read per call: bindings exist only at runtime.
export const serverApiUrl = () => {
  const publicUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
  return (
    process.env.BACKEND_URL ??
    (publicUrl && !publicUrl.startsWith("/") ? publicUrl : undefined) ??
    "http://localhost:8008"
  );
};

export type Category = { id: number; name: string };

// Services are listings in the same table (openspec marketplace-sections D1).
export type ListingKind = "product" | "service";
export type PriceType = "fixed" | "hourly" | "from" | "quote";
// onsite: at the customer's place; provider: at the provider's place.
export type Modality = "onsite" | "remote" | "provider";

// Set when the seller has an active store; drives the store badge.
export type StoreBadge = { name: string; slug: string; logo: string | null };

export type ProductImage = {
  id: string;
  url: string; // at most 1600 px, WebP
  thumbnail: string; // at most 640 px; the full URL for images stored before thumbnails
  position: number; // upload order
  is_main: boolean;
};

// How a listing's seller can be reached on WhatsApp (openspec catalog-mode
// D5). Public payloads are cached, so they only ever carry the public link:
// "members" just says a number exists for signed-in users (GET
// /api/sellers/<id>/ gives it); null means no reachable WhatsApp.
export type SellerContactHint = {
  whatsapp: "public" | "members" | null;
  wa_link: string | null; // only with "public"
};

export const NO_SELLER_CONTACT: SellerContactHint = {
  whatsapp: null,
  wa_link: null,
};

export type Product = {
  id: string;
  kind: ListingKind;
  price_type: PriceType; // always "fixed" for products
  modality: Modality | ""; // "" for products
  city: string;
  store: StoreBadge | null;
  name: string;
  brand: string; // may be blank for services
  currency: string;
  categories: Category[]; // the API returns full objects under `categories`
  description: string;
  price: string; // decimal string, e.g. "12.50"; "0.00" for quote services
  stock: number; // 0 for services
  seller: string;
  seller_name?: string;
  images: ProductImage[]; // upload order; exactly one is_main when non-empty
  main_image: string | null;
  main_thumbnail: string | null; // for cards; see ProductImage.thumbnail
  rating_avg: string | null; // visible product reviews, e.g. "4.5"; null if none
  rating_count: number;
  // Missing in payloads cached before catalog-mode: read it with sellerContactOf.
  seller_contact?: SellerContactHint;
  is_published?: boolean; // the seller's own list (/api/products/me/) has drafts
  created_at: string; // ISO 8601
  updated_at: string;
};

export type Seller = {
  id: string;
  username: string | null;
  first_name: string | null;
  last_name: string | null;
  display_name: string;
  product_count: number;
  rating_avg: string | null; // visible seller reviews, e.g. "4.5"; null if none
  rating_count: number;
  joined?: string;
  // Always public (openspec seller-public-profile D3); "" when not set.
  department: string;
  department_name: string | null;
  city: string;
};

// Seller profile pieces shared by the seller page and the store page.
export type SellerLinks = Record<
  "facebook" | "instagram" | "tiktok" | "youtube" | "website",
  string | null
>;

/** Only what the viewer may see; null for anything hidden from them. */
export type SellerContacts = {
  phone: string | null;
  whatsapp: string | null;
  wa_link: string | null;
  address: string | null;
};

/** The signed-in seller page: location, links and the members' view of contacts. */
export type SellerDetail = Seller & {
  links: SellerLinks;
  contacts: SellerContacts;
};

export type Page<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

export const catalogKeys = {
  favoriteIds: ["catalog", "favorite-ids"] as const,
  seller: (id: string) => ["catalog", "seller", id] as const,
  sellerProducts: (id: string, page: number) =>
    ["catalog", "seller-products", id, page] as const,
  myListings: ["catalog", "my-listings"] as const,
};

// DRF paginated list; tolerate a plain array (unpaginated endpoints).
export const toPage = <T>(payload: T[] | Page<T> | null): Page<T> => {
  if (!payload) return { count: 0, next: null, previous: null, results: [] };
  if (Array.isArray(payload)) {
    return {
      count: payload.length,
      next: null,
      previous: null,
      results: payload,
    };
  }
  return { ...payload, results: payload.results ?? [] };
};

// ---------- Server (public data) ----------

// Storefront data cache (openspec product-images-and-showcase D13): public
// reads are cached and tagged; the API revalidates the tags the moment a
// product changes (POST /api/revalidate), and REVALIDATE_SECONDS bounds
// staleness if that notification is ever lost. Only 200s are cached, so a
// 404 is never remembered.
const REVALIDATE_SECONDS = 300;

export const cacheTags = {
  products: "products", // services are products too
  stores: "stores",
  store: (slug: string) => `store:${slug}`,
  sellers: "sellers", // seller directory: product counts and seller ratings
  categories: "categories",
  product: (id: string) => `product:${id}`,
  seller: (id: string) => `seller:${id}`,
};

// Null on 404; any other failure throws so the page can show an error state.
// `locale` is the page language: the API translates category names, and the
// header is part of the fetch cache key, so each language is cached apart.
// Data the API doesn't revalidate (buy requests) passes a short `revalidate`.
export async function serverGet<T>(
  path: string,
  tags: string[],
  locale: string,
  revalidate = REVALIDATE_SECONDS,
): Promise<T | null> {
  const response = await fetch(new URL(path, serverApiUrl()), {
    headers: { Accept: "application/json", "Accept-Language": locale },
    next: { revalidate, tags },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${path} returned ${response.status}`);
  return (await response.json()) as T;
}

// Search, filters, sort and page come from the address (catalog-query.ts);
// the API does the filtering. Each combination is its own cached fetch, all
// under the `products` tag, so a product change refreshes every one.
export async function getProducts(
  query: CatalogQuery,
  locale: string,
): Promise<Page<Product>> {
  const params = toApiParams(query);
  return toPage(
    await serverGet<Page<Product> | Product[]>(
      `/api/products/${params.size ? `?${params}` : ""}`,
      [cacheTags.products],
      locale,
    ),
  );
}

export const getProduct = (id: string, locale: string) =>
  serverGet<Product>(
    `/api/products/${encodeURIComponent(id)}/`,
    [cacheTags.products, cacheTags.product(id)],
    locale,
  );

// Categories are paginated (20 per page); follow `next` for the full list.
// Products and services have separate category lists.
export async function getCategories(
  locale: string,
  kind: ListingKind = "product",
): Promise<Category[]> {
  const categories: Category[] = [];
  let path: string | null = `/api/categories/?kind=${kind}`;
  for (let i = 0; path && i < 10; i++) {
    const data: Page<Category> = toPage(
      await serverGet<Page<Category> | Category[]>(
        path,
        [cacheTags.categories],
        locale,
      ),
    );
    categories.push(...data.results);
    path = data.next
      ? new URL(data.next).pathname + new URL(data.next).search
      : null;
  }
  return categories;
}

// Product counts change with products, so the directory shares that tag.
export const getSellers = async (locale: string) =>
  (await serverGet<Seller[]>(
    "/api/sellers/",
    [cacheTags.products, cacheTags.sellers],
    locale,
  )) ?? [];

// ---------- Browser (signed-in data, cookies + CSRF) ----------

export const getSeller = async (id: string) =>
  request<SellerDetail>(`/api/sellers/${encodeURIComponent(id)}/`, {
    raw: true,
  });

export const getSellerProducts = async (sellerId: string, page = 1) =>
  toPage(
    await request<Page<Product> | Product[]>(
      `/api/products/get-seller-products/?${new URLSearchParams({
        seller_id: sellerId,
        page: String(page),
      })}`,
      { raw: true },
    ),
  );

// Favorites stay out of the cached, public catalog payload: one small
// personal request marks every card (design D5).
export const getFavoriteIds = async () =>
  (
    await request<{ product_ids: string[] }>("/api/favorites/product-ids/", {
      raw: true,
    })
  )?.product_ids ?? [];

export const addFavorite = (productId: string) =>
  request("/api/favorites/", {
    method: "POST",
    body: { product: productId },
    raw: true,
  });

export const removeFavorite = (productId: string) =>
  request(`/api/favorites/by-product/${encodeURIComponent(productId)}/`, {
    method: "DELETE",
    raw: true,
  });

// The signed-in seller's listings, drafts included (offers attach one).
export async function getMyListings(): Promise<Product[]> {
  const listings: Product[] = [];
  let path: string | null = "/api/products/me/";
  for (let i = 0; path && i < 5; i++) {
    const data: Page<Product> = toPage(
      await request<Page<Product> | Product[]>(path, { raw: true }),
    );
    listings.push(...data.results);
    path = data.next
      ? new URL(data.next).pathname + new URL(data.next).search
      : null;
  }
  return listings;
}

export const updateProfile = (
  userId: string,
  body: Partial<{
    username: string;
    first_name: string;
    last_name: string;
    language: string;
    whatsapp: string;
  }>,
) =>
  request<SessionUser>(`/api/users/${encodeURIComponent(userId)}/`, {
    method: "PUT",
    body,
  });

// ---------- Helpers ----------
// Prices and dates: useFormat / formatters in src/i18n/format.ts.

// "Modified" only when the product changed after upload, not the same save.
export const wasModified = (
  product: Pick<Product, "created_at" | "updated_at">,
) =>
  new Date(product.updated_at).getTime() -
    new Date(product.created_at).getTime() >
  60_000;

// View-transition names shared by a card and the product detail, so the
// browser morphs one into the other (timing lives in globals.css, design D8).
export const productTransitionName = (part: "surface" | "image", id: string) =>
  `product-${part}-${id}`;

export const productHref = (productId: string) =>
  `/products/${encodeURIComponent(productId)}`;

export const serviceHref = (serviceId: string) =>
  `/services/${encodeURIComponent(serviceId)}`;

// The detail page of either kind.
export const listingHref = (listing: Pick<Product, "id" | "kind">) =>
  listing.kind === "service"
    ? serviceHref(listing.id)
    : productHref(listing.id);

export const storeHref = (slug: string) =>
  `/stores/${encodeURIComponent(slug)}`;

// A payload without the hint (cached before catalog-mode) reads as no
// reachable WhatsApp: the CTA then leads to the seller's profile.
export const sellerContactOf = (
  product: Pick<Product, "seller_contact">,
): SellerContactHint => product.seller_contact ?? NO_SELLER_CONTACT;

export const sellerHref = (sellerId: string) =>
  `/sellers/${encodeURIComponent(sellerId)}`;

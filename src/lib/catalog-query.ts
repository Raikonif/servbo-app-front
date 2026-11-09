// Catalogue search, filters, sort and page live in the address (openspec
// catalog-search-and-filters D6). One parser and one serializer so every
// link — chips, pagination, the side panel — keeps the rest of the query.
// Products live at "/", services at "/services" (marketplace-sections D7).

import type { ListingKind, Modality } from "./catalog";

export const MODALITIES: Modality[] = ["onsite", "remote", "provider"];

export const CURRENCIES = ["BOB", "USD", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];
export const DEFAULT_CURRENCY: Currency = "BOB";

// Labels live in messages (catalog.sort.<key>).
export const SORTS = {
  newest: { ordering: "newest" },
  price_asc: { ordering: "price" },
  price_desc: { ordering: "-price" },
  name: { ordering: "name" },
} as const;
export type Sort = keyof typeof SORTS;
export const DEFAULT_SORT: Sort = "newest";

export type CatalogQuery = {
  kind: ListingKind;
  q?: string;
  categories: number[]; // sorted, unique
  min?: string; // decimal string, e.g. "50" or "12.5"
  max?: string;
  // Only set when it matters: with a price bound or a price sort, since
  // prices compare within one currency (design D3).
  currency?: Currency;
  inStock: boolean; // products only
  modality?: Modality; // services only
  city?: string;
  sort: Sort;
  page: number;
  product?: string; // selected card (side panel), either kind
  seller?: string; // API only (store pages); never in the address
};

type RawParams = Record<string, string | string[] | undefined>;

const MAX_QUERY_LENGTH = 100;
const MAX_CITY_LENGTH = 60;
const PRICE = /^\d{1,8}(\.\d{1,2})?$/;

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

const positiveInt = (value?: string) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
};

const price = (value?: string) =>
  value && PRICE.test(value.trim()) ? String(Number(value.trim())) : undefined;

export const isPriceSort = (sort: Sort) =>
  sort === "price_asc" || sort === "price_desc";

export const catalogBase = (kind: ListingKind) =>
  kind === "service" ? "/services" : "/";

// Anything malformed is dropped: a bad link still shows the catalogue.
export function parseCatalogQuery(
  params: RawParams,
  kind: ListingKind = "product",
): CatalogQuery {
  const q = first(params.q)?.trim().slice(0, MAX_QUERY_LENGTH) || undefined;

  // `category` may repeat (?category=1&category=2) or be comma-separated.
  const rawCategories = [params.category].flat().filter(Boolean) as string[];
  const categories = [
    ...new Set(
      rawCategories
        .flatMap((value) => value.split(","))
        .map((value) => positiveInt(value))
        .filter((id): id is number => id !== undefined),
    ),
  ].sort((a, b) => a - b);

  const min = price(first(params.min));
  let max = price(first(params.max));
  if (min && max && Number(min) > Number(max)) max = undefined;

  const rawSort = first(params.sort);
  const sort: Sort = rawSort && rawSort in SORTS ? (rawSort as Sort) : "newest";

  const rawCurrency = first(params.currency)?.toUpperCase();
  const currency =
    min || max || isPriceSort(sort)
      ? (CURRENCIES.find((c) => c === rawCurrency) ?? DEFAULT_CURRENCY)
      : undefined;

  const product = first(params.product);
  const rawModality = first(params.modality);
  const modality =
    kind === "service"
      ? MODALITIES.find((value) => value === rawModality)
      : undefined;
  const city =
    first(params.city)?.trim().slice(0, MAX_CITY_LENGTH) || undefined;

  return {
    kind,
    q,
    categories,
    min,
    max,
    currency,
    inStock: kind === "product" && first(params.in_stock) === "true",
    modality,
    city,
    sort,
    page: positiveInt(first(params.page)) ?? 1,
    product: product && /^[0-9a-f-]{36}$/i.test(product) ? product : undefined,
  };
}

// Filter or sort changes go back to page 1 and drop the selection unless
// the override says otherwise.
export type QueryChange = Partial<CatalogQuery>;

export function catalogHref(query: CatalogQuery, change: QueryChange = {}) {
  const next = { ...query, ...change };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.categories.length) params.set("category", next.categories.join(","));
  if (next.min) params.set("min", next.min);
  if (next.max) params.set("max", next.max);
  if (next.currency && (next.min || next.max || isPriceSort(next.sort))) {
    params.set("currency", next.currency);
  }
  if (next.inStock) params.set("in_stock", "true");
  if (next.modality) params.set("modality", next.modality);
  if (next.city) params.set("city", next.city);
  if (next.sort !== DEFAULT_SORT) params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));
  if (next.product) params.set("product", next.product);
  const base = catalogBase(next.kind);
  return params.size ? `${base}?${params}` : base;
}

// A change to what is shown: back to page 1, no selection.
export const refineHref = (query: CatalogQuery, change: QueryChange) =>
  catalogHref(query, { page: 1, product: undefined, ...change });

export function toApiParams(query: CatalogQuery) {
  const params = new URLSearchParams();
  // The API lists products unless asked for services.
  if (query.kind === "service") params.set("kind", "service");
  if (query.seller) params.set("seller", query.seller);
  if (query.q) params.set("search", query.q);
  if (query.categories.length) {
    params.set("categories", query.categories.join(","));
  }
  if (query.currency) params.set("currency", query.currency);
  if (query.min) params.set("min_price", query.min);
  if (query.max) params.set("max_price", query.max);
  if (query.inStock) params.set("in_stock", "true");
  if (query.modality) params.set("modality", query.modality);
  if (query.city) params.set("city", query.city);
  if (query.sort !== DEFAULT_SORT) {
    params.set("ordering", SORTS[query.sort].ordering);
  }
  if (query.page > 1) params.set("page", String(query.page));
  return params;
}

export const isFiltered = (query: CatalogQuery) =>
  Boolean(
    query.q ||
      query.categories.length ||
      query.min ||
      query.max ||
      query.inStock ||
      query.modality ||
      query.city ||
      query.sort !== DEFAULT_SORT,
  );

// What the "Filters (n)" button counts: the controls inside the sheet.
export const sheetFilterCount = (query: CatalogQuery) =>
  (query.min || query.max ? 1 : 0) +
  (query.inStock ? 1 : 0) +
  (query.modality ? 1 : 0) +
  (query.city ? 1 : 0) +
  (query.sort !== DEFAULT_SORT ? 1 : 0);

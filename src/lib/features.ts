import { request } from "@/lib/auth/client";
import { AuthError } from "@/lib/auth/errors";
import { serverApiUrl } from "@/lib/catalog";

// Backend kill switches (GET /api/features/, public). With `payments` off the
// API sells no credit packs and orders take cash only, so every payment
// surface is hidden, not just disabled. With `credits` off (the production
// default, openspec free-publishing-bob) publishing and editing are free and
// the API lists no packs and refuses promotion codes, so every credit surface
// (wallets, packs, prices, codes, /billing, /pricing) is hidden too. Becoming
// a seller and cash orders keep working with both off. With `orders` off (the
// production default, openspec catalog-mode) the storefront is a catalog: no
// cart, checkout or order actions; listings offer "Contact on WhatsApp" and
// users keep a read-only history of their own orders.
export type Features = { payments: boolean; credits: boolean; orders: boolean };

// A missing or failed answer hides payments, credits and orders: showing a QR,
// a pack or a cart that the API then rejects is worse than hiding one that
// works.
export const FEATURES_OFF: Features = {
  payments: false,
  credits: false,
  orders: false,
};

export const featureKeys = { all: ["features"] as const };

const toFeatures = (data: Partial<Features> | null | undefined): Features => ({
  payments: data?.payments === true,
  credits: data?.credits === true,
  orders: data?.orders === true,
});

// Codes the API answers when a switch was turned off after the page loaded:
// the switches are refetched so the stale surface disappears.
const SWITCHED_OFF_CODES = new Set([
  "PAYMENTS_DISABLED",
  "CREDITS_DISABLED",
  "ORDERS_DISABLED",
]);

export const isSwitchedOffError = (error: unknown) =>
  error instanceof AuthError && SWITCHED_OFF_CODES.has(error.code);

// Packs are bought with money and pay for credits: both switches must be on
// (same rule as the API's `credit_packs_on_sale`).
export const creditPacksOnSale = (features: Features) =>
  features.payments && features.credits;

const FEATURES_PATH = "/api/features/";

export const getFeatures = async (): Promise<Features> => {
  try {
    return toFeatures(await request<Partial<Features>>(FEATURES_PATH));
  } catch {
    return FEATURES_OFF;
  }
};

// Server components. The flag changes rarely, so by default the answer is
// cached for REVALIDATE_SECONDS and a static page using it stays static
// (time-based revalidation). `fresh` skips the cache for a page that must
// follow the switch at once (the pack payment route); call `connection()`
// first there to keep it out of the build-time prerender.
const REVALIDATE_SECONDS = 300;

export async function getServerFeatures({
  fresh = false,
}: {
  fresh?: boolean;
} = {}): Promise<Features> {
  try {
    const response = await fetch(new URL(FEATURES_PATH, serverApiUrl()), {
      headers: { Accept: "application/json" },
      ...(fresh
        ? { cache: "no-store" as const }
        : { next: { revalidate: REVALIDATE_SECONDS } }),
    });
    if (!response.ok) return FEATURES_OFF;
    const payload = (await response.json()) as {
      data?: Partial<Features> | null;
    } | null;
    return toFeatures(payload?.data);
  } catch {
    return FEATURES_OFF;
  }
}

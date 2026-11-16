import { request } from "@/lib/auth/client";
import { serverApiUrl } from "@/lib/catalog";

// Backend kill switches (GET /api/features/, public). With `payments` off the
// API sells no credit packs and orders take cash only, so every payment
// surface is hidden, not just disabled. Becoming a seller, the free credits,
// bonus codes and cash orders keep working.
export type Features = { payments: boolean };

// A missing or failed answer hides payments: showing a QR or a pack that the
// API then rejects is worse than hiding one that works.
export const FEATURES_OFF: Features = { payments: false };

export const featureKeys = { all: ["features"] as const };

const toFeatures = (data: Partial<Features> | null | undefined): Features => ({
  payments: data?.payments === true,
});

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

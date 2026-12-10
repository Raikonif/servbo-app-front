"use client";

import { useQuery } from "@tanstack/react-query";
import {
  creditPacksOnSale,
  FEATURES_OFF,
  featureKeys,
  getFeatures,
} from "@/lib/features";

// getFeatures never throws: a failed call reads as everything off.
export function useFeatures() {
  return useQuery({
    queryKey: featureKeys.all,
    queryFn: getFeatures,
    staleTime: 60_000,
  });
}

// False while loading too, so a payment option never flashes in and then
// disappears.
export function usePaymentsEnabled() {
  return (useFeatures().data ?? FEATURES_OFF).payments;
}

// Seller credits (wallets, packs, prices, promotion codes). False while
// loading too, so no credit wording flashes in on a free-publishing site.
export function useCreditsEnabled() {
  return (useFeatures().data ?? FEATURES_OFF).credits;
}

// Credit packs can be bought: payments and credits both on.
export function useCreditPacksOnSale() {
  return creditPacksOnSale(useFeatures().data ?? FEATURES_OFF);
}

// Cart, checkout and order actions (openspec catalog-mode). False while
// loading too, so no cart flashes in on a catalog-only site.
export function useOrdersEnabled() {
  return (useFeatures().data ?? FEATURES_OFF).orders;
}

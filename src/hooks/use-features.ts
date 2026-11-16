"use client";

import { useQuery } from "@tanstack/react-query";
import { FEATURES_OFF, featureKeys, getFeatures } from "@/lib/features";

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

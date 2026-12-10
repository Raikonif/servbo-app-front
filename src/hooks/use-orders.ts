"use client";

import { useQuery } from "@tanstack/react-query";
import { useFeatures } from "@/hooks/use-features";
import { useSession } from "@/hooks/use-session";
import { getOrderCount, orderKeys } from "@/lib/orders";

// While orders are off, "Mis pedidos" is a read-only history shown only to
// buyers who placed orders before (openspec catalog-mode D6). Asked once the
// switch is known to be off, for signed-in users; with orders on every
// signed-in user sees the item and nothing is asked.
export function useHasOrders() {
  const { data: session } = useSession();
  const features = useFeatures().data;
  const query = useQuery({
    queryKey: orderKeys.count,
    queryFn: getOrderCount,
    enabled: features?.orders === false && Boolean(session?.authenticated),
    staleTime: 30 * 60_000, // a history that no longer grows
  });
  return { ...query, hasOrders: (query.data ?? 0) > 0 };
}

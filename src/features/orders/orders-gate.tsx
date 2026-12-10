"use client";

import type { ReactNode } from "react";
import { useOrdersEnabled } from "@/hooks/use-features";

// Lets server components (product detail, side panel) swap a part on the
// orders switch (openspec catalog-mode D6). Off while the switch loads, like
// every other switch, so nothing order-related flashes in.
export function OrdersGate({
  on = null,
  off = null,
}: {
  on?: ReactNode;
  off?: ReactNode;
}) {
  return useOrdersEnabled() ? on : off;
}

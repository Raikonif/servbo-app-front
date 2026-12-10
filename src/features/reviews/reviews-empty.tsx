"use client";

import { useTranslations } from "next-intl";
import { useOrdersEnabled } from "@/hooks/use-features";

// Under a product or seller without reviews. Reviews come from delivered
// orders; with orders off (openspec catalog-mode) none can be written, so the
// text doesn't promise "after your order".
export function ReviewsEmpty({ kind }: { kind: "product" | "seller" }) {
  const t = useTranslations("reviews");
  const ordersEnabled = useOrdersEnabled();
  const key =
    kind === "product"
      ? ordersEnabled
        ? "emptyProduct"
        : "emptyProductCatalog"
      : ordersEnabled
        ? "emptySeller"
        : "emptySellerCatalog";
  return <p className="text-sm text-muted">{t(key)}</p>;
}

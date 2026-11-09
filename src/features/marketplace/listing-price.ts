import { useTranslations } from "next-intl";
import { useFormat } from "@/i18n/format";
import type { PriceType } from "@/lib/catalog";

type Priced = { price: string; currency: string; price_type?: PriceType };

// "Bs 80", "Bs 80 / hora", "Desde Bs 50" or "A cotizar" (Fiverr-style
// explicit price types, openspec marketplace-sections D7). Products are
// always fixed.
export function useListingPrice() {
  const t = useTranslations("catalog.price");
  const format = useFormat();
  return ({ price, currency, price_type = "fixed" }: Priced) => {
    if (price_type === "quote") return t("quote");
    const amount = format.price(price, currency);
    if (price_type === "hourly") return t("hourly", { price: amount });
    if (price_type === "from") return t("from", { price: amount });
    return amount;
  };
}

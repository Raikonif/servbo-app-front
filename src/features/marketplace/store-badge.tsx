import { BadgeCheck, Store } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { type StoreBadge as StoreBadgeData, storeHref } from "@/lib/catalog";

// Verified-store chip on cards and details (Mercado Libre Tiendas
// Oficiales). Sits above a card's stretched link, so it stays clickable.
export function StoreBadge({
  store,
  className = "",
}: {
  store: StoreBadgeData;
  className?: string;
}) {
  const t = useTranslations("catalog.store");
  return (
    <Link
      aria-label={t("label", { name: store.name })}
      className={`relative z-10 inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border border-line bg-surface py-0.5 pr-2.5 pl-0.5 text-xs font-medium text-fg transition hover:border-accent hover:text-accent-text ${className}`}
      href={storeHref(store.slug)}
    >
      <span className="relative flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-2">
        {store.logo ? (
          <Image
            alt=""
            className="object-cover"
            fill
            sizes="20px"
            src={store.logo}
            unoptimized
          />
        ) : (
          <Store aria-hidden className="text-muted" size={12} />
        )}
      </span>
      <span className="truncate">{store.name}</span>
      <BadgeCheck aria-hidden className="shrink-0 text-accent-text" size={13} />
    </Link>
  );
}

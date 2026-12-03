import { BadgeCheck, MapPin, Store as StoreIcon } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { placeLabel } from "@/features/contact/seller-contact-card";
import { RatingSummary } from "@/features/reviews/stars";
import { Link } from "@/i18n/navigation";
import { storeHref } from "@/lib/catalog";
import { ratingNumber } from "@/lib/reviews";
import type { StoreCard as StoreCardData } from "@/lib/stores";

// Banner + logo card (Mercado Libre Tiendas Oficiales, Shopee Mall).
export function StoreCard({ store }: { store: StoreCardData }) {
  const t = useTranslations("stores");
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-surface transition duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-float">
      <div className="relative aspect-[3/1] bg-surface-2">
        {store.banner ? (
          <Image
            alt=""
            className="object-cover"
            fill
            sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
            src={store.banner}
            unoptimized
          />
        ) : (
          <div className="size-full bg-gradient-to-br from-accent-soft to-surface-2" />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 px-5 pb-5">
        <StoreLogo
          className="-mt-8 size-16 border-4 border-surface"
          logo={store.logo}
        />
        <h3 className="flex min-w-0 items-center gap-1.5 text-[17px] font-semibold tracking-tight">
          <Link
            className="truncate after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none after:focus-visible:outline-2 after:focus-visible:outline-accent"
            href={storeHref(store.slug)}
          >
            {store.name}
          </Link>
          <BadgeCheck
            aria-label={t("verified")}
            className="shrink-0 text-accent-text"
            role="img"
            size={17}
          />
        </h3>
        {store.tagline ? (
          <p className="line-clamp-2 text-sm text-muted">{store.tagline}</p>
        ) : null}
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs text-muted">
          {store.city ? (
            <span className="inline-flex items-center gap-1">
              <MapPin aria-hidden size={12} />
              {placeLabel(store.city, store.department_name)}
            </span>
          ) : null}
          <span>
            {t("counts", {
              products: store.product_count,
              services: store.service_count,
            })}
          </span>
          <RatingSummary
            avg={ratingNumber(store.rating_avg)}
            count={store.rating_count}
            emptyLabel={null}
            size={12}
          />
        </div>
      </div>
    </article>
  );
}

export function StoreLogo({
  logo,
  className = "",
}: {
  logo: string | null;
  className?: string;
}) {
  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-surface-2 text-muted ${className}`}
    >
      {logo ? (
        <Image
          alt=""
          className="object-cover"
          fill
          sizes="96px"
          src={logo}
          unoptimized
        />
      ) : (
        <StoreIcon aria-hidden size={22} />
      )}
    </span>
  );
}

import {
  ArrowLeft,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Globe,
  MapPin,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { WhatsappButton } from "@/features/contact/whatsapp";
import { statusLinkStyles } from "@/features/errors/status-page";
import { ProductGrid } from "@/features/marketplace/product-grid";
import { RatingSummary } from "@/features/reviews/stars";
import { StoreLogo } from "@/features/stores/store-card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getProducts, type ListingKind, storeHref } from "@/lib/catalog";
import { parseCatalogQuery } from "@/lib/catalog-query";
import { ratingNumber } from "@/lib/reviews";
import { localizedMetadata } from "@/lib/seo";
import { getStore } from "@/lib/stores";

type StorePageProps = PageProps<"/[locale]/stores/[slug]">;

type RawParams = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

// Websites are typed by sellers: only http(s) becomes a link.
const safeWebsite = (url: string) => {
  try {
    const parsed = new URL(url.includes("://") ? url : `https://${url}`);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed
      : null;
  } catch {
    return null;
  }
};

export async function generateMetadata({
  params,
}: StorePageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "pages.store" });
  const store = await getStore(slug, locale).catch(() => null);
  if (!store) return { title: t("title") };
  return {
    ...localizedMetadata(locale as Locale, storeHref(store.slug), {
      title: store.name,
      description: store.tagline || store.description.slice(0, 160),
    }),
  };
}

// Store header and its catalogue (openspec marketplace-sections D7): the
// usual grid, filtered to the owner's listings, one tab per kind.
export default async function StorePage({
  params,
  searchParams,
}: StorePageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("stores.detail");
  const store = await getStore(slug, locale);
  if (!store) notFound();

  const raw = (await searchParams) as RawParams;
  const kind: ListingKind =
    first(raw.tab) === "services" ? "service" : "product";
  const query = {
    ...parseCatalogQuery({ page: first(raw.page) }, kind),
    seller: store.owner,
  };
  const listings = await getProducts(query, locale).catch(() => null);
  const website = store.website ? safeWebsite(store.website) : null;

  const tabHref = (tab: ListingKind, page = 1) => {
    const params = new URLSearchParams();
    if (tab === "service") params.set("tab", "services");
    if (page > 1) params.set("page", String(page));
    return `${storeHref(store.slug)}${params.size ? `?${params}` : ""}`;
  };
  const tabs: { kind: ListingKind; label: string; count: number }[] = [
    { kind: "product", label: t("products"), count: store.product_count },
    { kind: "service", label: t("services"), count: store.service_count },
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 pt-6 pb-24 sm:px-6 lg:px-8">
      <Link
        className="inline-flex items-center gap-2 text-sm font-medium text-accent-text"
        href="/stores"
      >
        <ArrowLeft size={16} />
        {t("back")}
      </Link>

      <section className="mt-4 overflow-hidden rounded-3xl border border-line bg-surface">
        <div className="relative aspect-[3/1] max-h-72 w-full bg-surface-2 sm:aspect-[4/1]">
          {store.banner ? (
            <Image
              alt=""
              className="object-cover"
              fetchPriority="high"
              fill
              loading="eager"
              sizes="(min-width: 1280px) 1280px, 100vw"
              src={store.banner}
              unoptimized
            />
          ) : (
            <div className="size-full bg-gradient-to-br from-accent-soft to-surface-2" />
          )}
        </div>
        <div className="flex flex-col gap-4 px-5 pb-6 sm:flex-row sm:items-end sm:justify-between sm:px-8">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end">
            <StoreLogo
              className="-mt-10 size-20 border-4 border-surface sm:-mt-12 sm:size-24"
              logo={store.logo}
            />
            <div className="min-w-0">
              <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                <span className="truncate">{store.name}</span>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-text">
                  <BadgeCheck aria-hidden size={14} />
                  {t("verified")}
                </span>
              </h1>
              {store.tagline ? (
                <p className="mt-1 text-muted">{store.tagline}</p>
              ) : null}
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                {store.city ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin aria-hidden size={14} />
                    {store.city}
                  </span>
                ) : null}
                <RatingSummary
                  avg={ratingNumber(store.rating_avg)}
                  count={store.rating_count}
                  emptyLabel={null}
                />
                {website ? (
                  <a
                    className="inline-flex items-center gap-1 font-medium text-accent-text hover:underline"
                    href={website.href}
                    rel="noopener noreferrer nofollow"
                    target="_blank"
                  >
                    <Globe aria-hidden size={14} />
                    {website.host}
                  </a>
                ) : null}
              </div>
            </div>
          </div>
          {store.wa_link ? (
            <WhatsappButton
              className="shrink-0"
              href={store.wa_link}
              label={t("whatsapp")}
            />
          ) : null}
        </div>
        {store.description ? (
          <p className="border-t border-line px-5 py-5 text-sm leading-6 whitespace-pre-line text-muted sm:px-8">
            {store.description}
          </p>
        ) : null}
      </section>

      <nav
        aria-label={t("tabs")}
        className="mt-8 flex gap-1 border-b border-line"
      >
        {tabs.map((tab) => {
          const active = tab.kind === kind;
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={`-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                active
                  ? "border-accent text-fg"
                  : "border-transparent text-muted hover:text-fg"
              }`}
              href={tabHref(tab.kind)}
              key={tab.kind}
              scroll={false}
            >
              {tab.label}
              <span className="rounded-full bg-surface-2 px-2 text-xs tabular-nums">
                {tab.count}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-6">
        {listings ? (
          <ProductGrid
            emptyState={
              <div className="rounded-3xl border border-dashed border-line-strong p-12 text-center text-sm text-muted">
                {kind === "service" ? t("noServices") : t("noProducts")}
              </div>
            }
            products={listings.results}
          />
        ) : (
          <p className="rounded-2xl border border-warning/30 bg-warning-soft p-4 text-sm text-warning">
            {t("loadError")}
          </p>
        )}

        {listings && (listings.next || listings.previous) ? (
          <nav
            aria-label={t("pagination")}
            className="mt-10 flex items-center justify-between gap-3 text-sm"
          >
            {listings.previous ? (
              <Link
                className={statusLinkStyles.secondary}
                href={tabHref(kind, query.page - 1)}
              >
                <ChevronLeft size={16} />
                {t("previous")}
              </Link>
            ) : (
              <span />
            )}
            <span className="text-muted tabular-nums">
              {t("page", { page: query.page })}
            </span>
            {listings.next ? (
              <Link
                className={statusLinkStyles.secondary}
                href={tabHref(kind, query.page + 1)}
              >
                {t("next")}
                <ChevronRight size={16} />
              </Link>
            ) : (
              <span />
            )}
          </nav>
        ) : null}
      </div>
    </main>
  );
}

import { MapPin, Store } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { AddToCart } from "@/features/cart/add-to-cart";
import { ContactSellerButton } from "@/features/contact/contact-seller-button";
import { OrdersGate } from "@/features/orders/orders-gate";
import { ReviewsSection } from "@/features/reviews/reviews-section";
import { RatingSummary } from "@/features/reviews/stars";
import { InquiryForm } from "@/features/services/inquiry-form";
import { useFormat } from "@/i18n/format";
import { getPathname, Link } from "@/i18n/navigation";
import { FORMAT_LOCALE, type Locale } from "@/i18n/routing";
import {
  listingHref,
  type Product,
  sellerContactOf,
  wasModified,
} from "@/lib/catalog";
import { catalogBase } from "@/lib/catalog-query";
import { ratingNumber } from "@/lib/reviews";
import { absoluteUrl } from "@/lib/site";
import { FavoriteButton } from "./favorite-button";
import { useListingPrice } from "./listing-price";
import { ProductGallery } from "./product-gallery";
import { SellerLink } from "./seller-link";
import { StoreBadge } from "./store-badge";

export const productTitleId = (id: string) => `product-title-${id}`;

// One server component for both the modal and the full page, so a shared
// link shows exactly what the modal showed. Everything here is in the HTML.
// Services get the quote form instead of the cart, and no reviews. With
// orders off (openspec catalog-mode) products offer WhatsApp instead of the
// cart and no stock; services add WhatsApp under the quote form.
export function ProductDetail({ product }: { product: Product }) {
  const t = useTranslations("catalog.detail");
  const modalities = useTranslations("catalog.modality");
  const locale = useLocale() as Locale;
  const format = useFormat();
  const priceLabel = useListingPrice();
  const modified = wasModified(product);
  const isService = product.kind === "service";
  const contact = (
    <ContactSellerButton
      contact={sellerContactOf(product)}
      listing={{
        id: product.id,
        kind: product.kind,
        name: product.name,
        seller: product.seller,
      }}
      listingUrl={absoluteUrl(
        getPathname({ href: listingHref(product), locale }),
      )}
      variant={isService ? "secondary" : "primary"}
    />
  );

  return (
    <article className="grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-12">
      <ProductJsonLd
        locale={locale}
        price={priceLabel(product)}
        product={product}
        sellerFallback={t("sellerFallback")}
      />
      <div className="lg:sticky lg:top-0 lg:self-start">
        <ProductGallery
          images={product.images}
          name={product.name}
          productId={product.id}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <header className="space-y-3">
          {product.brand || isService ? (
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">
              {product.brand || t("service")}
            </p>
          ) : null}
          <div className="flex items-start justify-between gap-4">
            <h1
              className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"
              id={productTitleId(product.id)}
            >
              {product.name}
            </h1>
            <FavoriteButton
              className="shrink-0"
              productId={product.id}
              sellerId={product.seller}
            />
          </div>
          <p className="text-3xl font-semibold tracking-tight tabular-nums">
            {priceLabel(product)}
          </p>
          {isService ? (
            product.modality || product.city ? (
              <p className="inline-flex items-center gap-1.5 text-sm font-medium text-muted">
                <MapPin aria-hidden size={15} />
                {[
                  product.modality ? modalities(product.modality) : null,
                  product.city || null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ) : null
          ) : (
            <a className="block w-fit text-sm" href="#product-reviews">
              <RatingSummary
                avg={ratingNumber(product.rating_avg)}
                count={product.rating_count}
              />
            </a>
          )}
          {product.store ? <StoreBadge store={product.store} /> : null}
          {isService ? (
            <>
              <InquiryForm
                className="max-w-md"
                serviceId={product.id}
                sellerId={product.seller}
              />
              <OrdersGate off={<div className="max-w-md">{contact}</div>} />
            </>
          ) : (
            <OrdersGate
              off={<div className="max-w-md">{contact}</div>}
              on={
                <AddToCart
                  className="max-w-md"
                  productId={product.id}
                  sellerId={product.seller}
                  stock={product.stock}
                />
              }
            />
          )}
        </header>

        {product.categories?.length ? (
          <ul className="flex flex-wrap gap-1.5">
            {product.categories.map((category) => (
              <li key={category.id}>
                <Link
                  className="inline-flex rounded-full border border-line px-3 py-1 text-xs font-medium text-muted transition hover:border-accent hover:text-accent-text"
                  href={`${catalogBase(product.kind)}?category=${category.id}`}
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}

        {product.description ? (
          <p className="whitespace-pre-line text-base leading-7 text-muted">
            {product.description}
          </p>
        ) : null}

        {/* Without the stock cell (orders off) the last fact spans the row. */}
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line text-sm [&>*:last-child:nth-child(odd)]:col-span-2">
          {isService ? (
            <div className="bg-surface p-4">
              <dt className="text-xs text-muted">{t("city")}</dt>
              <dd className="mt-1 font-medium">{product.city || "—"}</dd>
            </div>
          ) : (
            <OrdersGate
              on={
                <div className="bg-surface p-4">
                  <dt className="text-xs text-muted">{t("stock")}</dt>
                  <dd className="mt-1 font-medium">
                    {product.stock > 0
                      ? t("available", { count: product.stock })
                      : t("outOfStock")}
                  </dd>
                </div>
              }
            />
          )}
          <div className="bg-surface p-4">
            <dt className="text-xs text-muted">
              {isService ? t("provider") : t("seller")}
            </dt>
            <dd className="mt-1 font-medium">
              <SellerLink
                className="inline-flex items-center gap-1.5 text-accent-text hover:underline"
                sellerId={product.seller}
                showHint
              >
                <Store size={15} />
                {product.seller_name || t("viewSeller")}
              </SellerLink>
            </dd>
          </div>
          <div className="bg-surface p-4">
            <dt className="text-xs text-muted">{t("uploaded")}</dt>
            <dd className="mt-1 font-medium">
              <time dateTime={product.created_at}>
                {format.dateTime(product.created_at)}
              </time>
            </dd>
          </div>
          <div className="bg-surface p-4">
            <dt className="text-xs text-muted">{t("lastModified")}</dt>
            <dd className="mt-1 font-medium">
              {modified ? (
                <time dateTime={product.updated_at}>
                  {format.dateTime(product.updated_at)}
                </time>
              ) : (
                t("notModified")
              )}
            </dd>
          </div>
        </dl>
      </div>

      {isService ? null : (
        <div
          className="scroll-mt-24 border-t border-line pt-8 lg:col-span-2"
          id="product-reviews"
        >
          <ReviewsSection
            id={product.id}
            kind="product"
            ratingAvg={product.rating_avg}
            ratingCount={product.rating_count}
          />
        </div>
      )}
    </article>
  );
}

// schema.org Product (or Service) for search engines (design D15). Same
// entity in the modal and on the page, both canonical to the detail page.
function ProductJsonLd({
  locale,
  product,
  price,
  sellerFallback,
}: {
  locale: Locale;
  product: Product;
  price: string;
  sellerFallback: string;
}) {
  const images = [...product.images]
    .sort(
      (a, b) =>
        Number(b.is_main) - Number(a.is_main) || a.position - b.position,
    )
    .map((image) => image.url);
  const url = absoluteUrl(getPathname({ href: listingHref(product), locale }));
  const provider = {
    "@type": "Organization",
    name: product.store?.name || product.seller_name || sellerFallback,
  };
  if (product.kind === "service") {
    const service = {
      "@context": "https://schema.org",
      "@type": "Service",
      name: product.name,
      description: product.description,
      ...(images.length ? { image: images } : {}),
      url,
      inLanguage: FORMAT_LOCALE[locale],
      provider,
      ...(product.city ? { areaServed: product.city } : {}),
      // "A cotizar" has no price to publish.
      ...(product.price_type === "quote"
        ? {}
        : {
            offers: {
              "@type": "Offer",
              price: product.price,
              priceCurrency: product.currency.toUpperCase(),
              description: price,
            },
          }),
    };
    return <JsonLd data={service} />;
  }
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    ...(images.length ? { image: images } : {}),
    brand: { "@type": "Brand", name: product.brand },
    url,
    inLanguage: FORMAT_LOCALE[locale],
    ...(product.rating_count > 0 && product.rating_avg
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating_avg,
            reviewCount: product.rating_count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: product.currency.toUpperCase(),
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      seller: provider,
    },
  };
  return <JsonLd data={data} />;
}

function JsonLd({ data }: { data: object }) {
  return (
    <script
      // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD must be raw JSON; `<` is escaped below
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
      type="application/ld+json"
    />
  );
}

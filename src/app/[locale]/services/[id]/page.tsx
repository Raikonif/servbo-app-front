import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ProductDetail } from "@/features/marketplace/product-detail";
import { getPathname, Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getProduct, listingHref } from "@/lib/catalog";
import { localizedAlternates } from "@/lib/seo";

type ServicePageProps = PageProps<"/[locale]/services/[id]">;

// Services are products with kind "service" (openspec marketplace-sections
// D1): the same cached fetch, ISR and detail; the detail shows the quote
// form instead of the cart.
export async function generateStaticParams() {
  return [];
}

const summarize = (text: string, max = 160) => {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat;
};

// Shares the cached getProduct fetch with the page: no extra API call.
export async function generateMetadata({
  params,
}: ServicePageProps): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: "pages.service" });
  const product = await getProduct(id, locale).catch(() => null);
  if (!product) return { title: t("title") };

  const description =
    summarize(product.description) ||
    (product.brand
      ? t("byBrand", { name: product.name, brand: product.brand })
      : product.name);
  // Canonical, hreflang es/en/x-default and the OpenGraph locale and URL.
  // A service is canonical at /services/<id>.
  const localized = localizedAlternates(locale as Locale, listingHref(product));
  const images = product.main_image
    ? [{ url: product.main_image, alt: product.name }]
    : undefined;
  return {
    title: product.name,
    description,
    alternates: localized.alternates,
    openGraph: {
      ...localized.openGraph,
      type: "website",
      title: product.name,
      description,
      images,
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title: product.name,
      description,
      images: images?.map((image) => image.url),
    },
  };
}

export default async function ServicePage({ params }: ServicePageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("pages.service");
  const product = await getProduct(id, locale);
  if (!product) notFound();
  // Products have their own address.
  if (product.kind !== "service") {
    permanentRedirect(getPathname({ href: listingHref(product), locale }));
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Link
        className="inline-flex items-center gap-2 text-sm font-medium text-accent-text"
        href="/services"
      >
        <ArrowLeft size={16} />
        {t("backToServices")}
      </Link>
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6">
        <ProductDetail product={product} />
      </div>
    </main>
  );
}

import type { MetadataRoute } from "next";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import {
  getProducts,
  type ListingKind,
  listingHref,
  storeHref,
} from "@/lib/catalog";
import { parseCatalogQuery } from "@/lib/catalog-query";
import { creditPacksOnSale, getServerFeatures } from "@/lib/features";
import { absoluteUrl } from "@/lib/site";
import { getStores } from "@/lib/stores";

// Public pages plus every live product, service and store (design D15), one
// entry per language with its hreflang alternates (openspec i18n-storefront
// D7). Listing fetches are tagged `products` and stores `stores`, so the
// sitemap refreshes with every change. Seller profiles require sign-in and
// buy requests last days, so neither is listed.
const MAX_PAGES = 250; // 20 per page: 5,000 products, far below the 50k cap

type Entry = Omit<MetadataRoute.Sitemap[number], "url" | "alternates">;

// The same page in every language, each listing all of them.
function localized(href: string, entry: Entry): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(
    routing.locales.map((locale) => [
      locale,
      absoluteUrl(getPathname({ href, locale })),
    ]),
  );
  const alternates = {
    languages: { ...languages, "x-default": absoluteUrl("/") },
  };
  return routing.locales.map((locale) => ({
    url: languages[locale],
    alternates,
    ...entry,
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    ...localized("/", { changeFrequency: "daily", priority: 1 }),
    ...localized("/services", { changeFrequency: "daily", priority: 0.9 }),
    ...localized("/buy", { changeFrequency: "hourly", priority: 0.8 }),
    ...localized("/stores", { changeFrequency: "daily", priority: 0.8 }),
    ...localized("/sellers", { changeFrequency: "weekly" }),
  ];
  // /pricing redirects away while payments or credits are switched off.
  if (creditPacksOnSale(await getServerFeatures())) {
    entries.push(...localized("/pricing", { changeFrequency: "monthly" }));
  }
  for (const kind of ["product", "service"] as ListingKind[]) {
    try {
      for (let page = 1; page <= MAX_PAGES; page++) {
        const data = await getProducts(
          parseCatalogQuery({ page: String(page) }, kind),
          routing.defaultLocale,
        );
        for (const product of data.results) {
          entries.push(
            ...localized(listingHref({ id: product.id, kind }), {
              lastModified: product.updated_at,
              ...(product.main_image ? { images: [product.main_image] } : {}),
            }),
          );
        }
        if (!data.next) break;
      }
    } catch {
      // API unreachable (e.g. during a container image build): serve the
      // static pages now; the 300 s revalidate adds listings once it is up.
    }
  }
  try {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const data = await getStores({ page }, routing.defaultLocale);
      for (const store of data.results) {
        entries.push(
          ...localized(storeHref(store.slug), {
            ...(store.banner ? { images: [store.banner] } : {}),
          }),
        );
      }
      if (!data.next) break;
    }
  } catch {
    // Same as above.
  }
  return entries;
}

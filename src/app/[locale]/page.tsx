import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CatalogPage } from "@/features/marketplace/catalog-page";
import type { Locale } from "@/i18n/routing";
import { getServerFeatures } from "@/lib/features";
import { localizedMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return localizedMetadata(locale as Locale, "/", {
    title: t("pages.home.title"),
    // Orders off (openspec catalog-mode): browse and contact, not buy.
    description: (await getServerFeatures()).orders
      ? t("seo.homeDescription")
      : t("seo.homeDescriptionCatalog"),
  });
}

export default async function Home({
  params,
  searchParams,
}: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <CatalogPage
      kind="product"
      locale={locale}
      searchParams={await searchParams}
    />
  );
}

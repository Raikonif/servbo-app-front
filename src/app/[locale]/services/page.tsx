import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CatalogPage } from "@/features/marketplace/catalog-page";
import type { Locale } from "@/i18n/routing";
import { localizedMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/services">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return localizedMetadata(locale as Locale, "/services", {
    title: t("pages.services.title"),
    description: t("seo.servicesDescription"),
  });
}

export default async function ServicesPage({
  params,
  searchParams,
}: PageProps<"/[locale]/services">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <CatalogPage
      kind="service"
      locale={locale}
      searchParams={await searchParams}
    />
  );
}

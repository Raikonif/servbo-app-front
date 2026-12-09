import type { Metadata } from "next";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PricingPage } from "@/features/marketplace/pricing-page";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { creditPacksOnSale, getServerFeatures } from "@/lib/features";
import { localizedMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/pricing">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return localizedMetadata(locale as Locale, "/pricing", {
    title: t("pages.pricing.title"),
    description: t("seo.pricingDescription"),
  });
}

export default async function PricingRoute({
  params,
}: PageProps<"/[locale]/pricing">) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Pricing only describes credits and their packs: with payments or credits
  // switched off (or the API unreachable) the page does not exist. Rendered
  // per request; the flags themselves are cached for 5 minutes
  // (getServerFeatures).
  await connection();
  if (!creditPacksOnSale(await getServerFeatures())) {
    redirect({ href: "/become-a-vendor", locale });
  }
  return <PricingPage />;
}

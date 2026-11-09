import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RequireSession } from "@/features/auth/require-session";
import { NewBuyRequest } from "@/features/buying/buy-request-form";
import { getCategories } from "@/lib/catalog";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/buy/new">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pages.buyNew" });
  return { title: t("title"), robots: { index: false } };
}

export default async function NewBuyRequestPage({
  params,
}: PageProps<"/[locale]/buy/new">) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Public and cached: fetched here so the form opens with them.
  const [product, service] = await Promise.all([
    getCategories(locale, "product").catch(() => []),
    getCategories(locale, "service").catch(() => []),
  ]);
  return (
    <RequireSession>
      <NewBuyRequest categories={{ product, service }} />
    </RequireSession>
  );
}

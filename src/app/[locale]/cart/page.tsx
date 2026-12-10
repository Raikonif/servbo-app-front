import type { Metadata } from "next";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RequireSession } from "@/features/auth/require-session";
import { CartView } from "@/features/cart/cart-view";
import { redirect } from "@/i18n/navigation";
import { getServerFeatures } from "@/lib/features";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/cart">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pages.cart" });
  return {
    title: t("title"),
    robots: { index: false },
  };
}

export default async function CartPage({
  params,
}: PageProps<"/[locale]/cart">) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Orders off (openspec catalog-mode): no cart or checkout, the catalog
  // instead. Read fresh per request, so the page follows the switch at once.
  await connection();
  if (!(await getServerFeatures({ fresh: true })).orders) {
    redirect({ href: "/", locale });
  }
  return (
    <RequireSession>
      <CartView />
    </RequireSession>
  );
}

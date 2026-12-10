import type { Metadata } from "next";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { RequireSession } from "@/features/auth/require-session";
import { CheckoutView } from "@/features/cart/checkout-view";
import { redirect } from "@/i18n/navigation";
import { getServerFeatures } from "@/lib/features";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/checkout">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pages.checkout" });
  return {
    title: t("title"),
    robots: { index: false },
  };
}

export default async function CheckoutPage({
  params,
}: PageProps<"/[locale]/checkout">) {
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
      {/* useSearchParams (?seller=) needs a Suspense boundary. */}
      <Suspense>
        <CheckoutView />
      </Suspense>
    </RequireSession>
  );
}

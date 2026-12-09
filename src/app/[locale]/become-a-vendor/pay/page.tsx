import type { Metadata } from "next";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { RequireSession } from "@/features/auth/require-session";
import { BecomeVendorPayPage } from "@/features/marketplace/become-vendor-pay-page";
import { redirect } from "@/i18n/navigation";
import { creditPacksOnSale, getServerFeatures } from "@/lib/features";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/become-a-vendor/pay">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "pages.becomeVendorPay",
  });
  return {
    title: t("title"),
    robots: { index: false },
  };
}

export default async function BecomeVendorPayRoute({
  params,
}: PageProps<"/[locale]/become-a-vendor/pay">) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Payments or credits switched off (or the API unreachable): there are no
  // packs to pay, so the payment step does not exist.
  await connection();
  if (!creditPacksOnSale(await getServerFeatures({ fresh: true }))) {
    redirect({ href: "/become-a-vendor", locale });
  }
  return (
    <RequireSession>
      {/* useSearchParams (?payment=) needs a Suspense boundary. */}
      <Suspense>
        <BecomeVendorPayPage />
      </Suspense>
    </RequireSession>
  );
}

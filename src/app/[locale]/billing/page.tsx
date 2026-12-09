import type { Metadata } from "next";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RequireSession } from "@/features/auth/require-session";
import { BillingPage } from "@/features/marketplace/billing-page";
import { redirect } from "@/i18n/navigation";
import { getServerFeatures } from "@/lib/features";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/billing">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pages.billing" });
  return {
    title: t("title"),
  };
}

export default async function BillingRoute({
  params,
}: PageProps<"/[locale]/billing">) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Billing shows credit balances, their history and pack receipts: with
  // credits switched off (publishing is free, or the API is unreachable) the
  // page does not exist. Rendered per request; the flag itself is cached for
  // 5 minutes (getServerFeatures).
  await connection();
  if (!(await getServerFeatures()).credits) {
    redirect({ href: "/profile", locale });
  }
  return (
    <RequireSession>
      <BillingPage />
    </RequireSession>
  );
}

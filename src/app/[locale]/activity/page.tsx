import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { ActivityView } from "@/features/activity/activity-view";
import { RequireSession } from "@/features/auth/require-session";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/activity">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pages.activity" });
  return { title: t("title"), robots: { index: false } };
}

export default async function ActivityPage({
  params,
}: PageProps<"/[locale]/activity">) {
  setRequestLocale((await params).locale);
  return (
    <RequireSession>
      <Suspense>
        <ActivityView />
      </Suspense>
    </RequireSession>
  );
}

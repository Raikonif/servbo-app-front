import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BuyRequestDetail } from "@/features/buying/buy-request-detail";
import type { Locale } from "@/i18n/routing";
import { buyRequestHref, getPublicBuyRequest } from "@/lib/buying";
import { localizedMetadata } from "@/lib/seo";

type BuyRequestPageProps = PageProps<"/[locale]/buy/[id]">;

const UUID = /^[0-9a-f-]{36}$/i;

// The public view, cached 30 s; null when it is closed or unknown.
const publicView = (id: string, locale: string) =>
  UUID.test(id) ? getPublicBuyRequest(id, locale).catch(() => null) : null;

export async function generateMetadata({
  params,
}: BuyRequestPageProps): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: "pages.buyRequest" });
  const request = await publicView(id, locale);
  if (!request) return { title: t("title"), robots: { index: false } };
  return localizedMetadata(locale as Locale, buyRequestHref(request.id), {
    title: request.title,
    description: request.description.slice(0, 160) || t("description"),
  });
}

// Server-rendered public data first; the browser then reloads it with the
// visitor's cookies (owner offers, own offer, or a closed request they
// took part in).
export default async function BuyRequestPage({ params }: BuyRequestPageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const initial = await publicView(id, locale);
  return <BuyRequestDetail id={id} initial={initial} />;
}

import {
  ChevronLeft,
  ChevronRight,
  Megaphone,
  SearchX,
  WifiOff,
} from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BuyFilters } from "@/features/buying/buy-filters";
import { BuyRequestCard } from "@/features/buying/buy-request-card";
import { StatusPage, statusLinkStyles } from "@/features/errors/status-page";
import { getPathname, Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import {
  buyHref,
  getBuyRequests,
  isBuyFiltered,
  parseBuyQuery,
} from "@/lib/buying";
import { getCategories } from "@/lib/catalog";
import { localizedMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/buy">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return localizedMetadata(locale as Locale, "/buy", {
    title: t("pages.buy.title"),
    description: t("seo.buyDescription"),
  });
}

// "Compro / Busco" (openspec marketplace-sections D3, D7): open requests,
// newest first, and the CTA to post one.
export default async function BuyPage({
  params,
  searchParams,
}: PageProps<"/[locale]/buy">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("buying.list");
  const query = parseBuyQuery(await searchParams);

  const [requests, productCategories, serviceCategories] =
    await Promise.allSettled([
      getBuyRequests(query, locale),
      getCategories(locale, "product"),
      getCategories(locale, "service"),
    ]);

  if (requests.status === "rejected") {
    const s = await getTranslations("status");
    return (
      <StatusPage
        description={s("buyUnavailable.description")}
        icon={<WifiOff size={22} />}
        title={s("buyUnavailable.title")}
      >
        <a
          className={statusLinkStyles.primary}
          href={getPathname({
            href: buyHref(query, { page: query.page }),
            locale,
          })}
        >
          {s("tryAgain")}
        </a>
      </StatusPage>
    );
  }

  const data = requests.value;
  const categories = {
    product:
      productCategories.status === "fulfilled" ? productCategories.value : [],
    service:
      serviceCategories.status === "fulfilled" ? serviceCategories.value : [],
  };

  return (
    <main className="mx-auto max-w-7xl px-4 pt-10 pb-24 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-6">
        <div className="flex flex-col gap-5 rounded-3xl border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-accent-text uppercase">
              <span className="size-1.5 rounded-full bg-accent" />
              {t("eyebrow")}
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              {t("title")}
            </h1>
            <p className="mt-2 max-w-xl text-muted">{t("subtitle")}</p>
          </div>
          <Link
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-accent-fg transition hover:bg-accent-hover"
            href="/buy/new"
          >
            <Megaphone aria-hidden size={18} />
            {t("cta")}
          </Link>
        </div>

        <BuyFilters categories={categories} query={query} />
        <p aria-live="polite" className="text-sm text-muted tabular-nums">
          {t("count", { count: data.count })}
          {isBuyFiltered(query) ? (
            <>
              {" · "}
              <Link
                className="font-medium underline-offset-4 hover:text-fg hover:underline"
                href="/buy"
              >
                {t("clearFilters")}
              </Link>
            </>
          ) : null}
        </p>
      </header>

      <div className="mt-6">
        {data.results.length ? (
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {data.results.map((request) => (
              <li key={request.id}>
                <BuyRequestCard request={request} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-3xl border border-dashed border-line-strong p-12 text-center">
            <SearchX className="mx-auto mb-3 text-subtle" size={24} />
            <p className="font-medium text-fg">
              {isBuyFiltered(query) ? t("noMatches") : t("empty")}
            </p>
            <p className="mt-1 text-sm text-muted">{t("emptyHint")}</p>
            <Link
              className={`${statusLinkStyles.primary} mt-5`}
              href="/buy/new"
            >
              {t("cta")}
            </Link>
          </div>
        )}

        {data.next || data.previous ? (
          <nav
            aria-label={t("pagination")}
            className="mt-10 flex items-center justify-between gap-3 text-sm"
          >
            {data.previous ? (
              <Link
                className={statusLinkStyles.secondary}
                href={buyHref(query, { page: query.page - 1 })}
              >
                <ChevronLeft size={16} />
                {t("previous")}
              </Link>
            ) : (
              <span />
            )}
            <span className="text-muted tabular-nums">
              {t("page", { page: query.page })}
            </span>
            {data.next ? (
              <Link
                className={statusLinkStyles.secondary}
                href={buyHref(query, { page: query.page + 1 })}
              >
                {t("next")}
                <ChevronRight size={16} />
              </Link>
            ) : (
              <span />
            )}
          </nav>
        ) : null}
      </div>
    </main>
  );
}

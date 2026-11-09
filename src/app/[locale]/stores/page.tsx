import {
  ChevronLeft,
  ChevronRight,
  Search,
  SearchX,
  Users,
  WifiOff,
} from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { StatusPage, statusLinkStyles } from "@/features/errors/status-page";
import { StoreCard } from "@/features/stores/store-card";
import { getPathname, Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { CITIES } from "@/lib/contact";
import { localizedMetadata } from "@/lib/seo";
import { getStores, parseStoreQuery, storesHref } from "@/lib/stores";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/stores">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return localizedMetadata(locale as Locale, "/stores", {
    title: t("pages.stores.title"),
    description: t("seo.storesDescription"),
  });
}

const control =
  "min-h-11 rounded-full border border-line bg-surface px-3.5 text-sm text-fg outline-none transition focus:border-accent focus:ring-4 focus:ring-accent-soft";

// Active stores (openspec marketplace-sections D5, D7). A plain GET form:
// search and city work without JavaScript.
export default async function StoresPage({
  params,
  searchParams,
}: PageProps<"/[locale]/stores">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("stores");
  const query = parseStoreQuery(await searchParams);

  let data: Awaited<ReturnType<typeof getStores>>;
  try {
    data = await getStores(query, locale);
  } catch {
    const s = await getTranslations("status");
    return (
      <StatusPage
        description={s("storesUnavailable.description")}
        icon={<WifiOff size={22} />}
        title={s("storesUnavailable.title")}
      >
        <a
          className={statusLinkStyles.primary}
          href={getPathname({
            href: storesHref(query, { page: query.page }),
            locale,
          })}
        >
          {s("tryAgain")}
        </a>
      </StatusPage>
    );
  }

  const filtered = Boolean(query.q || query.city);
  const cities: string[] =
    query.city && !CITIES.some((city) => city === query.city)
      ? [...CITIES, query.city]
      : [...CITIES];

  return (
    <main className="mx-auto max-w-7xl px-4 pt-10 pb-24 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-6">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-accent-text uppercase">
            <span className="size-1.5 rounded-full bg-accent" />
            {t("eyebrow")}
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            {t("title")}
          </h1>
          <p className="mt-2 text-muted">{t("subtitle")}</p>
        </div>

        <form
          action={getPathname({ href: "/stores", locale })}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <search className="relative w-full max-w-xl">
            <label className="sr-only" htmlFor="stores-search">
              {t("search")}
            </label>
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-subtle"
              size={18}
            />
            <input
              className={`${control} w-full pl-11`}
              defaultValue={query.q}
              enterKeyHint="search"
              id="stores-search"
              maxLength={100}
              name="q"
              placeholder={t("searchPlaceholder")}
              type="search"
            />
          </search>
          <label className="sr-only" htmlFor="stores-city">
            {t("city")}
          </label>
          <select
            className={control}
            defaultValue={query.city ?? ""}
            id="stores-city"
            name="city"
          >
            <option value="">{t("anyCity")}</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
          <button
            className="min-h-11 rounded-full bg-fg px-5 text-sm font-semibold text-bg transition hover:opacity-90"
            type="submit"
          >
            {t("apply")}
          </button>
        </form>
        <p className="text-sm text-muted tabular-nums">
          {t("count", { count: data.count })}
          {filtered ? (
            <>
              {" · "}
              <Link
                className="font-medium underline-offset-4 hover:text-fg hover:underline"
                href="/stores"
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
            {data.results.map((store) => (
              <li key={store.slug}>
                <StoreCard store={store} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-3xl border border-dashed border-line-strong p-12 text-center">
            <SearchX className="mx-auto mb-3 text-subtle" size={24} />
            <p className="font-medium text-fg">
              {filtered ? t("noMatches") : t("empty")}
            </p>
            <p className="mt-1 text-sm text-muted">{t("emptyHint")}</p>
            <Link className={`${statusLinkStyles.secondary} mt-5`} href="/">
              {t("browseProducts")}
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
                href={storesHref(query, { page: query.page - 1 })}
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
                href={storesHref(query, { page: query.page + 1 })}
              >
                {t("next")}
                <ChevronRight size={16} />
              </Link>
            ) : (
              <span />
            )}
          </nav>
        ) : null}

        {/* Independent sellers without a store keep their directory. */}
        <Link
          className="mt-10 flex items-center gap-3 rounded-3xl border border-line bg-surface p-5 transition hover:border-line-strong"
          href="/sellers"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-text">
            <Users aria-hidden size={18} />
          </span>
          <span className="min-w-0">
            <span className="block font-semibold">{t("sellersTitle")}</span>
            <span className="block text-sm text-muted">{t("sellersHint")}</span>
          </span>
          <ChevronRight
            aria-hidden
            className="ml-auto shrink-0 text-muted"
            size={18}
          />
        </Link>
      </div>
    </main>
  );
}

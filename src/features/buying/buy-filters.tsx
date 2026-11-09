"use client";

import { Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useId, useRef, useTransition } from "react";
import { getPathname, useRouter } from "@/i18n/navigation";
import {
  BUY_ORDERINGS,
  type BuyQuery,
  buyHref,
  parseBuyQuery,
} from "@/lib/buying";
import type { Category } from "@/lib/catalog";
import { CITIES } from "@/lib/contact";

const control =
  "min-h-10 w-full rounded-full border border-line bg-surface px-3.5 text-sm text-fg outline-none transition focus:border-accent focus:ring-4 focus:ring-accent-soft";

// Search and filters of the buy requests list. A GET form without
// JavaScript; with it, selects apply as soon as they change.
export function BuyFilters({
  query,
  categories,
}: {
  query: BuyQuery;
  categories: { product: Category[]; service: Category[] };
}) {
  const t = useTranslations("buying.filters");
  const kinds = useTranslations("buying.kind");
  const locale = useLocale();
  const router = useRouter();
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const categoryList = query.kind ? categories[query.kind] : [];
  const cities: string[] =
    query.city && !CITIES.some((city) => city === query.city)
      ? [...CITIES, query.city]
      : [...CITIES];

  const apply = () => {
    if (!form.current) return;
    const data = new FormData(form.current);
    const next = parseBuyQuery(
      Object.fromEntries(
        [...data.entries()].map(([key, value]) => [key, String(value)]),
      ),
    );
    // A new kind has other categories.
    if (next.kind !== query.kind) next.category = undefined;
    startTransition(() => {
      router.push(buyHref(next, { page: 1 }), { scroll: false });
    });
  };

  return (
    <form
      action={getPathname({ href: "/buy", locale })}
      aria-busy={pending}
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))]"
      key={`${query.q}-${query.kind}-${query.category}-${query.city}-${query.ordering}`}
      onSubmit={(event) => {
        event.preventDefault();
        apply();
      }}
      ref={form}
    >
      <search className="relative sm:col-span-2 lg:col-span-1">
        <label className="sr-only" htmlFor={`${id}-q`}>
          {t("search")}
        </label>
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-subtle"
          size={18}
        />
        <input
          className={`${control} min-h-11 pl-11`}
          defaultValue={query.q}
          enterKeyHint="search"
          id={`${id}-q`}
          maxLength={100}
          name="q"
          placeholder={t("searchPlaceholder")}
          type="search"
        />
      </search>
      <Select id={`${id}-kind`} label={t("kind")}>
        <select
          className={control}
          defaultValue={query.kind ?? ""}
          id={`${id}-kind`}
          name="kind"
          onChange={apply}
        >
          <option value="">{t("anyKind")}</option>
          <option value="product">{kinds("product")}</option>
          <option value="service">{kinds("service")}</option>
        </select>
      </Select>
      <Select id={`${id}-category`} label={t("category")}>
        <select
          className={control}
          defaultValue={query.category ?? ""}
          disabled={!query.kind}
          id={`${id}-category`}
          name="category"
          onChange={apply}
          title={query.kind ? undefined : t("categoryHint")}
        >
          <option value="">
            {query.kind ? t("anyCategory") : t("categoryHint")}
          </option>
          {categoryList.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </Select>
      <Select id={`${id}-city`} label={t("city")}>
        <select
          className={control}
          defaultValue={query.city ?? ""}
          id={`${id}-city`}
          name="city"
          onChange={apply}
        >
          <option value="">{t("anyCity")}</option>
          {cities.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
      </Select>
      <Select id={`${id}-ordering`} label={t("ordering")}>
        <select
          className={control}
          defaultValue={query.ordering}
          id={`${id}-ordering`}
          name="ordering"
          onChange={apply}
        >
          {BUY_ORDERINGS.map((value) => (
            <option key={value} value={value}>
              {t(`orderings.${value}`)}
            </option>
          ))}
        </select>
      </Select>
    </form>
  );
}

function Select({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      {children}
    </div>
  );
}

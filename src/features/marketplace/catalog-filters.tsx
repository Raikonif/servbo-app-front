"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useId, useRef, useTransition } from "react";
import { getPathname, useRouter } from "@/i18n/navigation";
import {
  type CatalogQuery,
  CURRENCIES,
  type Currency,
  catalogBase,
  DEFAULT_CURRENCY,
  MODALITIES,
  parseCatalogQuery,
  refineHref,
  SORTS,
  type Sort,
  sheetFilterCount,
} from "@/lib/catalog-query";
import { CITIES } from "@/lib/contact";

const control =
  "min-h-10 rounded-full border border-line bg-surface px-3.5 text-sm text-fg outline-none transition focus:border-accent focus:ring-4 focus:ring-accent-soft";

// Price range, stock and sort (openspec catalog-search-and-filters D7): an
// inline toolbar from lg up, a bottom sheet below. Both are GET forms, so
// they work without JavaScript; with it the address is built clean (no empty
// fields) and sort/stock apply as soon as they change on the toolbar.
export function CatalogFilters({ query }: { query: CatalogQuery }) {
  const t = useTranslations("catalog.filters");
  const sheet = useRef<HTMLDialogElement>(null);
  const active = sheetFilterCount(query);

  return (
    <>
      <div className="hidden lg:block">
        <FiltersForm query={query} variant="toolbar" />
      </div>

      <button
        className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium text-fg transition hover:border-line-strong lg:hidden"
        onClick={() => sheet.current?.showModal()}
        type="button"
      >
        <SlidersHorizontal size={16} />
        {t("button")}
        {active ? (
          <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-fg px-1.5 text-xs text-bg tabular-nums">
            <span aria-hidden>{active}</span>
            <span className="sr-only">
              , {t("activeCount", { count: active })}
            </span>
          </span>
        ) : null}
      </button>

      {/* biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click is a pointer shortcut; Escape and the close button cover keyboards. */}
      <dialog
        aria-labelledby="filters-sheet-title"
        className="filters-sheet lg:hidden"
        onClick={(event) => {
          // A click on the backdrop (outside the panel) closes the sheet.
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        ref={sheet}
      >
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-2">
          <h2 className="text-base font-semibold" id="filters-sheet-title">
            {t("title")}
          </h2>
          <button
            aria-label={t("close")}
            className="inline-flex size-9 items-center justify-center rounded-full text-muted transition hover:bg-surface-2 hover:text-fg"
            onClick={() => sheet.current?.close()}
            type="button"
          >
            <X size={18} />
          </button>
        </div>
        <FiltersForm
          onApplied={() => sheet.current?.close()}
          query={query}
          variant="sheet"
        />
      </dialog>
    </>
  );
}

function FiltersForm({
  query,
  variant,
  onApplied,
}: {
  query: CatalogQuery;
  variant: "toolbar" | "sheet";
  onApplied?: () => void;
}) {
  const t = useTranslations("catalog");
  const locale = useLocale();
  const id = useId();
  const isService = query.kind === "service";
  // A city from a shared link stays selectable.
  const cities: string[] =
    query.city && !CITIES.some((city) => city === query.city)
      ? [...CITIES, query.city]
      : [...CITIES];
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [, startTransition] = useTransition();
  const toolbar = variant === "toolbar";

  // Read the form back through the address parser: one set of rules for
  // what is valid, and a clean URL.
  const apply = () => {
    if (!form.current) return;
    const data = new FormData(form.current);
    const next = parseCatalogQuery(
      Object.fromEntries(
        [...data.entries()].map(([key, value]) => [key, String(value)]),
      ),
      query.kind,
    );
    startTransition(() => {
      router.push(
        refineHref(query, {
          min: next.min,
          max: next.max,
          currency: next.currency,
          inStock: next.inStock,
          modality: next.modality,
          city: next.city,
          sort: next.sort,
        }),
        { scroll: false },
      );
    });
    onApplied?.();
  };

  const field = (name: string) => `${id}-${name}`;

  return (
    <form
      action={getPathname({ href: catalogBase(query.kind), locale })}
      // Remount on address change so defaults follow Back and removed chips.
      key={`${query.min}-${query.max}-${query.currency}-${query.inStock}-${query.modality}-${query.city}-${query.sort}`}
      className={
        toolbar
          ? "flex flex-wrap items-end gap-3"
          : "flex flex-col gap-5 px-5 pt-2 pb-5"
      }
      onSubmit={(event) => {
        event.preventDefault();
        apply();
      }}
      ref={form}
    >
      {query.q ? <input name="q" type="hidden" value={query.q} /> : null}
      {query.categories.length ? (
        <input
          name="category"
          type="hidden"
          value={query.categories.join(",")}
        />
      ) : null}

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-xs font-medium text-muted">
          {t("filters.price")}
        </legend>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor={field("min")}>
            {t("filters.minPrice")}
          </label>
          <input
            className={`${control} w-24`}
            defaultValue={query.min}
            id={field("min")}
            inputMode="decimal"
            min={0}
            name="min"
            placeholder={t("filters.min")}
            step="0.01"
            type="number"
          />
          <span aria-hidden className="text-subtle">
            –
          </span>
          <label className="sr-only" htmlFor={field("max")}>
            {t("filters.maxPrice")}
          </label>
          <input
            className={`${control} w-24`}
            defaultValue={query.max}
            id={field("max")}
            inputMode="decimal"
            min={0}
            name="max"
            placeholder={t("filters.max")}
            step="0.01"
            type="number"
          />
          <label className="sr-only" htmlFor={field("currency")}>
            {t("filters.currency")}
          </label>
          <select
            className={control}
            defaultValue={query.currency ?? DEFAULT_CURRENCY}
            id={field("currency")}
            name="currency"
          >
            {CURRENCIES.map((currency: Currency) => (
              <option key={currency} value={currency}>
                {currency}
              </option>
            ))}
          </select>
        </div>
      </fieldset>

      {isService ? (
        <>
          <div className="flex flex-col gap-1.5">
            <label
              className="text-xs font-medium text-muted"
              htmlFor={field("modality")}
            >
              {t("filters.modality")}
            </label>
            <select
              className={control}
              defaultValue={query.modality ?? ""}
              id={field("modality")}
              name="modality"
              onChange={toolbar ? apply : undefined}
            >
              <option value="">{t("filters.anyModality")}</option>
              {MODALITIES.map((value) => (
                <option key={value} value={value}>
                  {t(`modality.${value}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label
              className="text-xs font-medium text-muted"
              htmlFor={field("city")}
            >
              {t("filters.city")}
            </label>
            <select
              className={control}
              defaultValue={query.city ?? ""}
              id={field("city")}
              name="city"
              onChange={toolbar ? apply : undefined}
            >
              <option value="">{t("filters.anyCity")}</option>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>
        </>
      ) : (
        <label
          className={`inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm text-fg ${
            toolbar ? "" : "justify-between"
          }`}
          htmlFor={field("stock")}
        >
          <input
            className="size-4 accent-[var(--accent-hover)]"
            defaultChecked={query.inStock}
            id={field("stock")}
            name="in_stock"
            onChange={toolbar ? apply : undefined}
            type="checkbox"
            value="true"
          />
          {t("filters.inStockOnly")}
        </label>
      )}

      <div className="flex flex-col gap-1.5">
        <label
          className="text-xs font-medium text-muted"
          htmlFor={field("sort")}
        >
          {t("filters.sortBy")}
        </label>
        <select
          className={control}
          defaultValue={query.sort}
          id={field("sort")}
          name="sort"
          onChange={toolbar ? apply : undefined}
        >
          {(Object.keys(SORTS) as Sort[]).map((value) => (
            <option key={value} value={value}>
              {t(`sort.${value}`)}
            </option>
          ))}
        </select>
      </div>

      <button
        className={
          toolbar
            ? "min-h-10 rounded-full border border-line px-4 text-sm font-medium text-fg transition hover:border-accent hover:text-accent-text"
            : "min-h-12 rounded-full bg-accent px-4 text-sm font-semibold text-accent-fg transition hover:bg-accent-hover"
        }
        type="submit"
      >
        {toolbar ? t("filters.applyPrice") : t("filters.apply")}
      </button>
    </form>
  );
}

"use client";

import {
  ArrowLeft,
  BadgeCheck,
  LoaderCircle,
  Megaphone,
  Package,
  Wrench,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { type FormEvent, useId, useState } from "react";
import { FormAlert } from "@/features/auth/form-controls";
import {
  CITY_LIST_ID,
  CityList,
  inputStyles,
  WhatsappField,
} from "@/features/contact/whatsapp";
import { useActivateBuyer, useCreateBuyRequest } from "@/hooks/use-buying";
import { useSession } from "@/hooks/use-session";
import { Link, useRouter } from "@/i18n/navigation";
import type { SessionUser } from "@/lib/auth/client";
import { AuthError } from "@/lib/auth/errors";
import {
  buyRequestHref,
  CONDITIONS,
  type Condition,
  MAX_DESCRIPTION,
  MAX_TITLE,
} from "@/lib/buying";
import type { Category, ListingKind } from "@/lib/catalog";
import {
  CURRENCIES,
  type Currency,
  DEFAULT_CURRENCY,
} from "@/lib/catalog-query";
import { isWhatsapp } from "@/lib/contact";

type Categories = { product: Category[]; service: Category[] };

const asAuthError = (error: unknown) =>
  error
    ? error instanceof AuthError
      ? error
      : new AuthError("UNKNOWN")
    : null;

// Rendered inside RequireSession. A non-buyer first turns the buyer
// profile on (free, one click), then sees the form (marketplace-sections D7).
export function NewBuyRequest({ categories }: { categories: Categories }) {
  const t = useTranslations("buying.new");
  const user = useSession().data?.user;
  if (!user) return null;

  return (
    <main className="mx-auto max-w-2xl px-4 pt-8 pb-24 sm:px-6">
      <Link
        className="inline-flex items-center gap-2 text-sm font-medium text-accent-text"
        href="/buy"
      >
        <ArrowLeft size={16} />
        {t("back")}
      </Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">
        {t("title")}
      </h1>
      <p className="mt-2 text-muted">{t("subtitle")}</p>
      <div className="mt-6">
        {user.is_buyer ? (
          <BuyRequestForm categories={categories} user={user} />
        ) : (
          <ActivateBuyer />
        )}
      </div>
    </main>
  );
}

function ActivateBuyer() {
  const t = useTranslations("buying.activate");
  const activate = useActivateBuyer();
  const error = asAuthError(activate.error);
  return (
    <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent-text">
        <BadgeCheck aria-hidden size={24} />
      </span>
      <h2 className="mt-4 text-xl font-semibold">{t("title")}</h2>
      <p className="mt-1 text-sm text-muted">{t("body")}</p>
      <ul className="mt-4 space-y-2 text-sm">
        {(["post", "offers", "whatsapp"] as const).map((key) => (
          <li className="flex gap-2" key={key}>
            <BadgeCheck
              aria-hidden
              className="mt-0.5 shrink-0 text-accent-text"
              size={16}
            />
            {t(`benefits.${key}`)}
          </li>
        ))}
      </ul>
      {error ? (
        <div className="mt-4">
          <FormAlert>{error.message}</FormAlert>
        </div>
      ) : null}
      <button
        className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-accent-fg transition hover:bg-accent-hover disabled:opacity-60 sm:w-auto"
        disabled={activate.isPending}
        onClick={() => activate.mutate()}
        type="button"
      >
        {activate.isPending ? (
          <LoaderCircle aria-hidden className="animate-spin" size={16} />
        ) : null}
        {t("button")}
      </button>
    </section>
  );
}

function BuyRequestForm({
  categories,
  user,
}: {
  categories: Categories;
  user: SessionUser;
}) {
  const t = useTranslations("buying.form");
  const kinds = useTranslations("buying.kind");
  const conditions = useTranslations("buying.condition");
  const c = useTranslations("contact");
  const id = useId();
  const router = useRouter();
  const mutation = useCreateBuyRequest();
  const [kind, setKind] = useState<ListingKind>("product");
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    quantity: "1",
    budget: "",
    currency: DEFAULT_CURRENCY as Currency,
    condition: "any" as Condition,
    city: "",
    whatsapp: "",
  });
  const [invalidWhatsapp, setInvalidWhatsapp] = useState(false);
  const field = (name: string) => `${id}-${name}`;
  const set =
    (name: keyof typeof form) =>
    (
      event: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) =>
      setForm((current) => ({ ...current, [name]: event.target.value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const whatsapp = form.whatsapp.trim();
    if (whatsapp && !isWhatsapp(whatsapp)) {
      setInvalidWhatsapp(true);
      return;
    }
    setInvalidWhatsapp(false);
    mutation.mutate(
      {
        title: form.title.trim(),
        description: form.description.trim(),
        kind,
        category: form.category ? Number(form.category) : null,
        quantity: Math.max(1, Number(form.quantity) || 1),
        budget_max: form.budget ? form.budget : null,
        currency: form.currency,
        condition: kind === "product" ? form.condition : "any",
        city: form.city.trim(),
        ...(whatsapp ? { whatsapp } : {}),
      },
      {
        onSuccess: (created) => {
          router.push(created ? buyRequestHref(created.id) : "/activity");
        },
      },
    );
  };

  const error = asAuthError(mutation.error);
  const kindButton = (value: ListingKind) =>
    `inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition ${
      kind === value ? "bg-fg text-bg" : "text-muted hover:text-fg"
    }`;

  return (
    <form
      className="space-y-5 rounded-3xl border border-line bg-surface p-5 sm:p-8"
      onSubmit={submit}
    >
      <CityList />
      {error ? (
        <FormAlert
          action={
            error.code === "TOO_MANY_OPEN" ? (
              <Link
                className="font-medium underline"
                href="/activity?tab=requests"
              >
                {t("seeMine")}
              </Link>
            ) : undefined
          }
        >
          {error.message}
        </FormAlert>
      ) : null}

      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t("kind")}</legend>
        <div className="flex gap-1 rounded-full border border-line p-1">
          <button
            aria-pressed={kind === "product"}
            className={kindButton("product")}
            onClick={() => {
              setKind("product");
              setForm((current) => ({ ...current, category: "" }));
            }}
            type="button"
          >
            <Package aria-hidden size={16} />
            {kinds("product")}
          </button>
          <button
            aria-pressed={kind === "service"}
            className={kindButton("service")}
            onClick={() => {
              setKind("service");
              setForm((current) => ({ ...current, category: "" }));
            }}
            type="button"
          >
            <Wrench aria-hidden size={16} />
            {kinds("service")}
          </button>
        </div>
      </fieldset>

      <label className="block space-y-1.5" htmlFor={field("title")}>
        <span className="text-sm font-medium">{t("titleLabel")}</span>
        <input
          className={inputStyles}
          id={field("title")}
          maxLength={MAX_TITLE}
          onChange={set("title")}
          placeholder={
            kind === "service"
              ? t("titlePlaceholderService")
              : t("titlePlaceholder")
          }
          required
          value={form.title}
        />
      </label>

      <label className="block space-y-1.5" htmlFor={field("description")}>
        <span className="text-sm font-medium">{t("description")}</span>
        <textarea
          className={`${inputStyles} min-h-28 py-2.5`}
          id={field("description")}
          maxLength={MAX_DESCRIPTION}
          onChange={set("description")}
          placeholder={t("descriptionPlaceholder")}
          value={form.description}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5" htmlFor={field("category")}>
          <span className="text-sm font-medium">
            {t("category")}{" "}
            <span className="font-normal text-muted">{t("optional")}</span>
          </span>
          <select
            className={inputStyles}
            id={field("category")}
            onChange={set("category")}
            value={form.category}
          >
            <option value="">{t("noCategory")}</option>
            {categories[kind].map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1.5" htmlFor={field("quantity")}>
          <span className="text-sm font-medium">{t("quantity")}</span>
          <input
            className={inputStyles}
            id={field("quantity")}
            inputMode="numeric"
            max={9999}
            min={1}
            onChange={set("quantity")}
            required
            type="number"
            value={form.quantity}
          />
        </label>
      </div>

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">
          {t("budget")}{" "}
          <span className="font-normal text-muted">{t("optional")}</span>
        </legend>
        <div className="flex gap-2">
          <label className="sr-only" htmlFor={field("budget")}>
            {t("budget")}
          </label>
          <input
            className={inputStyles}
            id={field("budget")}
            inputMode="decimal"
            min={0}
            onChange={set("budget")}
            placeholder={t("budgetPlaceholder")}
            step="0.01"
            type="number"
            value={form.budget}
          />
          <label className="sr-only" htmlFor={field("currency")}>
            {t("currency")}
          </label>
          <select
            className={`${inputStyles} w-28 shrink-0`}
            id={field("currency")}
            onChange={set("currency")}
            value={form.currency}
          >
            {CURRENCIES.map((currency) => (
              <option key={currency} value={currency}>
                {currency}
              </option>
            ))}
          </select>
        </div>
        <p className="text-xs text-muted">{t("budgetHint")}</p>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        {kind === "product" ? (
          <label className="block space-y-1.5" htmlFor={field("condition")}>
            <span className="text-sm font-medium">{t("condition")}</span>
            <select
              className={inputStyles}
              id={field("condition")}
              onChange={set("condition")}
              value={form.condition}
            >
              {CONDITIONS.map((value) => (
                <option key={value} value={value}>
                  {conditions(value)}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className="block space-y-1.5" htmlFor={field("city")}>
          <span className="text-sm font-medium">{t("city")}</span>
          <input
            autoComplete="address-level2"
            className={inputStyles}
            id={field("city")}
            list={CITY_LIST_ID}
            maxLength={60}
            onChange={set("city")}
            placeholder={t("cityPlaceholder")}
            required
            value={form.city}
          />
        </label>
      </div>

      {user.whatsapp ? null : (
        <>
          <WhatsappField
            aria-invalid={invalidWhatsapp || undefined}
            hint={t("whatsappHint")}
            id={field("whatsapp")}
            onChange={(event) => {
              setInvalidWhatsapp(false);
              set("whatsapp")(event);
            }}
            value={form.whatsapp}
          />
          {invalidWhatsapp ? (
            <p className="text-sm text-danger" role="alert">
              {c("whatsappInvalid")}
            </p>
          ) : null}
        </>
      )}

      <button
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-accent-fg transition hover:bg-accent-hover disabled:opacity-60"
        disabled={mutation.isPending || !form.title.trim()}
        type="submit"
      >
        {mutation.isPending ? (
          <LoaderCircle aria-hidden className="animate-spin" size={16} />
        ) : (
          <Megaphone aria-hidden size={16} />
        )}
        {t("submit")}
      </button>
      <p className="text-center text-xs text-muted">{t("footnote")}</p>
    </form>
  );
}

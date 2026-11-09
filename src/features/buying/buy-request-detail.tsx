"use client";

import {
  ArrowLeft,
  Check,
  ImageIcon,
  LoaderCircle,
  LogIn,
  MapPin,
  MessagesSquare,
  RefreshCw,
  SearchX,
  X,
} from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { type FormEvent, useId, useState } from "react";
import { FormAlert } from "@/features/auth/form-controls";
import { ServiceUnavailable } from "@/features/auth/service-unavailable";
import {
  inputStyles,
  WhatsappButton,
  WhatsappField,
} from "@/features/contact/whatsapp";
import { StatusPage, statusLinkStyles } from "@/features/errors/status-page";
import {
  useBuyRequest,
  useCreateOffer,
  useMyListings,
  useOfferAction,
  useRequestAction,
} from "@/hooks/use-buying";
import { useSession } from "@/hooks/use-session";
import { useFormat } from "@/i18n/format";
import { Link, usePathname } from "@/i18n/navigation";
import type { SessionUser } from "@/lib/auth/client";
import { AuthError } from "@/lib/auth/errors";
import { loginHref } from "@/lib/auth/redirect";
import {
  type BuyRequest,
  isLiveOffer,
  MAX_OFFER_MESSAGE,
  type Offer,
} from "@/lib/buying";
import { listingHref } from "@/lib/catalog";
import { isWhatsapp } from "@/lib/contact";
import { OfferStatusBadge, RequestStatusBadge } from "./badges";
import { useBudgetLabel } from "./buy-request-card";
import { TimeLeft } from "./time-left";

const asAuthError = (error: unknown) =>
  error
    ? error instanceof AuthError
      ? error
      : new AuthError("UNKNOWN")
    : null;

const primary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-accent-fg transition hover:bg-accent-hover disabled:opacity-60";
const secondary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line px-5 text-sm font-semibold text-fg transition hover:border-line-strong hover:bg-surface-2 disabled:opacity-60";

// Accepting needs the request open and unexpired (marketplace-sections D3).
const takesOffers = (request: BuyRequest) => request.status === "open";

// The detail as this visitor sees it (D7): others get the offer form or
// their own offer; the owner gets the offers with Accept / Decline.
export function BuyRequestDetail({
  id,
  initial,
}: {
  id: string;
  initial: BuyRequest | null;
}) {
  const t = useTranslations("buying.detail");
  const query = useBuyRequest(id, initial);
  const user = useSession().data?.user ?? null;

  if (!query.data) {
    if (query.isError) {
      if ((query.error as { status?: number }).status === 404) {
        return (
          <StatusPage
            description={t("notFoundBody")}
            icon={<SearchX size={22} />}
            title={t("notFoundTitle")}
          >
            <Link className={statusLinkStyles.primary} href="/buy">
              {t("seeAll")}
            </Link>
          </StatusPage>
        );
      }
      return <ServiceUnavailable onRetry={() => void query.refetch()} />;
    }
    return (
      <main
        aria-busy="true"
        className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6 lg:px-8"
      >
        <div className="h-48 animate-pulse rounded-3xl bg-surface-2" />
        <div className="h-64 animate-pulse rounded-3xl bg-surface-2" />
      </main>
    );
  }

  const request = query.data;
  return (
    <main className="mx-auto max-w-6xl px-4 pt-8 pb-24 sm:px-6 lg:px-8">
      <Link
        className="inline-flex items-center gap-2 text-sm font-medium text-accent-text"
        href="/buy"
      >
        <ArrowLeft size={16} />
        {t("back")}
      </Link>
      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="min-w-0 space-y-6">
          <RequestSummary request={request} />
          {request.is_mine ? (
            <OwnerOffers request={request} user={user} />
          ) : null}
        </div>
        <aside className="lg:sticky lg:top-24">
          {/* The public copy can't tell owner from visitor yet. */}
          {query.isPlaceholderData ? (
            <div className="h-56 animate-pulse rounded-3xl bg-surface-2" />
          ) : request.is_mine ? (
            <OwnerTools request={request} />
          ) : (
            <OfferPanel request={request} user={user} />
          )}
        </aside>
      </div>
    </main>
  );
}

function RequestSummary({ request }: { request: BuyRequest }) {
  const t = useTranslations("buying");
  const format = useFormat();
  const budget = useBudgetLabel();
  const facts = [
    {
      label: t("detail.quantity"),
      value: t("quantity", { count: request.quantity }),
    },
    ...(request.kind === "product"
      ? [
          {
            label: t("detail.condition"),
            value: t(`condition.${request.condition}`),
          },
        ]
      : []),
    { label: t("detail.city"), value: request.city || "—" },
    {
      label: t("detail.category"),
      value: request.category?.name ?? t(`kind.${request.kind}`),
    },
  ];

  return (
    <section className="rounded-3xl border border-line bg-surface p-5 sm:p-8">
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted">
        <RequestStatusBadge status={request.status} />
        <span>{t(`kind.${request.kind}`)}</span>
        {request.status === "open" ? (
          <>
            <span aria-hidden>·</span>
            <TimeLeft expiresAt={request.expires_at} />
          </>
        ) : null}
      </div>
      <h1 className="mt-3 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
        {request.title}
      </h1>
      <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">
        {budget(request)}
      </p>
      <p className="mt-2 text-sm text-muted">
        {t("detail.postedBy", {
          name: request.buyer_name,
          date: format.date(request.created_at),
        })}
      </p>
      {request.description ? (
        <p className="mt-5 whitespace-pre-line leading-7 text-muted">
          {request.description}
        </p>
      ) : null}
      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line text-sm">
        {facts.map((fact) => (
          <div className="bg-surface p-4" key={fact.label}>
            <dt className="text-xs text-muted">{fact.label}</dt>
            <dd className="mt-1 inline-flex items-center gap-1 font-medium">
              {fact.label === t("detail.city") && request.city ? (
                <MapPin aria-hidden size={14} />
              ) : null}
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent-text">
        <MessagesSquare aria-hidden size={16} />
        {t("offerCount", { count: request.offer_count })}
      </p>
    </section>
  );
}

// ---------- Owner ----------

function OwnerTools({ request }: { request: BuyRequest }) {
  const t = useTranslations("buying.owner");
  const action = useRequestAction(request.id);
  const [confirmClose, setConfirmClose] = useState(false);
  const error = asAuthError(action.error);
  const canManage = request.status === "open" || request.status === "expired";

  return (
    <section className="space-y-4 rounded-3xl border border-line bg-surface p-5">
      <div>
        <h2 className="font-semibold">{t("title")}</h2>
        <p className="mt-1 text-sm text-muted">
          {request.status === "fulfilled"
            ? t("fulfilledHint")
            : request.status === "closed"
              ? t("closedHint")
              : request.status === "expired"
                ? t("expiredHint")
                : t("openHint")}
        </p>
      </div>
      {error ? <FormAlert>{error.message}</FormAlert> : null}
      {canManage ? (
        <div className="flex flex-col gap-2">
          <button
            className={request.status === "expired" ? primary : secondary}
            disabled={action.isPending}
            onClick={() => action.mutate("renew")}
            type="button"
          >
            <RefreshCw aria-hidden size={16} />
            {t("renew")}
          </button>
          {confirmClose ? (
            <div className="rounded-2xl border border-line p-3">
              <p className="text-sm">{t("closeConfirm")}</p>
              <div className="mt-3 flex gap-2">
                <button
                  className={`${secondary} flex-1 border-danger/40 text-danger`}
                  disabled={action.isPending}
                  onClick={() =>
                    action.mutate("close", {
                      onSuccess: () => setConfirmClose(false),
                    })
                  }
                  type="button"
                >
                  {t("closeYes")}
                </button>
                <button
                  className={`${secondary} flex-1`}
                  onClick={() => setConfirmClose(false)}
                  type="button"
                >
                  {t("cancel")}
                </button>
              </div>
            </div>
          ) : (
            <button
              className={secondary}
              onClick={() => setConfirmClose(true)}
              type="button"
            >
              <X aria-hidden size={16} />
              {t("close")}
            </button>
          )}
        </div>
      ) : null}
      {action.isSuccess ? (
        <p className="text-sm text-accent-text" role="status">
          {t("saved")}
        </p>
      ) : null}
    </section>
  );
}

function OwnerOffers({
  request,
  user,
}: {
  request: BuyRequest;
  user: SessionUser | null;
}) {
  const t = useTranslations("buying.owner");
  const offers = request.offers ?? [];
  // The accepted one first, then pending, then the rest.
  const rank = { accepted: 0, pending: 1, declined: 2, withdrawn: 3 };
  const sorted = [...offers].sort((a, b) => rank[a.status] - rank[b.status]);

  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">
        {t("offers", { count: offers.length })}
      </h2>
      {sorted.length ? (
        <ul className="space-y-3">
          {sorted.map((offer) => (
            <li key={offer.id}>
              <OfferCard
                offer={offer}
                request={request}
                showActions
                user={user}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-3xl border border-dashed border-line-strong p-8 text-center">
          <MessagesSquare className="mx-auto mb-2 text-subtle" size={22} />
          <p className="font-medium">{t("noOffers")}</p>
          <p className="mt-1 text-sm text-muted">{t("noOffersHint")}</p>
        </div>
      )}
    </section>
  );
}

function OfferCard({
  offer,
  request,
  user,
  showActions = false,
}: {
  offer: Offer;
  request: BuyRequest;
  user: SessionUser | null;
  showActions?: boolean;
}) {
  const t = useTranslations("buying.offer");
  const c = useTranslations("contact");
  const format = useFormat();
  const action = useOfferAction();
  const id = useId();
  const [askWhatsapp, setAskWhatsapp] = useState(false);
  const [whatsapp, setWhatsapp] = useState("");
  const [invalid, setInvalid] = useState(false);
  const error = asAuthError(action.error);
  const actionable =
    showActions && offer.status === "pending" && takesOffers(request);

  const accept = () => {
    if (!user?.whatsapp && !askWhatsapp) {
      setAskWhatsapp(true);
      return;
    }
    if (!user?.whatsapp && !isWhatsapp(whatsapp)) {
      setInvalid(true);
      return;
    }
    action.mutate({
      action: "accept",
      id: offer.id,
      ...(user?.whatsapp ? {} : { whatsapp: whatsapp.trim() }),
    });
  };

  return (
    <article
      className={`rounded-3xl border bg-surface p-5 ${
        offer.status === "accepted" ? "border-accent" : "border-line"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xl font-semibold tracking-tight tabular-nums">
            {format.price(offer.price, offer.currency)}
          </p>
          <p className="text-sm text-muted">
            {t("by", {
              name: offer.offerer_name,
              date: format.date(offer.created_at),
            })}
          </p>
        </div>
        <OfferStatusBadge status={offer.status} />
      </div>
      {offer.message ? (
        <p className="mt-3 whitespace-pre-line text-sm leading-6">
          {offer.message}
        </p>
      ) : null}
      {offer.listing ? (
        <Link
          className="mt-3 flex items-center gap-3 rounded-2xl border border-line p-2 transition hover:border-line-strong hover:bg-surface-2"
          href={listingHref(offer.listing)}
        >
          <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-2 text-subtle">
            {offer.listing.main_thumbnail ? (
              <Image
                alt=""
                className="object-cover"
                fill
                sizes="56px"
                src={offer.listing.main_thumbnail}
                unoptimized
              />
            ) : (
              <ImageIcon aria-hidden size={18} />
            )}
          </span>
          <span className="min-w-0">
            <span className="block text-xs text-muted">{t("listing")}</span>
            <span className="block truncate text-sm font-medium">
              {offer.listing.name}
            </span>
          </span>
        </Link>
      ) : null}

      {offer.status === "accepted" && offer.contact ? (
        <ContactBox contact={offer.contact} />
      ) : null}

      {error ? (
        <div className="mt-3">
          <FormAlert>{error.message}</FormAlert>
        </div>
      ) : null}

      {actionable ? (
        <div className="mt-4 space-y-3">
          {askWhatsapp && !user?.whatsapp ? (
            <>
              <WhatsappField
                aria-invalid={invalid || undefined}
                hint={t("acceptWhatsappHint")}
                id={`${id}-whatsapp`}
                onChange={(event) => {
                  setInvalid(false);
                  setWhatsapp(event.target.value);
                }}
                required
                value={whatsapp}
              />
              {invalid ? (
                <p className="text-sm text-danger" role="alert">
                  {c("whatsappInvalid")}
                </p>
              ) : null}
            </>
          ) : null}
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              className={`${primary} sm:flex-1`}
              disabled={action.isPending}
              onClick={accept}
              type="button"
            >
              {action.isPending && action.variables?.action === "accept" ? (
                <LoaderCircle aria-hidden className="animate-spin" size={16} />
              ) : (
                <Check aria-hidden size={16} />
              )}
              {askWhatsapp && !user?.whatsapp
                ? t("confirmAccept")
                : t("accept")}
            </button>
            <button
              className={`${secondary} sm:flex-1`}
              disabled={action.isPending}
              onClick={() => action.mutate({ action: "decline", id: offer.id })}
              type="button"
            >
              <X aria-hidden size={16} />
              {t("decline")}
            </button>
          </div>
          <p className="text-xs text-muted">{t("acceptHint")}</p>
        </div>
      ) : null}
    </article>
  );
}

function ContactBox({ contact }: { contact: NonNullable<Offer["contact"]> }) {
  const t = useTranslations("contact");
  return (
    <div className="mt-4 rounded-2xl border border-accent/40 bg-accent-soft p-4">
      <p className="text-sm font-semibold text-accent-text">
        {t("revealed", { name: contact.name })}
      </p>
      <p className="mt-0.5 text-sm text-muted tabular-nums">
        {contact.whatsapp}
      </p>
      {contact.wa_link ? (
        <WhatsappButton
          className="mt-3 w-full sm:w-auto"
          href={contact.wa_link}
        />
      ) : null}
    </div>
  );
}

// ---------- Everyone else ----------

function OfferPanel({
  request,
  user,
}: {
  request: BuyRequest;
  user: SessionUser | null;
}) {
  const t = useTranslations("buying.offerForm");
  const pathname = usePathname();
  const { isPending: sessionPending } = useSession();
  const box = "rounded-3xl border border-line bg-surface p-5";

  if (sessionPending) {
    return <div className="h-56 animate-pulse rounded-3xl bg-surface-2" />;
  }

  if (!user) {
    return (
      <section className={box}>
        <h2 className="font-semibold">{t("title")}</h2>
        <p className="mt-1 text-sm text-muted">{t("signInHint")}</p>
        <Link className={`${primary} mt-4 w-full`} href={loginHref(pathname)}>
          <LogIn aria-hidden size={16} />
          {t("signIn")}
        </Link>
      </section>
    );
  }

  const mine = request.my_offer ?? null;
  if (mine && isLiveOffer(mine)) {
    return <MyOffer offer={mine} request={request} user={user} />;
  }

  if (!takesOffers(request)) {
    return (
      <section className={box}>
        {mine ? (
          <div className="mb-4">
            <OfferCard offer={mine} request={request} user={user} />
          </div>
        ) : null}
        <p className="text-sm text-muted">{t("closed")}</p>
        <Link className={`${secondary} mt-4 w-full`} href="/buy">
          {t("seeOthers")}
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      {mine ? <OfferCard offer={mine} request={request} user={user} /> : null}
      <OfferForm request={request} user={user} />
    </div>
  );
}

function MyOffer({
  offer,
  request,
  user,
}: {
  offer: Offer;
  request: BuyRequest;
  user: SessionUser;
}) {
  const t = useTranslations("buying.offerForm");
  const action = useOfferAction();
  const error = asAuthError(action.error);
  return (
    <section className="space-y-3">
      <h2 className="font-semibold">{t("yourOffer")}</h2>
      <OfferCard offer={offer} request={request} user={user} />
      {offer.status === "pending" ? (
        <>
          <p className="text-sm text-muted">{t("pendingHint")}</p>
          {error ? <FormAlert>{error.message}</FormAlert> : null}
          <button
            className={`${secondary} w-full`}
            disabled={action.isPending}
            onClick={() => action.mutate({ action: "withdraw", id: offer.id })}
            type="button"
          >
            {t("withdraw")}
          </button>
        </>
      ) : null}
    </section>
  );
}

function OfferForm({
  request,
  user,
}: {
  request: BuyRequest;
  user: SessionUser;
}) {
  const t = useTranslations("buying.offerForm");
  const c = useTranslations("contact");
  const id = useId();
  const mutation = useCreateOffer(request.id);
  const listings = useMyListings(user.is_seller);
  const [price, setPrice] = useState("");
  const [message, setMessage] = useState("");
  const [listing, setListing] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [invalid, setInvalid] = useState(false);
  const needsWhatsapp = !user.whatsapp;
  const error = asAuthError(mutation.error);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (needsWhatsapp && !isWhatsapp(whatsapp)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    mutation.mutate({
      price,
      message: message.trim(),
      listing: listing || null,
      ...(needsWhatsapp ? { whatsapp: whatsapp.trim() } : {}),
    });
  };

  const options = (listings.data ?? []).filter(
    (item) => item.kind === request.kind || !item.kind,
  );

  return (
    <form
      className="space-y-4 rounded-3xl border border-line bg-surface p-5"
      onSubmit={submit}
    >
      <div>
        <h2 className="font-semibold">{t("title")}</h2>
        <p className="mt-1 text-sm text-muted">{t("hint")}</p>
      </div>
      {error ? <FormAlert>{error.message}</FormAlert> : null}
      <label className="block space-y-1.5" htmlFor={`${id}-price`}>
        <span className="text-sm font-medium">
          {t("price", { currency: request.currency })}
        </span>
        <input
          className={inputStyles}
          id={`${id}-price`}
          inputMode="decimal"
          min={0.01}
          onChange={(event) => setPrice(event.target.value)}
          required
          step="0.01"
          type="number"
          value={price}
        />
      </label>
      <label className="block space-y-1.5" htmlFor={`${id}-message`}>
        <span className="text-sm font-medium">{t("message")}</span>
        <textarea
          className={`${inputStyles} min-h-28 py-2.5`}
          id={`${id}-message`}
          maxLength={MAX_OFFER_MESSAGE}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={t("messagePlaceholder")}
          required
          value={message}
        />
      </label>
      {user.is_seller ? (
        <label className="block space-y-1.5" htmlFor={`${id}-listing`}>
          <span className="text-sm font-medium">
            {t("listing")}{" "}
            <span className="font-normal text-muted">{t("optional")}</span>
          </span>
          <select
            className={inputStyles}
            disabled={listings.isPending}
            id={`${id}-listing`}
            onChange={(event) => setListing(event.target.value)}
            value={listing}
          >
            <option value="">
              {listings.isPending ? t("loadingListings") : t("noListing")}
            </option>
            {options.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {needsWhatsapp ? (
        <>
          <WhatsappField
            aria-invalid={invalid || undefined}
            id={`${id}-whatsapp`}
            onChange={(event) => {
              setInvalid(false);
              setWhatsapp(event.target.value);
            }}
            required
            value={whatsapp}
          />
          {invalid ? (
            <p className="text-sm text-danger" role="alert">
              {c("whatsappInvalid")}
            </p>
          ) : null}
        </>
      ) : null}
      <button
        className={`${primary} w-full`}
        disabled={mutation.isPending || !price || !message.trim()}
        type="submit"
      >
        {mutation.isPending ? (
          <LoaderCircle aria-hidden className="animate-spin" size={16} />
        ) : null}
        {t("submit")}
      </button>
    </form>
  );
}

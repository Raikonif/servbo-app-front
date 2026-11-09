"use client";

import {
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  Megaphone,
  MessageSquareQuote,
  MessagesSquare,
} from "lucide-react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import { FormAlert } from "@/features/auth/form-controls";
import {
  InquiryStatusBadge,
  OfferStatusBadge,
  RequestStatusBadge,
} from "@/features/buying/badges";
import { useBudgetLabel } from "@/features/buying/buy-request-card";
import { TimeLeft } from "@/features/buying/time-left";
import { WhatsappButton } from "@/features/contact/whatsapp";
import { useListingPrice } from "@/features/marketplace/listing-price";
import {
  useMyBuyRequests,
  useOfferAction,
  useSentOffers,
} from "@/hooks/use-buying";
import { useCancelInquiry, useSentInquiries } from "@/hooks/use-inquiries";
import { useFormat } from "@/i18n/format";
import { Link } from "@/i18n/navigation";
import { AuthError } from "@/lib/auth/errors";
import { buyRequestHref } from "@/lib/buying";
import { type Page, serviceHref } from "@/lib/catalog";
import type { Contact } from "@/lib/contact";

const TABS = ["requests", "offers", "inquiries"] as const;
type Tab = (typeof TABS)[number];

// "Mi actividad" (openspec marketplace-sections D7): what the user asked
// for and what they sent. Notifications link to ?tab=offers / inquiries.
export function ActivityView() {
  const t = useTranslations("activity");
  const params = useSearchParams();
  const raw = params.get("tab");
  const tab: Tab = TABS.find((value) => value === raw) ?? "requests";

  return (
    <main className="mx-auto max-w-4xl px-4 pt-10 pb-24 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-1 text-muted">{t("subtitle")}</p>
        </div>
        <Link
          className="inline-flex min-h-10 items-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-accent-fg transition hover:bg-accent-hover"
          href="/buy/new"
        >
          <Megaphone aria-hidden size={16} />
          {t("newRequest")}
        </Link>
      </div>

      <nav
        aria-label={t("tabs")}
        className="mt-6 flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none]"
      >
        {TABS.map((value) => (
          <Link
            aria-current={value === tab ? "page" : undefined}
            className={`-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-semibold transition sm:px-4 ${
              value === tab
                ? "border-accent text-fg"
                : "border-transparent text-muted hover:text-fg"
            }`}
            href={`/activity?tab=${value}`}
            key={value}
            scroll={false}
          >
            {t(`tab.${value}`)}
          </Link>
        ))}
      </nav>

      <div className="mt-6">
        {tab === "requests" ? (
          <MyRequests key="requests" />
        ) : tab === "offers" ? (
          <SentOffers key="offers" />
        ) : (
          <SentInquiries key="inquiries" />
        )}
      </div>
    </main>
  );
}

type ListQuery<T> = {
  data?: Page<T>;
  isPending: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => unknown;
};

// Loading, error, empty and pagination around one list.
function PagedList<T extends { id: string }>({
  query,
  page,
  setPage,
  empty,
  render,
}: {
  query: ListQuery<T>;
  page: number;
  setPage: (page: number) => void;
  empty: ReactNode;
  render: (item: T) => ReactNode;
}) {
  const t = useTranslations("activity");
  if (query.isPending) {
    return <div className="h-48 animate-pulse rounded-3xl bg-surface-2" />;
  }
  if (query.isError || !query.data) {
    return (
      <p className="text-sm text-danger">
        {query.error?.message ?? t("loadError")}{" "}
        <button
          className="underline"
          onClick={() => void query.refetch()}
          type="button"
        >
          {t("tryAgain")}
        </button>
      </p>
    );
  }
  const data = query.data;
  if (!data.results.length) return empty;
  return (
    <>
      <ul className="space-y-3">
        {data.results.map((item) => (
          <li key={item.id}>{render(item)}</li>
        ))}
      </ul>
      {data.next || data.previous ? (
        <nav
          aria-label={t("pagination")}
          className="mt-6 flex items-center justify-between text-sm"
        >
          <button
            className="inline-flex items-center gap-1 disabled:opacity-40"
            disabled={!data.previous}
            onClick={() => setPage(page - 1)}
            type="button"
          >
            <ChevronLeft size={16} /> {t("previous")}
          </button>
          <span className="text-muted tabular-nums">{t("page", { page })}</span>
          <button
            className="inline-flex items-center gap-1 disabled:opacity-40"
            disabled={!data.next}
            onClick={() => setPage(page + 1)}
            type="button"
          >
            {t("next")} <ChevronRight size={16} />
          </button>
        </nav>
      ) : null}
    </>
  );
}

function Empty({
  icon,
  title,
  hint,
  href,
  cta,
}: {
  icon: ReactNode;
  title: string;
  hint: string;
  href: string;
  cta: string;
}) {
  return (
    <div className="rounded-3xl border border-dashed border-line-strong p-10 text-center">
      <span className="mx-auto mb-3 flex justify-center text-subtle">
        {icon}
      </span>
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted">{hint}</p>
      <Link
        className="mt-4 inline-flex min-h-10 items-center rounded-full border border-line px-4 text-sm font-semibold transition hover:border-accent hover:text-accent-text"
        href={href}
      >
        {cta}
      </Link>
    </div>
  );
}

const card = "rounded-3xl border border-line bg-surface p-5";

function MyRequests() {
  const t = useTranslations("activity.requests");
  const buying = useTranslations("buying");
  const budget = useBudgetLabel();
  const [page, setPage] = useState(1);
  const query = useMyBuyRequests(page);
  return (
    <PagedList
      empty={
        <Empty
          cta={t("emptyCta")}
          hint={t("emptyHint")}
          href="/buy/new"
          icon={<Megaphone size={24} />}
          title={t("empty")}
        />
      }
      page={page}
      query={query}
      render={(request) => (
        <Link
          className={`${card} flex flex-col gap-2 transition hover:border-line-strong`}
          href={buyRequestHref(request.id)}
        >
          <span className="flex flex-wrap items-center gap-2">
            <RequestStatusBadge status={request.status} />
            {request.status === "open" ? (
              <TimeLeft
                className="text-xs text-muted"
                expiresAt={request.expires_at}
              />
            ) : null}
          </span>
          <span className="font-semibold">{request.title}</span>
          <span className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <span>{budget(request)}</span>
            <span className="inline-flex items-center gap-1 font-semibold text-accent-text">
              <MessagesSquare aria-hidden size={15} />
              {buying("offerCount", { count: request.offer_count })}
            </span>
          </span>
        </Link>
      )}
      setPage={setPage}
    />
  );
}

function SentOffers() {
  const t = useTranslations("activity.offers");
  const format = useFormat();
  const [page, setPage] = useState(1);
  const query = useSentOffers(page);
  const action = useOfferAction();
  return (
    <>
      {action.error ? (
        <div className="mb-3">
          <FormAlert>
            {
              (action.error instanceof AuthError
                ? action.error
                : new AuthError("UNKNOWN")
              ).message
            }
          </FormAlert>
        </div>
      ) : null}
      <PagedList
        empty={
          <Empty
            cta={t("emptyCta")}
            hint={t("emptyHint")}
            href="/buy"
            icon={<MessagesSquare size={24} />}
            title={t("empty")}
          />
        }
        page={page}
        query={query}
        render={(offer) => (
          <article className={card}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <Link
                  className="font-semibold hover:text-accent-text"
                  href={buyRequestHref(offer.request.id)}
                >
                  {offer.request.title}
                </Link>
                <p className="text-sm text-muted">
                  {t("summary", {
                    price: format.price(offer.price, offer.currency),
                    date: format.date(offer.created_at),
                  })}
                </p>
              </div>
              <OfferStatusBadge status={offer.status} />
            </div>
            {offer.message ? (
              <p className="mt-2 line-clamp-2 text-sm text-muted">
                {offer.message}
              </p>
            ) : null}
            {offer.status === "accepted" && offer.contact ? (
              <AcceptedContact contact={offer.contact} />
            ) : null}
            {offer.status === "pending" ? (
              <button
                className="mt-3 inline-flex min-h-9 items-center rounded-full border border-line px-3.5 text-sm font-medium text-muted transition hover:border-line-strong hover:text-fg disabled:opacity-60"
                disabled={action.isPending}
                onClick={() =>
                  action.mutate({ action: "withdraw", id: offer.id })
                }
                type="button"
              >
                {t("withdraw")}
              </button>
            ) : null}
          </article>
        )}
        setPage={setPage}
      />
    </>
  );
}

function SentInquiries() {
  const t = useTranslations("activity.inquiries");
  const format = useFormat();
  const priceLabel = useListingPrice();
  const [page, setPage] = useState(1);
  const query = useSentInquiries(page);
  const cancel = useCancelInquiry();
  return (
    <>
      {cancel.error ? (
        <div className="mb-3">
          <FormAlert>
            {
              (cancel.error instanceof AuthError
                ? cancel.error
                : new AuthError("UNKNOWN")
              ).message
            }
          </FormAlert>
        </div>
      ) : null}
      <PagedList
        empty={
          <Empty
            cta={t("emptyCta")}
            hint={t("emptyHint")}
            href="/services"
            icon={<MessageSquareQuote size={24} />}
            title={t("empty")}
          />
        }
        page={page}
        query={query}
        render={(inquiry) => (
          <article className={card}>
            <div className="flex items-start gap-3">
              <Link
                className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-2 text-subtle"
                href={serviceHref(inquiry.service.id)}
              >
                {inquiry.service.main_thumbnail ? (
                  <Image
                    alt=""
                    className="object-cover"
                    fill
                    sizes="56px"
                    src={inquiry.service.main_thumbnail}
                    unoptimized
                  />
                ) : (
                  <ImageIcon aria-hidden size={18} />
                )}
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <Link
                    className="font-semibold hover:text-accent-text"
                    href={serviceHref(inquiry.service.id)}
                  >
                    {inquiry.service.name}
                  </Link>
                  <InquiryStatusBadge status={inquiry.status} />
                </div>
                <p className="text-sm text-muted">
                  {t("summary", {
                    provider: inquiry.provider_name,
                    price: priceLabel(inquiry.service),
                    date: format.date(inquiry.created_at),
                  })}
                </p>
                {inquiry.preferred_date ? (
                  <p className="text-sm text-muted">
                    {t("preferredDate", {
                      date: format.date(`${inquiry.preferred_date}T12:00:00`),
                    })}
                  </p>
                ) : null}
              </div>
            </div>
            <p className="mt-2 line-clamp-2 text-sm text-muted">
              {inquiry.message}
            </p>
            {inquiry.status === "accepted" && inquiry.contact ? (
              <AcceptedContact contact={inquiry.contact} />
            ) : null}
            {inquiry.status === "pending" ? (
              <button
                className="mt-3 inline-flex min-h-9 items-center rounded-full border border-line px-3.5 text-sm font-medium text-muted transition hover:border-line-strong hover:text-fg disabled:opacity-60"
                disabled={cancel.isPending}
                onClick={() => cancel.mutate(inquiry.id)}
                type="button"
              >
                {t("cancel")}
              </button>
            ) : null}
          </article>
        )}
        setPage={setPage}
      />
    </>
  );
}

function AcceptedContact({ contact }: { contact: Contact }) {
  const t = useTranslations("contact");
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/40 bg-accent-soft p-3">
      <p className="min-w-0 text-sm">
        <span className="block font-semibold text-accent-text">
          {t("revealed", { name: contact.name })}
        </span>
        <span className="text-muted tabular-nums">{contact.whatsapp}</span>
      </p>
      {contact.wa_link ? <WhatsappButton href={contact.wa_link} /> : null}
    </div>
  );
}

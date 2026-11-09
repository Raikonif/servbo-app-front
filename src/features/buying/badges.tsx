import { useTranslations } from "next-intl";
import type { BuyRequestStatus, OfferStatus } from "@/lib/buying";
import type { InquiryStatus } from "@/lib/inquiries";

const tones = {
  open: "bg-accent-soft text-accent-text",
  pending: "bg-warning-soft text-warning",
  accepted: "bg-accent text-accent-fg",
  fulfilled: "bg-accent text-accent-fg",
  declined: "bg-surface-2 text-muted",
  withdrawn: "bg-surface-2 text-muted",
  cancelled: "bg-surface-2 text-muted",
  closed: "bg-surface-2 text-muted",
  expired: "bg-warning-soft text-warning",
} as const;

const badge =
  "inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold";

export function RequestStatusBadge({ status }: { status: BuyRequestStatus }) {
  const t = useTranslations("buying.status");
  return <span className={`${badge} ${tones[status]}`}>{t(status)}</span>;
}

export function OfferStatusBadge({ status }: { status: OfferStatus }) {
  const t = useTranslations("buying.offerStatus");
  return <span className={`${badge} ${tones[status]}`}>{t(status)}</span>;
}

export function InquiryStatusBadge({ status }: { status: InquiryStatus }) {
  const t = useTranslations("inquiry.status");
  return <span className={`${badge} ${tones[status]}`}>{t(status)}</span>;
}

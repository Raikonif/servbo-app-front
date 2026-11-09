import { MapPin, MessagesSquare, Package, Wrench } from "lucide-react";
import { useTranslations } from "next-intl";
import { useFormat } from "@/i18n/format";
import { Link } from "@/i18n/navigation";
import { type BuyRequest, buyRequestHref } from "@/lib/buying";
import { RequestStatusBadge } from "./badges";
import { TimeLeft } from "./time-left";

// "Hasta Bs 500" or "Sin presupuesto".
export function useBudgetLabel() {
  const t = useTranslations("buying");
  const format = useFormat();
  return (request: Pick<BuyRequest, "budget_max" | "currency">) =>
    request.budget_max && Number(request.budget_max) > 0
      ? t("budgetUpTo", {
          price: format.price(request.budget_max, request.currency),
        })
      : t("noBudget");
}

// OLX "Compro" card: what, how much, where, and how many offers so far.
export function BuyRequestCard({
  request,
  showStatus = false,
}: {
  request: BuyRequest;
  showStatus?: boolean;
}) {
  const t = useTranslations("buying");
  const budget = useBudgetLabel();
  const KindIcon = request.kind === "service" ? Wrench : Package;

  return (
    <article className="relative flex h-full flex-col gap-3 rounded-3xl border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-line-strong hover:shadow-float">
      <div className="flex items-center justify-between gap-3 text-xs font-medium text-muted">
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <KindIcon aria-hidden className="shrink-0" size={14} />
          <span className="truncate">
            {request.category?.name ?? t(`kind.${request.kind}`)}
          </span>
        </span>
        {showStatus || request.status !== "open" ? (
          <RequestStatusBadge status={request.status} />
        ) : (
          <TimeLeft expiresAt={request.expires_at} />
        )}
      </div>

      <h3 className="text-[17px] font-semibold leading-snug tracking-tight">
        <Link
          className="line-clamp-2 after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none after:focus-visible:outline-2 after:focus-visible:outline-accent"
          href={buyRequestHref(request.id)}
        >
          {request.title}
        </Link>
      </h3>

      <p className="text-lg font-semibold tracking-tight tabular-nums">
        {budget(request)}
      </p>

      <ul className="flex flex-wrap gap-1.5 text-xs font-medium text-muted">
        <li className="rounded-full border border-line px-2.5 py-0.5">
          {t("quantity", { count: request.quantity })}
        </li>
        {request.kind === "product" ? (
          <li className="rounded-full border border-line px-2.5 py-0.5">
            {t(`condition.${request.condition}`)}
          </li>
        ) : null}
        {request.city ? (
          <li className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-0.5">
            <MapPin aria-hidden size={12} />
            {request.city}
          </li>
        ) : null}
      </ul>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3 text-xs text-muted">
        <span className="truncate">{request.buyer_name}</span>
        <span
          className={`inline-flex shrink-0 items-center gap-1 font-semibold ${
            request.offer_count ? "text-accent-text" : ""
          }`}
        >
          <MessagesSquare aria-hidden size={14} />
          {t("offerCount", { count: request.offer_count })}
        </span>
      </div>
    </article>
  );
}

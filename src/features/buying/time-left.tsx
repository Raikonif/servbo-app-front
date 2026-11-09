"use client";

import { Clock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useNow } from "@/hooks/use-now";
import { useFormat } from "@/i18n/format";

// "Quedan 12 días" until a buy request expires. Rendered on the client only
// (useNow), so it never causes a hydration mismatch; the server shows the
// date.
export function TimeLeft({
  expiresAt,
  className = "",
}: {
  expiresAt: string;
  className?: string;
}) {
  const t = useTranslations("buying.timeLeft");
  const format = useFormat();
  const now = useNow(60_000);
  const left = now === null ? null : new Date(expiresAt).getTime() - now;
  const label =
    left === null
      ? t("until", { date: format.date(expiresAt) })
      : left <= 0
        ? t("expired")
        : left >= 86_400_000
          ? t("days", { count: Math.floor(left / 86_400_000) })
          : left >= 3_600_000
            ? t("hours", { count: Math.floor(left / 3_600_000) })
            : t("soon");
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <Clock aria-hidden size={13} />
      <time dateTime={expiresAt}>{label}</time>
    </span>
  );
}

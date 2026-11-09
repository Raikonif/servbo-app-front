"use client";

import {
  CheckCircle2,
  LoaderCircle,
  LogIn,
  MessageSquareQuote,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { type FormEvent, useId, useState } from "react";
import { FormAlert } from "@/features/auth/form-controls";
import { inputStyles, WhatsappField } from "@/features/contact/whatsapp";
import { useCreateInquiry } from "@/hooks/use-inquiries";
import { useNow } from "@/hooks/use-now";
import { useSession } from "@/hooks/use-session";
import { Link, usePathname } from "@/i18n/navigation";
import { AuthError } from "@/lib/auth/errors";
import { loginHref } from "@/lib/auth/redirect";
import { CREATOR_URL } from "@/lib/billing";
import { isWhatsapp } from "@/lib/contact";
import { MAX_INQUIRY_MESSAGE } from "@/lib/inquiries";

// Today in Bolivia as YYYY-MM-DD (the earliest preferred date).
const bolivianDate = (now: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/La_Paz" }).format(now);

// "Solicitar cotización" (openspec marketplace-sections D2, D7): services
// are never added to the cart; the customer sends an inquiry and sees the
// provider's WhatsApp once it is accepted.
export function InquiryForm({
  serviceId,
  sellerId,
  className = "",
}: {
  serviceId: string;
  sellerId: string;
  className?: string;
}) {
  const t = useTranslations("inquiry");
  const c = useTranslations("contact");
  const id = useId();
  const pathname = usePathname();
  const { data: session, isPending: sessionPending } = useSession();
  const user = session?.user ?? null;
  const mutation = useCreateInquiry(serviceId);
  const now = useNow(60 * 60_000);
  const [message, setMessage] = useState("");
  const [date, setDate] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [invalid, setInvalid] = useState(false);

  const box = `rounded-2xl border border-line bg-surface-2/50 p-4 ${className}`;

  if (sessionPending) {
    return (
      <div
        className={`h-40 animate-pulse rounded-2xl bg-surface-2 ${className}`}
      />
    );
  }

  if (!user) {
    return (
      <div className={box} id="quote">
        <p className="flex items-center gap-2 font-semibold">
          <MessageSquareQuote aria-hidden size={18} />
          {t("title")}
        </p>
        <p className="mt-1 text-sm text-muted">{t("signInHint")}</p>
        <Link
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-accent-fg transition hover:bg-accent-hover"
          href={loginHref(pathname)}
        >
          <LogIn aria-hidden size={16} />
          {t("signIn")}
        </Link>
      </div>
    );
  }

  if (user.id === sellerId) {
    return (
      <div className={box} id="quote">
        <p className="text-sm text-muted">{t("own")}</p>
        <a
          className="mt-2 inline-block text-sm font-semibold text-accent-text hover:underline"
          href={`${CREATOR_URL}/dashboard/inquiries`}
        >
          {t("openInbox")}
        </a>
      </div>
    );
  }

  if (mutation.isSuccess) {
    return (
      <div
        className={`rounded-2xl border border-accent/40 bg-accent-soft p-4 ${className}`}
        id="quote"
        role="status"
      >
        <p className="flex items-center gap-2 font-semibold text-accent-text">
          <CheckCircle2 aria-hidden size={18} />
          {t("sent")}
        </p>
        <p className="mt-1 text-sm text-muted">{t("sentHint")}</p>
        <Link
          className="mt-3 inline-block text-sm font-semibold text-accent-text underline underline-offset-4"
          href="/activity?tab=inquiries"
        >
          {t("seeActivity")}
        </Link>
      </div>
    );
  }

  const needsWhatsapp = !user.whatsapp;
  const today = now === null ? undefined : bolivianDate(now);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (needsWhatsapp && !isWhatsapp(whatsapp)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    mutation.mutate({
      message: message.trim(),
      ...(date ? { preferred_date: date } : {}),
      ...(needsWhatsapp ? { whatsapp: whatsapp.trim() } : {}),
    });
  };

  const error = mutation.error
    ? mutation.error instanceof AuthError
      ? mutation.error
      : new AuthError("UNKNOWN")
    : null;

  return (
    <form className={`${box} space-y-3`} id="quote" onSubmit={submit}>
      <div>
        <p className="flex items-center gap-2 font-semibold">
          <MessageSquareQuote aria-hidden size={18} />
          {t("title")}
        </p>
        <p className="mt-1 text-sm text-muted">{t("hint")}</p>
      </div>
      {error ? (
        <FormAlert
          action={
            error.code === "ALREADY_PENDING" ? (
              <Link
                className="font-medium underline"
                href="/activity?tab=inquiries"
              >
                {t("seeActivity")}
              </Link>
            ) : undefined
          }
        >
          {error.message}
        </FormAlert>
      ) : null}
      <label className="block space-y-1.5" htmlFor={`${id}-message`}>
        <span className="text-sm font-medium">{t("message")}</span>
        <textarea
          className={`${inputStyles} min-h-28 py-2.5`}
          id={`${id}-message`}
          maxLength={MAX_INQUIRY_MESSAGE}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={t("messagePlaceholder")}
          required
          value={message}
        />
      </label>
      <label className="block space-y-1.5" htmlFor={`${id}-date`}>
        <span className="text-sm font-medium">
          {t("preferredDate")}{" "}
          <span className="font-normal text-muted">{t("optional")}</span>
        </span>
        <input
          className={inputStyles}
          id={`${id}-date`}
          min={today}
          onChange={(event) => setDate(event.target.value)}
          type="date"
          value={date}
        />
      </label>
      {needsWhatsapp ? (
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
      ) : null}
      {invalid ? (
        <p className="text-sm text-danger" role="alert">
          {c("whatsappInvalid")}
        </p>
      ) : null}
      <button
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-accent-fg transition hover:bg-accent-hover disabled:opacity-60"
        disabled={mutation.isPending || !message.trim()}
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

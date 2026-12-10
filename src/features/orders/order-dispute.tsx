"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ImagePlus,
  KeyRound,
  LifeBuoy,
  LoaderCircle,
  Send,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { useFormat } from "@/i18n/format";
import { AuthError, authMessage } from "@/lib/auth/errors";
import {
  DISPUTE_MAX_PHOTOS,
  DISPUTE_PHOTO_MAX_BYTES,
  DISPUTE_REASONS,
  type Dispute,
  type DisputeReason,
  getDispute,
  type OrderDetail,
  openDispute,
  orderKeys,
  postDisputeMessage,
  withdrawDispute,
} from "@/lib/orders";

// Proof of delivery and problem reports (openspec order-disputes-and-delivery-proof).
// ServBo mediates between buyer and seller; it never holds or refunds money.

const DESCRIPTION_MIN = 10;
const TEXT_MAX = 2000;

const errorText = (error: Error | null) =>
  error instanceof AuthError && error.code.startsWith("DISPUTE")
    ? authMessage(error.code)
    : (error?.message ?? "");

export function DeliveryCode({ code }: { code: string }) {
  const t = useTranslations("orders.code");
  return (
    <section className="mt-6 flex items-center gap-4 rounded-3xl border border-accent/40 bg-accent-soft p-5">
      <KeyRound aria-hidden className="shrink-0 text-accent-text" size={22} />
      <div>
        <p className="text-xs font-medium text-accent-text">{t("title")}</p>
        <p
          className="font-mono text-3xl font-semibold tracking-[0.3em] tabular-nums"
          data-testid="delivery-code"
        >
          {code}
        </p>
        <p className="mt-1 text-sm text-accent-text">{t("hint")}</p>
      </div>
    </section>
  );
}

// Entry point under the order: the thread when there is a report, else the
// "Report a problem" button while the order allows one. `readOnly` (orders
// off, openspec catalog-mode): an existing thread stays readable, with no
// reply, withdraw or new report.
export function OrderDispute({
  order,
  onChanged,
  readOnly = false,
}: {
  order: OrderDetail;
  onChanged: () => void;
  readOnly?: boolean;
}) {
  if (order.dispute) {
    return (
      <DisputeThread
        onChanged={onChanged}
        orderId={order.id}
        readOnly={readOnly}
      />
    );
  }
  if (!order.can_dispute || readOnly) return null;
  return <ReportProblem onOpened={onChanged} order={order} />;
}

function ReportProblem({
  order,
  onOpened,
}: {
  order: OrderDetail;
  onOpened: () => void;
}) {
  const t = useTranslations("orders.dispute");
  const format = useFormat();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<DisputeReason | "">("");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const hintId = useId();
  const report = useMutation({
    mutationFn: () =>
      openDispute(order.id, reason as DisputeReason, description, photos),
    onSuccess: (dispute) => {
      if (dispute)
        queryClient.setQueryData(orderKeys.dispute(order.id), dispute);
      onOpened();
    },
  });
  const ready = reason !== "" && description.trim().length >= DESCRIPTION_MIN;

  return (
    <section className="mt-8 border-t border-line pt-6" id="dispute">
      <p className="text-sm text-muted">
        {order.dispute_deadline
          ? t("deadline", { date: format.dateTime(order.dispute_deadline) })
          : t("inTransit")}
      </p>
      {open ? (
        <form
          className="mt-4 grid gap-4 rounded-3xl border border-line bg-surface p-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (ready) report.mutate();
          }}
        >
          <h2 className="font-semibold">{t("title")}</h2>
          <fieldset>
            <legend className="text-sm font-medium">{t("reason")}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {DISPUTE_REASONS.map((value) => (
                <label
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${
                    reason === value
                      ? "border-accent bg-accent-soft font-medium text-accent-text"
                      : "border-line"
                  }`}
                  key={value}
                >
                  <input
                    checked={reason === value}
                    className="sr-only"
                    name="reason"
                    onChange={() => setReason(value)}
                    type="radio"
                    value={value}
                  />
                  {t(`reasons.${value}`)}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-1">
            <label className="grid gap-1 text-sm font-medium">
              {t("description")}
              <textarea
                aria-describedby={hintId}
                className="min-h-28 rounded-2xl border border-line bg-surface p-3 font-normal"
                maxLength={TEXT_MAX}
                onChange={(event) => setDescription(event.target.value)}
                value={description}
              />
            </label>
            <span className="text-xs text-muted" id={hintId}>
              {t("descriptionHint", { min: DESCRIPTION_MIN })}
            </span>
          </div>
          <PhotoPicker onChange={setPhotos} photos={photos} />
          <p className="text-xs text-muted">{t("mediation")}</p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-fg px-5 text-sm font-semibold text-bg disabled:opacity-50"
              disabled={!ready || report.isPending}
              type="submit"
            >
              {report.isPending ? (
                <LoaderCircle className="animate-spin" size={16} />
              ) : null}
              {t("submit")}
            </button>
            <button
              className="text-sm font-medium text-muted"
              onClick={() => setOpen(false)}
              type="button"
            >
              {t("cancel")}
            </button>
          </div>
          {report.error ? (
            <p className="text-sm text-danger" role="alert">
              {errorText(report.error)}
            </p>
          ) : null}
        </form>
      ) : (
        <button
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-5 text-sm font-semibold hover:bg-surface-2"
          onClick={() => setOpen(true)}
          type="button"
        >
          <LifeBuoy size={16} /> {t("report")}
        </button>
      )}
    </section>
  );
}

function PhotoPicker({
  photos,
  onChange,
}: {
  photos: File[];
  onChange: (photos: File[]) => void;
}) {
  const t = useTranslations("orders.dispute");
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  const [previews, setPreviews] = useState<string[]>([]);
  useEffect(() => {
    const urls = photos.map((photo) => URL.createObjectURL(photo));
    setPreviews(urls);
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, [photos]);

  return (
    <div className="grid gap-2">
      <span className="text-sm font-medium">
        {t("photos", { max: DISPUTE_MAX_PHOTOS })}
      </span>
      <div className="flex flex-wrap gap-2">
        {previews.map((url, index) => (
          <span className="relative" key={url}>
            {/* biome-ignore lint/performance/noImgElement: local object URL preview. */}
            <img
              alt=""
              className="size-16 rounded-xl border border-line object-cover"
              src={url}
            />
            <button
              aria-label={t("removePhoto")}
              className="absolute -top-2 -right-2 rounded-full bg-fg p-0.5 text-bg"
              onClick={() => onChange(photos.filter((_, i) => i !== index))}
              type="button"
            >
              <X size={12} />
            </button>
          </span>
        ))}
        {photos.length < DISPUTE_MAX_PHOTOS ? (
          <button
            className="flex size-16 items-center justify-center rounded-xl border border-dashed border-line-strong text-muted hover:bg-surface-2"
            onClick={() => input.current?.click()}
            title={t("addPhotos")}
            type="button"
          >
            <ImagePlus aria-label={t("addPhotos")} size={18} />
          </button>
        ) : null}
      </div>
      <input
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        id={id}
        multiple
        onChange={(event) => {
          const chosen = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (chosen.some((file) => file.size > DISPUTE_PHOTO_MAX_BYTES)) {
            setError(t("photoTooLarge"));
            return;
          }
          const next = [...photos, ...chosen];
          if (next.length > DISPUTE_MAX_PHOTOS) {
            setError(t("tooManyPhotos", { max: DISPUTE_MAX_PHOTOS }));
            return;
          }
          setError(null);
          onChange(next);
        }}
        ref={input}
        type="file"
      />
      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function DisputeThread({
  orderId,
  onChanged,
  readOnly,
}: {
  orderId: string;
  onChanged: () => void;
  readOnly: boolean;
}) {
  const t = useTranslations("orders.dispute");
  const format = useFormat();
  const queryClient = useQueryClient();
  const { data: dispute, isPending } = useQuery({
    queryKey: orderKeys.dispute(orderId),
    queryFn: () => getDispute(orderId),
  });
  const update = (next: Dispute | null) => {
    if (next) queryClient.setQueryData(orderKeys.dispute(orderId), next);
    onChanged();
  };
  // Notifications link here with #dispute; the thread loads after the page.
  const loaded = Boolean(dispute);
  useEffect(() => {
    if (loaded && window.location.hash === "#dispute") {
      document.getElementById("dispute")?.scrollIntoView({ block: "start" });
    }
  }, [loaded]);

  if (isPending || !dispute) {
    return (
      <section className="mt-8 border-t border-line pt-6" id="dispute">
        <div className="h-32 animate-pulse rounded-3xl bg-surface-2" />
      </section>
    );
  }
  const open = dispute.status === "open";

  return (
    <section className="mt-8 border-t border-line pt-6" id="dispute">
      <header className="flex flex-wrap items-center gap-3">
        <h2 className="font-semibold">{t("title")}</h2>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            open ? "bg-warning-soft text-warning" : "bg-surface-2 text-muted"
          }`}
        >
          {t(`status.${dispute.status}`)}
        </span>
      </header>
      <p className="mt-1 text-sm text-muted">
        {t("openedOn", {
          date: format.dateTime(dispute.opened_at),
          reason: t(`reasons.${dispute.reason}`),
        })}
      </p>
      <p className="mt-1 text-xs text-muted">{t("mediation")}</p>

      <ol className="mt-4 grid gap-3">
        {dispute.messages.map((message) => (
          <li
            className={`rounded-2xl border p-4 text-sm ${
              message.author_role === "buyer"
                ? "border-line bg-surface"
                : message.author_role === "staff"
                  ? "border-accent/40 bg-accent-soft"
                  : "border-line bg-surface-2"
            }`}
            key={message.id}
          >
            <p className="text-xs text-muted">
              {t(`author.${message.author_role}`, {
                name: message.author_name ?? "",
              })}{" "}
              · {format.dateTime(message.created_at)}
            </p>
            <p className="mt-1 whitespace-pre-line">{message.body}</p>
            {message.photos.length ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {message.photos.map((url) => (
                  <a href={url} key={url} rel="noreferrer" target="_blank">
                    {/* biome-ignore lint/performance/noImgElement: presigned, expiring URL. */}
                    <img
                      alt={t("photoAlt")}
                      className="size-20 rounded-xl border border-line object-cover"
                      src={url}
                    />
                  </a>
                ))}
              </div>
            ) : null}
          </li>
        ))}
      </ol>

      {dispute.status === "closed" ? (
        <div className="mt-4 rounded-2xl border border-line bg-surface-2 p-4 text-sm">
          {t("closedNote", { note: dispute.resolution_note })}
        </div>
      ) : dispute.status === "withdrawn" ? (
        <div className="mt-4 rounded-2xl border border-line bg-surface-2 p-4 text-sm">
          {t("withdrawnNote")}
          {dispute.resolution_note ? (
            <span className="block text-muted">{dispute.resolution_note}</span>
          ) : null}
        </div>
      ) : readOnly ? null : (
        <>
          <Reply onSent={update} orderId={orderId} />
          <Withdraw onDone={update} orderId={orderId} />
        </>
      )}
    </section>
  );
}

function Reply({
  orderId,
  onSent,
}: {
  orderId: string;
  onSent: (dispute: Dispute | null) => void;
}) {
  const t = useTranslations("orders.dispute");
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const send = useMutation({
    mutationFn: () => postDisputeMessage(orderId, text, photos),
    onSuccess: (dispute) => {
      setText("");
      setPhotos([]);
      onSent(dispute);
    },
  });

  return (
    <form
      className="mt-4 grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim()) send.mutate();
      }}
    >
      <label className="grid gap-1 text-sm font-medium">
        {t("reply")}
        <textarea
          className="min-h-20 rounded-2xl border border-line bg-surface p-3 font-normal"
          maxLength={TEXT_MAX}
          onChange={(event) => setText(event.target.value)}
          value={text}
        />
      </label>
      <PhotoPicker onChange={setPhotos} photos={photos} />
      <div>
        <button
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-fg px-5 text-sm font-semibold text-bg disabled:opacity-50"
          disabled={!text.trim() || send.isPending}
          type="submit"
        >
          {send.isPending ? (
            <LoaderCircle className="animate-spin" size={16} />
          ) : (
            <Send size={16} />
          )}
          {t("send")}
        </button>
      </div>
      {send.error ? (
        <p className="text-sm text-danger" role="alert">
          {errorText(send.error)}
        </p>
      ) : null}
    </form>
  );
}

function Withdraw({
  orderId,
  onDone,
}: {
  orderId: string;
  onDone: (dispute: Dispute | null) => void;
}) {
  const t = useTranslations("orders.dispute");
  const [confirming, setConfirming] = useState(false);
  const [note, setNote] = useState("");
  const withdraw = useMutation({
    mutationFn: () => withdrawDispute(orderId, note),
    onSuccess: onDone,
  });

  return (
    <div className="mt-6">
      {confirming ? (
        <div className="grid gap-3 text-sm">
          <span>{t("withdrawQuestion")}</span>
          <input
            aria-label={t("withdrawNote")}
            className="rounded-2xl border border-line bg-surface p-3"
            maxLength={TEXT_MAX}
            onChange={(event) => setNote(event.target.value)}
            placeholder={t("withdrawNote")}
            value={note}
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              className="rounded-full bg-accent px-4 py-2 font-semibold text-accent-fg disabled:opacity-60"
              disabled={withdraw.isPending}
              onClick={() => withdraw.mutate()}
              type="button"
            >
              {t("withdrawConfirm")}
            </button>
            <button
              className="font-medium text-muted"
              onClick={() => setConfirming(false)}
              type="button"
            >
              {t("keep")}
            </button>
          </div>
        </div>
      ) : (
        <button
          className="text-sm font-medium text-muted underline-offset-4 hover:underline"
          onClick={() => setConfirming(true)}
          type="button"
        >
          {t("withdraw")}
        </button>
      )}
      {withdraw.error ? (
        <p className="mt-2 text-sm text-danger" role="alert">
          {errorText(withdraw.error)}
        </p>
      ) : null}
    </div>
  );
}

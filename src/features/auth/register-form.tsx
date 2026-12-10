"use client";

import { LoaderCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { type FormEvent, useState } from "react";
import { useOrdersEnabled } from "@/hooks/use-features";
import { Link, useRouter } from "@/i18n/navigation";
import {
  sendEmailVerification,
  signUp,
  startGoogleSignIn,
} from "@/lib/auth/client";
import { AuthError, PASSWORD_REGEX } from "@/lib/auth/errors";
import { loginHref, safeNext } from "@/lib/auth/redirect";
import { AuthShell } from "./auth-shell";
import { buttonStyles, Field, FormAlert } from "./form-controls";
import { GoogleButton } from "./google-button";

export function RegisterForm() {
  const t = useTranslations("auth");
  // Orders off (openspec catalog-mode): no purchases to manage.
  const ordersEnabled = useOrdersEnabled();
  const locale = useLocale();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [form, setForm] = useState({
    email: "",
    username: "",
    password: "",
    confirmation: "",
  });
  const [error, setError] = useState<AuthError | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [googlePending, setGooglePending] = useState(false);

  const update = (field: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [field]: value }));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (form.password !== form.confirmation) {
      setError(new AuthError("PASSWORD_MISMATCH"));
      return;
    }
    if (!PASSWORD_REGEX.test(form.password)) {
      setError(new AuthError("INVALID_PASSWORD_FORMAT"));
      return;
    }

    setError(null);
    setIsPending(true);
    try {
      await signUp({
        email: form.email,
        username: form.username.trim(),
        password: form.password,
        password_confirmation: form.confirmation,
      });
    } catch (err) {
      setError(err instanceof AuthError ? err : new AuthError("UNKNOWN"));
      setIsPending(false);
      return;
    }

    // The account exists now: a failed email must not block the user, the
    // next page lets them resend it.
    const sent = await sendEmailVerification(form.email).then(
      () => true,
      () => false,
    );
    const params = new URLSearchParams({ email: form.email, next });
    if (!sent) params.set("send_failed", "1");
    router.replace(`/check-email?${params}`);
  };

  // Google signs up a new account and signs in an existing one alike.
  const handleGoogle = async () => {
    setError(null);
    setGooglePending(true);
    try {
      // On success the browser leaves the page, so the spinner stays up.
      await startGoogleSignIn(next, locale);
    } catch (err) {
      setError(err instanceof AuthError ? err : new AuthError("UNKNOWN"));
      setGooglePending(false);
    }
  };

  return (
    <AuthShell
      footer={t.rich("register.haveAccount", {
        link: (chunks) => (
          <Link className="font-medium text-accent-text" href={loginHref(next)}>
            {chunks}
          </Link>
        ),
      })}
      subtitle={
        ordersEnabled ? t("register.subtitle") : t("register.subtitleCatalog")
      }
      title={t("register.title")}
    >
      {error ? (
        <FormAlert
          action={
            error.code === "EMAIL_ALREADY_EXISTS" ? (
              <Link className="font-medium underline" href={loginHref(next)}>
                {t("register.goToSignIn")}
              </Link>
            ) : null
          }
        >
          {error.message}
        </FormAlert>
      ) : null}
      <GoogleButton
        disabled={isPending || googlePending}
        label={t("register.google")}
        onClick={() => void handleGoogle()}
        pending={googlePending}
      />

      <div className="flex items-center gap-3 text-xs text-subtle">
        <span className="h-px flex-1 bg-line" />
        {t("login.or")}
        <span className="h-px flex-1 bg-line" />
      </div>

      <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
        <Field
          autoComplete="email"
          id="email"
          label={t("email")}
          onChange={(e) => update("email")(e.target.value)}
          required
          type="email"
          value={form.email}
        />
        <Field
          autoComplete="username"
          id="username"
          label={t("register.username")}
          maxLength={50}
          onChange={(e) => update("username")(e.target.value)}
          required
          value={form.username}
        />
        <Field
          autoComplete="new-password"
          id="password"
          label={t("password")}
          onChange={(e) => update("password")(e.target.value)}
          required
          type="password"
          value={form.password}
        />
        <Field
          autoComplete="new-password"
          id="confirmation"
          label={t("register.confirmPassword")}
          onChange={(e) => update("confirmation")(e.target.value)}
          required
          type="password"
          value={form.confirmation}
        />
        <p className="text-xs text-muted">{t("passwordHint")}</p>
        <button
          className={buttonStyles.primary}
          disabled={isPending || googlePending}
          type="submit"
        >
          {isPending ? (
            <LoaderCircle className="animate-spin" size={16} />
          ) : null}
          {t("register.submit")}
        </button>
      </form>
    </AuthShell>
  );
}

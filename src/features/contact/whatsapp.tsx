import { MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";
import { CITIES } from "@/lib/contact";

// Opens the chat with the counterpart of an accepted offer or inquiry, or a
// store (wa.me link from the API).
export function WhatsappButton({
  href,
  label,
  className = "",
}: {
  href: string;
  label?: string;
  className?: string;
}) {
  const t = useTranslations("contact");
  return (
    <a
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-accent-fg transition hover:bg-accent-hover ${className}`}
      href={href}
      rel="noopener noreferrer"
      target="_blank"
    >
      <MessageCircle aria-hidden size={16} />
      {label ?? t("whatsapp")}
    </a>
  );
}

export const inputStyles =
  "min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-fg outline-none transition placeholder:text-subtle focus:border-accent focus:ring-4 focus:ring-accent-soft";

// Asked inline when the user has no number yet; saved to their profile.
export function WhatsappField({
  id,
  hint,
  ...props
}: { id: string; hint?: string } & ComponentProps<"input">) {
  const t = useTranslations("contact");
  return (
    <label className="block space-y-1.5" htmlFor={id}>
      <span className="text-sm font-medium text-fg">{t("whatsappLabel")}</span>
      <input
        autoComplete="tel"
        className={inputStyles}
        id={id}
        inputMode="tel"
        maxLength={20}
        placeholder={t("whatsappPlaceholder")}
        type="tel"
        {...props}
      />
      <span className="block text-xs text-muted">
        {hint ?? t("whatsappHint")}
      </span>
    </label>
  );
}

// Suggestions for a city input (`list={CITY_LIST_ID}`).
export const CITY_LIST_ID = "servbo-cities";
export function CityList() {
  return (
    <datalist id={CITY_LIST_ID}>
      {CITIES.map((city) => (
        <option key={city} value={city} />
      ))}
    </datalist>
  );
}

import { ExternalLink, Globe, MapPin, Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import { WhatsappButton } from "@/features/contact/whatsapp";
import type { SellerContacts, SellerLinks } from "@/lib/catalog";

const NETWORKS = ["facebook", "instagram", "tiktok", "youtube"] as const;
const NETWORK_NAMES: Record<(typeof NETWORKS)[number], string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
};

// Links come from sellers: only http(s) URLs become links.
export const safeUrl = (url: string | null) => {
  if (!url) return null;
  try {
    const parsed = new URL(url.includes("://") ? url : `https://${url}`);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed
      : null;
  } catch {
    return null;
  }
};

export const placeLabel = (city: string, department?: string | null) =>
  [city, department && department !== city ? department : null]
    .filter(Boolean)
    .join(", ");

const chip =
  "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line px-3 text-sm font-medium text-fg transition hover:border-accent hover:text-accent-text";

// Where a seller is and how to reach them (openspec seller-public-profile D9).
// The API already removed whatever this viewer may not see.
// Cached payloads from before seller-public-profile have no links or contacts
// (and old API builds don't send them): treat them as empty.
const NO_LINKS: SellerLinks = {
  facebook: null,
  instagram: null,
  tiktok: null,
  youtube: null,
  website: null,
};
const NO_CONTACTS: SellerContacts = {
  phone: null,
  whatsapp: null,
  wa_link: null,
  address: null,
};

export function SellerContactCard({
  city,
  departmentName,
  links = NO_LINKS,
  contacts = NO_CONTACTS,
  showWhatsapp = true,
}: {
  city?: string | null;
  departmentName?: string | null;
  links?: SellerLinks | null;
  contacts?: SellerContacts | null;
  /** The store page shows its own WhatsApp button in the header. */
  showWhatsapp?: boolean;
}) {
  const t = useTranslations("contact.seller");
  const place = placeLabel(city ?? "", departmentName ?? null);
  links ??= NO_LINKS;
  contacts ??= NO_CONTACTS;
  const website = safeUrl(links.website);
  const networks = NETWORKS.flatMap((network) => {
    const url = safeUrl(links[network]);
    return url ? [{ network, url }] : [];
  });
  const whatsapp = showWhatsapp ? contacts.wa_link : null;
  const empty =
    !place &&
    !contacts.address &&
    !contacts.phone &&
    !whatsapp &&
    !website &&
    !networks.length;

  return (
    <section
      aria-labelledby="seller-contact-title"
      className="space-y-4 rounded-lg border border-line bg-surface p-6 shadow-sm"
    >
      <h2 className="text-lg font-semibold" id="seller-contact-title">
        {t("title")}
      </h2>
      {empty ? (
        <p className="text-sm text-muted">{t("empty")}</p>
      ) : (
        <>
          {place || contacts.address ? (
            <p className="flex items-start gap-2 text-sm text-muted">
              <MapPin aria-hidden className="mt-0.5 shrink-0" size={16} />
              <span>
                {place}
                {contacts.address ? (
                  <span className="block text-fg">{contacts.address}</span>
                ) : null}
              </span>
            </p>
          ) : null}

          {contacts.phone || whatsapp ? (
            <div className="flex flex-wrap gap-2">
              {whatsapp ? <WhatsappButton href={whatsapp} /> : null}
              {contacts.phone ? (
                <a className={chip} href={`tel:${contacts.phone}`}>
                  <Phone aria-hidden size={14} />
                  {t("call", { phone: contacts.phone })}
                </a>
              ) : null}
            </div>
          ) : null}

          {website || networks.length ? (
            <ul aria-label={t("links")} className="flex flex-wrap gap-2">
              {networks.map(({ network, url }) => (
                <li key={network}>
                  <a
                    className={chip}
                    href={url.href}
                    rel="noopener noreferrer nofollow"
                    target="_blank"
                  >
                    {NETWORK_NAMES[network]}
                    <ExternalLink aria-hidden size={12} />
                  </a>
                </li>
              ))}
              {website ? (
                <li>
                  <a
                    className={chip}
                    href={website.href}
                    rel="noopener noreferrer nofollow"
                    target="_blank"
                  >
                    <Globe aria-hidden size={14} />
                    {website.host}
                  </a>
                </li>
              ) : null}
            </ul>
          ) : null}
        </>
      )}
    </section>
  );
}

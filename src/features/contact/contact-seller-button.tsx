"use client";

import { LoaderCircle, MessageCircle, Store } from "lucide-react";
import { useTranslations } from "next-intl";
import { SellerLink } from "@/features/marketplace/seller-link";
import { useSeller } from "@/hooks/use-catalog";
import { useSession } from "@/hooks/use-session";
import { Link } from "@/i18n/navigation";
import { loginHref } from "@/lib/auth/redirect";
import {
  type ListingKind,
  listingHref,
  type SellerContactHint,
  sellerHref,
} from "@/lib/catalog";

// wa.me link plus the pre-filled message. The API's link carries no query.
export const withText = (waLink: string, text: string) =>
  `${waLink}${waLink.includes("?") ? "&" : "?"}text=${encodeURIComponent(text)}`;

const styles = {
  primary:
    "inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-accent-fg transition hover:bg-accent-hover disabled:opacity-60",
  secondary:
    "inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-line px-4 text-sm font-semibold text-fg transition hover:border-line-strong hover:bg-surface-2 disabled:opacity-60",
};

// "Contactar por WhatsApp" on a listing while orders are off (openspec
// catalog-mode D5), in place of "Add to cart":
// - public number: opens WhatsApp with the listing's name and URL;
// - members-only: signed-out visitors sign in first and come back to the
//   listing; signed-in ones get the number from the seller detail;
// - no reachable number: the seller's profile.
// `listingUrl` is absolute (built on the server, where the site URL is known).
export function ContactSellerButton({
  listing,
  contact,
  listingUrl,
  variant = "primary",
  className = "",
}: {
  listing: { id: string; kind: ListingKind; name: string; seller: string };
  contact: SellerContactHint;
  listingUrl: string;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  const t = useTranslations("contact.listing");
  const { data: session, isPending: sessionPending } = useSession();
  const signedIn = Boolean(session?.authenticated);
  const members = contact.whatsapp === "members";
  // Members-only number: the signed-in view of the seller (same query as the
  // seller page) carries it.
  const seller = useSeller(listing.seller, {
    enabled: members && signedIn,
  });
  const style = `${styles[variant]} ${className}`;
  const text = t("message", { name: listing.name, url: listingUrl });

  // Nobody contacts themselves (same rule as the cart).
  if (session?.user?.id && session.user.id === listing.seller) return null;

  const whatsappLink = (waLink: string) => (
    <a
      className={style}
      href={withText(waLink, text)}
      rel="noopener noreferrer"
      target="_blank"
    >
      <MessageCircle aria-hidden size={16} />
      {t("button")}
    </a>
  );
  const profileLink = (
    <SellerLink className={style} sellerId={listing.seller}>
      <Store aria-hidden size={16} />
      {t("profile")}
    </SellerLink>
  );

  if (contact.whatsapp === "public" && contact.wa_link) {
    return whatsappLink(contact.wa_link);
  }
  if (!members) return profileLink;

  if (sessionPending || (signedIn && seller.isPending)) {
    return (
      <button className={style} disabled type="button">
        <LoaderCircle aria-hidden className="animate-spin" size={16} />
        {t("loading")}
      </button>
    );
  }
  if (!signedIn) {
    return (
      <span className="flex w-full flex-col gap-1.5">
        <Link className={style} href={loginHref(listingHref(listing))}>
          <MessageCircle aria-hidden size={16} />
          {t("button")}
        </Link>
        <span className="text-xs text-muted">{t("signInHint")}</span>
      </span>
    );
  }
  const waLink = seller.data?.contacts?.wa_link;
  if (waLink) return whatsappLink(waLink);
  // The detail failed, or the seller hid the number since the listing was
  // cached: their profile still has whatever they share.
  return (
    <span className="flex w-full flex-col gap-1.5">
      <Link className={style} href={sellerHref(listing.seller)}>
        <Store aria-hidden size={16} />
        {t("profile")}
      </Link>
      {seller.isError ? (
        <span className="text-xs text-danger" role="alert">
          {t("error")}
        </span>
      ) : null}
    </span>
  );
}

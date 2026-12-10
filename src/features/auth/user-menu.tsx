"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ChevronDown,
  CreditCard,
  LayoutDashboard,
  LogOut,
  type LucideIcon,
  Package,
  Store,
  UserRound,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { useCreditsEnabled, useOrdersEnabled } from "@/hooks/use-features";
import { useHasOrders } from "@/hooks/use-orders";
import { displayName, useSession, useSetSession } from "@/hooks/use-session";
import { Link, usePathname } from "@/i18n/navigation";
import { signOut } from "@/lib/auth/client";
import { AuthError } from "@/lib/auth/errors";
import { loginHref, safeNext } from "@/lib/auth/redirect";
import { CREATOR_URL } from "@/lib/billing";

type MenuLink = {
  href: string;
  label: string;
  icon: LucideIcon;
  external?: boolean;
};

export function UserMenu() {
  const t = useTranslations("auth.userMenu");
  const { data: session, isPending } = useSession();
  const setSession = useSetSession();
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  // Billing is credits and pack receipts: gone while credits are off.
  const creditsEnabled = useCreditsEnabled();
  // Orders off (openspec catalog-mode): the read-only history only for those
  // who ordered before.
  const ordersEnabled = useOrdersEnabled();
  const { hasOrders } = useHasOrders();

  // Close on navigation.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on path change only
  useEffect(() => setOpen(false), [pathname]);

  // Escape closes and gives focus back to the button; a click or focus
  // outside closes (same as the notification bell).
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    const onOutside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("focusin", onOutside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("focusin", onOutside);
    };
  }, [open]);

  if (isPending) {
    return (
      <span className="h-8 w-24 animate-pulse rounded-full bg-surface-2" />
    );
  }

  if (!session?.authenticated || !session.user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          className="hidden rounded-full px-3 py-1.5 text-sm font-medium text-muted transition hover:text-fg sm:inline-flex"
          href={loginHref(pathname)}
        >
          {t("signIn")}
        </Link>
        <Link
          className="rounded-full bg-accent px-3.5 py-1.5 text-sm font-semibold text-accent-fg transition hover:bg-accent-hover"
          href={`/register?next=${encodeURIComponent(safeNext(pathname))}`}
        >
          <span className="sm:hidden">{t("signUp")}</span>
          <span className="hidden sm:inline">{t("createAccount")}</span>
        </Link>
      </div>
    );
  }

  const handleSignOut = async () => {
    setError(null);
    setIsSigningOut(true);
    try {
      await signOut();
    } catch (err) {
      // The cookies are still valid: stay signed in and say so.
      setError(
        (err instanceof AuthError ? err : new AuthError("UNKNOWN")).message,
      );
      setIsSigningOut(false);
      return;
    }
    // Drop everything cached for this user, then publish the signed-out
    // session; personal pages send the user home (RequireSession).
    queryClient.clear();
    setSession(null);
    setIsSigningOut(false);
  };

  const user = session.user;
  // Account links live here so the header nav stays four sections wide
  // (openspec marketplace-sections D7).
  const links: MenuLink[] = [
    { href: "/activity", label: t("activity"), icon: Activity },
    ...(ordersEnabled || hasOrders
      ? [{ href: "/orders", label: t("orders"), icon: Package }]
      : []),
    { href: "/profile", label: t("profile"), icon: UserRound },
    ...(creditsEnabled
      ? [{ href: "/billing", label: t("billing"), icon: CreditCard }]
      : []),
    user.is_seller
      ? {
          href: CREATOR_URL,
          label: t("creator"),
          icon: LayoutDashboard,
          external: true,
        }
      : { href: "/become-a-vendor", label: t("becomeSeller"), icon: Store },
  ];
  const item =
    "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-fg transition hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none";

  return (
    <div className="relative" ref={root}>
      <button
        aria-controls={open ? panelId : undefined}
        aria-expanded={open}
        aria-label={t("open")}
        className="inline-flex items-center gap-1.5 rounded-full p-1 text-sm font-medium text-fg transition hover:bg-surface-2 aria-expanded:bg-surface-2 lg:pr-2.5"
        onClick={() => setOpen((value) => !value)}
        ref={button}
        type="button"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-fg text-bg">
          <UserRound aria-hidden size={16} />
        </span>
        <span className="hidden max-w-32 truncate lg:inline">
          {displayName(user)}
        </span>
        <ChevronDown
          aria-hidden
          className="hidden text-muted lg:block"
          size={15}
        />
      </button>

      {open ? (
        // Phones: full width under the header; larger screens: anchored.
        <div
          className="fixed inset-x-4 top-16 z-40 overflow-hidden rounded-2xl border border-line bg-surface p-2 shadow-[var(--shadow-lg)] sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-72"
          id={panelId}
        >
          <div className="border-b border-line px-3 pt-2 pb-3">
            <p className="truncate text-sm font-semibold">
              {displayName(user)}
            </p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <nav aria-label={t("label")} className="py-1">
            <ul>
              {links.map((link) => {
                const Icon = link.icon;
                const current =
                  !link.external && pathname.startsWith(link.href);
                return (
                  <li key={link.href}>
                    {link.external ? (
                      <a className={item} href={link.href}>
                        <Icon aria-hidden className="text-muted" size={17} />
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        aria-current={current ? "page" : undefined}
                        className={`${item} ${current ? "bg-surface-2" : ""}`}
                        href={link.href}
                        onClick={() => setOpen(false)}
                      >
                        <Icon aria-hidden className="text-muted" size={17} />
                        {link.label}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="border-t border-line pt-1">
            <button
              className={`${item} text-muted disabled:opacity-60`}
              disabled={isSigningOut}
              onClick={() => void handleSignOut()}
              type="button"
            >
              <LogOut aria-hidden size={17} />
              {t("signOut")}
            </button>
            {error ? (
              <p className="px-3 pb-2 text-xs text-danger" role="alert">
                {error}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

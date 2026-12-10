"use client";

import { Store } from "lucide-react";
import { useTranslations } from "next-intl";
import { UserMenu } from "@/features/auth/user-menu";
import { CartLink } from "@/features/cart/cart-link";
import { LanguageSwitcher } from "@/features/i18n/language-switcher";
import { NotificationBell } from "@/features/notifications/notification-bell";
import { useOrdersEnabled } from "@/hooks/use-features";
import { Link, usePathname } from "@/i18n/navigation";
import { ThemeToggle } from "./theme-toggle";

// Sections (openspec marketplace-sections D7). `match` lists the paths
// each one owns; "/" must not swallow "/services".
type NavItem = { href: string; label: string; match: string[] };

export function StoreHeader() {
  const t = useTranslations("header");
  // Locale-aware: unprefixed ("/", "/products/…"), so matching stays simple.
  const pathname = usePathname();
  // No cart while orders are off (openspec catalog-mode); the four sections
  // stay, "Comprar" included (buy requests).
  const ordersEnabled = useOrdersEnabled();

  const navItems: NavItem[] = [
    { href: "/", label: t("products"), match: ["/products"] },
    { href: "/services", label: t("services"), match: ["/services"] },
    { href: "/buy", label: t("buy"), match: ["/buy"] },
    { href: "/stores", label: t("stores"), match: ["/stores", "/sellers"] },
  ];

  const isActive = (item: NavItem) =>
    (item.href === "/" && pathname === "/") ||
    item.match.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    );

  // Phones: logo and actions on the first row, the four sections as a
  // second row. From md everything shares one row: the account links live
  // in the user menu, so the nav never grows with the session.
  const layout = {
    row: "md:h-16 md:flex-nowrap",
    logo: "md:h-auto",
    nav: "md:order-none md:flex-1 md:basis-auto md:pb-0",
    actions: "md:ml-0",
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-xl supports-[backdrop-filter]:bg-bg/70">
      <div
        className={`mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 px-4 sm:px-6 lg:px-8 ${layout.row}`}
      >
        <Link
          className={`flex h-14 shrink-0 items-center gap-2.5 rounded-lg ${layout.logo}`}
          href="/"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-fg">
            <Store size={17} strokeWidth={2.25} />
          </span>
          {/* Hidden at md, where the header first becomes one row. */}
          <span className="hidden text-[15px] font-semibold tracking-tight sm:block md:max-lg:hidden">
            Servbo
          </span>
        </Link>
        <nav
          aria-label={t("nav")}
          className={`-mx-1 order-last flex min-w-0 basis-full gap-1 overflow-x-auto px-1 pb-2 [scrollbar-width:none] ${layout.nav}`}
        >
          {navItems.map((item) => {
            const active = isActive(item);
            // Phones: four equal columns, so nothing scrolls out of sight.
            const className = `relative shrink-0 rounded-full px-2 py-1.5 text-center text-sm font-medium transition max-md:flex-1 md:px-3 ${
              active
                ? "bg-surface-2 text-fg"
                : "text-muted hover:bg-surface-2 hover:text-fg"
            }`;
            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={className}
                href={item.href}
                key={item.href}
              >
                {item.label}
                {active ? (
                  <span className="absolute -bottom-0.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-accent" />
                ) : null}
              </Link>
            );
          })}
        </nav>
        <div
          className={`ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 ${layout.actions}`}
        >
          {/* Two letters until lg, so the header fits at 375 px and the one
              row fits at md. */}
          <span className="flex lg:hidden">
            <LanguageSwitcher compact />
          </span>
          <span className="hidden lg:flex">
            <LanguageSwitcher />
          </span>
          <ThemeToggle />
          <NotificationBell />
          {ordersEnabled ? <CartLink /> : null}
          <UserMenu />
        </div>
      </div>
    </header>
  );
}

"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, getPathname, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import {
  User,
  Package,
  ShoppingCart,
  MapPin,
  Bell,
  Gift,
  MessageSquare,
  Settings,
  HelpCircle,
  LogOut,
  CheckCircle2,
  Users,
} from "@/components/icons";
import { logout } from "@/lib/api/auth";
import { resetClientSession } from "@/lib/session/reset-client-session";
import type { UserProfile } from "@/features/account";

// ─── Navigation items ────────────────────────────────────────

type NavLabelKey =
  | "details"
  | "orders"
  | "groupBuys"
  | "cart"
  | "addresses"
  | "notifications"
  | "messages"
  | "referral"
  | "settings"
  | "help";

interface NavItem {
  /** Key under `account.sidebar.nav`. */
  labelKey: NavLabelKey;
  href: string;
  icon: React.ReactNode;
  variant?: "default" | "danger";
  onClick?: () => void;
}

const MAIN_NAV: NavItem[] = [
  { labelKey: "details", href: "/account", icon: <User size={18} /> },
  { labelKey: "orders", href: "/account/orders", icon: <Package size={18} /> },
  { labelKey: "groupBuys", href: "/account/achats-groupes", icon: <Users size={18} /> },
  { labelKey: "cart", href: "/cart", icon: <ShoppingCart size={18} /> },
  { labelKey: "addresses", href: "/account/addresses", icon: <MapPin size={18} /> },
  { labelKey: "notifications", href: "/account/notifications", icon: <Bell size={18} /> },
  { labelKey: "messages", href: "/messages", icon: <MessageSquare size={18} /> },
  { labelKey: "referral", href: "/account/referral", icon: <Gift size={18} /> },
];

// ─── Props ───────────────────────────────────────────────────

interface AccountSidebarProps {
  profile: UserProfile;
  className?: string;
}

/**
 * Account sidebar — user avatar, navigation, and logout.
 * Client component — uses usePathname for active state highlighting.
 * Shared across all /account/* pages.
 */
function AccountSidebar({ profile, className }: AccountSidebarProps) {
  const t = useTranslations("account.sidebar");
  const locale = useLocale();
  const pathname = usePathname();

  // Extract initials from the single `name` field
  const nameParts = (profile.name ?? "").trim().split(/\s+/);
  const initials =
    nameParts.length >= 2
      ? `${nameParts[0].charAt(0)}${nameParts[nameParts.length - 1].charAt(0)}`
      : (nameParts[0]?.charAt(0) ?? "?");

  const isActive = (href: string) => {
    if (href === "/account") return pathname === "/account";
    return pathname.startsWith(href);
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Even if logout fails, the browser's session state is cleared.
    }
    await resetClientSession(getPathname({ href: "/login", locale }));
  };

  const SECONDARY_NAV: NavItem[] = [
    { labelKey: "settings", href: "/account/settings", icon: <Settings size={18} /> },
    { labelKey: "help", href: "/help", icon: <HelpCircle size={18} /> },
  ];

  return (
    <aside
      className={cn(
        "rounded-2xl border border-border/80 bg-white shadow-sm overflow-hidden",
        className
      )}
    >
      {/* User profile header */}
      <div className="p-5 border-b border-border-light">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-primary text-white text-xl font-bold">
            {initials.toUpperCase()}
          </div>

          {/* Name + email */}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-foreground truncate">
              {profile.name}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {profile.email}
            </p>
            {profile.emailVerified && (
              <div className="flex items-center gap-1 mt-1">
                <CheckCircle2 size={12} className="text-success" />
                <span className="text-[10px] font-semibold text-success">
                  {t("verified")}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main navigation */}
      <nav className="p-2" aria-label={t("menuLabel")}>
        <ul className="space-y-0.5">
          {MAIN_NAV.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  "hover:bg-primary-50 hover:text-primary",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1",
                  isActive(item.href)
                    ? "bg-primary-50 text-primary border-l-[3px] border-primary font-semibold"
                    : "text-muted-foreground"
                )}
                aria-current={isActive(item.href) ? "page" : undefined}
              >
                <span className={cn(
                  "flex-shrink-0",
                  isActive(item.href) ? "text-primary" : "text-muted-foreground"
                )}>
                  {item.icon}
                </span>
                {t(`nav.${item.labelKey}`)}
              </Link>
            </li>
          ))}
        </ul>

        {/* Separator */}
        <div className="my-2 mx-3 border-t border-border-light" />

        {/* Secondary nav */}
        <ul className="space-y-0.5">
          {SECONDARY_NAV.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  "hover:bg-primary-50 hover:text-primary",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1",
                  isActive(item.href)
                    ? "bg-primary-50 text-primary border-l-[3px] border-primary font-semibold"
                    : "text-muted-foreground"
                )}
                aria-current={isActive(item.href) ? "page" : undefined}
              >
                <span className={cn(
                  "flex-shrink-0",
                  isActive(item.href) ? "text-primary" : "text-muted-foreground"
                )}>
                  {item.icon}
                </span>
                {t(`nav.${item.labelKey}`)}
              </Link>
            </li>
          ))}
          {/* Logout button */}
          <li>
            <button
              onClick={handleLogout}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                "text-error hover:bg-error/5 hover:text-error",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
              )}
            >
              <span className="flex-shrink-0 text-error">
                <LogOut size={18} />
              </span>
              {t("logout")}
            </button>
          </li>
        </ul>
      </nav>
    </aside>
  );
}

export { AccountSidebar };

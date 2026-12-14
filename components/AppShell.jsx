
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL APPLICATION SHELL
// FULL-SCREEN AUTHENTICATION EDITION
// VERSION 4.0
// ==========================================

import {
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";
import {
  usePathname,
  useRouter,
} from "next/navigation";

import {
  motion,
  MotionConfig,
  AnimatePresence,
} from "motion/react";

import {
  Sun,
  Moon,
  Eye,
  EyeOff,
  Settings,
  Volume2,
  VolumeX,
  ChevronDown,
  Database,
  Bell,
  BellRing,
  BellOff,
  CheckCheck,
  X,
  ShieldCheck,
  Wallet,
  ChartCandlestick,
  ChartPie,
  ArrowLeftRight,
  LockKeyhole,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import BottomNavigation from "./BottomNavigation";
import SplashScreen from "./SplashScreen";
import NotificationToast from "./ui/NotificationToast";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import {
  useNotifications,
} from "@/context/NotificationContext";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  APP_CONFIG,
  CURRENCIES,
  CURRENCY_DETAILS,
} from "@/lib/app-config";

// ==========================================
// 01. APPLICATION SHELL CONFIGURATION
// ==========================================

const SHELL_CONFIG = Object.freeze({
  version: 4,

  showGlobalHeaderOnHome: false,
  showGlobalHeader: true,
  showMarketStatus: true,
  showNotifications: true,

  notificationPagesReady: false,

  maximumRecentNotifications: 5,

  maxContentWidth: "1600px",

  requireAuthenticatedDashboard: true,

  fullScreenAuthentication: true,
});

// ==========================================
// 02. FULL-SCREEN AUTHENTICATION ROUTES
// ==========================================

const AUTH_ROUTES = Object.freeze([
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/auth/mfa",
  "/auth/callback",
]);

const PUBLIC_INFORMATION_ROUTES = Object.freeze([
  "/about",
  "/help",
  "/support",
  "/privacy",
  "/terms",
  "/risk-disclosure",
]);

function normalizePathname(pathname) {
  if (!pathname) return "/";

  return pathname === "/"
    ? "/"
    : pathname.replace(/\/+$/, "");
}

function isAuthenticationRoute(pathname) {
  return AUTH_ROUTES.includes(
    normalizePathname(pathname)
  );
}

function isPublicInformationRoute(pathname) {
  return PUBLIC_INFORMATION_ROUTES.includes(
    normalizePathname(pathname)
  );
}

// ==========================================
// 03. NOTIFICATION CATEGORY STYLES
// ==========================================

const NOTIFICATION_STYLES = {
  market: {
    icon: ChartCandlestick,
    color: "var(--app-accent)",
  },

  trading: {
    icon: ArrowLeftRight,
    color: "var(--app-rise)",
  },

  wallet: {
    icon: Wallet,
    color: "var(--app-rise)",
  },

  portfolio: {
    icon: ChartPie,
    color: "var(--app-info)",
  },

  security: {
    icon: ShieldCheck,
    color: "var(--app-warning)",
  },

  system: {
    icon: Settings,
    color: "var(--app-accent)",
  },
};

const DEFAULT_NOTIFICATION_STYLE = {
  icon: Bell,
  color: "var(--app-accent)",
};

// ==========================================
// 04. PREMIUM BRAND LOGO
// ==========================================

function ShellBrand({ onClick }) {
  return (
    <Link
      href="/"
      onClick={onClick}
      aria-label="SPL Tradex Pro dashboard"
      className="flex min-w-0 items-center gap-2 sm:gap-3"
    >
      <div
        className="flex size-10 shrink-0 items-center justify-center rounded-xl sm:size-12"
        style={{
          background:
            "linear-gradient(145deg, #fff0b5 0%, #efc872 30%, #d4af37 65%, #9e6e22 100%)",

          boxShadow:
            "0 4px 18px rgba(212,175,55,0.18)",
        }}
      >
        <svg
          viewBox="0 0 40 40"
          className="size-8 sm:size-9"
          aria-hidden="true"
        >
          <path
            fill="#08090b"
            d="M13 7H35L30 13H15L12 17H31L35 22L27 33H5L10 27H25L28 23H9L5 18Z"
          />
        </svg>
      </div>

      <div className="min-w-0">
        <p className="truncate text-sm font-bold tracking-tight sm:text-lg">
          SPL Tradex{" "}
          <span className="gold-text">
            Pro
          </span>
        </p>

        <p
          className="mt-0.5 text-[9px] font-medium tracking-widest sm:text-[10px]"
          style={{
            color: "var(--app-accent)",
          }}
        >
          CRYPTO · FOREX
        </p>
      </div>
    </Link>
  );
}

// ==========================================
// 05. PREMIUM HEADER ACTION
// ==========================================

function HeaderAction({
  icon: Icon,
  label,
  active = false,
  pressed,
  disabled = false,
  onClick,
  className = "",
  children,
  ...props
}) {
  return (
    <button
      {...props}
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`
        relative flex size-10 shrink-0
        items-center justify-center
        rounded-xl border transition-colors
        disabled:opacity-40 sm:size-11
        ${className}
      `}
      style={{
        background: active
          ? "color-mix(in srgb, var(--app-accent) 12%, transparent)"
          : "var(--app-surface)",

        borderColor: active
          ? "var(--app-accent)"
          : "var(--app-border)",

        color: active
          ? "var(--app-accent)"
          : "var(--app-text)",
      }}
    >
      <Icon
        size={19}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      {children}
    </button>
  );
}

// ==========================================
// 06. GLOBAL CURRENCY SELECTOR
// ==========================================

function HeaderCurrencySelector({
  value,
  onChange,
  disabled = false,
}) {
  return (
    <div
      className="relative flex shrink-0 items-center rounded-xl border"
      style={{
        background: "var(--app-surface)",
        borderColor: "var(--app-border)",
      }}
    >
      <select
        value={value}
        disabled={disabled}
        aria-label="Preferred display currency"
        onChange={(event) =>
          onChange(event.target.value)
        }
        className="h-9 appearance-none rounded-xl bg-transparent pl-3 pr-8 text-xs font-semibold"
        style={{
          color: "var(--app-accent)",
        }}
      >
        {CURRENCIES.map((currency) => (
          <option
            key={currency}
            value={currency}
            title={CURRENCY_DETAILS[currency]?.name}
            style={{
              color: "var(--app-text)",
              background: "var(--app-surface)",
            }}
          >
            {currency}
          </option>
        ))}
      </select>

      <ChevronDown
        size={13}
        className="pointer-events-none absolute right-2"
        style={{
          color: "var(--app-accent)",
        }}
        aria-hidden="true"
      />
    </div>
  );
}

// ==========================================
// 07. MARKET CONNECTION STATUS
// ==========================================

function ShellMarketStatus() {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Database
        size={14}
        className="shrink-0"
        style={{
          color: "var(--app-accent)",
        }}
        aria-hidden="true"
      />

      <span className="app-muted truncate text-[11px] sm:text-xs">
        Sample market data
      </span>
    </div>
  );
}

// ==========================================
// 08. NOTIFICATION PREVIEW ROW
// ==========================================

function NotificationPreviewRow({
  notification,
  onSelect,
}) {
  const appearance =
    NOTIFICATION_STYLES[notification.category] ??
    DEFAULT_NOTIFICATION_STYLE;

  const masked =
    notification.masked === true;

  const Icon = masked
    ? LockKeyhole
    : appearance.icon;

  const unread =
    notification.status === "unread";

  const content = (
    <>
      <div
        className="flex size-10 shrink-0 items-center justify-center rounded-xl border"
        style={{
          color: appearance.color,

          background:
            `color-mix(in srgb, ${appearance.color} 10%, transparent)`,

          borderColor:
            `color-mix(in srgb, ${appearance.color} 20%, transparent)`,
        }}
      >
        <Icon
          size={18}
          aria-hidden="true"
        />
      </div>

      <div className="min-w-0 flex-1">
        <p className="break-words text-xs font-semibold leading-relaxed sm:text-sm">
          {masked
            ? "Private notification"
            : notification.title}
        </p>

        <p className="app-muted mt-1 break-words text-xs leading-relaxed">
          {masked
            ? "Notification details are hidden."
            : notification.message}
        </p>

        <p
          className="mt-1.5 text-[10px] font-medium uppercase tracking-wider"
          style={{
            color: appearance.color,
          }}
        >
          {masked
            ? "Private"
            : notification.category}
        </p>
      </div>

      {unread && (
        <span
          aria-label="Unread"
          className="mt-2 size-2 shrink-0 rounded-full"
          style={{
            background: "var(--app-accent)",
            boxShadow: "var(--app-gold-shadow)",
          }}
        />
      )}
    </>
  );

  const rowClass =
    "flex w-full items-start gap-3 rounded-2xl border p-3 text-left";

  const rowStyle = {
    background: unread
      ? "var(--app-highlight)"
      : "transparent",

    borderColor: unread
      ? "var(--app-gold-border)"
      : "var(--app-border)",
  };

  if (
    SHELL_CONFIG.notificationPagesReady &&
    !masked
  ) {
    return (
      <Link
        href={`/notifications/${encodeURIComponent(
          notification.id
        )}`}
        onClick={() =>
          onSelect(notification.id)
        }
        className={rowClass}
        style={rowStyle}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() =>
        onSelect(notification.id)
      }
      className={rowClass}
      style={rowStyle}
      aria-label={
        masked
          ? "Mark private notification as read"
          : `Mark ${notification.title} as read`
      }
    >
      {content}
    </button>
  );
}

// ==========================================
// 09. GLOBAL NOTIFICATION PANEL
// ==========================================

function NotificationPanel({
  onClose,
  animationsEnabled,
}) {
  const {
    ready,
    recentNotifications,
    unreadCount,
    markAllRead,
    selectNotification,
  } = useNotifications();

  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  function handleSelect(id) {
    selectNotification(id);

    if (SHELL_CONFIG.notificationPagesReady) {
      onClose();
    }
  }

  return (
    <motion.section
      id="spl-notification-panel"
      aria-label="Notification center"
      initial={
        animationsEnabled
          ? {
              opacity: 0,
              y: -8,
              scale: 0.97,
            }
          : false
      }
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
      }}
      exit={{
        opacity: 0,
        scale: animationsEnabled ? 0.97 : 1,
      }}
      transition={{
        duration: animationsEnabled ? 0.22 : 0,
      }}
      className="fixed right-3 z-[80] w-[calc(100%-24px)] max-w-[400px] overflow-hidden rounded-[26px] border backdrop-blur-2xl sm:right-6"
      style={{
        top: "calc(env(safe-area-inset-top, 0px) + 76px)",

        background: "var(--app-surface)",

        borderColor: "var(--app-gold-border)",

        boxShadow:
          "var(--app-shadow), var(--app-gold-shadow)",
      }}
    >
      <div
        className="flex items-center justify-between gap-3 border-b p-4"
        style={{
          borderColor: "var(--app-border)",
        }}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex size-11 shrink-0 items-center justify-center rounded-2xl"
            style={{
              background: "var(--gold-gradient)",
              color: "#08090b",
            }}
          >
            <BellRing
              size={21}
              aria-hidden="true"
            />
          </div>

          <div>
            <h2 className="text-sm font-bold sm:text-base">
              Notifications
            </h2>

            <p className="app-muted mt-1 text-xs">
              {unreadCount} unread notifications
            </p>
          </div>
        </div>

        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close notifications"
          className="icon-button shrink-0"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <span className="app-muted text-xs">
          Recent activity
        </span>

        <button
          type="button"
          disabled={!ready || unreadCount === 0}
          onClick={markAllRead}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold disabled:opacity-40"
          style={{
            color: "var(--app-accent)",
          }}
        >
          <CheckCheck size={15} />

          Mark all read
        </button>
      </div>

      <div className="max-h-[min(48dvh,420px)] space-y-2 overflow-y-auto px-3 pb-3">
        {!ready ? (
          <div
            role="status"
            className="flex items-center justify-center gap-3 py-8"
          >
            <span
              className="loading-spinner"
              aria-hidden="true"
            />

            <span className="app-muted text-xs">
              Loading notifications...
            </span>
          </div>
        ) : recentNotifications.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-10 text-center">
            <div
              className="mb-4 flex size-16 items-center justify-center rounded-3xl border"
              style={{
                background: "var(--app-highlight)",
                borderColor: "var(--app-gold-border)",
                color: "var(--app-accent)",
              }}
            >
              <BellOff size={27} />
            </div>

            <p className="text-sm font-semibold">
              You're all caught up
            </p>

            <p className="app-muted mt-2 text-xs leading-relaxed">
              Market alerts and application notices
              will appear here.
            </p>
          </div>
        ) : (
          recentNotifications
            .slice(
              0,
              SHELL_CONFIG.maximumRecentNotifications
            )
            .map((notification) => (
              <NotificationPreviewRow
                key={notification.id}
                notification={notification}
                onSelect={handleSelect}
              />
            ))
        )}
      </div>

      <div
        className="border-t p-3"
        style={{
          borderColor: "var(--app-border)",
        }}
      >
        {SHELL_CONFIG.notificationPagesReady ? (
          <Link
            href="/notifications"
            onClick={onClose}
            className="gold-button flex w-full items-center justify-center rounded-xl px-4 py-3 text-xs font-semibold"
          >
            View all notifications
          </Link>
        ) : (
          <p className="app-muted py-2 text-center text-[11px]">
            Local notifications · Foreground monitoring
          </p>
        )}
      </div>
    </motion.section>
  );
}

// ==========================================
// 10. GLOBAL NOTIFICATION BELL
// ==========================================

function NotificationBell({
  floating = false,
}) {
  const pathname = usePathname();

  const {
    feedback,
    animationsEnabled,
  } = useAppPreferences();

  const {
    ready,
    unreadCount,
    unreadBadge,
    hasUnread,
  } = useNotifications();

  const [open, setOpen] =
    useState(false);

  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  function closePanel() {
    setOpen(false);

    triggerRef.current
      ?.querySelector("button")
      ?.focus();
  }

  function togglePanel() {
    void feedback("click");

    setOpen((previous) => !previous);
  }

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    function handlePointer(event) {
      if (
        !containerRef.current?.contains(
          event.target
        )
      ) {
        setOpen(false);
      }
    }

    function handleKeyboard(event) {
      if (event.key === "Escape") {
        setOpen(false);

        triggerRef.current
          ?.querySelector("button")
          ?.focus();
      }
    }

    document.addEventListener(
      "pointerdown",
      handlePointer
    );

    document.addEventListener(
      "keydown",
      handleKeyboard
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handlePointer
      );

      document.removeEventListener(
        "keydown",
        handleKeyboard
      );
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className={
        floating
          ? "fixed right-4 z-[50] lg:right-8"
          : "relative"
      }
      style={
        floating
          ? {
              bottom:
                "calc(6.5rem + env(safe-area-inset-bottom, 0px))",
            }
          : undefined
      }
    >
      <div ref={triggerRef}>
        <HeaderAction
          icon={hasUnread ? BellRing : Bell}
          label={`Notifications, ${unreadCount} unread`}
          active={open || hasUnread}
          disabled={!ready}
          onClick={togglePanel}
          aria-expanded={open}
          aria-controls={
            open
              ? "spl-notification-panel"
              : undefined
          }
          className={
            floating
              ? "size-12 rounded-2xl shadow-xl"
              : ""
          }
        >
          {hasUnread && (
            <motion.span
              initial={
                animationsEnabled
                  ? { scale: 0.6 }
                  : false
              }
              animate={{ scale: 1 }}
              className="pointer-events-none absolute -right-1.5 -top-1.5 flex min-h-[18px] min-w-[18px] items-center justify-center rounded-full border px-1 text-[9px] font-bold"
              style={{
                background: "var(--gold-gradient)",
                color: "#08090b",
                borderColor: "var(--app-background)",
              }}
              aria-hidden="true"
            >
              {unreadBadge}
            </motion.span>
          )}
        </HeaderAction>
      </div>

      <AnimatePresence>
        {open && (
          <NotificationPanel
            key="notification-panel"
            onClose={closePanel}
            animationsEnabled={animationsEnabled}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ==========================================
// 11. ADVANCED GLOBAL HEADER
// ==========================================

function GlobalHeader() {
  const {
    preferences,
    capabilities,
    ready,
    toggleTheme,
    togglePrivacyMode,
    setCurrency,
    setSound,
    feedback,
  } = useAppPreferences();

  const ThemeIcon =
    preferences.theme === "dark"
      ? Sun
      : Moon;

  const PrivacyIcon =
    preferences.privacyMode
      ? EyeOff
      : Eye;

  const SoundIcon =
    preferences.sound
      ? Volume2
      : VolumeX;

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-2xl"
      style={{
        background:
          "color-mix(in srgb, var(--app-background) 90%, transparent)",

        borderColor: "var(--app-border)",

        paddingTop:
          "env(safe-area-inset-top, 0px)",
      }}
    >
      <div
        className="mx-auto w-full px-3 sm:px-6 lg:px-8"
        style={{
          maxWidth:
            SHELL_CONFIG.maxContentWidth,
        }}
      >
        <div className="flex min-h-[70px] items-center justify-between gap-2 sm:min-h-[82px]">
          <ShellBrand
            onClick={() => {
              void feedback("navigation");
            }}
          />

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <HeaderAction
              icon={SoundIcon}
              label={
                preferences.sound
                  ? "Disable sound effects"
                  : "Enable sound effects"
              }
              active={preferences.sound}
              pressed={preferences.sound}
              disabled={
                !ready ||
                !capabilities.audio
              }
              onClick={() => {
                setSound(!preferences.sound);
              }}
              className="hidden sm:flex"
            />

            <HeaderAction
              icon={PrivacyIcon}
              label={
                preferences.privacyMode
                  ? "Show financial balances"
                  : "Hide financial balances"
              }
              active={preferences.privacyMode}
              pressed={preferences.privacyMode}
              disabled={!ready}
              onClick={() => {
                void feedback("click");

                togglePrivacyMode();
              }}
            />

            <HeaderAction
              icon={ThemeIcon}
              label={
                preferences.theme === "dark"
                  ? "Switch to light theme"
                  : "Switch to dark theme"
              }
              disabled={!ready}
              onClick={() => {
                void feedback("click");

                toggleTheme();
              }}
            />

            {SHELL_CONFIG.showNotifications && (
              <NotificationBell />
            )}

            <Link
              href="/settings"
              aria-label="Open settings"
              title="Settings"
              onClick={() => {
                void feedback("navigation");
              }}
              className="hidden size-11 items-center justify-center rounded-xl border sm:flex"
              style={{
                background: "var(--app-surface)",
                borderColor: "var(--app-border)",
                color: "var(--app-accent)",
              }}
            >
              <Settings size={20} />
            </Link>
          </div>
        </div>

        <div
          className="flex min-h-[49px] items-center justify-between gap-3 border-t py-2"
          style={{
            borderColor: "var(--app-border)",
          }}
        >
          {SHELL_CONFIG.showMarketStatus && (
            <ShellMarketStatus />
          )}

          <div className="ml-auto flex items-center gap-2">
            {preferences.privacyMode && (
              <ShieldCheck
                size={15}
                aria-label="Privacy mode enabled"
                style={{
                  color: "var(--app-accent)",
                }}
              />
            )}

            <span className="app-muted hidden text-xs sm:inline">
              Currency
            </span>

            <HeaderCurrencySelector
              value={preferences.currency}
              disabled={!ready}
              onChange={(currency) => {
                if (
                  currency === preferences.currency
                ) {
                  return;
                }

                void feedback("click");

                setCurrency(currency);
              }}
            />
          </div>
        </div>
      </div>
    </header>
  );
}

// ==========================================
// 12. ADVANCED PAGE TRANSITION
// ==========================================

function PageTransition({
  children,
  pathname,
  enabled,
}) {
  return (
    <motion.div
      key={pathname}
      initial={
        enabled
          ? {
              opacity: 0,
              y: 8,
            }
          : false
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: enabled ? 0.28 : 0,

        ease: [
          0.22,
          1,
          0.36,
          1,
        ],
      }}
      className="min-w-0"
    >
      {children}
    </motion.div>
  );
}

// ==========================================
// 13. ACCESSIBILITY SKIP LINK
// ==========================================

function SkipLink() {
  return (
    <a
      href="#app-content"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:px-4 focus:py-3"
      style={{
        background: "var(--app-accent)",
        color: "#08090b",
      }}
    >
      Skip to page content
    </a>
  );
}

// ==========================================
// 14. GLOBAL APPLICATION FOOTER
// ==========================================

function ShellFooter() {
  return (
    <footer
      className="app-muted mx-auto px-4 py-6 text-center text-[11px] sm:px-6"
      style={{
        maxWidth:
          SHELL_CONFIG.maxContentWidth,
      }}
    >
      <div
        className="mb-4 border-t"
        style={{
          borderColor: "var(--app-border)",
        }}
      />

      <p>
        SPL Tradex Pro
        {" • "}
        Premium Edition
      </p>

      <p className="mt-1">
        Version {APP_CONFIG.version}
        {" • "}
        Crypto & Forex
      </p>

      <p className="mt-2">
        Development environment.
        Market data is illustrative.
      </p>
    </footer>
  );
}

// ==========================================
// 15. FULL-SCREEN AUTHENTICATION SHELL
//
// No dashboard header.
// No bottom navigation.
// No desktop sidebar.
// No notification bell.
// No financial notification toasts.
// ==========================================

function AuthenticationShell({
  children,
  pathname,
  animationsEnabled,
  compactMode,
}) {
  return (
    <div
      data-app-shell="v4"
      data-shell-mode="authentication"
      data-density={
        compactMode
          ? "compact"
          : "comfortable"
      }
      className="relative min-h-dvh w-full overflow-x-hidden"
      style={{
        background: "var(--app-background)",

        color: "var(--app-text)",

        paddingTop:
          "env(safe-area-inset-top, 0px)",

        paddingBottom:
          "env(safe-area-inset-bottom, 0px)",

        paddingLeft:
          "env(safe-area-inset-left, 0px)",

        paddingRight:
          "env(safe-area-inset-right, 0px)",
      }}
    >
      <SkipLink />

      <div
        id="app-content"
        tabIndex={-1}
        className="mx-auto flex min-h-dvh w-full flex-col justify-center outline-none"
        style={{
          maxWidth:
            SHELL_CONFIG.maxContentWidth,
        }}
      >
        <PageTransition
          pathname={pathname}
          enabled={animationsEnabled}
        >
          {children}
        </PageTransition>
      </div>
    </div>
  );
}

// ==========================================
// 16. PUBLIC INFORMATION SHELL
// ==========================================

function PublicInformationShell({
  children,
  pathname,
  animationsEnabled,
}) {
  return (
    <div
      data-app-shell="v4"
      data-shell-mode="public"
      className="min-h-dvh w-full"
      style={{
        background: "var(--app-background)",
        color: "var(--app-text)",
      }}
    >
      <SkipLink />

      <header
        className="flex items-center justify-between gap-3 border-b p-4 sm:px-8"
        style={{
          borderColor: "var(--app-border)",
        }}
      >
        <ShellBrand />

        <Link
          href="/login"
          className="glass-button rounded-xl px-4 py-3 text-xs font-semibold"
        >
          Sign in
        </Link>
      </header>

      <div
        id="app-content"
        tabIndex={-1}
        className="mx-auto min-w-0 outline-none"
        style={{
          maxWidth:
            SHELL_CONFIG.maxContentWidth,
        }}
      >
        <PageTransition
          pathname={pathname}
          enabled={animationsEnabled}
        >
          {children}
        </PageTransition>
      </div>

      <ShellFooter />
    </div>
  );
}

// ==========================================
// 17. AUTHENTICATION LOADING SCREEN
//
// Never render dashboard children while
// the account session is being verified.
// ==========================================

function AuthenticationGate({
  unavailable = false,
  onRetry,
  retrying = false,
}) {
  return (
    <div
      data-app-shell="v4"
      data-shell-mode="authentication-gate"
      className="flex min-h-dvh w-full items-center justify-center p-6"
      style={{
        background: "var(--app-background)",
        color: "var(--app-text)",
      }}
    >
      <div className="w-full max-w-sm space-y-5 text-center">

        <div
          className="mx-auto flex size-20 items-center justify-center rounded-3xl"
          style={{
            background:
              "linear-gradient(145deg, #fff0b5, #efc872, #d4af37, #9e6e22)",

            color: "#08090b",

            boxShadow:
              "0 8px 35px rgba(212,175,55,0.2)",
          }}
        >
          <ShieldCheck size={38} />
        </div>

        <h1 className="text-2xl font-bold">
          SPL Tradex{" "}
          <span className="gold-text">
            Pro
          </span>
        </h1>

        {unavailable ? (
          <div
            role="alert"
            className="premium-card space-y-4 rounded-2xl p-5"
          >
            <AlertCircle
              size={25}
              className="mx-auto text-amber-500"
            />

            <p className="font-semibold">
              Session verification unavailable
            </p>

            <p className="app-muted text-xs leading-relaxed">
              Your account session could not be
              verified. Retry or return to login.
            </p>

            <button
              type="button"
              disabled={retrying}
              onClick={onRetry}
              className="gold-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:opacity-50"
            >
              {retrying && (
                <LoaderCircle
                  size={17}
                  className="motion-safe:animate-spin"
                />
              )}

              {retrying
                ? "Checking session..."
                : "Retry verification"}
            </button>

            <Link
              href="/login"
              className="glass-button flex min-h-12 items-center justify-center rounded-xl"
            >
              Return to login
            </Link>
          </div>
        ) : (
          <div
            role="status"
            aria-live="polite"
            className="space-y-4"
          >
            <LoaderCircle
              size={25}
              className="mx-auto text-gold motion-safe:animate-spin"
            />

            <p className="app-muted text-sm">
              Verifying your account session...
            </p>
          </div>
        )}

        <p className="text-[10px] tracking-[0.2em] text-gold">
          CRYPTO · FOREX
        </p>
      </div>
    </div>
  );
}

// ==========================================
// 18. CLIENT-SIDE AUTHENTICATION ROUTING
//
// This is an additional UI protection.
// Server proxy and database authorization
// remain independently required.
// ==========================================

function getRequiredAuthRoute(auth) {
  if (
    !auth.ready ||
    auth.isInitializing ||
    auth.isVerifying ||
    auth.isBusy
  ) {
    return null;
  }

  if (
    auth.hasVerifiedIdentity &&
    auth.requiresMfa
  ) {
    return "/auth/mfa";
  }

  if (
    auth.hasVerifiedIdentity &&
    auth.recoveryMode
  ) {
    return "/reset-password";
  }

  if (
    auth.hasVerifiedIdentity &&
    auth.requiresEmailVerification
  ) {
    return "/verify-email";
  }

  if (!auth.hasVerifiedIdentity) {
    return "/login";
  }

  return null;
}

// ==========================================
// 19. AUTHENTICATED DASHBOARD SHELL
// ==========================================

function DashboardShell({
  children,
  pathname,
  preferences,
  animationsEnabled,
}) {
  const isHome =
    pathname === "/";

  const showHeader =
    SHELL_CONFIG.showGlobalHeader &&
    (
      !isHome ||
      SHELL_CONFIG.showGlobalHeaderOnHome
    );

  return (
    <div
      id="home"
      data-app-shell="v4"
      data-shell-mode="dashboard"
      data-density={
        preferences.compactMode
          ? "compact"
          : "comfortable"
      }
      className="relative min-h-dvh w-full pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-0 lg:pl-28"
      style={{
        background: "var(--app-background)",
        color: "var(--app-text)",
      }}
    >
      <SkipLink />

      <BottomNavigation />

      {showHeader && (
        <GlobalHeader />
      )}

      {!showHeader &&
        SHELL_CONFIG.showNotifications && (
          <NotificationBell floating />
        )}

      <NotificationToast
        navigationEnabled={
          SHELL_CONFIG.notificationPagesReady
        }
      />

      <div
        id="app-content"
        tabIndex={-1}
        className="mx-auto min-w-0 outline-none"
        style={{
          maxWidth:
            SHELL_CONFIG.maxContentWidth,

          scrollMarginTop:
            showHeader
              ? "150px"
              : "0px",
        }}
      >
        <PageTransition
          pathname={pathname}
          enabled={animationsEnabled}
        >
          {children}
        </PageTransition>
      </div>

      <ShellFooter />
    </div>
  );
}

// ==========================================
// 20. MAIN APPLICATION SHELL V4
// ==========================================

export default function AppShell({
  children,
}) {
  const router = useRouter();

  const pathname =
    normalizePathname(
      usePathname() || "/"
    );

  const auth = useAuth();

  const {
    ready,
    preferences,
    animationsEnabled,
  } = useAppPreferences();

  const [retrying, setRetrying] =
    useState(false);

  const retryLock = useRef(false);

  const isAuthPage =
    isAuthenticationRoute(pathname);

  const isPublicPage =
    isPublicInformationRoute(pathname);

  const requiresAuthentication =
    SHELL_CONFIG.requireAuthenticatedDashboard &&
    !isAuthPage &&
    !isPublicPage;

  const enableMotion =
    Boolean(
      ready && animationsEnabled
    );

  const authChecking =
    !auth.ready ||
    auth.isInitializing ||
    auth.isVerifying ||
    auth.isBusy;

  const accountAccessConfirmed =
    Boolean(
      auth.ready &&
      auth.isAuthenticated &&
      auth.hasVerifiedIdentity &&
      auth.canAccessAccount &&
      auth.emailVerified &&
      !auth.requiresMfa &&
      !auth.requiresEmailVerification &&
      !auth.recoveryMode
    );

  const requiredAuthRoute =
    requiresAuthentication
      ? getRequiredAuthRoute(auth)
      : null;

  // ========================================
  // 21. AUTHENTICATION REDIRECT
  // ========================================

  useEffect(() => {
    if (
      !requiresAuthentication ||
      authChecking ||
      accountAccessConfirmed ||
      !requiredAuthRoute
    ) {
      return;
    }

    if (
      requiredAuthRoute === "/login"
    ) {
      const next =
        pathname === "/settings"
          ? "/settings"
          : "/";

      const params =
        new URLSearchParams({
          next,
        });

      router.replace(
        `/login?${params.toString()}`
      );

      return;
    }

    router.replace(
      requiredAuthRoute
    );

  }, [
    requiresAuthentication,
    authChecking,
    accountAccessConfirmed,
    requiredAuthRoute,
    pathname,
    router,
  ]);

  // ========================================
  // 22. SESSION RETRY
  // ========================================

  async function handleRetry() {
    if (retryLock.current) {
      return;
    }

    retryLock.current = true;

    setRetrying(true);

    try {
      await auth.synchronizeAuth({
        force: true,
      });

    } catch {
      // AuthContext manages verification
      // errors. Never unlock the dashboard
      // because a retry has failed.

    } finally {
      retryLock.current = false;

      setRetrying(false);
    }
  }

  // ========================================
  // 23. SELECT CORRECT APPLICATION LAYOUT
  // ========================================

  let content;

  if (isAuthPage) {
    content = (
      <AuthenticationShell
        pathname={pathname}
        animationsEnabled={enableMotion}
        compactMode={preferences.compactMode}
      >
        {children}
      </AuthenticationShell>
    );

  } else if (isPublicPage) {
    content = (
      <PublicInformationShell
        pathname={pathname}
        animationsEnabled={enableMotion}
      >
        {children}
      </PublicInformationShell>
    );

  } else if (
    requiresAuthentication &&
    (
      authChecking ||
      !accountAccessConfirmed
    )
  ) {
    content = (
      <AuthenticationGate
        unavailable={
          !authChecking &&
          !requiredAuthRoute &&
          !accountAccessConfirmed
        }
        retrying={retrying}
        onRetry={handleRetry}
      />
    );

  } else {
    content = (
      <DashboardShell
        pathname={pathname}
        preferences={preferences}
        animationsEnabled={enableMotion}
      >
        {children}
      </DashboardShell>
    );
  }

  // ========================================
  // 24. GLOBAL MOTION AND SPLASH EXPERIENCE
  // ========================================

  return (
    <MotionConfig
      reducedMotion={
        enableMotion
          ? "user"
          : "always"
      }
    >
      <SplashScreen />

      {content}
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL APPLICATION SHELL V4
// ==========================================

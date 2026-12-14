
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL APPLICATION SHELL
// VERSION 3.0
// ==========================================

import {
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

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
} from "lucide-react";

import BottomNavigation from "./BottomNavigation";
import SplashScreen from "./SplashScreen";

import NotificationToast from
  "./ui/NotificationToast";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import {
  useNotifications,
} from "@/context/NotificationContext";

import {
  APP_CONFIG,
  CURRENCIES,
  CURRENCY_DETAILS,
} from "@/lib/app-config";

// ==========================================
// 01. APPLICATION SHELL CONFIGURATION
// ==========================================

const SHELL_CONFIG = Object.freeze({
  version: 3,

  showGlobalHeaderOnHome: false,

  showGlobalHeader: true,

  showMarketStatus: true,

  showNotifications: true,

  notificationPagesReady: false,

  maximumRecentNotifications: 5,

  maxContentWidth: "1600px",
});

// ==========================================
// 02. NOTIFICATION CATEGORY STYLES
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
// 03. PREMIUM BRAND LOGO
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
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12"
        style={{
          background:
            "linear-gradient(145deg, #fff0b5 0%, #efc872 30%, #d4af37 65%, #9e6e22 100%)",

          boxShadow:
            "0 4px 18px rgba(212,175,55,0.18)",
        }}
      >
        <svg
          viewBox="0 0 40 40"
          className="h-8 w-8 sm:h-9 sm:w-9"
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
// 04. PREMIUM HEADER ACTION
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
        relative
        flex
        h-10
        w-10
        shrink-0
        items-center
        justify-center
        rounded-xl
        border
        transition-colors
        disabled:opacity-40
        sm:h-11
        sm:w-11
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
// 05. GLOBAL CURRENCY SELECTOR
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
        className="
          h-9
          appearance-none
          rounded-xl
          bg-transparent
          pl-3
          pr-8
          text-xs
          font-semibold
        "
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
// 06. MARKET CONNECTION STATUS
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
// 07. NOTIFICATION PREVIEW ROW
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
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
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
          className="mt-2 h-2 w-2 shrink-0 rounded-full"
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
// 08. GLOBAL NOTIFICATION PANEL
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
      className="
        fixed
        right-3
        z-[80]
        w-[calc(100%-24px)]
        max-w-[400px]
        overflow-hidden
        rounded-[26px]
        border
        backdrop-blur-2xl
        sm:right-6
      "
      style={{
        top: "calc(env(safe-area-inset-top, 0px) + 76px)",

        background: "var(--app-surface)",

        borderColor: "var(--app-gold-border)",

        boxShadow:
          "var(--app-shadow), var(--app-gold-shadow)",
      }}
    >
      {/* PANEL HEADER */}

      <div
        className="flex items-center justify-between gap-3 border-b p-4"
        style={{
          borderColor: "var(--app-border)",
        }}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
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
          <X
            size={18}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* MARK ALL AS READ */}

      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <span className="app-muted text-xs">
          Recent activity
        </span>

        <button
          type="button"
          disabled={!ready || unreadCount === 0}
          onClick={markAllRead}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold"
          style={{
            color: "var(--app-accent)",
          }}
        >
          <CheckCheck
            size={15}
            aria-hidden="true"
          />

          Mark all read
        </button>
      </div>

      {/* NOTIFICATION LIST */}

      <div
        className="max-h-[min(48dvh,420px)] space-y-2 overflow-y-auto px-3 pb-3"
      >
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
              className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl border"
              style={{
                background: "var(--app-highlight)",
                borderColor: "var(--app-gold-border)",
                color: "var(--app-accent)",
              }}
            >
              <BellOff
                size={27}
                aria-hidden="true"
              />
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

      {/* PANEL FOOTER */}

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
// 09. GLOBAL NOTIFICATION BELL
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

  // Close when navigating to another page.

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Outside click and Escape support.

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
              ? "h-12 w-12 rounded-2xl shadow-xl"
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
              className="
                pointer-events-none
                absolute
                -right-1.5
                -top-1.5
                flex
                min-h-[18px]
                min-w-[18px]
                items-center
                justify-center
                rounded-full
                border
                px-1
                text-[9px]
                font-bold
              "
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
// 10. ADVANCED GLOBAL HEADER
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

  function handleThemeChange() {
    void feedback("click");
    toggleTheme();
  }

  function handlePrivacyChange() {
    void feedback("click");
    togglePrivacyMode();
  }

  function handleCurrencyChange(currency) {
    if (
      currency === preferences.currency
    ) {
      return;
    }

    void feedback("click");

    setCurrency(currency);
  }

  function handleSoundChange() {
    if (!capabilities.audio) return;

    setSound(!preferences.sound);
  }

  return (
    <header
      className="
        sticky
        top-0
        z-30
        border-b
        backdrop-blur-2xl
      "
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
        {/* MAIN HEADER ROW */}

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
              onClick={handleSoundChange}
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
              onClick={handlePrivacyChange}
            />

            <HeaderAction
              icon={ThemeIcon}
              label={
                preferences.theme === "dark"
                  ? "Switch to light theme"
                  : "Switch to dark theme"
              }
              disabled={!ready}
              onClick={handleThemeChange}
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
              className="
                hidden
                h-11
                w-11
                items-center
                justify-center
                rounded-xl
                border
                sm:flex
              "
              style={{
                background: "var(--app-surface)",
                borderColor: "var(--app-border)",
                color: "var(--app-accent)",
              }}
            >
              <Settings
                size={20}
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        {/* MARKET AND CURRENCY ROW */}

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
              onChange={handleCurrencyChange}
              disabled={!ready}
            />
          </div>
        </div>
      </div>
    </header>
  );
}

// ==========================================
// 11. ADVANCED PAGE TRANSITION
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
// 12. GLOBAL APPLICATION FOOTER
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
// 13. MAIN APPLICATION SHELL
// ==========================================

export default function AppShell({
  children,
}) {
  const pathname =
    usePathname() || "/";

  const {
    ready,
    preferences,
    animationsEnabled,
  } = useAppPreferences();

  const isHome =
    pathname === "/";

  const showHeader =
    SHELL_CONFIG.showGlobalHeader &&
    (
      !isHome ||
      SHELL_CONFIG.showGlobalHeaderOnHome
    );

  const enableMotion =
    ready && animationsEnabled;

  return (
    <MotionConfig
      reducedMotion={
        enableMotion
          ? "user"
          : "always"
      }
    >
      <div
        id="home"
        data-app-shell="v3"
        data-density={
          preferences.compactMode
            ? "compact"
            : "comfortable"
        }
        className="
          relative
          min-h-dvh
          w-full
          pb-[calc(6.5rem+env(safe-area-inset-bottom))]
          lg:pb-0
          lg:pl-28
        "
        style={{
          background: "var(--app-background)",
          color: "var(--app-text)",
        }}
      >
        {/* ACCESSIBILITY SKIP LINK */}

        <a
          href="#app-content"
          className="
            sr-only
            focus:not-sr-only
            focus:fixed
            focus:left-4
            focus:top-4
            focus:z-[100]
            focus:rounded-xl
            focus:px-4
            focus:py-3
          "
          style={{
            background: "var(--app-accent)",
            color: "#08090b",
          }}
        >
          Skip to page content
        </a>

        {/* GLOBAL SPLASH SCREEN */}

        <SplashScreen />

        {/* GLOBAL NAVIGATION */}

        <BottomNavigation />

        {/* GLOBAL HEADER */}

        {showHeader && (
          <GlobalHeader />
        )}

        {/* HOME DASHBOARD NOTIFICATION ACCESS */}

        {!showHeader &&
          SHELL_CONFIG.showNotifications && (
            <NotificationBell floating />
          )}

        {/* GLOBAL PREMIUM NOTIFICATION TOAST */}

        <NotificationToast
          navigationEnabled={
            SHELL_CONFIG.notificationPagesReady
          }
        />

        {/* RESPONSIVE PAGE CONTENT */}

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
            enabled={enableMotion}
          >
            {children}
          </PageTransition>
        </div>

        {/* GLOBAL APPLICATION FOOTER */}

        <ShellFooter />
      </div>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL APPLICATION SHELL V3
// ==========================================


"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL NAVIGATION SYSTEM
// VERSION 2.0
// ==========================================

import {
  useEffect,
  useState,
} from "react";

import Link from "next/link";

import {
  usePathname,
} from "next/navigation";

import {
  motion,
  MotionConfig,
} from "motion/react";

import {
  House,
  TrendingUp,
  ArrowLeftRight,
  Wallet,
  Settings,
  Moon,
  Sun,
  LockKeyhole,
  ChartCandlestick,
} from "lucide-react";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. CENTRAL NAVIGATION CONFIGURATION
// ==========================================

const NAVIGATION_ITEMS = [
  {
    id: "home",
    label: "Home",
    icon: House,
    href: "/",
    enabled: true,
  },

  {
    id: "markets",
    label: "Markets",
    icon: TrendingUp,
    href: "/#markets",
    enabled: true,
  },

  {
    id: "trade",
    label: "Trade",
    icon: ArrowLeftRight,
    href: "/trade",
    enabled: false,
  },

  {
    id: "wallet",
    label: "Wallet",
    icon: Wallet,
    href: "/wallet",
    enabled: false,
  },

  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    href: "/settings",
    enabled: true,
  },
];

// ==========================================
// 02. NAVIGATION ROUTE MATCHING
// ==========================================

function getActiveNavigation(
  pathname,
  hash
) {
  if (
    pathname === "/markets" ||
    pathname.startsWith("/markets/")
  ) {
    return "markets";
  }

  if (
    pathname === "/trade" ||
    pathname.startsWith("/trade/")
  ) {
    return "trade";
  }

  if (
    pathname === "/wallet" ||
    pathname.startsWith("/wallet/")
  ) {
    return "wallet";
  }

  if (
    pathname === "/settings" ||
    pathname.startsWith("/settings/")
  ) {
    return "settings";
  }

  if (
    pathname === "/" &&
    hash === "#markets"
  ) {
    return "markets";
  }

  return pathname === "/"
    ? "home"
    : null;
}

// ==========================================
// 03. PREMIUM NAVIGATION ITEM
// ==========================================

function NavigationItem({
  item,
  active,
  animationsEnabled,
  onNavigate,
}) {
  const Icon = item.icon;

  const baseClass =
    "relative isolate flex min-h-[64px] min-w-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl px-1 py-2 text-[10px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-accent)] sm:text-xs";

  const content = (
    <>
      {/* Animated active background */}

      {active && (
        <motion.span
          layoutId={
            animationsEnabled
              ? "spl-navigation-active"
              : undefined
          }
          initial={false}
          transition={
            animationsEnabled
              ? {
                  type: "spring",
                  stiffness: 380,
                  damping: 32,
                }
              : { duration: 0 }
          }
          className="pointer-events-none absolute inset-0 -z-10 rounded-2xl border"
          style={{
            background:
              "color-mix(in srgb, var(--app-accent) 12%, transparent)",

            borderColor:
              "color-mix(in srgb, var(--app-accent) 24%, transparent)",
          }}
        />
      )}

      {/* Navigation icon */}

      <motion.span
        initial={false}
        animate={{
          scale:
            active && animationsEnabled
              ? 1.08
              : 1,

          y:
            active && animationsEnabled
              ? -1
              : 0,
        }}
        transition={{
          duration:
            animationsEnabled ? 0.2 : 0,
        }}
        className="relative flex items-center justify-center"
      >
        <Icon
          size={22}
          strokeWidth={active ? 2.2 : 1.7}
          aria-hidden="true"
        />

        {!item.enabled && (
          <LockKeyhole
            size={10}
            className="absolute -right-2 -top-1"
            aria-hidden="true"
          />
        )}
      </motion.span>

      {/* Navigation label */}

      <span className="max-w-full truncate">
        {item.label}
      </span>

      {/* Golden active indicator */}

      <span
        aria-hidden="true"
        className="h-[3px] w-4 rounded-full"
        style={{
          background: active
            ? "var(--app-accent)"
            : "transparent",

          boxShadow: active
            ? "0 0 9px var(--app-accent)"
            : "none",
        }}
      />
    </>
  );

  // Upcoming pages remain disabled.
  // This prevents navigation to missing routes.

  if (!item.enabled) {
    return (
      <button
        type="button"
        disabled
        aria-label={`${item.label}, coming soon`}
        title={`${item.label} — Coming soon`}
        className={`${baseClass} cursor-not-allowed opacity-40`}
        style={{
          color: "var(--app-text)",
        }}
      >
        {content}
      </button>
    );
  }

  return (
    <Link
      href={item.href}
      aria-current={
        active
          ? item.id === "markets" &&
            item.href.includes("#")
            ? "location"
            : "page"
          : undefined
      }
      className={`${baseClass} transition-colors`}
      style={{
        color: active
          ? "var(--app-accent)"
          : "var(--app-text)",
      }}
      onClick={(event) => {
        if (
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0
        ) {
          return;
        }

        onNavigate(item);
      }}
    >
      {content}
    </Link>
  );
}

// ==========================================
// 04. GLOBAL NAVIGATION COMPONENT
// ==========================================

export default function BottomNavigation() {
  const pathname = usePathname() || "/";

  const {
    preferences,
    animationsEnabled,
    toggleTheme,
    feedback,
  } = useAppPreferences();

  const [hash, setHash] = useState("");

  // ========================================
  // 05. SYNCHRONIZE URL HASH
  // ========================================

  useEffect(() => {
    function synchronizeHash() {
      setHash(window.location.hash);
    }

    synchronizeHash();

    window.addEventListener(
      "hashchange",
      synchronizeHash
    );

    window.addEventListener(
      "popstate",
      synchronizeHash
    );

    return () => {
      window.removeEventListener(
        "hashchange",
        synchronizeHash
      );

      window.removeEventListener(
        "popstate",
        synchronizeHash
      );
    };
  }, [pathname]);

  // ========================================
  // 06. ACTIVE NAVIGATION STATE
  // ========================================

  const activeItem =
    getActiveNavigation(pathname, hash);

  // ========================================
  // 07. NAVIGATION FEEDBACK
  // ========================================

  function handleNavigation(item) {
    if (!item.enabled) return;

    if (item.id !== activeItem) {
      void feedback("navigation");
    }

    const nextHash = item.href.includes("#")
      ? `#${item.href.split("#")[1]}`
      : "";

    setHash(nextHash);
  }

  // ========================================
  // 08. THEME QUICK SWITCH
  // ========================================

  function handleThemeChange() {
    void feedback("click");
    toggleTheme();
  }

  const ThemeIcon =
    preferences.theme === "dark"
      ? Sun
      : Moon;

  // ========================================
  // 09. RESPONSIVE NAVIGATION UI
  // ========================================

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled
          ? "user"
          : "always"
      }
    >
      <nav
        aria-label="Main navigation"
        className="
          fixed
          bottom-[max(12px,env(safe-area-inset-bottom))]
          left-1/2
          z-40
          w-[94%]
          max-w-md
          -translate-x-1/2
          rounded-[26px]
          border
          p-1.5
          backdrop-blur-2xl
          lg:bottom-auto
          lg:left-4
          lg:top-1/2
          lg:w-24
          lg:translate-x-0
          lg:-translate-y-1/2
          lg:p-2
        "
        style={{
          background:
            "color-mix(in srgb, var(--app-surface) 92%, transparent)",

          borderColor:
            "color-mix(in srgb, var(--app-accent) 24%, var(--app-border))",

          boxShadow:
            "0 12px 40px rgba(0,0,0,0.18)",
        }}
      >
        {/* =================================
            10. DESKTOP BRAND MARK
        ================================= */}

        <div className="mb-3 hidden flex-col items-center gap-2 pt-2 lg:flex">
          <Link
            href="/"
            aria-label="SPL Tradex Pro home"
            onClick={() => {
              setHash("");
              void feedback("navigation");
            }}
            className="flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{
              background:
                "linear-gradient(145deg, #fff0b5, #d4af37, #9e6e22)",

              color: "#08090b",

              boxShadow:
                "0 5px 20px rgba(212,175,55,0.2)",
            }}
          >
            <ChartCandlestick
              size={25}
              aria-hidden="true"
            />
          </Link>

          <span
            className="text-[10px] font-bold tracking-widest"
            style={{
              color: "var(--app-accent)",
            }}
          >
            SPL PRO
          </span>

          <div
            className="mt-2 w-full border-t"
            style={{
              borderColor:
                "var(--app-border)",
            }}
          />
        </div>

        {/* =================================
            11. MAIN NAVIGATION ITEMS
        ================================= */}

        <div className="grid grid-cols-5 gap-1 lg:grid-cols-1 lg:gap-2">
          {NAVIGATION_ITEMS.map((item) => (
            <NavigationItem
              key={item.id}
              item={item}
              active={activeItem === item.id}
              animationsEnabled={
                animationsEnabled
              }
              onNavigate={handleNavigation}
            />
          ))}
        </div>

        {/* =================================
            12. DESKTOP QUICK CONTROLS
        ================================= */}

        <div className="mt-3 hidden flex-col items-center gap-3 pb-1 lg:flex">
          <div
            className="w-full border-t"
            style={{
              borderColor:
                "var(--app-border)",
            }}
          />

          <button
            type="button"
            aria-label={
              preferences.theme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"
            }
            title={
              preferences.theme === "dark"
                ? "Premium White"
                : "Black & Ultra Gold"
            }
            onClick={handleThemeChange}
            className="flex h-11 w-11 items-center justify-center rounded-xl border"
            style={{
              color: "var(--app-accent)",

              borderColor:
                "var(--app-border)",

              background:
                "var(--app-background)",
            }}
          >
            <ThemeIcon
              size={20}
              aria-hidden="true"
            />
          </button>

          <span className="app-muted text-[10px]">
            PRO EDITION
          </span>
        </div>
      </nav>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL NAVIGATION SYSTEM
// ==========================================

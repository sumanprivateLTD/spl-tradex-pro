
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED PREMIUM NAVIGATION SYSTEM
// VERSION 3.0
// ==========================================

import Link from "next/link";

import {
  usePathname,
} from "next/navigation";

import {
  motion,
  MotionConfig,
  LayoutGroup,
} from "motion/react";

import {
  House,
  ChartCandlestick,
  ArrowLeftRight,
  Wallet,
  UserRound,
  Moon,
  Sun,
  LockKeyhole,
} from "lucide-react";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. CENTRAL NAVIGATION CONFIGURATION
// ==========================================

const NAVIGATION_CONFIG = Object.freeze({
  version: "3.0",

  homeReady: true,

  marketsReady: true,

  tradeReady: false,

  walletReady: false,

  profileReady: true,
});

// ==========================================
// 02. PERMANENT NAVIGATION STRUCTURE
// ==========================================

const NAVIGATION_ITEMS = [
  {
    id: "home",

    label: "Home",

    icon: House,

    href: "/",

    enabled:
      NAVIGATION_CONFIG.homeReady,
  },

  {
    id: "markets",

    label: "Markets",

    icon: ChartCandlestick,

    href: "/markets",

    enabled:
      NAVIGATION_CONFIG.marketsReady,
  },

  {
    id: "trade",

    label: "Trade",

    icon: ArrowLeftRight,

    href: "/trade",

    enabled:
      NAVIGATION_CONFIG.tradeReady,
  },

  {
    id: "wallet",

    label: "Wallet",

    icon: Wallet,

    href: "/wallet",

    enabled:
      NAVIGATION_CONFIG.walletReady,
  },

  {
    id: "profile",

    label: "Profile",

    icon: UserRound,

    href: "/profile",

    enabled:
      NAVIGATION_CONFIG.profileReady,
  },
];

// ==========================================
// 03. ROUTE MATCHING UTILITIES
// ==========================================

function matchesRoute(
  pathname,
  route
) {
  return (
    pathname === route ||
    pathname.startsWith(`${route}/`)
  );
}

function getActiveNavigation(pathname) {
  if (pathname === "/") {
    return "home";
  }

  if (
    matchesRoute(pathname, "/markets") ||
    matchesRoute(pathname, "/watchlist")
  ) {
    return "markets";
  }

  if (
    matchesRoute(pathname, "/trade")
  ) {
    return "trade";
  }

  if (
    matchesRoute(pathname, "/wallet")
  ) {
    return "wallet";
  }

  if (
    matchesRoute(pathname, "/profile") ||
    matchesRoute(pathname, "/settings") ||
    matchesRoute(pathname, "/portfolio") ||
    matchesRoute(pathname, "/notifications") ||
    matchesRoute(pathname, "/support") ||
    matchesRoute(pathname, "/help") ||
    matchesRoute(pathname, "/partner")
  ) {
    return "profile";
  }

  return null;
}

// ==========================================
// 04. PREMIUM NAVIGATION ITEM
// ==========================================

function NavigationItem({
  item,
  active,
  animationsEnabled,
  onNavigate,
  gold,
  dark,
}) {
  const Icon = item.icon;

  const baseClass = `
    relative
    isolate
    flex
    min-h-[66px]
    min-w-0
    flex-col
    items-center
    justify-center
    gap-1.5
    overflow-hidden
    rounded-[19px]
    px-1
    py-2
    text-[10px]
    font-medium
    outline-none
    transition-colors
    focus-visible:ring-2
    focus-visible:ring-[var(--app-accent)]
    sm:text-xs
  `;

  const content = (
    <>
      {/* PREMIUM ACTIVE BACKGROUND */}

      {active && item.enabled && (
        <motion.span
          layoutId={
            animationsEnabled
              ? "spl-premium-navigation-active"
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
              : {
                  duration: 0,
                }
          }
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 rounded-[19px] border"
          style={{
            background: dark
              ? "linear-gradient(145deg,#efc87220,#efc87208)"
              : "linear-gradient(145deg,#d4af3720,#94651d08)",

            borderColor: `${gold}35`,

            boxShadow: dark
              ? "inset 0 1px 0 #efc87212"
              : "inset 0 1px 0 #ffffff",
          }}
        />
      )}

      {/* PREMIUM ICON CONTAINER */}

      <motion.span
        initial={false}
        animate={{
          scale:
            active &&
            item.enabled &&
            animationsEnabled
              ? 1.1
              : 1,

          y:
            active &&
            item.enabled &&
            animationsEnabled
              ? -1
              : 0,
        }}
        transition={{
          duration:
            animationsEnabled
              ? 0.2
              : 0,
        }}
        className="relative flex size-7 items-center justify-center"
      >
        <Icon
          size={23}
          strokeWidth={
            active ? 2.2 : 1.7
          }
          aria-hidden="true"
        />

        {/* UNAVAILABLE FEATURE LOCK */}

        {!item.enabled && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 flex size-3.5 items-center justify-center rounded-full"
            style={{
              background: dark
                ? "#191a1d"
                : "#ffffff",
            }}
          >
            <LockKeyhole
              size={10}
              strokeWidth={2}
            />
          </span>
        )}

      </motion.span>

      {/* NAVIGATION LABEL */}

      <span className="max-w-full truncate leading-none">
        {item.label}
      </span>

      {/* ULTRA GOLD ACTIVE INDICATOR */}

      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{
          width:
            active && item.enabled
              ? 18
              : 5,

          opacity:
            active && item.enabled
              ? 1
              : 0,
        }}
        transition={{
          duration:
            animationsEnabled
              ? 0.2
              : 0,
        }}
        className="h-[3px] rounded-full"
        style={{
          background: gold,

          boxShadow:
            `0 0 9px ${gold}80`,
        }}
      />

    </>
  );

  // ========================================
  // UNAVAILABLE PAGES
  // ========================================

  if (!item.enabled) {
    return (
      <button
        type="button"
        disabled
        aria-label={`${item.label}, coming soon`}
        title={`${item.label} — Coming soon`}
        className={`${baseClass} cursor-not-allowed opacity-40`}
        style={{
          color: dark
            ? "#f6f4ef"
            : "#17191f",
        }}
      >
        {content}
      </button>
    );
  }

  // ========================================
  // AVAILABLE NAVIGATION ROUTES
  // ========================================

  return (
    <motion.div
      className="min-w-0"
      whileTap={
        animationsEnabled
          ? {
              scale: 0.95,
            }
          : undefined
      }
    >
      <Link
        href={item.href}
        aria-current={
          active
            ? "page"
            : undefined
        }
        className={baseClass}
        style={{
          color: active
            ? gold
            : dark
              ? "#a9abb1"
              : "#62656e",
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
    </motion.div>
  );
}

// ==========================================
// 05. DESKTOP BRAND COMPONENT
// ==========================================

function DesktopBrand({
  gold,
  feedback,
}) {
  return (
    <div className="mb-3 hidden flex-col items-center gap-2 pt-2 lg:flex">

      <Link
        href="/"
        aria-label="SPL Tradex Pro home"
        onClick={() => {
          void feedback("navigation");
        }}
        className="flex size-12 items-center justify-center rounded-2xl border"
        style={{
          background:
            "linear-gradient(145deg,#fff0b5,#d4af37,#9e6e22)",

          borderColor: "#e8c878",

          color: "#08090b",

          boxShadow:
            "0 5px 20px rgba(212,175,55,0.22)",
        }}
      >
        <ChartCandlestick
          size={26}
          strokeWidth={2}
          aria-hidden="true"
        />
      </Link>

      <span
        className="text-[10px] font-bold tracking-widest"
        style={{
          color: gold,
        }}
      >
        SPL PRO
      </span>

      <div
        className="mt-2 w-full border-t"
        style={{
          borderColor: `${gold}25`,
        }}
      />

    </div>
  );
}

// ==========================================
// 06. DESKTOP QUICK THEME CONTROL
// ==========================================

function DesktopThemeControl({
  dark,
  gold,
  toggleTheme,
  feedback,
  animationsEnabled,
}) {
  const ThemeIcon = dark
    ? Sun
    : Moon;

  return (
    <div className="mt-3 hidden flex-col items-center gap-3 pb-1 lg:flex">

      <div
        className="w-full border-t"
        style={{
          borderColor: `${gold}25`,
        }}
      />

      <motion.button
        type="button"
        aria-label={
          dark
            ? "Switch to light theme"
            : "Switch to dark theme"
        }
        title={
          dark
            ? "Premium White & Gold"
            : "Black & Ultra Gold"
        }
        whileTap={
          animationsEnabled
            ? {
                scale: 0.92,
              }
            : undefined
        }
        onClick={() => {
          void feedback("click");

          toggleTheme();
        }}
        className="flex size-11 items-center justify-center rounded-xl border"
        style={{
          color: gold,

          borderColor: `${gold}30`,

          background: dark
            ? "#101113"
            : "#ffffff",
        }}
      >
        <ThemeIcon
          size={21}
          aria-hidden="true"
        />
      </motion.button>

      <span className="app-muted text-[9px] tracking-wider">
        PRO EDITION
      </span>

    </div>
  );
}

// ==========================================
// 07. MAIN NAVIGATION COMPONENT
// ==========================================

export default function BottomNavigation() {
  const pathname =
    usePathname() || "/";

  const {
    preferences,

    animationsEnabled,

    toggleTheme,

    feedback,
  } = useAppPreferences();

  const dark =
    preferences.theme === "dark";

  const gold = dark
    ? "#efc872"
    : "#94651d";

  // ========================================
  // 08. ACTIVE NAVIGATION STATE
  // ========================================

  const activeItem =
    getActiveNavigation(pathname);

  // ========================================
  // 09. NAVIGATION SOUND AND HAPTICS
  // ========================================

  function handleNavigation(item) {
    if (!item.enabled) {
      return;
    }

    if (item.id !== activeItem) {
      void feedback("navigation");
    }
  }

  // ========================================
  // 10. PREMIUM LIQUID GLASS STYLE
  // ========================================

  const navigationStyle = {
    background: dark
      ? "rgba(25,26,29,0.94)"
      : "rgba(255,255,255,0.94)",

    borderColor: `${gold}35`,

    boxShadow: dark
      ? "0 12px 40px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.04)"
      : "0 12px 40px rgba(148,101,29,0.12), inset 0 1px 0 rgba(255,255,255,0.9)",
  };

  // ========================================
  // 11. RESPONSIVE NAVIGATION INTERFACE
  // ========================================

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled
          ? "user"
          : "always"
      }
    >
      <LayoutGroup id="spl-main-navigation">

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
          style={navigationStyle}
        >

          {/* PREMIUM GOLD TOP HIGHLIGHT */}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-10 right-10 top-0 h-px lg:left-3 lg:right-3"
            style={{
              background:
                `linear-gradient(90deg,transparent,${gold}80,transparent)`,
            }}
          />

          {/* DESKTOP BRAND */}

          <DesktopBrand
            gold={gold}
            feedback={feedback}
          />

          {/* PERMANENT MAIN NAVIGATION */}

          <div className="grid grid-cols-5 gap-1 lg:grid-cols-1 lg:gap-2">

            {NAVIGATION_ITEMS.map((item) => (
              <NavigationItem
                key={item.id}
                item={item}
                active={
                  activeItem === item.id
                }
                animationsEnabled={
                  animationsEnabled
                }
                onNavigate={
                  handleNavigation
                }
                gold={gold}
                dark={dark}
              />
            ))}

          </div>

          {/* DESKTOP THEME CONTROL */}

          <DesktopThemeControl
            dark={dark}
            gold={gold}
            toggleTheme={toggleTheme}
            feedback={feedback}
            animationsEnabled={
              animationsEnabled
            }
          />

        </nav>

      </LayoutGroup>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED PREMIUM NAVIGATION V3.0
// ==========================================

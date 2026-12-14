
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL APPLICATION SHELL
// VERSION 2.0
// ==========================================

import Link from "next/link";

import {
  usePathname,
} from "next/navigation";

import {
  motion,
  MotionConfig,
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
} from "lucide-react";

import BottomNavigation from "./BottomNavigation";
import SplashScreen from "./SplashScreen";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import {
  APP_CONFIG,
  CURRENCIES,
  CURRENCY_DETAILS,
} from "@/lib/app-config";

// ==========================================
// 01. APPLICATION SHELL CONFIGURATION
// ==========================================

const SHELL_CONFIG = Object.freeze({
  // Temporary compatibility with old dashboard.
  // Enable after replacing app/page.jsx.

  showGlobalHeaderOnHome: false,

  showGlobalHeader: true,

  showMarketStatus: true,

  maxContentWidth: "1600px",
});

// ==========================================
// 02. PREMIUM BRAND LOGO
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
// 03. GLOBAL HEADER ACTION BUTTON
// ==========================================

function HeaderAction({
  icon: Icon,
  label,
  active = false,
  pressed,
  disabled = false,
  onClick,
  className = "",
}) {
  return (
    <button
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
        outline-none
        transition-colors
        focus-visible:ring-2
        focus-visible:ring-[var(--app-accent)]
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
    </button>
  );
}

// ==========================================
// 04. GLOBAL CURRENCY SELECTOR
// ==========================================

function HeaderCurrencySelector({
  value,
  onChange,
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
        aria-label="Preferred display currency"
        title="Preferred reporting currency"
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
          outline-none
          focus-visible:ring-2
          focus-visible:ring-[var(--app-accent)]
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
// 05. MARKET DATA STATUS
// ==========================================

function ShellMarketStatus() {
  // No verified live data connection yet.
  // Never display a false live indicator.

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
// 06. GLOBAL APPLICATION HEADER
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

  // ========================================
  // 07. QUICK CONTROL HANDLERS
  // ========================================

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

  // ========================================
  // 08. PREMIUM HEADER UI
  // ========================================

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

        borderColor:
          "var(--app-border)",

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
        {/* Main header row */}

        <div className="flex min-h-[70px] items-center justify-between gap-2 sm:min-h-[82px]">
          <ShellBrand
            onClick={() => {
              void feedback("navigation");
            }}
          />

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">

            {/* Sound quick control */}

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

            {/* Privacy quick control */}

            <HeaderAction
              icon={PrivacyIcon}
              label={
                preferences.privacyMode
                  ? "Show financial balances"
                  : "Hide financial balances"
              }
              active={
                preferences.privacyMode
              }
              pressed={
                preferences.privacyMode
              }
              disabled={!ready}
              onClick={handlePrivacyChange}
            />

            {/* Theme quick control */}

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

            {/* Settings shortcut */}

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
                outline-none
                focus-visible:ring-2
                focus-visible:ring-[var(--app-accent)]
                sm:flex
              "
              style={{
                background:
                  "var(--app-surface)",

                borderColor:
                  "var(--app-border)",

                color:
                  "var(--app-accent)",
              }}
            >
              <Settings
                size={20}
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        {/* Market information row */}

        <div
          className="flex min-h-[49px] items-center justify-between gap-3 border-t py-2"
          style={{
            borderColor:
              "var(--app-border)",
          }}
        >
          {SHELL_CONFIG.showMarketStatus && (
            <ShellMarketStatus />
          )}

          <div className="ml-auto flex items-center gap-2">
            <span className="app-muted hidden text-xs sm:inline">
              Currency
            </span>

            <HeaderCurrencySelector
              value={preferences.currency}
              onChange={handleCurrencyChange}
            />
          </div>
        </div>
      </div>
    </header>
  );
}

// ==========================================
// 09. ADVANCED PAGE TRANSITION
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
        duration:
          enabled ? 0.28 : 0,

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
// 10. MAIN APPLICATION SHELL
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

  const isHome = pathname === "/";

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
        data-app-shell="v2"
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
          background:
            "var(--app-background)",

          color:
            "var(--app-text)",
        }}
      >
        {/* =================================
            11. ACCESSIBILITY SKIP LINK
        ================================= */}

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
            background:
              "var(--app-accent)",

            color: "#08090b",
          }}
        >
          Skip to page content
        </a>

        {/* =================================
            12. APPLICATION SPLASH SCREEN
        ================================= */}

        <SplashScreen />

        {/* =================================
            13. GLOBAL PREMIUM NAVIGATION
        ================================= */}

        <BottomNavigation />

        {/* =================================
            14. GLOBAL HEADER
        ================================= */}

        {showHeader && (
          <GlobalHeader />
        )}

        {/* =================================
            15. RESPONSIVE PAGE CONTENT
        ================================= */}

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

        {/* =================================
            16. GLOBAL FOOTER
        ================================= */}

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
              borderColor:
                "var(--app-border)",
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
      </div>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO APPLICATION SHELL
// ==========================================

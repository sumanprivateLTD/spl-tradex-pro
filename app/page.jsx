
"use client";

// SPL TRADEX PRO
// ULTRA PREMIUM HOME DASHBOARD V4.0
// REAL PROVIDER MARKET DATA INTEGRATION

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import Link from "next/link";

import {
  motion,
  MotionConfig,
} from "motion/react";

import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  ArrowRight,
  Wallet,
  History,
  TrendingUp,
  TrendingDown,
  Activity,
  Star,
  Globe,
  ChartCandlestick,
  Sun,
  Moon,
  ShieldCheck,
  Coins,
  ChevronRight,
  Volume2,
  VolumeX,
  LockKeyhole,
  RefreshCw,
  Eye,
  EyeOff,
  Search,
  Sparkles,
  AlertCircle,
  LoaderCircle,
  X,
  UserRound,
  Clock3,
  WifiOff,
  FileText,
  Settings2,
} from "lucide-react";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import { useAuth } from "@/context/AuthContext";
import { useMarket } from "@/context/MarketContext";
import { useWallet } from "@/context/WalletContext";
import { useCurrency } from "@/context/CurrencyContext";

import ProfessionalChart from
  "@/components/charts/ProfessionalChart";

// 01. DASHBOARD CONFIGURATION

const CONFIG = Object.freeze({
  version: "4.0.0",
  provider: "Twelve Data",
  initialMarketLimit: 6,
  expandedMarketLimit: 30,
  refreshBatchSize: 4,
  realTradingEnabled: false,
  realDepositsEnabled: false,
  realWithdrawalsEnabled: false,
  streamingEnabled: false,
});

const MARKET_TABS = [
  ["all", "All Markets"],
  ["crypto", "Crypto"],
  ["forex", "Forex"],
  ["favorites", "Watchlist"],
];

const QUICK_ACTIONS = [
  {
    label: "Deposit",
    icon: ArrowDownLeft,
    href: "/wallet/deposit",
  },
  {
    label: "Withdraw",
    icon: ArrowUpRight,
    href: "/wallet/withdrawal",
  },
  {
    label: "Transfer",
    icon: ArrowLeftRight,
    href: "/wallet/transfer",
  },
  {
    label: "History",
    icon: History,
    href: "/wallet/transactions",
  },
];

const CARD_STYLE = {
  background: "var(--app-surface)",
  borderColor: "var(--app-border)",
};

// 02. SAFE DATA UTILITIES

function validNumber(value) {
  return typeof value === "number" &&
    Number.isFinite(value);
}

function hasQuote(market) {
  return Boolean(
    market &&
    market.source === "twelve_data" &&
    market.synthetic === false &&
    validNumber(market.price) &&
    market.price > 0
  );
}

function formatChange(value) {
  if (!validNumber(value)) return "—";

  return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function changeColor(value) {
  if (!validNumber(value)) return "var(--app-text)";

  return value > 0
    ? "#10b981"
    : value < 0
      ? "#ef4444"
      : "var(--app-text)";
}

function formatDate(value) {
  if (!value) return "Unavailable";

  const date = new Date(value);

  return Number.isFinite(date.getTime())
    ? date.toLocaleString()
    : "Unavailable";
}

function formatPrice(context, market) {
  if (!hasQuote(market)) return "—";

  try {
    return context.formatPrice(
      market,
      market.price
    );
  } catch {
    return "—";
  }
}

function freshnessLabel(market) {
  if (!market.providerSupported) {
    return "Provider unavailable";
  }

  if (!hasQuote(market)) {
    return "Awaiting quote";
  }

  switch (market.freshness) {
    case "recent":
      return "Recent";

    case "delayed":
      return "Delayed";

    case "stale":
      return "Stale";

    default:
      return "Time unverified";
  }
}

// 03. PREMIUM CARD

function Card({
  children,
  className = "",
  gold = false,
}) {
  return (
    <section
      className={`premium-card min-w-0 rounded-[26px] border ${className}`}
      style={{
        ...CARD_STYLE,

        ...(gold ? {
          borderColor:
            "color-mix(in srgb, var(--app-accent) 30%, var(--app-border))",
        } : {}),
      }}
    >
      {children}
    </section>
  );
}

// 04. PREMIUM ICON BUTTON

function IconButton({
  icon: Icon,
  label,
  onClick,
  disabled = false,
  active = false,
  filled = false,
  spinning = false,
  pressed,
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className="icon-button flex size-10 shrink-0 items-center justify-center rounded-xl border disabled:cursor-not-allowed disabled:opacity-40"
      style={{
        color: active
          ? "var(--app-accent)"
          : "var(--app-text)",

        borderColor: active
          ? "var(--app-accent)"
          : "var(--app-border)",
      }}
    >
      <Icon
        size={18}
        strokeWidth={1.8}
        fill={filled ? "currentColor" : "none"}
        className={
          spinning ? "motion-safe:animate-spin" : ""
        }
      />
    </button>
  );
}

// 05. SECTION HEADER

function SectionHeader({
  title,
  subtitle,
  href,
  linkLabel = "View all",
  icon: Icon,
}) {
  const { feedback } = useAppPreferences();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          {Icon && (
            <Icon size={20} className="gold-text" />
          )}

          {title}
        </h2>

        {subtitle && (
          <p className="app-muted mt-1 text-xs">
            {subtitle}
          </p>
        )}
      </div>

      {href && (
        <Link
          href={href}
          onClick={() => void feedback("navigation")}
          className="gold-text flex items-center gap-1 text-xs font-medium"
        >
          {linkLabel}
          <ChevronRight size={15} />
        </Link>
      )}
    </div>
  );
}

// 06. PREMIUM DASHBOARD HEADER

function DashboardHeader() {
  const auth = useAuth();

  const {
    ready,
    preferences,
    capabilities,
    toggleTheme,
    setSound,
    feedback,
  } = useAppPreferences();

  return (
    <header
      className="flex items-center justify-between gap-2 border-b pb-5"
      style={{ borderColor: "var(--app-border)" }}
    >
      <Link
        href="/"
        aria-label="SPL Tradex Pro home"
        className="flex min-w-0 items-center gap-3"
      >
        <div
          className="flex size-11 shrink-0 items-center justify-center rounded-2xl"
          style={{
            background:
              "linear-gradient(145deg,#fff0b5,#d4af37,#9e6e22)",

            boxShadow:
              "0 6px 20px rgba(212,175,55,0.18)",
          }}
        >
          <svg
            viewBox="0 0 40 40"
            className="size-8"
            aria-hidden="true"
          >
            <path
              fill="#08090b"
              d="M13 7H35L30 13H15L12 17H31L35 22L27 33H5L10 27H25L28 23H9L5 18Z"
            />
          </svg>
        </div>

        <div className="min-w-0">
          <p className="truncate text-base font-bold">
            SPL Tradex{" "}
            <span className="gold-text">Pro</span>
          </p>

          <p className="gold-text text-[9px] tracking-widest">
            CRYPTO · FOREX
          </p>
        </div>
      </Link>

      <div className="flex items-center gap-1.5">
        <div className="hidden sm:block">
          <IconButton
            icon={preferences.sound ? Volume2 : VolumeX}
            label={preferences.sound
              ? "Disable sound"
              : "Enable sound"}
            disabled={!ready || !capabilities?.audio}
            pressed={preferences.sound}
            onClick={() => setSound(!preferences.sound)}
          />
        </div>

        <IconButton
          icon={preferences.theme === "dark" ? Sun : Moon}
          label="Switch application theme"
          disabled={!ready}
          onClick={() => {
            toggleTheme();
            void feedback("click");
          }}
        />

        <Link
          href="/profile"
          aria-label="Open profile"
          onClick={() => void feedback("navigation")}
          className="flex size-10 shrink-0 items-center justify-center rounded-xl border text-sm font-semibold"
          style={{
            color: "var(--app-accent)",

            borderColor:
              "color-mix(in srgb, var(--app-accent) 35%, var(--app-border))",

            background:
              "color-mix(in srgb, var(--app-accent) 10%, transparent)",
          }}
        >
          {!preferences.privacyMode &&
          auth.hasVerifiedIdentity &&
          auth.initials
            ? auth.initials
            : <UserRound size={19} />}
        </Link>
      </div>
    </header>
  );
}

// 07. MARKET CONNECTION STATUS

function getConnectionLabel(context) {
  if (!context.ready) return "Initializing";

  switch (context.connectionStatus?.status) {
    case "restricted":
      return "Private access required";

    case "offline":
      return "Offline";

    case "rate_limited":
      return "API limit reached";

    case "connected":
      return "Provider connected";

    case "partial":
      return "Partial provider data";

    case "unavailable":
      return "Provider unavailable";

    default:
      return "Awaiting provider";
  }
}

function WelcomeSection({ context }) {
  const auth = useAuth();

  const { preferences } = useAppPreferences();

  const name =
    !preferences.privacyMode &&
    auth.hasVerifiedIdentity
      ? auth.displayName
      : null;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="gold-text flex items-center gap-2 text-[10px] font-semibold tracking-[0.15em]">
          <Sparkles size={14} />
          PREMIUM TRADING TERMINAL
        </p>

        <span
          className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px]"
          style={{
            borderColor: "var(--app-border)",
            color: context.isProviderConnected
              ? "#10b981"
              : "var(--app-accent)",
          }}
        >
          <span
            className="size-1.5 rounded-full"
            style={{ background: "currentColor" }}
          />

          {getConnectionLabel(context)}
        </span>
      </div>

      <h1 className="break-words text-2xl font-semibold tracking-tight sm:text-3xl">
        {name ? `Welcome, ${name}` : "Trading Dashboard"}
      </h1>

      <p className="app-muted text-xs leading-relaxed sm:text-sm">
        Explore global cryptocurrency and foreign exchange
        markets in your professional trading workspace.
      </p>
    </section>
  );
}

// 08. SYNCHRONIZED DEMO WALLET

function BalanceCard({ wallet, currency }) {
  const {
    preferences,
    togglePrivacyMode,
    feedback,
  } = useAppPreferences();

  const privacy = preferences.privacyMode;

  const demoAvailable =
    wallet.ready &&
    wallet.mode === "demo" &&
    Boolean(wallet.wallet);

  const sourceCurrency =
    wallet.ledgerCurrency || "USD";

  function balance(key) {
    if (privacy) return "••••••";

    if (!demoAvailable) return "—";

    return (
      wallet.displayBalances?.[key]?.formatted ||
      wallet.formattedWallet?.[key] ||
      "—"
    );
  }

  const totalDisplay = wallet.displayBalances?.total;

  const converted =
    demoAvailable &&
    totalDisplay?.currency &&
    totalDisplay.currency !== sourceCurrency &&
    !totalDisplay.fallback;

  const displayedCurrency =
    converted
      ? totalDisplay.currency
      : sourceCurrency;

  const items = [
    ["Available", "available"],
    ["Locked", "locked"],
    ["Pending deposits", "pendingDeposits"],
    ["Pending withdrawals", "pendingWithdrawals"],
  ];

  return (
    <section
      className="relative isolate overflow-hidden rounded-[32px] border p-6 sm:p-8"
      style={{
        background:
          preferences.theme === "dark"
            ? "linear-gradient(135deg,#29251a,#151515 48%,#0d0e10)"
            : "linear-gradient(135deg,#fffdf6,#f6ecd6 48%,#ffffff)",

        borderColor:
          "color-mix(in srgb, var(--app-accent) 35%, var(--app-border))",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-yellow-500/10 blur-[90px]"
      />

      <Wallet
        aria-hidden="true"
        size={200}
        strokeWidth={0.6}
        className="pointer-events-none absolute -bottom-10 -right-5 opacity-[0.05]"
      />

      <div className="relative z-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="gold-text flex items-center gap-2 text-xs font-semibold">
            <Wallet size={19} />
            TOTAL WALLET BALANCE
          </span>

          <div className="flex items-center gap-2">
            <span className="gold-text rounded-full border border-current px-2.5 py-1 text-[10px]">
              DEMO
            </span>

            <IconButton
              icon={privacy ? EyeOff : Eye}
              label={privacy ? "Show balances" : "Hide balances"}
              pressed={privacy}
              onClick={() => {
                togglePrivacyMode();
                void feedback("click");
              }}
            />
          </div>
        </div>

        <p className="mt-6 break-all text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">
          {balance("total")}
        </p>

        <p className="app-muted mt-2 text-[11px]">
          {displayedCurrency} · Demonstration funds
        </p>

        {converted && (
          <p className="app-muted mt-2 text-[10px]">
            Indicative conversion
            {currency.isSample
              ? " · Sample FX rates"
              : currency.isStale
                ? " · Stale FX rates"
                : ""}
          </p>
        )}

        <div
          className="mt-6 grid grid-cols-2 gap-5 border-t pt-5 sm:grid-cols-4"
          style={{ borderColor: "var(--app-border)" }}
        >
          {items.map(([label, key]) => (
            <div key={key} className="min-w-0">
              <p className="app-muted text-[10px]">
                {label}
              </p>

              <p className="mt-2 break-all text-sm font-semibold tabular-nums">
                {balance(key)}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/wallet"
            onClick={() => void feedback("navigation")}
            className="gold-button flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-semibold"
          >
            Open Wallet
            <ArrowRight size={16} />
          </Link>

          <Link
            href="/wallet/statements"
            className="gold-text flex items-center gap-2 text-xs"
          >
            <FileText size={16} />
            Statements
          </Link>
        </div>

        <p className="app-muted mt-5 flex items-start gap-2 text-[10px] leading-relaxed">
          <ShieldCheck size={15} className="gold-text shrink-0" />

          Demo balance only. These funds are not withdrawable.
          Real financial operations are disabled.
        </p>
      </div>
    </section>
  );
}

// 09. WALLET QUICK ACTIONS

function QuickActions() {
  const {
    feedback,
    animationsEnabled,
  } = useAppPreferences();

  return (
    <section className="space-y-4">
      <SectionHeader
        title="Quick Actions"
        subtitle="Demonstration wallet services"
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon;

          return (
            <motion.div
              key={action.label}
              whileTap={animationsEnabled ? { scale: 0.97 } : undefined}
            >
              <Link
                href={action.href}
                onClick={() => void feedback("navigation")}
                className="premium-card card-interactive flex min-h-28 flex-col items-center justify-center gap-3 rounded-[22px] border p-4"
                style={CARD_STYLE}
              >
                <span
                  className="flex size-11 items-center justify-center rounded-2xl"
                  style={{
                    color: "var(--app-accent)",

                    background:
                      "color-mix(in srgb, var(--app-accent) 12%, transparent)",
                  }}
                >
                  <Icon size={23} strokeWidth={1.8} />
                </span>

                <span className="text-xs font-semibold">
                  {action.label}
                </span>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

// 10. PROVIDER CONNECTION CENTER

function ConnectionCenter({
  context,
  notice,
  refresh,
  refreshing,
  canRefresh,
  quoteCount,
}) {
  const Icon = context.online ? Activity : WifiOff;

  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="flex size-12 items-center justify-center rounded-2xl"
            style={{
              color: "var(--app-accent)",

              background:
                "color-mix(in srgb, var(--app-accent) 10%, transparent)",
            }}
          >
            <Icon size={24} />
          </span>

          <div>
            <h2 className="text-sm font-semibold">
              Global Market Connection
            </h2>

            <p className="app-muted mt-1 text-xs">
              {getConnectionLabel(context)}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={!canRefresh}
          onClick={refresh}
          className="gold-button flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold disabled:opacity-40"
        >
          <RefreshCw size={16} />

          {refreshing ? "Refreshing..." : "Refresh markets"}
        </button>
      </div>

      <div
        className="grid grid-cols-2 gap-4 border-t pt-4 sm:grid-cols-4"
        style={{ borderColor: "var(--app-border)" }}
      >
        {[
          ["Provider", CONFIG.provider],
          ["Quotes received", quoteCount],
          ["Streaming", "Disabled"],
          ["Last refresh", formatDate(context.lastRefreshAt)],
        ].map(([label, value]) => (
          <div key={label}>
            <p className="app-muted text-[10px]">
              {label}
            </p>

            <p className="mt-2 break-words text-xs font-semibold">
              {value}
            </p>
          </div>
        ))}
      </div>

      <p className="app-muted text-[10px] leading-relaxed">
        Refresh requests are limited to four instruments
        at a time to conserve provider API credits.
        Quotes may be cached or delayed.
      </p>

      {(notice || context.error) && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border p-3 text-xs"
          style={{ borderColor: "var(--app-border)" }}
        >
          <AlertCircle size={17} className="gold-text shrink-0" />

          <span className="app-muted">
            {notice || context.error}
          </span>
        </div>
      )}
    </Card>
  );
}

// 11. MARKET OVERVIEW STATISTICS

function MarketOverview({ markets, restricted }) {
  const available = restricted
    ? []
    : markets.filter(hasQuote);

  const gainers = available.filter(
    (item) =>
      validNumber(item.changePercent) &&
      item.changePercent > 0
  ).length;

  const losers = available.filter(
    (item) =>
      validNumber(item.changePercent) &&
      item.changePercent < 0
  ).length;

  const items = [
    {
      label: "Crypto instruments",
      value: markets.filter(
        (item) => item.category === "crypto"
      ).length,
      icon: Coins,
      color: "var(--app-accent)",
    },
    {
      label: "Forex instruments",
      value: markets.filter(
        (item) => item.category === "forex"
      ).length,
      icon: Globe,
      color: "var(--app-accent)",
    },
    {
      label: "Positive quotes",
      value: available.length ? gainers : "—",
      icon: TrendingUp,
      color: "#10b981",
    },
    {
      label: "Negative quotes",
      value: available.length ? losers : "—",
      icon: TrendingDown,
      color: "#ef4444",
    },
  ];

  return (
    <section className="space-y-4">
      <SectionHeader
        title="Market Overview"
        subtitle="Instrument catalogue and received quotes"
        icon={Globe}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <Card key={item.label} className="p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="app-muted text-[10px]">
                  {item.label}
                </p>

                <Icon size={19} style={{ color: item.color }} />
              </div>

              <p className="mt-4 text-2xl font-semibold tabular-nums">
                {item.value}
              </p>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

// 12. MARKET ASSET ICON

function AssetIcon({ market }) {
  return (
    <span
      className="flex size-11 shrink-0 items-center justify-center rounded-2xl border text-lg font-semibold"
      style={{
        color: "var(--app-accent)",

        background:
          "color-mix(in srgb, var(--app-accent) 10%, transparent)",

        borderColor: "var(--app-border)",
      }}
    >
      {market.icon || market.base?.[0] || "•"}
    </span>
  );
}

// 13. PREMIUM MARKET ROW

function MarketRow({
  market,
  context,
  restricted,
  onSelect,
  selected = false,
}) {
  const { feedback } = useAppPreferences();

  const available = !restricted && hasQuote(market);

  const favorite = context.isFavorite(market.id);

  return (
    <div
      className="flex min-w-0 items-center gap-2 rounded-2xl border p-3 sm:gap-3"
      style={{
        borderColor: selected
          ? "var(--app-accent)"
          : "var(--app-border)",
      }}
    >
      <Link
        href={`/markets/${encodeURIComponent(market.id)}`}
        onClick={() => {
          context.selectMarket(market.id);
          void feedback("navigation");
        }}
        className="flex min-w-0 flex-1 items-center gap-3"
      >
        <AssetIcon market={market} />

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {market.pair}
          </p>

          <p className="app-muted mt-1 truncate text-[10px]">
            {market.name}
          </p>

          <p className="app-muted mt-1 text-[10px]">
            {restricted
              ? "Restricted"
              : freshnessLabel(market)}
          </p>
        </div>

        <div className="min-w-0 text-right">
          <p className="break-all text-xs font-semibold tabular-nums sm:text-sm">
            {available ? formatPrice(context, market) : "—"}
          </p>

          <p
            className="mt-1 text-[11px] font-medium tabular-nums"
            style={{
              color: changeColor(
                available ? market.changePercent : null
              ),
            }}
          >
            {available
              ? formatChange(market.changePercent)
              : "—"}
          </p>
        </div>
      </Link>

      {onSelect && (
        <IconButton
          icon={ChartCandlestick}
          label={`Select ${market.pair} chart`}
          active={selected}
          pressed={selected}
          onClick={() => {
            onSelect(market.id);
            void feedback("click");
          }}
        />
      )}

      <IconButton
        icon={Star}
        label={favorite
          ? `Remove ${market.pair} from watchlist`
          : `Add ${market.pair} to watchlist`}
        active={favorite}
        filled={favorite}
        pressed={favorite}
        disabled={!context.ready}
        onClick={() => {
          context.toggleFavorite(market.id);
          void feedback("click");
        }}
      />
    </div>
  );
}

// 14. GLOBAL MARKET MOVERS

function MarketMovers({ context, restricted }) {
  const quoted = restricted
    ? []
    : context.markets.filter(
      (item) =>
        hasQuote(item) &&
        validNumber(item.changePercent)
    );

  const gainers = quoted
    .filter((item) => item.changePercent > 0)
    .sort((a, b) => b.changePercent - a.changePercent)
    .slice(0, 3);

  const losers = quoted
    .filter((item) => item.changePercent < 0)
    .sort((a, b) => a.changePercent - b.changePercent)
    .slice(0, 3);

  return (
    <section className="space-y-4">
      <SectionHeader
        title="Market Movers"
        subtitle="Ranked among received quotes only"
        icon={Activity}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {[
          {
            title: "Top Gainers",
            icon: TrendingUp,
            color: "#10b981",
            items: gainers,
          },
          {
            title: "Top Losers",
            icon: TrendingDown,
            color: "#ef4444",
            items: losers,
          },
        ].map((group) => {
          const Icon = group.icon;

          return (
            <Card key={group.title} className="space-y-3 p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Icon size={19} color={group.color} />

                {group.title}
              </h3>

              {!group.items.length ? (
                <p className="app-muted py-5 text-center text-xs">
                  No qualifying provider quotes available.
                </p>
              ) : (
                group.items.map((market) => (
                  <MarketRow
                    key={market.id}
                    market={market}
                    context={context}
                    restricted={restricted}
                  />
                ))
              )}
            </Card>
          );
        })}
      </div>

      <p className="app-muted text-[10px]">
        Rankings are not market-wide and may include delayed
        or stale quotes with different observation times.
      </p>
    </section>
  );
}

// 15. PROFESSIONAL MARKET CHART

function ChartSection({
  context,
  restricted,
}) {
  const { feedback } = useAppPreferences();

  const supported = context.markets.filter(
    (market) => market.providerSupported
  );

  const selected =
    supported.find(
      (market) => market.id === context.selectedMarketId
    ) ||
    supported[0] ||
    null;

  return (
    <section className="min-w-0 space-y-4">
      <SectionHeader
        title="Professional Market Chart"
        subtitle="Historical provider data"
        icon={ChartCandlestick}
        href={selected
          ? `/markets/${encodeURIComponent(selected.id)}`
          : "/markets"}
        linkLabel="Open terminal"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          aria-label="Select chart instrument"
          value={selected?.id || ""}
          disabled={!supported.length || restricted}
          onChange={(event) => {
            context.selectMarket(event.target.value);
            void feedback("click");
          }}
          className="app-select min-h-11 max-w-full rounded-xl border px-4 text-xs"
          style={CARD_STYLE}
        >
          {!supported.length && (
            <option value="">
              No supported instruments
            </option>
          )}

          {supported.map((market) => (
            <option
              key={market.id}
              value={market.id}
            >
              {market.pair} · {market.name}
            </option>
          ))}
        </select>

        <span className="app-muted text-[10px]">
          Manual historical refresh
        </span>
      </div>

      {selected ? (
        <ProfessionalChart
          key={selected.id}
          marketId={selected.id}
          height={380}
          showHeader={true}
          showToolbar={true}
          showStatistics={true}
        />
      ) : (
        <Card className="p-8 text-center">
          <ChartCandlestick
            size={36}
            className="gold-text mx-auto"
          />

          <p className="app-muted mt-4 text-xs">
            No supported chart instrument available.
          </p>
        </Card>
      )}
    </section>
  );
}

// 16. ADVANCED MARKET EXPLORER

function MarketExplorer({
  context,
  restricted,
  category,
  setCategory,
  query,
  setQuery,
  filtered,
  expanded,
  setExpanded,
  refresh,
  refreshing,
  canRefresh,
}) {
  const { feedback } = useAppPreferences();

  const limit = expanded
    ? CONFIG.expandedMarketLimit
    : CONFIG.initialMarketLimit;

  const visible = filtered.slice(0, limit);

  return (
    <section className="min-w-0 space-y-4">
      <SectionHeader
        title="Explore Markets"
        subtitle="Crypto and forex instruments"
        href="/markets"
        icon={Globe}
      />

      <Card className="space-y-4 p-4 sm:p-5">
        <div
          className="flex items-center gap-3 rounded-xl border px-3"
          style={{ borderColor: "var(--app-border)" }}
        >
          <Search size={18} className="gold-text shrink-0" />

          <input
            type="search"
            value={query}
            maxLength={80}
            aria-label="Search market instruments"
            placeholder="Search BTC, EUR/USD..."
            onChange={(event) => {
              setQuery(event.target.value);
              setExpanded(false);
            }}
            className="min-h-12 min-w-0 flex-1 bg-transparent text-sm outline-none"
          />

          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
            >
              <X size={17} />
            </button>
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {MARKET_TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={category === id}
              onClick={() => {
                setCategory(id);
                setExpanded(false);
                void feedback("click");
              }}
              className={`shrink-0 rounded-xl px-4 py-3 text-xs font-medium ${
                category === id
                  ? "gold-button"
                  : "glass-button"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="app-muted text-[10px]">
            {visible.length} of {filtered.length} instruments
          </p>

          <button
            type="button"
            disabled={!canRefresh}
            onClick={refresh}
            className="glass-button flex items-center gap-2 rounded-xl px-3 py-2 text-xs disabled:opacity-40"
          >
            <RefreshCw size={15} />

            {refreshing ? "Refreshing..." : "Refresh visible batch"}
          </button>
        </div>

        {!visible.length ? (
          <div className="py-10 text-center">
            <Search size={34} className="gold-text mx-auto" />

            <h3 className="mt-4 text-sm font-semibold">
              No matching instruments
            </h3>

            <p className="app-muted mt-2 text-xs">
              Change your search or add markets to your watchlist.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {visible.map((market) => (
              <MarketRow
                key={market.id}
                market={market}
                context={context}
                restricted={restricted}
                selected={context.selectedMarketId === market.id}
                onSelect={context.selectMarket}
              />
            ))}
          </div>
        )}

        {filtered.length > CONFIG.initialMarketLimit && (
          <button
            type="button"
            onClick={() => {
              setExpanded(!expanded);
              void feedback("click");
            }}
            className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs"
          >
            {expanded ? "Show less" : "Show more"}
            <ChevronRight size={16} />
          </button>
        )}

        {filtered.length > CONFIG.expandedMarketLimit && expanded && (
          <Link
            href="/markets"
            className="gold-text block text-center text-xs"
          >
            Open complete market catalogue
          </Link>
        )}
      </Card>
    </section>
  );
}

// 17. SYNCHRONIZED WATCHLIST

function WatchlistSection({ context, restricted }) {
  const items = context.watchlistMarkets.slice(0, 4);

  return (
    <section className="space-y-4">
      <SectionHeader
        title="My Watchlist"
        subtitle={`${context.watchlistCount} saved instruments`}
        icon={Star}
        href="/watchlist"
      />

      <Card className="space-y-3 p-4 sm:p-5">
        {!items.length ? (
          <div className="space-y-4 py-6 text-center">
            <Star size={36} className="gold-text mx-auto" />

            <h3 className="text-sm font-semibold">
              Build your watchlist
            </h3>

            <p className="app-muted text-xs">
              Save your preferred cryptocurrency and forex pairs.
            </p>

            <Link
              href="/markets"
              className="gold-button inline-flex items-center gap-2 rounded-xl px-4 py-3 text-xs"
            >
              Explore markets
              <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          items.map((market) => (
            <MarketRow
              key={market.id}
              market={market}
              context={context}
              restricted={restricted}
            />
          ))
        )}
      </Card>
    </section>
  );
}

// 18. PREFERRED CURRENCY CARD

function CurrencyCard({ currency }) {
  const { preferences } = useAppPreferences();

  return (
    <Card className="p-5">
      <div className="flex items-center gap-3">
        <span
          className="flex size-12 shrink-0 items-center justify-center rounded-2xl"
          style={{
            color: "var(--app-accent)",

            background:
              "color-mix(in srgb, var(--app-accent) 10%, transparent)",
          }}
        >
          <Globe size={24} />
        </span>

        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold">
            Display Currency
          </h2>

          <p className="app-muted mt-1 text-xs">
            {preferences.currency} · Global preference
          </p>
        </div>

        <Link
          href="/settings"
          aria-label="Change display currency"
          className="icon-button flex size-10 items-center justify-center rounded-xl"
        >
          <Settings2 size={19} />
        </Link>
      </div>

      <div
        className="mt-4 space-y-2 border-t pt-4"
        style={{ borderColor: "var(--app-border)" }}
      >
        <p className="app-muted text-[11px]">
          Conversion rates: {
            currency.isSample
              ? "Sample rates"
              : currency.isStale
                ? "Stale rates"
                : currency.hasUsableRates
                  ? "Available"
                  : "Unavailable"
          }
        </p>

        <p className="app-muted text-[10px] leading-relaxed">
          Wallet equivalents follow your display currency.
          Market instruments retain their original quote
          currencies to preserve correct exchange-rate meaning.
        </p>
      </div>
    </Card>
  );
}

// 19. TRADING SECURITY CENTER

function TradingSecurityCard() {
  return (
    <Card gold className="space-y-4 p-5">
      <div className="flex items-center gap-3">
        <ShieldCheck size={28} className="gold-text shrink-0" />

        <div>
          <h2 className="text-sm font-semibold">
            Account & Trading Security
          </h2>

          <p className="app-muted mt-1 text-xs">
            Private market testing environment
          </p>
        </div>
      </div>

      <div
        className="flex items-start gap-3 rounded-xl border p-4"
        style={{ borderColor: "var(--app-border)" }}
      >
        <LockKeyhole size={20} className="gold-text shrink-0" />

        <div>
          <p className="text-xs font-semibold">
            Real execution disabled
          </p>

          <p className="app-muted mt-2 text-[11px] leading-relaxed">
            Provider data access does not authorize real-money
            trading, deposits or withdrawals.
          </p>
        </div>
      </div>

      <Link
        href="/profile/security"
        className="glass-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs"
      >
        <ShieldCheck size={17} />
        Open Security Center
        <ChevronRight size={15} />
      </Link>
    </Card>
  );
}

// 20. DASHBOARD FOOTER

function DashboardFooter() {
  return (
    <footer
      className="space-y-4 border-t py-6 text-center"
      style={{ borderColor: "var(--app-border)" }}
    >
      <p className="gold-text flex items-center justify-center gap-2 text-[10px] font-semibold tracking-[0.18em]">
        <Sparkles size={15} />
        SPL TRADEX PRO
      </p>

      <p className="app-muted text-[10px] leading-relaxed">
        Market data supplied by Twelve Data when available
        for authorized private testing. Quotes may be
        delayed, cached or stale. Wallet funds are
        demonstrative only. No real order execution.
      </p>

      <div className="flex flex-wrap justify-center gap-4">
        <Link href="/terms" className="app-muted text-[10px]">
          Terms
        </Link>

        <Link href="/privacy" className="app-muted text-[10px]">
          Privacy
        </Link>

        <Link
          href="/risk-disclosure"
          className="app-muted text-[10px]"
        >
          Risk Disclosure
        </Link>
      </div>
    </footer>
  );
}

// 21. DASHBOARD LOADING

function LoadingState() {
  return (
    <div
      role="status"
      className="flex min-h-[65dvh] flex-col items-center justify-center gap-4"
    >
      <LoaderCircle
        size={36}
        className="gold-text motion-safe:animate-spin"
      />

      <p className="app-muted text-sm">
        Preparing your trading workspace...
      </p>
    </div>
  );
}

// 22. AUTHORIZED DASHBOARD WORKSPACE

function DashboardWorkspace() {
  const context = useMarket();
  const wallet = useWallet();
  const currency = useCurrency();

  const {
    animationsEnabled,
    feedback,
  } = useAppPreferences();

  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [notice, setNotice] = useState("");
  const [manualBusy, setManualBusy] = useState(false);

  const mountedRef = useRef(false);
  const requestLockRef = useRef(false);

  const restricted =
    context.connectionStatus?.status === "restricted";

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // 23. LOCAL DASHBOARD FILTERS

  const filtered = useMemo(() => {
    const search = query
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

    return context.markets.filter((market) => {
      if (
        category === "crypto" ||
        category === "forex"
      ) {
        if (market.category !== category) return false;
      }

      if (
        category === "favorites" &&
        !context.watchlist.includes(market.id)
      ) {
        return false;
      }

      if (!search) return true;

      const searchable = [
        market.id,
        market.name,
        market.pair,
        market.base,
        market.quote,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

      return searchable.includes(search);
    });
  }, [
    context.markets,
    context.watchlist,
    category,
    query,
  ]);

  const visible = filtered.slice(
    0,
    expanded
      ? CONFIG.expandedMarketLimit
      : CONFIG.initialMarketLimit
  );

  const quoteCount = restricted
    ? 0
    : context.markets.filter(hasQuote).length;

  const refreshing = manualBusy || context.refreshing;

  const refreshIds = [
    ...new Set(
      visible
        .filter((market) => market.providerSupported)
        .map((market) => market.id)
    ),
  ].slice(0, CONFIG.refreshBatchSize);

  const canRefresh = Boolean(
    context.ready &&
    context.online &&
    !restricted &&
    !refreshing &&
    refreshIds.length
  );

  // 24. SECURE PROVIDER QUOTE REFRESH

  async function refreshDashboard() {
    if (!canRefresh || requestLockRef.current) return;

    requestLockRef.current = true;

    setManualBusy(true);
    setNotice("");

    try {
      const result = await context.refreshMarkets({
        marketIds: refreshIds,
        playFeedback: true,
      });

      if (!mountedRef.current) return;

      if (result.success) {
        setNotice(
          `${result.count ?? 0} provider quotes received${
            result.partial ? " · Partial response" : ""
          }.`
        );
      } else {
        setNotice(
          result.reason === "cooldown"
            ? "Please wait before requesting another quote batch."
            : result.reason === "busy"
              ? "Another market request is in progress."
              : "Provider quotes unavailable. Check your access and connection."
        );
      }
    } catch {
      if (mountedRef.current) {
        setNotice("Unable to refresh market data.");
        void feedback("error");
      }
    } finally {
      requestLockRef.current = false;

      if (mountedRef.current) {
        setManualBusy(false);
      }
    }
  }

  // 25. COMPLETE PREMIUM DASHBOARD

  return (
    <MotionConfig
      reducedMotion={animationsEnabled ? "user" : "always"}
    >
      <motion.main
        initial={
          animationsEnabled
            ? { opacity: 0, y: 10 }
            : false
        }
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: animationsEnabled ? 0.3 : 0,
        }}
        className="app-page mx-auto w-full max-w-[1440px] space-y-6 px-3 py-5 sm:px-6"
      >

        {/* PREMIUM HEADER */}

        <DashboardHeader />

        {/* WELCOME */}

        <WelcomeSection context={context} />

        {/* WALLET AND QUICK ACTIONS */}

        <BalanceCard
          wallet={wallet}
          currency={currency}
        />

        <QuickActions />

        {/* MARKET DATA CONNECTION */}

        <ConnectionCenter
          context={context}
          notice={notice}
          refresh={refreshDashboard}
          refreshing={refreshing}
          canRefresh={canRefresh}
          quoteCount={quoteCount}
        />

        {/* MARKET OVERVIEW */}

        <MarketOverview
          markets={context.markets}
          restricted={restricted}
        />

        {/* PROFESSIONAL CHART */}

        <ChartSection
          context={context}
          restricted={restricted}
        />

        {/* MARKET EXPLORER */}

        <MarketExplorer
          context={context}
          restricted={restricted}
          category={category}
          setCategory={setCategory}
          query={query}
          setQuery={setQuery}
          filtered={filtered}
          expanded={expanded}
          setExpanded={setExpanded}
          refresh={refreshDashboard}
          refreshing={refreshing}
          canRefresh={canRefresh}
        />

        {/* MARKET MOVERS */}

        <MarketMovers
          context={context}
          restricted={restricted}
        />

        {/* WATCHLIST */}

        <WatchlistSection
          context={context}
          restricted={restricted}
        />

        {/* PREFERENCES AND SECURITY */}

        <div className="grid items-start gap-4 lg:grid-cols-2">
          <CurrencyCard currency={currency} />

          <TradingSecurityCard />
        </div>

        {/* FOOTER */}

        <DashboardFooter />

      </motion.main>
    </MotionConfig>
  );
}

// 26. MAIN HOME PAGE

export default function HomePage() {
  const auth = useAuth();
  const context = useMarket();

  const {
    ready: preferencesReady,
  } = useAppPreferences();

  if (
    !preferencesReady ||
    !auth.ready ||
    auth.isVerifying ||
    !context.ready
  ) {
    return <LoadingState />;
  }

  const authorized = Boolean(
    auth.isAuthenticated &&
    auth.hasVerifiedIdentity &&
    auth.canAccessAccount &&
    auth.emailVerified &&
    !auth.requiresMfa &&
    !auth.recoveryMode &&
    auth.userId
  );

  if (!authorized) {
    return (
      <div className="mx-auto flex min-h-[65dvh] max-w-md items-center px-4">
        <Card gold className="w-full space-y-5 p-7 text-center">
          <ShieldCheck
            size={44}
            className="gold-text mx-auto"
          />

          <h1 className="text-xl font-semibold">
            Verified account required
          </h1>

          <p className="app-muted text-sm leading-relaxed">
            Complete account authentication before opening
            your trading dashboard.
          </p>

          <Link
            href={
              auth.requiresMfa
                ? "/auth/mfa"
                : auth.recoveryMode
                  ? "/reset-password"
                  : auth.requiresEmailVerification
                    ? "/verify-email"
                    : "/login"
            }
            className="gold-button flex min-h-12 items-center justify-center rounded-xl text-sm"
          >
            Continue authentication
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <DashboardWorkspace key={auth.userId} />
  );
}

// END — SPL TRADEX PRO
// ULTRA PREMIUM HOME DASHBOARD V4.0

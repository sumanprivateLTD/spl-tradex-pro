
"use client";

// ==========================================
// SPL TRADEX PRO
// ULTRA PREMIUM HOME DASHBOARD
// VERSION 3.0
// ==========================================

import {
  useState,
  useMemo,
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
  Settings,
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
} from "lucide-react";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  useMarket,
} from "@/context/MarketContext";

import {
  useWallet,
} from "@/context/WalletContext";

import {
  useCurrency,
} from "@/context/CurrencyContext";

import ProfessionalChart from
  "@/components/charts/ProfessionalChart";

// ==========================================
// 01. DASHBOARD CONFIGURATION
// ==========================================

const DASHBOARD_CONFIG = Object.freeze({
  version: 3,

  initialMarketLimit: 6,

  expandedMarketLimit: 30,

  walletPageReady: false,

  depositPageReady: false,

  withdrawalPageReady: false,

  tradePageReady: false,

  transactionPageReady: false,

  portfolioPageReady: false,

  realTradingEnabled: false,

  realDepositsEnabled: false,

  realWithdrawalsEnabled: false,
});

const MARKET_TABS = [
  { id: "all", label: "All markets" },
  { id: "crypto", label: "Crypto" },
  { id: "forex", label: "Forex" },
  { id: "favorites", label: "Watchlist" },
];

// ==========================================
// 02. SHARED DESIGN TOKENS
// ==========================================

const CARD_STYLE = {
  background: "var(--app-surface)",

  borderColor: "var(--app-border)",
};

const GOLD_BORDER = {
  borderColor:
    "color-mix(in srgb, var(--app-accent) 24%, var(--app-border))",
};

function getChangeColor(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "var(--app-text)";
  }

  return number > 0
    ? "#10b981"
    : number < 0
      ? "#ef4444"
      : "var(--app-text)";
}

function formatChange(value) {
  const number = Number(value);

  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(number)
  ) {
    return "—";
  }

  return `${number > 0 ? "+" : ""}${number.toFixed(2)}%`;
}

// ==========================================
// 03. REUSABLE PREMIUM CARD
// ==========================================

function DashboardCard({
  children,
  className = "",
  gold = false,
}) {
  return (
    <section
      className={`premium-card min-w-0 rounded-[26px] border ${className}`}
      style={{
        ...CARD_STYLE,
        ...(gold ? GOLD_BORDER : {}),
      }}
    >
      {children}
    </section>
  );
}

// ==========================================
// 04. PREMIUM ICON BUTTON
// ==========================================

function IconButton({
  icon: Icon,
  label,
  onClick,
  disabled = false,
  active = false,
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="icon-button flex size-10 shrink-0 items-center justify-center rounded-xl border disabled:opacity-40"
      style={{
        color: active
          ? "var(--app-accent)"
          : "var(--app-text)",

        borderColor: "var(--app-border)",
      }}
    >
      <Icon size={18} strokeWidth={1.8} />
    </button>
  );
}

// ==========================================
// 05. DASHBOARD HEADER
// ==========================================

function DashboardHeader() {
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
      className="mb-6 flex items-center justify-between gap-2 border-b pb-4"
      style={{
        borderColor: "var(--app-border)",
      }}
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
        <IconButton
          icon={
            preferences.sound
              ? Volume2
              : VolumeX
          }
          label={
            preferences.sound
              ? "Disable sound"
              : "Enable sound"
          }
          disabled={
            !ready || !capabilities?.audio
          }
          onClick={() => {
            setSound(!preferences.sound);
          }}
        />

        <IconButton
          icon={
            preferences.theme === "dark"
              ? Sun
              : Moon
          }
          label="Switch application theme"
          disabled={!ready}
          onClick={() => {
            toggleTheme();
            void feedback("click");
          }}
        />

        <Link
          href="/settings"
          aria-label="Open settings"
          className="icon-button flex size-10 items-center justify-center rounded-xl"
          onClick={() => {
            void feedback("navigation");
          }}
        >
          <Settings size={19} />
        </Link>
      </div>
    </header>
  );
}

// ==========================================
// 06. MARKET STATUS BADGE
// ==========================================

function SampleStatus() {
  return (
    <div
      className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-semibold"
      style={{
        color: "var(--app-accent)",
        ...GOLD_BORDER,
      }}
    >
      <span
        className="size-1.5 rounded-full"
        style={{
          background: "var(--app-accent)",
        }}
      />

      DEMO MODE
    </div>
  );
}

// ==========================================
// 07. WELCOME SECTION
// ==========================================

function WelcomeSection() {
  const auth = useAuth();

  const { preferences } =
    useAppPreferences();

  const name =
    !preferences.privacyMode &&
    auth.hasVerifiedIdentity &&
    auth.displayName
      ? auth.displayName
      : null;

  return (
    <section className="mb-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="gold-text flex items-center gap-2 text-[10px] font-semibold tracking-[0.18em]">
          <Sparkles size={13} />
          PREMIUM TRADING TERMINAL
        </p>

        <SampleStatus />
      </div>

      <h1 className="break-words text-2xl font-semibold tracking-tight sm:text-3xl">
        {name
          ? `Welcome, ${name}`
          : "Trading Dashboard"}
      </h1>

      <p className="app-muted mt-2 text-xs leading-relaxed sm:text-sm">
        Explore crypto and forex markets in
        your professional trading workspace.
      </p>
    </section>
  );
}

// ==========================================
// 08. DEMO WALLET BALANCE
// ==========================================

function BalanceCard({
  wallet,
  currency,
}) {
  const {
    preferences,
    togglePrivacyMode,
    feedback,
  } = useAppPreferences();

  const privacy =
    preferences.privacyMode;

  const summary =
    wallet.walletSummary;

  const sourceCurrency =
    summary?.currency ||
    wallet.baseCurrency ||
    "USD";

  function displayMoney(value) {
    if (privacy) return "••••••";

    if (
      value === undefined ||
      value === null ||
      value === ""
    ) {
      return "—";
    }

    try {
      const formatted =
        currency.formatDisplayAmount(
          value,
          sourceCurrency
        );

      return typeof formatted === "string"
        ? formatted
        : formatted?.formatted || "—";
    } catch {
      return "—";
    }
  }

  const total =
    summary?.totalBalance ??
    summary?.total ??
    summary?.balance;

  const available =
    summary?.availableBalance ??
    summary?.available;

  const locked =
    summary?.lockedBalance ??
    summary?.locked;

  return (
    <section
      className="relative isolate overflow-hidden rounded-[30px] border p-6 sm:p-8"
      style={{
        background:
          preferences.theme === "dark"
            ? "linear-gradient(135deg,#29251a 0%,#151515 48%,#0d0e10 100%)"
            : "linear-gradient(135deg,#fffdf6 0%,#f6ecd6 48%,#ffffff 100%)",

        ...GOLD_BORDER,

        boxShadow:
          "0 14px 40px rgba(0,0,0,0.08)",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full blur-[90px]"
        style={{
          background:
            "rgba(212,175,55,0.15)",
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-5 top-20 opacity-[0.045]"
      >
        <Wallet size={160} strokeWidth={1} />
      </div>

      <div className="relative z-10">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Wallet
                size={17}
                className="gold-text"
              />

              <span className="app-muted text-xs">
                Total demo wallet balance
              </span>
            </div>

            <p className="break-all text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
              {displayMoney(total)}
            </p>
          </div>

          <IconButton
            icon={privacy ? EyeOff : Eye}
            label={
              privacy
                ? "Show balances"
                : "Hide balances"
            }
            onClick={() => {
              togglePrivacyMode();
              void feedback("click");
            }}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span
            className="rounded-lg border px-2.5 py-1 text-[10px] font-semibold"
            style={{
              color: "var(--app-accent)",
              ...GOLD_BORDER,
            }}
          >
            DEMONSTRATION FUNDS
          </span>

          <span className="app-muted text-[10px]">
            Display preference:{" "}
            {preferences.currency}
          </span>
        </div>

        <div
          className="my-6 border-t"
          style={{
            borderColor: "var(--app-border)",
          }}
        />

        <div className="grid grid-cols-2 gap-4">
          <div className="min-w-0">
            <p className="app-muted mb-2 text-xs">
              Available balance
            </p>

            <p className="break-all text-lg font-semibold tabular-nums">
              {displayMoney(available)}
            </p>
          </div>

          <div className="min-w-0">
            <p className="app-muted mb-2 flex items-center gap-1 text-xs">
              <LockKeyhole size={12} />
              Locked balance
            </p>

            <p className="break-all text-lg font-semibold tabular-nums">
              {displayMoney(locked)}
            </p>
          </div>
        </div>

        <p className="app-muted mt-5 text-[10px] leading-relaxed">
          Illustrative wallet funds. Currency
          conversion may use sample rates.
          No real money is held in this wallet.
        </p>
      </div>
    </section>
  );
}

// ==========================================
// 09. QUICK ACTIONS
// ==========================================

function QuickActions() {
  const { feedback } =
    useAppPreferences();

  const actions = [
    {
      id: "deposit",
      label: "Deposit",
      icon: ArrowDownLeft,
      href: "/wallet/deposit",
      enabled:
        DASHBOARD_CONFIG.depositPageReady,
    },
    {
      id: "withdraw",
      label: "Withdraw",
      icon: ArrowUpRight,
      href: "/wallet/withdraw",
      enabled:
        DASHBOARD_CONFIG.withdrawalPageReady,
    },
    {
      id: "trade",
      label: "Trade",
      icon: ArrowLeftRight,
      href: "/trade",
      enabled:
        DASHBOARD_CONFIG.tradePageReady,
    },
    {
      id: "history",
      label: "History",
      icon: History,
      href: "/transactions",
      enabled:
        DASHBOARD_CONFIG.transactionPageReady,
    },
  ];

  return (
    <DashboardCard className="p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold">
          Quick actions
        </h2>

        <span className="app-muted text-[10px]">
          Coming soon
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2 sm:gap-4">
        {actions.map((action) => {
          const Icon = action.icon;

          const content = (
            <>
              <div
                className="relative flex size-12 items-center justify-center rounded-2xl border sm:size-14"
                style={{
                  background:
                    "color-mix(in srgb, var(--app-accent) 8%, transparent)",

                  color: "var(--app-accent)",

                  ...GOLD_BORDER,
                }}
              >
                <Icon
                  size={23}
                  strokeWidth={1.8}
                />

                {!action.enabled && (
                  <LockKeyhole
                    size={10}
                    className="absolute right-1 top-1"
                  />
                )}
              </div>

              <span className="text-[10px] font-medium sm:text-xs">
                {action.label}
              </span>
            </>
          );

          const className =
            "flex min-w-0 flex-col items-center gap-2 rounded-xl py-2";

          return action.enabled ? (
            <Link
              key={action.id}
              href={action.href}
              className={className}
              onClick={() => {
                void feedback("navigation");
              }}
            >
              {content}
            </Link>
          ) : (
            <button
              key={action.id}
              type="button"
              disabled
              title={`${action.label} page coming soon`}
              className={`${className} cursor-not-allowed opacity-60`}
            >
              {content}
            </button>
          );
        })}
      </div>
    </DashboardCard>
  );
}

// ==========================================
// 10. MARKET STATISTICS CARD
// ==========================================

function StatisticCard({
  icon: Icon,
  label,
  value,
  description,
  color,
}) {
  return (
    <DashboardCard className="p-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="app-muted text-[11px]">
          {label}
        </span>

        <Icon
          size={18}
          style={{
            color:
              color || "var(--app-accent)",
          }}
        />
      </div>

      <p
        className="text-2xl font-semibold tabular-nums"
        style={{ color }}
      >
        {value}
      </p>

      <p className="app-muted mt-2 text-[10px]">
        {description}
      </p>
    </DashboardCard>
  );
}

// ==========================================
// 11. MARKET OVERVIEW
// ==========================================

function MarketOverview({ markets }) {
  const cryptoCount =
    markets.filter(
      (item) => item.category === "crypto"
    ).length;

  const forexCount =
    markets.filter(
      (item) => item.category === "forex"
    ).length;

  const risingCount =
    markets.filter(
      (item) =>
        Number(item.changePercent) > 0
    ).length;

  const fallingCount =
    markets.filter(
      (item) =>
        Number(item.changePercent) < 0
    ).length;

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          Market overview
        </h2>

        <span className="app-muted text-[10px]">
          Sample data
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatisticCard
          icon={Coins}
          label="Crypto assets"
          value={cryptoCount}
          description="Digital assets"
        />

        <StatisticCard
          icon={Globe}
          label="Forex pairs"
          value={forexCount}
          description="Currency markets"
        />

        <StatisticCard
          icon={TrendingUp}
          label="Gainers"
          value={risingCount}
          description="Sample price movement"
          color="#10b981"
        />

        <StatisticCard
          icon={TrendingDown}
          label="Losers"
          value={fallingCount}
          description="Sample price movement"
          color="#ef4444"
        />
      </div>
    </section>
  );
}

// ==========================================
// 12. MINI MARKET SPARKLINE
// ==========================================

function MarketSparkline({ market }) {
  const values = Array.isArray(market.values)
    ? market.values
        .map(Number)
        .filter(Number.isFinite)
    : [];

  if (values.length < 2) {
    return null;
  }

  const min = Math.min(...values);

  const max = Math.max(...values);

  const range = max - min || 1;

  const points = values.map(
    (value, index) => {
      const x =
        index / (values.length - 1) * 100;

      const y =
        32 - ((value - min) / range) * 28;

      return `${x},${y}`;
    }
  ).join(" ");

  return (
    <svg
      viewBox="0 0 100 36"
      className="h-9 w-16 sm:w-24"
      aria-hidden="true"
    >
      <polyline
        points={points}
        fill="none"
        stroke={getChangeColor(
          market.changePercent
        )}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ==========================================
// 13. MARKET ASSET ROW
// ==========================================

function MarketRow({
  market,
  selected,
  favorite,
  onSelect,
  onFavorite,
  ready,
  formattedPrice,
}) {
  return (
    <div
      className="flex items-center gap-2 rounded-2xl border p-3 transition-colors sm:gap-4"
      style={{
        background: selected
          ? "color-mix(in srgb, var(--app-accent) 6%, transparent)"
          : "transparent",

        borderColor: selected
          ? "var(--app-accent)"
          : "var(--app-border)",
      }}
    >
      <button
        type="button"
        disabled={!ready}
        onClick={onSelect}
        aria-pressed={selected}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <div
          className="flex size-11 shrink-0 items-center justify-center rounded-2xl border text-lg font-semibold"
          style={{
            color: "var(--app-accent)",

            background:
              "color-mix(in srgb, var(--app-accent) 8%, transparent)",

            ...GOLD_BORDER,
          }}
        >
          {market.icon ||
            market.symbol?.slice(0, 1) ||
            "•"}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold sm:text-sm">
            {market.pair || market.symbol}
          </p>

          <p className="app-muted mt-1 truncate text-[10px]">
            {market.name}
          </p>
        </div>

        <div className="hidden shrink-0 sm:block">
          <MarketSparkline market={market} />
        </div>

        <div className="min-w-0 shrink-0 text-right">
          <p className="text-xs font-semibold tabular-nums sm:text-sm">
            {formattedPrice}
          </p>

          <p
            className="mt-1 text-[11px] font-medium tabular-nums"
            style={{
              color: getChangeColor(
                market.changePercent
              ),
            }}
          >
            {formatChange(
              market.changePercent
            )}
          </p>
        </div>
      </button>

      <button
        type="button"
        disabled={!ready}
        onClick={onFavorite}
        aria-label={
          favorite
            ? `Remove ${market.pair} from watchlist`
            : `Add ${market.pair} to watchlist`
        }
        aria-pressed={favorite}
        className="flex size-9 shrink-0 items-center justify-center rounded-xl disabled:opacity-40"
        style={{
          color: favorite
            ? "var(--app-accent)"
            : "var(--app-text)",
        }}
      >
        <Star
          size={17}
          fill={
            favorite
              ? "currentColor"
              : "none"
          }
        />
      </button>
    </div>
  );
}

// ==========================================
// 14. MARKET EXPLORER
// ==========================================

function MarketExplorer({
  marketContext,
}) {
  const { feedback } =
    useAppPreferences();

  const [tab, setTab] =
    useState("all");

  const [search, setSearch] =
    useState("");

  const [sort, setSort] =
    useState("default");

  const [expanded, setExpanded] =
    useState(false);

  const {
    markets,
    ready,
    loading,
    refreshing,
    error,
    watchlist,
    selectedMarketId,
    selectMarket,
    isFavorite,
    toggleFavorite,
    refreshMarkets,
    formatPrice,
  } = marketContext;

  const filtered = useMemo(() => {
    const query =
      search.trim().toLowerCase();

    let result = markets.filter(
      (market) => {
        if (
          tab === "favorites" &&
          !watchlist.includes(market.id)
        ) {
          return false;
        }

        if (
          (tab === "crypto" ||
            tab === "forex") &&
          market.category !== tab
        ) {
          return false;
        }

        if (!query) return true;

        return [
          market.name,
          market.symbol,
          market.pair,
        ].some(
          (value) =>
            String(value || "")
              .toLowerCase()
              .includes(query)
        );
      }
    );

    if (sort === "gainers") {
      result.sort(
        (a, b) =>
          Number(b.changePercent) -
          Number(a.changePercent)
      );
    }

    if (sort === "losers") {
      result.sort(
        (a, b) =>
          Number(a.changePercent) -
          Number(b.changePercent)
      );
    }

    if (sort === "name") {
      result.sort(
        (a, b) =>
          String(a.name).localeCompare(
            String(b.name)
          )
      );
    }

    return result;
  }, [
    markets,
    tab,
    search,
    sort,
    watchlist,
  ]);

  const limit = expanded
    ? DASHBOARD_CONFIG.expandedMarketLimit
    : DASHBOARD_CONFIG.initialMarketLimit;

  const visibleMarkets =
    filtered.slice(0, limit);

  return (
    <DashboardCard
      className="scroll-mt-24 p-4 sm:p-6"
    >
      <div id="markets">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">
              Explore markets
            </h2>

            <p className="app-muted mt-1 text-xs">
              Crypto and forex only
            </p>
          </div>

          <button
            type="button"
            disabled={!ready || refreshing}
            onClick={() => {
              void refreshMarkets();
            }}
            aria-label="Refresh sample markets"
            className="icon-button flex size-11 items-center justify-center rounded-xl disabled:opacity-40"
          >
            <RefreshCw
              size={18}
              className={
                refreshing
                  ? "motion-safe:animate-spin"
                  : ""
              }
            />
          </button>
        </div>

        {/* MARKET CATEGORY TABS */}

        <div className="mb-4 flex gap-2 overflow-x-auto pb-2">
          {MARKET_TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={tab === item.id}
              onClick={() => {
                setTab(item.id);
                setExpanded(false);
                void feedback("click");
              }}
              className="shrink-0 rounded-xl border px-3 py-2.5 text-xs font-medium"
              style={{
                color: tab === item.id
                  ? "var(--app-accent)"
                  : "var(--app-text)",

                background: tab === item.id
                  ? "color-mix(in srgb, var(--app-accent) 10%, transparent)"
                  : "transparent",

                borderColor: tab === item.id
                  ? "var(--app-accent)"
                  : "var(--app-border)",
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* MARKET SEARCH */}

        <div className="mb-4 flex flex-wrap gap-2">
          <div className="relative min-w-[140px] flex-1">
            <Search
              size={17}
              className="app-muted pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
            />

            <input
              type="search"
              value={search}
              maxLength={80}
              onChange={(event) => {
                setSearch(event.target.value);
                setExpanded(false);
              }}
              placeholder="Search markets"
              aria-label="Search markets"
              className="app-input min-h-12 w-full rounded-xl !pl-10 !pr-9 text-sm"
            />

            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearch("");
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <select
            value={sort}
            aria-label="Sort markets"
            onChange={(event) => {
              setSort(event.target.value);
            }}
            className="app-select min-h-12 rounded-xl px-3 text-xs"
          >
            <option value="default">
              Default
            </option>

            <option value="gainers">
              Top gainers
            </option>

            <option value="losers">
              Top losers
            </option>

            <option value="name">
              Name A–Z
            </option>
          </select>
        </div>

        {/* MARKET LOADING STATE */}

        {loading && (
          <div
            role="status"
            className="app-muted flex items-center justify-center gap-3 py-10 text-sm"
          >
            <LoaderCircle
              size={20}
              className="motion-safe:animate-spin"
            />

            Loading markets...
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-xs text-red-500"
          >
            <AlertCircle size={17} />

            Unable to refresh market data.
          </div>
        )}

        {/* MARKET RESULTS */}

        {!loading && (
          <div className="space-y-2">
            {visibleMarkets.map((market) => (
              <MarketRow
                key={market.id}
                market={market}
                ready={ready}
                selected={
                  selectedMarketId === market.id
                }
                favorite={
                  isFavorite(market.id)
                }
                formattedPrice={
                  formatPrice(
                    market,
                    market.price
                  )
                }
                onSelect={() => {
                  selectMarket(market.id);
                  void feedback("click");

                  document
                    .getElementById("market-chart")
                    ?.scrollIntoView({
                      block: "start",
                      behavior: "auto",
                    });
                }}
                onFavorite={() => {
                  toggleFavorite(market.id);
                  void feedback("click");
                }}
              />
            ))}
          </div>
        )}

        {!loading &&
          visibleMarkets.length === 0 && (
            <div className="py-10 text-center">
              <Search
                size={30}
                className="app-muted mx-auto mb-3"
              />

              <h3 className="text-sm font-semibold">
                {tab === "favorites"
                  ? "No matching favorites"
                  : "No markets found"}
              </h3>

              <p className="app-muted mt-2 text-xs">
                {tab === "favorites"
                  ? "Use the star icon to add markets to your watchlist."
                  : "Try a different search or category."}
              </p>
            </div>
          )}

        {filtered.length >
          DASHBOARD_CONFIG.initialMarketLimit && (
            <button
              type="button"
              onClick={() => {
                setExpanded(!expanded);
                void feedback("click");
              }}
              className="glass-button mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs font-medium"
            >
              {expanded
                ? "Show fewer markets"
                : `View all ${filtered.length} markets`}

              <ChevronRight size={16} />
            </button>
          )}

        <p className="app-muted mt-4 text-[10px] leading-relaxed">
          Prices are displayed in their
          original market quote currencies.
          All market observations shown here
          are illustrative, not live.
        </p>
      </div>
    </DashboardCard>
  );
}

// ==========================================
// 15. PROFESSIONAL CHART SECTION
// ==========================================

function ChartSection({
  marketContext,
}) {
  const market =
    marketContext.selectedMarket;

  return (
    <section
      id="market-chart"
      className="min-w-0 scroll-mt-24"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <ChartCandlestick
              size={20}
              className="gold-text"
            />

            Professional chart
          </h2>

          <p className="app-muted mt-1 text-xs">
            Interactive technical analysis
          </p>
        </div>

        <SampleStatus />
      </div>

      {market ? (
        <ProfessionalChart
          key={market.id}
          market={market}
          marketId={market.id}
          height={340}
          showHeader={true}
          showToolbar={true}
          showStatistics={true}
        />
      ) : (
        <DashboardCard className="p-10 text-center">
          <ChartCandlestick
            size={35}
            className="gold-text mx-auto mb-3"
          />

          <p className="app-muted text-sm">
            Select a market to view its chart.
          </p>
        </DashboardCard>
      )}
    </section>
  );
}

// ==========================================
// 16. SECURITY AND SYSTEM STATUS
// ==========================================

function SecurityPanel() {
  const auth = useAuth();

  const identityVerified =
    auth.hasVerifiedIdentity === true;

  return (
    <DashboardCard className="p-5">
      <div className="mb-5 flex items-center gap-3">
        <div
          className="flex size-12 items-center justify-center rounded-2xl border"
          style={{
            color: "var(--app-accent)",
            ...GOLD_BORDER,
          }}
        >
          <ShieldCheck size={24} />
        </div>

        <div>
          <h2 className="text-sm font-semibold">
            Account security
          </h2>

          <p className="app-muted mt-1 text-[10px]">
            Authentication and system status
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <span className="app-muted text-xs">
            Identity
          </span>

          <span
            className="text-xs font-medium"
            style={{
              color: identityVerified
                ? "#10b981"
                : "var(--app-accent)",
            }}
          >
            {identityVerified
              ? "Session verified"
              : "Not verified"}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="app-muted text-xs">
            Email verification
          </span>

          <span className="text-xs font-medium">
            {identityVerified &&
              auth.emailVerified
                ? "Verified"
                : "Not confirmed"}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="app-muted text-xs">
            Session assurance
          </span>

          <span className="text-xs font-medium">
            {identityVerified
              ? String(
                  auth.assuranceLevel || "Unknown"
                ).toUpperCase()
              : "Unavailable"}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="app-muted text-xs">
            Real financial operations
          </span>

          <span className="flex items-center gap-1 text-xs font-medium">
            <LockKeyhole size={12} />
            Disabled
          </span>
        </div>
      </div>

      <Link
        href="/settings"
        className="glass-button mt-5 flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs font-medium"
      >
        <Settings size={16} />

        Application settings

        <ArrowRight size={15} />
      </Link>
    </DashboardCard>
  );
}

// ==========================================
// 17. DEMONSTRATION DISCLOSURE
// ==========================================

function DemoDisclosure() {
  return (
    <div
      className="flex items-start gap-3 rounded-2xl border p-4"
      style={{
        ...GOLD_BORDER,

        background:
          "color-mix(in srgb, var(--app-accent) 4%, transparent)",
      }}
    >
      <AlertCircle
        size={20}
        className="gold-text shrink-0"
      />

      <div>
        <p className="text-xs font-semibold">
          Demonstration environment
        </p>

        <p className="app-muted mt-2 text-[11px] leading-relaxed">
          Wallet balances, market prices,
          candles and exchange rates may be
          synthetic or illustrative.
          Real trading, deposits and
          withdrawals are not enabled.
          This dashboard must not be used
          as a live financial data source.
        </p>
      </div>
    </div>
  );
}

// ==========================================
// 18. MAIN HOME DASHBOARD
// ==========================================

export default function HomePage() {
  const auth = useAuth();

  const marketContext = useMarket();

  const wallet = useWallet();

  const currency = useCurrency();

  const {
    ready: preferencesReady,
    animationsEnabled,
  } = useAppPreferences();

  const accountReady =
    auth.ready &&
    !auth.isVerifying &&
    auth.hasVerifiedIdentity &&
    auth.canAccessAccount &&
    auth.emailVerified &&
    !auth.requiresMfa &&
    !auth.recoveryMode;

  const loading =
    !preferencesReady ||
    !auth.ready ||
    auth.isVerifying;

  // Frontend display guard only.
  // Server-side authorization remains required.

  if (loading) {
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

  if (!accountReady) {
    const destination =
      auth.hasVerifiedIdentity &&
      auth.requiresMfa
        ? "/auth/mfa"
        : auth.hasVerifiedIdentity &&
          auth.recoveryMode
          ? "/reset-password"
          : auth.hasVerifiedIdentity &&
            !auth.emailVerified
            ? "/verify-email"
            : "/login";

    return (
      <div className="mx-auto flex min-h-[65dvh] max-w-md items-center px-4">
        <DashboardCard
          gold
          className="w-full space-y-5 p-7 text-center"
        >
          <ShieldCheck
            size={42}
            className="gold-text mx-auto"
          />

          <h1 className="text-xl font-semibold">
            Account verification required
          </h1>

          <p className="app-muted text-sm leading-relaxed">
            Complete authentication before
            accessing your trading workspace.
          </p>

          <Link
            href={destination}
            className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
          >
            Continue securely
            <ArrowRight size={18} />
          </Link>
        </DashboardCard>
      </div>
    );
  }

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled
          ? "user"
          : "always"
      }
    >
      <main className="mx-auto w-full max-w-[1440px] px-3 py-4 sm:px-6 sm:py-6">

        <DashboardHeader />

        <motion.div
          initial={
            animationsEnabled
              ? { opacity: 0, y: 10 }
              : false
          }
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration:
              animationsEnabled ? 0.3 : 0,
          }}
          className="space-y-6"
        >

          {/* WELCOME */}

          <WelcomeSection />

          {/* WALLET AND QUICK ACTIONS */}

          <div className="grid min-w-0 gap-4 xl:grid-cols-[1.4fr_1fr]">
            <BalanceCard
              wallet={wallet}
              currency={currency}
            />

            <div className="flex min-w-0 flex-col gap-4">
              <QuickActions />

              <DemoDisclosure />
            </div>
          </div>

          {/* MARKET OVERVIEW */}

          <MarketOverview
            markets={marketContext.markets}
          />

          {/* CHART AND MARKET EXPLORER */}

          <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[1.15fr_1fr]">
            <ChartSection
              marketContext={marketContext}
            />

            <MarketExplorer
              marketContext={marketContext}
            />
          </div>

          {/* SECURITY */}

          <SecurityPanel />

          {/* DASHBOARD FOOTER */}

          <footer
            className="space-y-3 border-t py-5 text-center"
            style={{
              borderColor: "var(--app-border)",
            }}
          >
            <p className="gold-text flex items-center justify-center gap-2 text-[10px] font-semibold tracking-[0.18em]">
              <Activity size={14} />

              SPL TRADEX PRO
            </p>

            <p className="app-muted text-[10px]">
              Professional crypto and forex
              trading workspace
            </p>
          </footer>

        </motion.div>
      </main>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ULTRA PREMIUM HOME DASHBOARD V3
// ==========================================

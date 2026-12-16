
"use client";

// SPL TRADEX PRO
// ULTRA PREMIUM REAL MARKET WATCHLIST V2.0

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
  AnimatePresence,
} from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  Star,
  Search,
  X,
  Plus,
  Coins,
  Globe,
  Activity,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  ChevronRight,
  LayoutGrid,
  List,
  SlidersHorizontal,
  ChartCandlestick,
  Trash2,
  ShieldCheck,
  AlertCircle,
  LoaderCircle,
  CheckCircle2,
  LockKeyhole,
  Sparkles,
  Clock3,
  WifiOff,
} from "lucide-react";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import { useMarket } from "@/context/MarketContext";
import { useAuth } from "@/context/AuthContext";

// 01. WATCHLIST CONFIGURATION

const CONFIG = Object.freeze({
  version: "2.0.0",
  provider: "Twelve Data",
  pageSize: 12,
  refreshBatchSize: 4,
  cloudSyncEnabled: false,
  streamingEnabled: false,
  realTradingEnabled: false,
});

const CATEGORIES = [
  ["all", "All Assets"],
  ["crypto", "Crypto"],
  ["forex", "Forex"],
];

const SORT_OPTIONS = [
  ["default", "Saved order"],
  ["name", "Name A–Z"],
  ["gainers", "Highest change"],
  ["losers", "Lowest change"],
  ["freshness", "Newest quote"],
];

const CARD_STYLE = {
  background: "var(--app-surface)",
  borderColor: "var(--app-border)",
};

// 02. SAFE MARKET UTILITIES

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

function changeColor(value) {
  if (!validNumber(value)) {
    return "var(--app-text)";
  }

  return value > 0
    ? "#10b981"
    : value < 0
      ? "#ef4444"
      : "var(--app-text)";
}

function formatChange(value) {
  if (!validNumber(value)) return "—";

  return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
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
      return "Recent quote";

    case "delayed":
      return "Delayed quote";

    case "stale":
      return "Stale quote";

    default:
      return "Quote time unverified";
  }
}

function normalizeSearch(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function matchesSearch(market, search) {
  const query = normalizeSearch(search);

  if (!query) return true;

  return [
    market.id,
    market.name,
    market.symbol,
    market.pair,
    market.base,
    market.quote,
  ].some((value) =>
    normalizeSearch(value).includes(query)
  );
}

function getConnectionLabel(context) {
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
  danger = false,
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
        color: danger
          ? "#ef4444"
          : active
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

// 05. PREMIUM ASSET ICON

function AssetIcon({ market }) {
  return (
    <div
      className="flex size-12 shrink-0 items-center justify-center rounded-2xl border text-xl font-semibold"
      style={{
        color: "var(--app-accent)",

        background:
          "color-mix(in srgb, var(--app-accent) 10%, transparent)",

        borderColor:
          "color-mix(in srgb, var(--app-accent) 25%, var(--app-border))",
      }}
    >
      {market.icon || market.base?.[0] || "•"}
    </div>
  );
}

// 06. ACTUAL HISTORICAL SPARKLINE

function Sparkline({
  market,
  restricted,
  className = "h-10 w-24",
}) {
  if (
    restricted ||
    market.chartSource !== "twelve_data" ||
    !Array.isArray(market.candles)
  ) {
    return null;
  }

  const unique = new Map();

  for (const candle of market.candles) {
    if (
      candle.synthetic !== true &&
      Number.isSafeInteger(candle.time) &&
      candle.time > 0 &&
      candle.time <= Date.now() / 1000 + 60 &&
      validNumber(candle.close) &&
      candle.close > 0
    ) {
      unique.set(candle.time, candle.close);
    }
  }

  const values = [...unique.entries()]
    .sort((a, b) => a[0] - b[0])
    .slice(-40)
    .map((entry) => entry[1]);

  if (values.length < 2) return null;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min;

  const points = values.map((value, index) => {
    const x =
      2 + index / (values.length - 1) * 116;

    const y = range === 0
      ? 21
      : 38 - ((value - min) / range) * 34;

    return `${x},${y}`;
  }).join(" ");

  const direction =
    values.at(-1) - values[0];

  return (
    <div>
      <svg
        viewBox="0 0 120 42"
        className={className}
        role="img"
        aria-label="Historical provider closing prices"
      >
        <polyline
          points={points}
          fill="none"
          stroke={changeColor(direction)}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <p className="app-muted text-center text-[9px]">
        {market.chartTimeframe || "Historical"} candles
      </p>
    </div>
  );
}

// 07. PREMIUM WATCHLIST HEADER

function WatchlistHeader({
  context,
  count,
  onAdd,
  onRefresh,
  refreshing,
  canRefresh,
}) {
  const {
    preferences,
    feedback,
    animationsEnabled,
  } = useAppPreferences();

  return (
    <header className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/markets"
          className="glass-button flex items-center gap-2 rounded-xl px-4 py-3 text-xs"
          onClick={() => void feedback("navigation")}
        >
          <ArrowLeft size={17} />
          Markets
        </Link>

        <div className="flex gap-2">
          <IconButton
            icon={RefreshCw}
            label="Refresh saved market quotes"
            disabled={!canRefresh}
            spinning={refreshing && animationsEnabled}
            onClick={onRefresh}
          />

          <IconButton
            icon={Plus}
            label="Add instruments"
            active
            onClick={onAdd}
          />
        </div>
      </div>

      <section
        className="relative isolate overflow-hidden rounded-[32px] border p-6 sm:p-8"
        style={{
          background:
            preferences.theme === "dark"
              ? "linear-gradient(135deg,#2b261a,#151515 55%,#0d0e10)"
              : "linear-gradient(135deg,#fffdf6,#f6ecd6 55%,#ffffff)",

          borderColor:
            "color-mix(in srgb, var(--app-accent) 35%, var(--app-border))",
        }}
      >
        <Star
          aria-hidden="true"
          size={220}
          strokeWidth={0.7}
          className="gold-text pointer-events-none absolute -right-8 -top-8 opacity-[0.07]"
        />

        <div className="relative">
          <p className="gold-text mb-3 flex items-center gap-2 text-[10px] font-semibold tracking-[0.18em]">
            <Sparkles size={14} />
            PERSONAL MARKET TERMINAL
          </p>

          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            My Watchlist
          </h1>

          <p className="app-muted mt-3 max-w-md text-xs leading-relaxed sm:text-sm">
            Monitor your favourite cryptocurrency assets
            and global forex instruments in one
            professional workspace.
          </p>

          <div className="mt-7 flex items-center gap-4">
            <div
              className="flex size-16 items-center justify-center rounded-2xl border"
              style={{
                color: "var(--app-accent)",

                background:
                  "color-mix(in srgb, var(--app-accent) 10%, transparent)",

                borderColor:
                  "color-mix(in srgb, var(--app-accent) 35%, transparent)",
              }}
            >
              <Star size={29} fill="currentColor" />
            </div>

            <div>
              <p className="text-4xl font-semibold tabular-nums">
                {count}
              </p>

              <p className="app-muted mt-1 text-xs">
                Saved instruments
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <span className="gold-text flex items-center gap-2 rounded-full border border-current px-3 py-1.5 text-[10px]">
              <Activity size={13} />
              {getConnectionLabel(context)}
            </span>

            <span
              className="app-muted rounded-full border px-3 py-1.5 text-[10px]"
              style={{ borderColor: "var(--app-border)" }}
            >
              Local watchlist
            </span>
          </div>
        </div>
      </section>
    </header>
  );
}

// 08. WATCHLIST STATISTICS

function WatchlistStatistics({
  markets,
  restricted,
}) {
  const quoted = restricted
    ? []
    : markets.filter(hasQuote);

  const items = [
    {
      label: "Crypto assets",
      value: markets.filter(
        (m) => m.category === "crypto"
      ).length,
      icon: Coins,
      color: "var(--app-accent)",
    },
    {
      label: "Forex pairs",
      value: markets.filter(
        (m) => m.category === "forex"
      ).length,
      icon: Globe,
      color: "var(--app-accent)",
    },
    {
      label: "Rising quotes",
      value: quoted.length
        ? quoted.filter(
            (m) => validNumber(m.changePercent) &&
              m.changePercent > 0
          ).length
        : "—",
      icon: TrendingUp,
      color: "#10b981",
    },
    {
      label: "Falling quotes",
      value: quoted.length
        ? quoted.filter(
            (m) => validNumber(m.changePercent) &&
              m.changePercent < 0
          ).length
        : "—",
      icon: TrendingDown,
      color: "#ef4444",
    },
  ];

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">
        Watchlist Overview
      </h2>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <Card key={item.label} className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="app-muted text-[11px]">
                  {item.label}
                </span>

                <Icon size={20} style={{ color: item.color }} />
              </div>

              <p className="mt-4 text-3xl font-semibold tabular-nums">
                {item.value}
              </p>
            </Card>
          );
        })}
      </div>

      <p className="app-muted text-[10px]">
        {quoted.length} of {markets.length} saved instruments
        have received provider quotes. Prices may be delayed.
      </p>
    </section>
  );
}

// 09. MARKET CONNECTION CENTER

function ConnectionCenter({
  context,
  refreshing,
  canRefresh,
  onRefresh,
  batch,
  notice,
}) {
  const Icon = context.online ? Activity : WifiOff;

  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Icon size={27} className="gold-text" />

          <div>
            <h2 className="text-sm font-semibold">
              Market Data Connection
            </h2>

            <p className="app-muted mt-1 text-xs">
              {getConnectionLabel(context)}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={!canRefresh}
          onClick={onRefresh}
          className="gold-button flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold disabled:opacity-40"
        >
          <RefreshCw size={16} />

          {refreshing ? "Refreshing..." : "Refresh batch"}
        </button>
      </div>

      <div
        className="grid grid-cols-2 gap-4 border-t pt-4 sm:grid-cols-3"
        style={{ borderColor: "var(--app-border)" }}
      >
        {[
          ["Provider", CONFIG.provider],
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

      <div
        className="rounded-xl border p-3"
        style={{ borderColor: "var(--app-border)" }}
      >
        <p className="app-muted text-[10px]">
          Next quote batch
        </p>

        <p className="mt-2 text-xs font-medium">
          {batch.length
            ? batch.map((m) => m.pair).join(" · ")
            : "No supported saved instruments"}
        </p>
      </div>

      <p className="app-muted text-[10px] leading-relaxed">
        Each request refreshes up to four saved instruments.
        Successful requests advance to the next batch.
        Cached provider data may be returned.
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

// 10. CATEGORY SELECTOR

function CategorySelector({ value, onChange }) {
  const { feedback } = useAppPreferences();

  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {CATEGORIES.map(([id, label]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => {
            onChange(id);
            void feedback("click");
          }}
          className={`shrink-0 rounded-xl px-4 py-3 text-xs font-medium ${
            value === id
              ? "gold-button"
              : "glass-button"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

// 11. SEARCH INPUT

function SearchInput({
  value,
  onChange,
  placeholder,
  label,
}) {
  return (
    <div
      className="flex items-center gap-3 rounded-xl border px-3"
      style={{ borderColor: "var(--app-border)" }}
    >
      <Search size={18} className="gold-text shrink-0" />

      <input
        type="search"
        aria-label={label}
        value={value}
        maxLength={80}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-12 min-w-0 flex-1 bg-transparent text-sm outline-none"
      />

      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange("")}
        >
          <X size={17} />
        </button>
      )}
    </div>
  );
}

// 12. WATCHLIST FILTERS

function WatchlistFilters({
  category,
  setCategory,
  search,
  setSearch,
  sort,
  setSort,
  view,
  setView,
  manageMode,
  setManageMode,
}) {
  const { feedback } = useAppPreferences();

  return (
    <div className="space-y-4">
      <CategorySelector
        value={category}
        onChange={setCategory}
      />

      <SearchInput
        value={search}
        onChange={setSearch}
        label="Search watchlist"
        placeholder="Search BTC, ETH, EUR/USD..."
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-[150px] flex-1">
          <label
            htmlFor="watchlist-sort"
            className="app-muted mb-2 block text-[10px]"
          >
            Sort instruments
          </label>

          <select
            id="watchlist-sort"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            className="app-select min-h-11 w-full rounded-xl px-3 text-xs"
          >
            {SORT_OPTIONS.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex self-end gap-2">
          <IconButton
            icon={List}
            label="List view"
            active={view === "list"}
            pressed={view === "list"}
            onClick={() => {
              setView("list");
              void feedback("click");
            }}
          />

          <IconButton
            icon={LayoutGrid}
            label="Grid view"
            active={view === "grid"}
            pressed={view === "grid"}
            onClick={() => {
              setView("grid");
              void feedback("click");
            }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          aria-pressed={manageMode}
          onClick={() => {
            setManageMode(!manageMode);
            void feedback("click");
          }}
          className="glass-button flex min-h-11 items-center gap-2 rounded-xl px-4 text-xs"
        >
          {manageMode
            ? <CheckCircle2 size={17} />
            : <SlidersHorizontal size={17} />}

          {manageMode ? "Done" : "Manage watchlist"}
        </button>

        <button
          type="button"
          onClick={() => {
            setCategory("all");
            setSearch("");
            setSort("default");
            void feedback("click");
          }}
          className="gold-text text-xs"
        >
          Reset filters
        </button>
      </div>
    </div>
  );
}

// 13. PROVIDER QUOTE DISPLAY

function QuoteDisplay({
  market,
  context,
  restricted,
  large = false,
}) {
  const available = !restricted && hasQuote(market);

  return (
    <div className="min-w-0">
      <p
        className={`break-all font-semibold tabular-nums ${
          large ? "text-xl" : "text-sm"
        }`}
      >
        {available
          ? formatPrice(context, market)
          : "—"}
      </p>

      <p
        className="mt-1 text-xs font-medium tabular-nums"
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

      <p className="app-muted mt-2 text-[10px]">
        {restricted
          ? "Restricted"
          : freshnessLabel(market)}
      </p>
    </div>
  );
}

// 14. PREMIUM WATCHLIST ROW

function WatchlistRow({
  market,
  context,
  restricted,
  manageMode,
  onRemove,
}) {
  const { feedback } = useAppPreferences();

  return (
    <article
      className="flex min-w-0 items-center gap-2 rounded-2xl border p-3 sm:gap-4"
      style={{ borderColor: "var(--app-border)" }}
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

          <p className="gold-text mt-1 text-[9px] uppercase">
            {market.category}
          </p>
        </div>

        <div className="hidden shrink-0 md:block">
          <Sparkline
            market={market}
            restricted={restricted}
          />
        </div>

        <div className="text-right">
          <QuoteDisplay
            market={market}
            context={context}
            restricted={restricted}
          />
        </div>
      </Link>

      <IconButton
        icon={manageMode ? Trash2 : Star}
        label={`Remove ${market.pair}`}
        danger={manageMode}
        active={!manageMode}
        filled={!manageMode}
        onClick={() => onRemove(market)}
      />
    </article>
  );
}

// 15. PREMIUM WATCHLIST GRID CARD

function WatchlistGridCard({
  market,
  context,
  restricted,
  manageMode,
  onRemove,
}) {
  const { feedback } = useAppPreferences();

  const available = !restricted && hasQuote(market);

  return (
    <Card className="space-y-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <AssetIcon market={market} />

        <IconButton
          icon={manageMode ? Trash2 : Star}
          label={`Remove ${market.pair}`}
          danger={manageMode}
          active={!manageMode}
          filled={!manageMode}
          onClick={() => onRemove(market)}
        />
      </div>

      <Link
        href={`/markets/${encodeURIComponent(market.id)}`}
        onClick={() => {
          context.selectMarket(market.id);
          void feedback("navigation");
        }}
        className="block min-w-0 space-y-4"
      >
        <div>
          <h3 className="break-words text-base font-semibold">
            {market.pair}
          </h3>

          <p className="app-muted mt-1 text-[10px]">
            {market.name}
          </p>
        </div>

        <QuoteDisplay
          market={market}
          context={context}
          restricted={restricted}
          large
        />

        <Sparkline
          market={market}
          restricted={restricted}
          className="h-14 w-full"
        />

        <div
          className="space-y-2 border-t pt-3"
          style={{ borderColor: "var(--app-border)" }}
        >
          <p className="app-muted flex items-start gap-1 text-[10px]">
            <Clock3 size={12} className="shrink-0" />

            {available
              ? formatDate(market.updatedAt)
              : "Quote time unavailable"}
          </p>

          <span className="gold-text flex items-center gap-1 text-xs">
            Open terminal
            <ChevronRight size={14} />
          </span>
        </div>
      </Link>
    </Card>
  );
}

// 16. ADD ASSETS PANEL

function AddAssetsPanel({
  context,
  onClose,
  onStatus,
}) {
  const {
    feedback,
    animationsEnabled,
  } = useAppPreferences();

  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");

  const available = context.markets.filter(
    (market) =>
      !context.watchlist.includes(market.id) &&
      (category === "all" || market.category === category) &&
      matchesSearch(market, search)
  );

  function addAsset(market) {
    if (
      !context.ready ||
      context.isFavorite(market.id)
    ) return;

    context.addToWatchlist(market.id);

    onStatus(`${market.pair}: add requested.`);

    void feedback("click");
  }

  return (
    <motion.section
      initial={animationsEnabled
        ? { opacity: 0, y: 8 }
        : false}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: animationsEnabled ? 0.2 : 0 }}
    >
      <Card gold className="space-y-5 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Plus size={20} className="gold-text" />
              Add Instruments
            </h2>

            <p className="app-muted mt-1 text-xs">
              Build your personal market collection
            </p>
          </div>

          <IconButton
            icon={X}
            label="Close add instruments"
            onClick={onClose}
          />
        </div>

        <CategorySelector
          value={category}
          onChange={setCategory}
        />

        <SearchInput
          value={search}
          onChange={setSearch}
          label="Search available instruments"
          placeholder="Find crypto or forex"
        />

        <p className="app-muted text-xs">
          {available.length} available instruments
        </p>

        <div className="max-h-[420px] space-y-2 overflow-y-auto">
          {available.map((market) => (
            <div
              key={market.id}
              className="flex items-center gap-3 rounded-2xl border p-3"
              style={{ borderColor: "var(--app-border)" }}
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
                  {market.providerSupported
                    ? "Provider-supported instrument"
                    : "Quote integration unavailable"}
                </p>
              </div>

              <IconButton
                icon={Plus}
                label={`Add ${market.pair}`}
                active
                onClick={() => addAsset(market)}
              />
            </div>
          ))}

          {!available.length && (
            <div className="py-8 text-center">
              <CheckCircle2
                size={34}
                className="gold-text mx-auto"
              />

              <p className="app-muted mt-3 text-xs">
                No additional matching instruments.
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="gold-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold"
        >
          <CheckCircle2 size={17} />
          Done
        </button>
      </Card>
    </motion.section>
  );
}

// 17. REMOVE CONFIRMATION

function RemoveConfirmation({
  market,
  onCancel,
  onConfirm,
}) {
  return (
    <Card gold className="space-y-4 p-5">
      <div className="flex items-start gap-3">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-red-500/10 text-red-500">
          <Trash2 size={23} />
        </div>

        <div>
          <h3 className="text-sm font-semibold">
            Remove {market.pair}?
          </h3>

          <p className="app-muted mt-2 text-xs leading-relaxed">
            This instrument will be removed from your
            synchronized local watchlist. You can add
            it again at any time.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="glass-button min-h-12 rounded-xl text-xs"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={onConfirm}
          className="min-h-12 rounded-xl border border-red-500/30 bg-red-500/10 text-xs font-semibold text-red-500"
        >
          Remove instrument
        </button>
      </div>
    </Card>
  );
}

// 18. EMPTY WATCHLIST

function EmptyWatchlist({ onAdd }) {
  return (
    <div className="px-4 py-12 text-center">
      <div
        className="mx-auto flex size-20 items-center justify-center rounded-[28px] border"
        style={{
          color: "var(--app-accent)",

          background:
            "color-mix(in srgb, var(--app-accent) 8%, transparent)",

          borderColor:
            "color-mix(in srgb, var(--app-accent) 30%, var(--app-border))",
        }}
      >
        <Star size={36} strokeWidth={1.4} />
      </div>

      <h3 className="mt-5 text-lg font-semibold">
        Your watchlist is empty
      </h3>

      <p className="app-muted mx-auto mt-3 max-w-xs text-xs leading-relaxed">
        Add cryptocurrency assets and forex pairs
        to create your personal market workspace.
      </p>

      <button
        type="button"
        onClick={onAdd}
        className="gold-button mx-auto mt-6 flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 text-sm"
      >
        <Plus size={18} />
        Add your first instrument
      </button>
    </div>
  );
}

// 19. STORAGE AND DATA TRANSPARENCY

function WatchlistDisclosure({ context }) {
  return (
    <Card className="space-y-5 p-5">
      <div className="flex items-start gap-3">
        <ShieldCheck size={24} className="gold-text shrink-0" />

        <div>
          <h3 className="text-sm font-semibold">
            Watchlist Storage
          </h3>

          <p className="app-muted mt-2 text-xs leading-relaxed">
            {context.storageAvailable
              ? "Your saved instruments are synchronized across app pages using local browser storage. Cloud synchronization across devices is not enabled."
              : "Persistent browser storage is unavailable. Watchlist changes may be lost when the session ends."}
          </p>
        </div>
      </div>

      <div
        className="flex items-start gap-3 border-t pt-5"
        style={{ borderColor: "var(--app-border)" }}
      >
        <Activity size={23} className="gold-text shrink-0" />

        <div>
          <h3 className="text-sm font-semibold">
            Provider Data Transparency
          </h3>

          <p className="app-muted mt-2 text-xs leading-relaxed">
            Quotes and historical candles are supplied by
            Twelve Data when available for authorized
            private testing. Missing values remain blank.
            Mini charts appear only when actual historical
            candles have already been loaded.
          </p>

          <p className="app-muted mt-2 text-xs leading-relaxed">
            Prices retain their original quote currencies.
            Data may be delayed, cached or stale.
          </p>
        </div>
      </div>

      <div
        className="flex items-start gap-3 border-t pt-5"
        style={{ borderColor: "var(--app-border)" }}
      >
        <LockKeyhole size={21} className="gold-text shrink-0" />

        <div>
          <h3 className="text-sm font-semibold">
            Trading Restrictions
          </h3>

          <p className="app-muted mt-2 text-xs leading-relaxed">
            Continuous streaming, real-money trading
            and provider-based price alerts are disabled.
          </p>

          <Link
            href="/risk-disclosure"
            className="gold-text mt-3 inline-flex items-center gap-1 text-xs"
          >
            Risk disclosure
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </Card>
  );
}

// 20. WATCHLIST WORKSPACE

function WatchlistWorkspace() {
  const context = useMarket();

  const {
    animationsEnabled,
    feedback,
  } = useAppPreferences();

  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("default");
  const [view, setView] = useState("list");
  const [page, setPage] = useState(1);

  const [manageMode, setManageMode] = useState(false);
  const [showAddAssets, setShowAddAssets] = useState(false);
  const [pendingRemoval, setPendingRemoval] = useState(null);

  const [notice, setNotice] = useState("");
  const [status, setStatus] = useState("");
  const [manualBusy, setManualBusy] = useState(false);
  const [batchCursor, setBatchCursor] = useState(0);

  const mountedRef = useRef(false);
  const requestLockRef = useRef(false);

  const restricted =
    context.connectionStatus?.status === "restricted";

  const savedMarkets = context.watchlistMarkets;

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // 21. ADVANCED FILTERING AND SORTING

  const filtered = useMemo(() => {
    const result = savedMarkets.filter(
      (market) =>
        (category === "all" || market.category === category) &&
        matchesSearch(market, search)
    );

    if (sort === "name") {
      result.sort((a, b) =>
        String(a.name).localeCompare(String(b.name))
      );
    }

    if (
      !restricted &&
      (sort === "gainers" || sort === "losers")
    ) {
      result.sort((a, b) => {
        const validA =
          hasQuote(a) && validNumber(a.changePercent);

        const validB =
          hasQuote(b) && validNumber(b.changePercent);

        if (!validA && !validB) return 0;
        if (!validA) return 1;
        if (!validB) return -1;

        return sort === "gainers"
          ? b.changePercent - a.changePercent
          : a.changePercent - b.changePercent;
      });
    }

    if (!restricted && sort === "freshness") {
      result.sort((a, b) => {
        const timestampA =
          hasQuote(a) && validNumber(a.timestamp)
            ? a.timestamp
            : 0;

        const timestampB =
          hasQuote(b) && validNumber(b.timestamp)
            ? b.timestamp
            : 0;

        return timestampB - timestampA;
      });
    }

    return result;
  }, [
    savedMarkets,
    category,
    search,
    sort,
    restricted,
  ]);

  // 22. PAGINATION

  const pageCount = Math.max(
    1,
    Math.ceil(filtered.length / CONFIG.pageSize)
  );

  const currentPage = Math.min(page, pageCount);

  const start =
    (currentPage - 1) * CONFIG.pageSize;

  const visibleMarkets = filtered.slice(
    start,
    start + CONFIG.pageSize
  );

  // 23. ROTATING QUOTE BATCHES

  const supportedMarkets = savedMarkets.filter(
    (market) => market.providerSupported
  );

  const safeCursor =
    supportedMarkets.length
      ? batchCursor % supportedMarkets.length
      : 0;

  const batch = supportedMarkets.slice(
    safeCursor,
    safeCursor + CONFIG.refreshBatchSize
  );

  const refreshing =
    manualBusy || context.refreshing;

  const canRefresh = Boolean(
    context.ready &&
    context.online &&
    !restricted &&
    !refreshing &&
    batch.length
  );

  async function refreshWatchlist() {
    if (!canRefresh || requestLockRef.current) return;

    requestLockRef.current = true;

    setManualBusy(true);
    setNotice("");

    try {
      const result = await context.refreshMarkets({
        marketIds: batch.map((market) => market.id),
        playFeedback: true,
      });

      if (!mountedRef.current) return;

      if (result.success) {
        setNotice(
          `${result.count ?? 0} provider quotes received${
            result.partial ? " · Partial response" : ""
          }.`
        );

        setBatchCursor(
          (safeCursor + batch.length) %
          supportedMarkets.length
        );
      } else {
        setNotice(
          result.reason === "cooldown"
            ? "Please wait at least 60 seconds between quote requests."
            : result.reason === "busy"
              ? "Another market request is in progress."
              : "Provider quotes unavailable. Check your access and API limits."
        );
      }
    } catch {
      if (mountedRef.current) {
        setNotice("Unable to refresh saved markets.");
        void feedback("error");
      }
    } finally {
      requestLockRef.current = false;

      if (mountedRef.current) {
        setManualBusy(false);
      }
    }
  }

  // 24. WATCHLIST MANAGEMENT

  function openAddAssets() {
    setPendingRemoval(null);
    setShowAddAssets(true);
    setStatus("");

    void feedback("click");
  }

  function requestRemove(market) {
    setShowAddAssets(false);
    setPendingRemoval(market);
    setStatus("");

    void feedback("click");
  }

  function confirmRemove() {
    if (!pendingRemoval || !context.ready) return;

    if (context.isFavorite(pendingRemoval.id)) {
      context.removeFromWatchlist(pendingRemoval.id);

      setStatus(
        `${pendingRemoval.pair}: removal requested.`
      );

      void feedback("click");
    }

    setPendingRemoval(null);
    setBatchCursor(0);
  }

  const ItemComponent =
    view === "grid"
      ? WatchlistGridCard
      : WatchlistRow;

  // 25. COMPLETE PREMIUM WORKSPACE

  return (
    <MotionConfig
      reducedMotion={animationsEnabled ? "user" : "always"}
    >
      <motion.main
        initial={animationsEnabled
          ? { opacity: 0, y: 10 }
          : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: animationsEnabled ? 0.3 : 0,
        }}
        className="app-page mx-auto w-full max-w-[1440px] space-y-6 px-3 py-5 sm:px-6"
      >

        {/* PREMIUM HEADER */}

        <WatchlistHeader
          context={context}
          count={savedMarkets.length}
          onAdd={openAddAssets}
          onRefresh={refreshWatchlist}
          refreshing={refreshing}
          canRefresh={canRefresh}
        />

        {/* MARKET CONNECTION */}

        <ConnectionCenter
          context={context}
          refreshing={refreshing}
          canRefresh={canRefresh}
          onRefresh={refreshWatchlist}
          batch={batch}
          notice={notice}
        />

        {/* WATCHLIST STATISTICS */}

        <WatchlistStatistics
          markets={savedMarkets}
          restricted={restricted}
        />

        {/* ACTION STATUS */}

        {status && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-2xl border p-4 text-xs"
            style={{ borderColor: "var(--app-border)" }}
          >
            <CheckCircle2 size={19} className="gold-text shrink-0" />

            <span className="flex-1">
              {status}
            </span>

            <button
              type="button"
              aria-label="Dismiss message"
              onClick={() => setStatus("")}
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* ADD INSTRUMENTS */}

        <AnimatePresence initial={false}>
          {showAddAssets && (
            <AddAssetsPanel
              key="add-assets"
              context={context}
              onStatus={setStatus}
              onClose={() => {
                setShowAddAssets(false);
                void feedback("click");
              }}
            />
          )}
        </AnimatePresence>

        {/* REMOVE CONFIRMATION */}

        {pendingRemoval && (
          <RemoveConfirmation
            market={pendingRemoval}
            onCancel={() => setPendingRemoval(null)}
            onConfirm={confirmRemove}
          />
        )}

        {/* SAVED MARKETS */}

        <Card className="space-y-5 p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <Star size={20} className="gold-text" />
                Saved Markets
              </h2>

              <p className="app-muted mt-1 text-xs">
                Your personal market collection
              </p>
            </div>

            <IconButton
              icon={Plus}
              label="Add more instruments"
              active
              onClick={openAddAssets}
            />
          </div>

          <WatchlistFilters
            category={category}
            setCategory={(value) => {
              setCategory(value);
              setPage(1);
            }}
            search={search}
            setSearch={(value) => {
              setSearch(value);
              setPage(1);
            }}
            sort={sort}
            setSort={(value) => {
              setSort(value);
              setPage(1);
            }}
            view={view}
            setView={setView}
            manageMode={manageMode}
            setManageMode={setManageMode}
          />

          <p className="app-muted text-[11px]">
            {filtered.length} matching instruments
          </p>

          {!savedMarkets.length ? (
            <EmptyWatchlist onAdd={openAddAssets} />
          ) : !visibleMarkets.length ? (
            <div className="py-10 text-center">
              <Search size={34} className="gold-text mx-auto" />

              <h3 className="mt-4 text-sm font-semibold">
                No matching instruments
              </h3>

              <p className="app-muted mt-2 text-xs">
                Try another search or category.
              </p>
            </div>
          ) : (
            <div
              className={
                view === "grid"
                  ? "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
                  : "space-y-2"
              }
            >
              {visibleMarkets.map((market) => (
                <ItemComponent
                  key={market.id}
                  market={market}
                  context={context}
                  restricted={restricted}
                  manageMode={manageMode}
                  onRemove={requestRemove}
                />
              ))}
            </div>
          )}

          {/* PAGINATION */}

          {pageCount > 1 && (
            <div className="flex items-center justify-between gap-3">
              <IconButton
                icon={ArrowLeft}
                label="Previous page"
                disabled={currentPage <= 1}
                onClick={() => {
                  setPage(currentPage - 1);
                  void feedback("click");
                }}
              />

              <span className="app-muted text-xs">
                Page {currentPage} of {pageCount}
              </span>

              <IconButton
                icon={ArrowRight}
                label="Next page"
                disabled={currentPage >= pageCount}
                onClick={() => {
                  setPage(currentPage + 1);
                  void feedback("click");
                }}
              />
            </div>
          )}
        </Card>

        {/* DISCOVER MARKETS */}

        <Card gold className="space-y-5 p-5">
          <div className="flex items-start gap-3">
            <ChartCandlestick
              size={29}
              className="gold-text shrink-0"
            />

            <div>
              <h2 className="text-base font-semibold">
                Discover Global Markets
              </h2>

              <p className="app-muted mt-2 text-xs leading-relaxed">
                Explore cryptocurrency and forex instruments,
                actual provider quotes, historical charts
                and professional market information.
              </p>
            </div>
          </div>

          <Link
            href="/markets"
            onClick={() => void feedback("navigation")}
            className="gold-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-sm font-semibold"
          >
            Explore All Markets
            <ArrowRight size={17} />
          </Link>
        </Card>

        {/* STORAGE AND DATA DISCLOSURE */}

        <WatchlistDisclosure context={context} />

        {/* PREMIUM FOOTER */}

        <footer
          className="space-y-2 border-t py-6 text-center"
          style={{ borderColor: "var(--app-border)" }}
        >
          <p className="gold-text flex items-center justify-center gap-2 text-[10px] font-semibold tracking-[0.18em]">
            <Sparkles size={14} />
            SPL TRADEX PRO
          </p>

          <p className="app-muted text-[10px]">
            Personal Global Market Workspace
          </p>
        </footer>

      </motion.main>
    </MotionConfig>
  );
}

// 26. MAIN AUTHORIZED WATCHLIST PAGE

export default function WatchlistPage() {
  const auth = useAuth();
  const context = useMarket();

  const {
    ready: preferencesReady,
  } = useAppPreferences();

  if (
    !preferencesReady ||
    !auth.ready ||
    auth.isVerifying ||
    !context.ready ||
    context.loading
  ) {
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
          Preparing your watchlist...
        </p>
      </div>
    );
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

          <p className="app-muted text-sm">
            Complete authentication to access your watchlist.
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
    <WatchlistWorkspace key={auth.userId} />
  );
}

// END — SPL TRADEX PRO
// ULTRA PREMIUM REAL MARKET WATCHLIST V2.0

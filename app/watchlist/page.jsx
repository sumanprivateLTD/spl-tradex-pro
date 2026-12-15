
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED PREMIUM WATCHLIST PAGE
// VERSION 1.0
// ==========================================

import {
  useMemo,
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
  ArrowUpRight,
  ArrowDownRight,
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
} from "lucide-react";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import {
  useMarket,
} from "@/context/MarketContext";

// ==========================================
// 01. WATCHLIST CONFIGURATION
// ==========================================

const WATCHLIST_CONFIG = Object.freeze({
  version: 1,

  applicationName: "SPL Tradex Pro",

  marketDetailsReady: true,

  pageSize: 12,

  cloudSyncEnabled: false,

  liveMarketDataEnabled: false,

  realTradingEnabled: false,
});

const CATEGORIES = [
  { id: "all", label: "All assets" },
  { id: "crypto", label: "Crypto" },
  { id: "forex", label: "Forex" },
];

const SORT_OPTIONS = [
  { id: "default", label: "Default order" },
  { id: "name", label: "Name A–Z" },
  { id: "gainers", label: "Top gainers" },
  { id: "losers", label: "Top losers" },
];

const CARD_STYLE = {
  background: "var(--app-surface)",

  borderColor: "var(--app-border)",
};

// ==========================================
// 02. UTILITY FUNCTIONS
// ==========================================

function validNumber(value) {
  return (
    value !== null &&
    value !== undefined &&
    value !== "" &&
    Number.isFinite(Number(value))
  );
}

function changeColor(value) {
  if (!validNumber(value)) {
    return "var(--app-text)";
  }

  return Number(value) > 0
    ? "#10b981"
    : Number(value) < 0
      ? "#ef4444"
      : "var(--app-text)";
}

function formatChange(value) {
  if (!validNumber(value)) {
    return "—";
  }

  const number = Number(value);

  return `${number > 0 ? "+" : ""}${number.toFixed(2)}%`;
}

function formatPriceSafe(
  marketContext,
  market
) {
  try {
    return marketContext.formatPrice(
      market,
      market.price
    );
  } catch {
    return "—";
  }
}

function getMarketUrl(marketId) {
  return `/markets/${encodeURIComponent(marketId)}`;
}

function matchesSearch(market, search) {
  const query =
    search.trim().toLowerCase();

  if (!query) return true;

  return [
    market.name,
    market.symbol,
    market.pair,
    market.base,
    market.quote,
  ].some((value) =>
    String(value || "")
      .toLowerCase()
      .includes(query)
  );
}

// ==========================================
// 03. PREMIUM CARD
// ==========================================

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

        ...(gold
          ? {
              borderColor:
                "color-mix(in srgb, var(--app-accent) 30%, var(--app-border))",
            }
          : {}),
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
  danger = false,
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="icon-button flex size-11 shrink-0 items-center justify-center rounded-xl border disabled:opacity-40"
      style={{
        color: danger
          ? "#ef4444"
          : active
            ? "var(--app-accent)"
            : "var(--app-text)",

        borderColor: active
          ? "var(--app-accent)"
          : "var(--app-border)",

        background: active
          ? "color-mix(in srgb, var(--app-accent) 8%, transparent)"
          : "transparent",
      }}
    >
      <Icon
        size={19}
        strokeWidth={1.8}
      />
    </button>
  );
}

// ==========================================
// 05. ASSET ICON
// ==========================================

function AssetIcon({ market }) {
  return (
    <div
      className="flex size-12 shrink-0 items-center justify-center rounded-2xl border text-xl font-semibold"
      style={{
        color: "var(--app-accent)",

        background:
          "color-mix(in srgb, var(--app-accent) 8%, transparent)",

        borderColor:
          "color-mix(in srgb, var(--app-accent) 25%, var(--app-border))",
      }}
    >
      {market.icon ||
        market.base?.slice(0, 1) ||
        "•"}
    </div>
  );
}

// ==========================================
// 06. MINI SPARKLINE CHART
// ==========================================

function Sparkline({
  market,
  className = "h-10 w-20",
}) {
  const values = Array.isArray(market.values)
    ? market.values
        .filter(validNumber)
        .map(Number)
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
        2 + index / (values.length - 1) * 116;

      const y =
        38 - ((value - min) / range) * 34;

      return `${x},${y}`;
    }
  ).join(" ");

  return (
    <svg
      viewBox="0 0 120 42"
      className={className}
      aria-hidden="true"
    >
      <polyline
        points={points}
        fill="none"
        stroke={changeColor(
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
// 07. WATCHLIST HEADER
// ==========================================

function WatchlistHeader({
  marketContext,
  count,
  onAdd,
}) {
  const {
    preferences,
    feedback,
  } = useAppPreferences();

  return (
    <header className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/markets"
          className="glass-button flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs"
          onClick={() => {
            void feedback("navigation");
          }}
        >
          <ArrowLeft size={17} />

          Markets
        </Link>

        <div className="flex gap-2">
          <IconButton
            icon={RefreshCw}
            label="Refresh sample markets"
            disabled={
              !marketContext.ready ||
              marketContext.refreshing
            }
            onClick={() => {
              void marketContext.refreshMarkets();
            }}
          />

          <IconButton
            icon={Plus}
            label="Add assets"
            active
            disabled={!marketContext.ready}
            onClick={onAdd}
          />
        </div>
      </div>

      <section
        className="relative isolate overflow-hidden rounded-[30px] border p-6 sm:p-8"
        style={{
          background:
            preferences.theme === "dark"
              ? "linear-gradient(135deg,#2b261a,#151515 55%,#0d0e10)"
              : "linear-gradient(135deg,#fffdf6,#f6ecd6 55%,#ffffff)",

          borderColor:
            "color-mix(in srgb, var(--app-accent) 30%, var(--app-border))",
        }}
      >
        <div
          aria-hidden="true"
          className="gold-text pointer-events-none absolute -right-8 -top-8 opacity-[0.08]"
        >
          <Star
            size={210}
            strokeWidth={0.8}
          />
        </div>

        <div className="relative">
          <p className="gold-text mb-3 flex items-center gap-2 text-[10px] font-semibold tracking-[0.2em]">
            <Sparkles size={14} />

            PERSONAL MARKET TERMINAL
          </p>

          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            My Watchlist
          </h1>

          <p className="app-muted mt-3 max-w-md text-xs leading-relaxed sm:text-sm">
            Follow your favourite crypto assets
            and global currency pairs in one
            professional workspace.
          </p>

          <div className="mt-6 flex items-center gap-4">
            <div
              className="flex size-14 items-center justify-center rounded-2xl border"
              style={{
                color: "var(--app-accent)",

                borderColor:
                  "color-mix(in srgb, var(--app-accent) 35%, transparent)",

                background:
                  "color-mix(in srgb, var(--app-accent) 8%, transparent)",
              }}
            >
              <Star
                size={26}
                fill="currentColor"
              />
            </div>

            <div>
              <p className="text-3xl font-semibold tabular-nums">
                {count}
              </p>

              <p className="app-muted text-xs">
                Saved instruments
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <span className="gold-text rounded-full border border-current px-3 py-1.5 text-[10px]">
              SAMPLE MARKET DATA
            </span>

            <span
              className="app-muted rounded-full border px-3 py-1.5 text-[10px]"
              style={{
                borderColor: "var(--app-border)",
              }}
            >
              Local watchlist
            </span>
          </div>
        </div>
      </section>
    </header>
  );
}

// ==========================================
// 08. WATCHLIST STATISTICS
// ==========================================

function WatchlistStatistics({ markets }) {
  const items = [
    {
      label: "Crypto assets",

      value: markets.filter(
        (market) =>
          market.category === "crypto"
      ).length,

      icon: Coins,

      color: "var(--app-accent)",
    },
    {
      label: "Forex pairs",

      value: markets.filter(
        (market) =>
          market.category === "forex"
      ).length,

      icon: Globe,

      color: "var(--app-accent)",
    },
    {
      label: "Rising assets",

      value: markets.filter(
        (market) =>
          validNumber(market.changePercent) &&
          Number(market.changePercent) > 0
      ).length,

      icon: TrendingUp,

      color: "#10b981",
    },
    {
      label: "Falling assets",

      value: markets.filter(
        (market) =>
          validNumber(market.changePercent) &&
          Number(market.changePercent) < 0
      ).length,

      icon: TrendingDown,

      color: "#ef4444",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <Card
            key={item.label}
            className="p-4 sm:p-5"
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <span className="app-muted text-[11px]">
                {item.label}
              </span>

              <Icon
                size={20}
                style={{
                  color: item.color,
                }}
              />
            </div>

            <p
              className="text-3xl font-semibold tabular-nums"
              style={{
                color: item.color,
              }}
            >
              {item.value}
            </p>

            <p className="app-muted mt-2 text-[10px]">
              Saved market universe
            </p>
          </Card>
        );
      })}
    </div>
  );
}

// ==========================================
// 09. WATCHLIST FILTERS
// ==========================================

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
  const { feedback } =
    useAppPreferences();

  const [showFilters, setShowFilters] =
    useState(false);

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-2">
        {CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={
              category === item.id
            }
            onClick={() => {
              setCategory(item.id);

              void feedback("click");
            }}
            className="shrink-0 rounded-xl border px-4 py-3 text-xs font-medium"
            style={{
              color:
                category === item.id
                  ? "var(--app-accent)"
                  : "var(--app-text)",

              borderColor:
                category === item.id
                  ? "var(--app-accent)"
                  : "var(--app-border)",

              background:
                category === item.id
                  ? "color-mix(in srgb, var(--app-accent) 10%, transparent)"
                  : "transparent",
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search
            size={18}
            className="app-muted pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
          />

          <input
            type="search"
            aria-label="Search watchlist"
            value={search}
            maxLength={80}
            onChange={(event) => {
              setSearch(event.target.value);
            }}
            placeholder="Search saved assets"
            className="app-input min-h-12 w-full rounded-xl !pl-10 !pr-9 text-sm"
          />

          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <IconButton
          icon={SlidersHorizontal}
          label="Watchlist sorting"
          active={showFilters}
          onClick={() => {
            setShowFilters(!showFilters);

            void feedback("click");
          }}
        />
      </div>

      {showFilters && (
        <div
          className="space-y-3 rounded-2xl border p-4"
          style={{
            borderColor: "var(--app-border)",
          }}
        >
          <label
            htmlFor="watchlist-sort"
            className="app-muted block text-xs"
          >
            Sort saved assets
          </label>

          <select
            id="watchlist-sort"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
            }}
            className="app-select min-h-12 w-full rounded-xl px-3 text-sm"
          >
            {SORT_OPTIONS.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >
                {item.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="glass-button min-h-10 w-full rounded-xl text-xs"
            onClick={() => {
              setSearch("");
              setCategory("all");
              setSort("default");

              void feedback("click");
            }}
          >
            Reset filters
          </button>
        </div>
      )}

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
          {manageMode ? (
            <CheckCircle2 size={16} />
          ) : (
            <SlidersHorizontal size={16} />
          )}

          {manageMode
            ? "Done"
            : "Manage watchlist"}
        </button>

        <div className="flex gap-2">
          <IconButton
            icon={List}
            label="List view"
            active={view === "list"}
            onClick={() => {
              setView("list");

              void feedback("click");
            }}
          />

          <IconButton
            icon={LayoutGrid}
            label="Grid view"
            active={view === "grid"}
            onClick={() => {
              setView("grid");

              void feedback("click");
            }}
          />
        </div>
      </div>

      {manageMode && (
        <p
          role="status"
          className="app-muted text-xs leading-relaxed"
        >
          Select the remove icon beside an asset
          to remove it from your watchlist.
          You can add it again at any time.
        </p>
      )}
    </div>
  );
}

// ==========================================
// 10. REMOVE ASSET BUTTON
// ==========================================

function RemoveAssetButton({
  market,
  onRemove,
  disabled,
  manageMode,
}) {
  const Icon =
    manageMode ? Trash2 : Star;

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={`Remove ${market.pair} from watchlist`}
      title="Remove from watchlist"
      onClick={() => onRemove(market)}
      className="flex size-10 shrink-0 items-center justify-center rounded-xl disabled:opacity-40"
      style={{
        color: manageMode
          ? "#ef4444"
          : "var(--app-accent)",
      }}
    >
      <Icon
        size={19}
        strokeWidth={1.8}
        fill={
          manageMode
            ? "none"
            : "currentColor"
        }
      />
    </button>
  );
}

// ==========================================
// 11. WATCHLIST LIST ITEM
// ==========================================

function WatchlistRow({
  market,
  marketContext,
  manageMode,
  onRemove,
}) {
  const { feedback } =
    useAppPreferences();

  return (
    <article
      className="flex items-center gap-2 rounded-2xl border p-3 sm:gap-4 sm:p-4"
      style={{
        borderColor: "var(--app-border)",
      }}
    >
      <Link
        href={getMarketUrl(market.id)}
        onClick={() => {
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

        <div className="hidden shrink-0 sm:block">
          <Sparkline market={market} />
        </div>

        <div className="shrink-0 text-right">
          <p className="text-xs font-semibold tabular-nums sm:text-sm">
            {formatPriceSafe(
              marketContext,
              market
            )}
          </p>

          <p
            className="mt-1 text-[11px] font-medium tabular-nums"
            style={{
              color: changeColor(
                market.changePercent
              ),
            }}
          >
            {formatChange(
              market.changePercent
            )}
          </p>
        </div>
      </Link>

      <RemoveAssetButton
        market={market}
        manageMode={manageMode}
        disabled={!marketContext.ready}
        onRemove={onRemove}
      />
    </article>
  );
}

// ==========================================
// 12. WATCHLIST GRID ITEM
// ==========================================

function WatchlistGridCard({
  market,
  marketContext,
  manageMode,
  onRemove,
}) {
  const { feedback } =
    useAppPreferences();

  return (
    <article
      className="min-w-0 rounded-[24px] border p-4"
      style={CARD_STYLE}
    >
      <div className="flex items-center justify-between gap-2">
        <AssetIcon market={market} />

        <RemoveAssetButton
          market={market}
          manageMode={manageMode}
          disabled={!marketContext.ready}
          onRemove={onRemove}
        />
      </div>

      <Link
        href={getMarketUrl(market.id)}
        onClick={() => {
          void feedback("navigation");
        }}
        className="mt-4 block"
      >
        <p className="truncate text-sm font-semibold">
          {market.pair}
        </p>

        <p className="app-muted mt-1 truncate text-[10px]">
          {market.name}
        </p>

        <Sparkline
          market={market}
          className="my-4 h-14 w-full"
        />

        <p className="break-all text-base font-semibold tabular-nums">
          {formatPriceSafe(
            marketContext,
            market
          )}
        </p>

        <div className="mt-3 flex items-center justify-between gap-2">
          <span
            className="text-xs font-medium"
            style={{
              color: changeColor(
                market.changePercent
              ),
            }}
          >
            {formatChange(
              market.changePercent
            )}
          </span>

          <ChevronRight
            size={16}
            className="gold-text"
          />
        </div>
      </Link>
    </article>
  );
}

// ==========================================
// 13. ADD ASSETS PANEL
// ==========================================

function AddAssetsPanel({
  marketContext,
  onClose,
  onStatus,
}) {
  const {
    feedback,
    animationsEnabled,
  } = useAppPreferences();

  const [search, setSearch] =
    useState("");

  const [category, setCategory] =
    useState("all");

  const availableMarkets = useMemo(() => {
    return marketContext.markets.filter(
      (market) =>
        !marketContext.watchlist.includes(
          market.id
        ) &&
        (
          category === "all" ||
          market.category === category
        ) &&
        matchesSearch(market, search)
    );
  }, [
    marketContext.markets,
    marketContext.watchlist,
    category,
    search,
  ]);

  function addAsset(market) {
    if (
      !marketContext.ready ||
      marketContext.isFavorite(market.id)
    ) {
      return;
    }

    marketContext.toggleFavorite(
      market.id
    );

    onStatus(
      `${market.pair} added to watchlist.`
    );

    void feedback("success");
  }

  return (
    <motion.section
      id="add-watchlist-assets"
      initial={
        animationsEnabled
          ? { opacity: 0, y: 8 }
          : false
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      exit={
        animationsEnabled
          ? { opacity: 0, y: 8 }
          : { opacity: 1 }
      }
      transition={{
        duration:
          animationsEnabled ? 0.2 : 0,
      }}
      className="scroll-mt-24"
    >
      <Card
        gold
        className="space-y-5 p-5 sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Plus
                size={20}
                className="gold-text"
              />

              Add assets
            </h2>

            <p className="app-muted mt-1 text-xs">
              Discover more instruments
            </p>
          </div>

          <IconButton
            icon={X}
            label="Close add assets panel"
            onClick={onClose}
          />
        </div>

        <div className="flex gap-2 overflow-x-auto">
          {CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={
                category === item.id
              }
              onClick={() => {
                setCategory(item.id);

                void feedback("click");
              }}
              className="shrink-0 rounded-xl border px-4 py-2.5 text-xs"
              style={{
                color:
                  category === item.id
                    ? "var(--app-accent)"
                    : "var(--app-text)",

                borderColor:
                  category === item.id
                    ? "var(--app-accent)"
                    : "var(--app-border)",
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search
            size={18}
            className="app-muted pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
          />

          <input
            type="search"
            aria-label="Search available assets"
            value={search}
            maxLength={80}
            onChange={(event) => {
              setSearch(event.target.value);
            }}
            placeholder="Find crypto or forex"
            className="app-input min-h-12 w-full rounded-xl !pl-10 text-sm"
          />
        </div>

        <div className="app-muted text-xs">
          {availableMarkets.length} available assets
        </div>

        <div className="max-h-[420px] space-y-2 overflow-y-auto">
          {availableMarkets.map((market) => (
            <div
              key={market.id}
              className="flex items-center gap-3 rounded-2xl border p-3"
              style={{
                borderColor: "var(--app-border)",
              }}
            >
              <AssetIcon market={market} />

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {market.pair}
                </p>

                <p className="app-muted mt-1 truncate text-[10px]">
                  {market.name}
                </p>
              </div>

              <IconButton
                icon={Plus}
                label={`Add ${market.pair}`}
                active
                disabled={!marketContext.ready}
                onClick={() => addAsset(market)}
              />
            </div>
          ))}

          {availableMarkets.length === 0 && (
            <div className="py-8 text-center">
              <CheckCircle2
                size={32}
                className="gold-text mx-auto mb-3"
              />

              <p className="app-muted text-xs">
                No additional matching assets.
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

// ==========================================
// 14. REMOVE CONFIRMATION PANEL
// ==========================================

function RemoveConfirmation({
  market,
  onCancel,
  onConfirm,
}) {
  return (
    <Card
      gold
      className="space-y-4 p-5"
    >
      <div className="flex items-start gap-3">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-red-500/10 text-red-500">
          <Trash2 size={22} />
        </div>

        <div className="min-w-0">
          <h3 className="text-sm font-semibold">
            Remove {market.pair}?
          </h3>

          <p className="app-muted mt-2 text-xs leading-relaxed">
            This instrument will be removed
            from your saved watchlist.
            You can add it again later.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="glass-button min-h-12 rounded-xl text-xs font-medium"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={onConfirm}
          className="min-h-12 rounded-xl border border-red-500/30 bg-red-500/10 text-xs font-semibold text-red-500"
        >
          Remove asset
        </button>
      </div>
    </Card>
  );
}

// ==========================================
// 15. EMPTY WATCHLIST STATE
// ==========================================

function EmptyWatchlist({ onAdd }) {
  return (
    <div className="px-4 py-12 text-center">
      <div
        className="mx-auto mb-5 flex size-20 items-center justify-center rounded-[28px] border"
        style={{
          color: "var(--app-accent)",

          borderColor:
            "color-mix(in srgb, var(--app-accent) 30%, var(--app-border))",

          background:
            "color-mix(in srgb, var(--app-accent) 8%, transparent)",
        }}
      >
        <Star size={36} strokeWidth={1.4} />
      </div>

      <h3 className="text-lg font-semibold">
        Your watchlist is empty
      </h3>

      <p className="app-muted mx-auto mt-3 max-w-xs text-xs leading-relaxed">
        Add your favourite crypto assets
        and forex pairs to start building
        your personal market workspace.
      </p>

      <button
        type="button"
        onClick={onAdd}
        className="gold-button mx-auto mt-6 flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold"
      >
        <Plus size={18} />

        Add your first asset
      </button>
    </div>
  );
}

// ==========================================
// 16. WATCHLIST DISCLOSURE
// ==========================================

function WatchlistDisclosure({
  storageAvailable,
}) {
  return (
    <Card className="space-y-5 p-5">
      <div className="flex items-start gap-3">
        <ShieldCheck
          size={23}
          className="gold-text shrink-0"
        />

        <div>
          <h3 className="text-sm font-semibold">
            Watchlist storage
          </h3>

          <p className="app-muted mt-2 text-xs leading-relaxed">
            {storageAvailable
              ? "Your watchlist is stored locally in this browser. It is not yet synchronized with your account across devices."
              : "Persistent browser storage is unavailable. Changes may be lost when this session ends."}
          </p>
        </div>
      </div>

      <div
        className="border-t pt-4"
        style={{
          borderColor: "var(--app-border)",
        }}
      >
        <div className="flex items-start gap-3">
          <LockKeyhole
            size={20}
            className="gold-text shrink-0"
          />

          <div>
            <h3 className="text-sm font-semibold">
              Market data transparency
            </h3>

            <p className="app-muted mt-2 text-xs leading-relaxed">
              All prices and charts are sample
              observations. Live market feeds
              and real trading are not enabled.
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
      </div>
    </Card>
  );
}

// ==========================================
// 17. MAIN WATCHLIST PAGE
// ==========================================

export default function WatchlistPage() {
  const marketContext = useMarket();

  const {
    ready: preferencesReady,
    animationsEnabled,
    feedback,
  } = useAppPreferences();

  const [category, setCategory] =
    useState("all");

  const [search, setSearch] =
    useState("");

  const [sort, setSort] =
    useState("default");

  const [view, setView] =
    useState("list");

  const [page, setPage] =
    useState(1);

  const [manageMode, setManageMode] =
    useState(false);

  const [showAddAssets, setShowAddAssets] =
    useState(false);

  const [pendingRemoval, setPendingRemoval] =
    useState(null);

  const [status, setStatus] =
    useState("");

  const savedMarkets =
    marketContext.watchlistMarkets;

  const filteredMarkets = useMemo(() => {
    const result = savedMarkets.filter(
      (market) =>
        (
          category === "all" ||
          market.category === category
        ) &&
        matchesSearch(market, search)
    );

    if (sort === "name") {
      result.sort(
        (a, b) =>
          String(a.name).localeCompare(
            String(b.name)
          )
      );
    }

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

    return result;
  }, [
    savedMarkets,
    category,
    search,
    sort,
  ]);

  const pageCount = Math.max(
    1,
    Math.ceil(
      filteredMarkets.length /
      WATCHLIST_CONFIG.pageSize
    )
  );

  const currentPage =
    Math.min(page, pageCount);

  const start =
    (currentPage - 1) *
    WATCHLIST_CONFIG.pageSize;

  const visibleMarkets =
    filteredMarkets.slice(
      start,
      start + WATCHLIST_CONFIG.pageSize
    );

  const ItemComponent =
    view === "grid"
      ? WatchlistGridCard
      : WatchlistRow;

  function openAddAssets() {
    setPendingRemoval(null);

    setShowAddAssets(true);

    setStatus("");

    void feedback("click");
  }

  function closeAddAssets() {
    setShowAddAssets(false);

    void feedback("click");
  }

  function requestRemove(market) {
    setShowAddAssets(false);

    setPendingRemoval(market);

    setStatus("");

    void feedback("click");
  }

  function confirmRemove() {
    if (
      !pendingRemoval ||
      !marketContext.ready
    ) {
      return;
    }

    if (
      marketContext.isFavorite(
        pendingRemoval.id
      )
    ) {
      marketContext.toggleFavorite(
        pendingRemoval.id
      );

      setStatus(
        `${pendingRemoval.pair} removed from watchlist.`
      );

      void feedback("success");
    }

    setPendingRemoval(null);
  }

  if (
    !preferencesReady ||
    !marketContext.ready ||
    marketContext.loading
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

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled
          ? "user"
          : "always"
      }
    >
      <motion.main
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
        className="mx-auto w-full max-w-[1440px] space-y-6 px-3 py-5 sm:px-6"
      >
        {/* PREMIUM HEADER */}

        <WatchlistHeader
          marketContext={marketContext}
          count={savedMarkets.length}
          onAdd={openAddAssets}
        />

        {/* CONNECTION ERROR */}

        {marketContext.error && (
          <div
            role="alert"
            className="flex items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/5 p-4 text-xs text-red-500"
          >
            <AlertCircle
              size={20}
              className="shrink-0"
            />

            Market refresh failed.
            Please try again.
          </div>
        )}

        {/* WATCHLIST STATISTICS */}

        <WatchlistStatistics
          markets={savedMarkets}
        />

        {/* STATUS MESSAGE */}

        {status && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs text-emerald-500"
          >
            <CheckCircle2
              size={19}
              className="shrink-0"
            />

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

        {/* ADD ASSETS PANEL */}

        <AnimatePresence initial={false}>
          {showAddAssets && (
            <AddAssetsPanel
              key="add-assets"
              marketContext={marketContext}
              onClose={closeAddAssets}
              onStatus={setStatus}
            />
          )}
        </AnimatePresence>

        {/* REMOVE CONFIRMATION */}

        {pendingRemoval && (
          <RemoveConfirmation
            market={pendingRemoval}
            onCancel={() => {
              setPendingRemoval(null);

              void feedback("click");
            }}
            onConfirm={confirmRemove}
          />
        )}

        {/* WATCHLIST EXPLORER */}

        <Card className="p-4 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <Star
                  size={19}
                  className="gold-text"
                />

                Saved markets
              </h2>

              <p className="app-muted mt-1 text-xs">
                Manage your favourite instruments
              </p>
            </div>

            <IconButton
              icon={Plus}
              label="Add more assets"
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

          <p className="app-muted my-4 text-[11px]">
            {filteredMarkets.length} matching assets
          </p>

          {savedMarkets.length === 0 ? (
            <EmptyWatchlist
              onAdd={openAddAssets}
            />
          ) : visibleMarkets.length === 0 ? (
            <div className="py-12 text-center">
              <Search
                size={34}
                className="gold-text mx-auto mb-4"
              />

              <h3 className="text-sm font-semibold">
                No matching assets
              </h3>

              <p className="app-muted mt-2 text-xs">
                Try a different search
                or market category.
              </p>
            </div>
          ) : (
            <div
              className={
                view === "grid"
                  ? "grid grid-cols-2 gap-3 lg:grid-cols-3"
                  : "space-y-2"
              }
            >
              {visibleMarkets.map((market) => (
                <ItemComponent
                  key={market.id}
                  market={market}
                  marketContext={marketContext}
                  manageMode={manageMode}
                  onRemove={requestRemove}
                />
              ))}
            </div>
          )}

          {/* PAGINATION */}

          {pageCount > 1 && (
            <div className="mt-5 flex items-center justify-between gap-3">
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
                disabled={
                  currentPage >= pageCount
                }
                onClick={() => {
                  setPage(currentPage + 1);

                  void feedback("click");
                }}
              />
            </div>
          )}
        </Card>

        {/* EXPLORE MARKETS */}

        <Card
          gold
          className="p-5"
        >
          <div className="flex items-start gap-3">
            <ChartCandlestick
              size={27}
              className="gold-text shrink-0"
            />

            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold">
                Discover global markets
              </h2>

              <p className="app-muted mt-2 text-xs leading-relaxed">
                Explore the complete crypto
                and forex market terminal,
                professional charts and
                individual asset information.
              </p>
            </div>
          </div>

          <Link
            href="/markets"
            onClick={() => {
              void feedback("navigation");
            }}
            className="gold-button mt-5 flex min-h-12 items-center justify-center gap-2 rounded-xl text-sm font-semibold"
          >
            Explore all markets

            <ArrowRight size={17} />
          </Link>
        </Card>

        {/* STORAGE AND DATA DISCLOSURE */}

        <WatchlistDisclosure
          storageAvailable={
            marketContext.storageAvailable
          }
        />

        {/* PREMIUM FOOTER */}

        <footer
          className="space-y-2 border-t py-6 text-center"
          style={{
            borderColor: "var(--app-border)",
          }}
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

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED PREMIUM WATCHLIST PAGE V1
// ==========================================

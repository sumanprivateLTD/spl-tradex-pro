
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED PREMIUM MARKETS PAGE
// VERSION 1.0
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
  ArrowLeft,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  ChartCandlestick,
  Globe,
  Coins,
  Star,
  Search,
  RefreshCw,
  SlidersHorizontal,
  Activity,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
  LoaderCircle,
  X,
  LayoutGrid,
  List,
  LockKeyhole,
  Settings,
  Sparkles,
} from "lucide-react";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import {
  useMarket,
} from "@/context/MarketContext";

import {
  useCurrency,
} from "@/context/CurrencyContext";

import ProfessionalChart from
  "@/components/charts/ProfessionalChart";

// ==========================================
// 01. MARKET CONFIGURATION
// ==========================================

const MARKET_CONFIG = Object.freeze({
  version: 1,

  pageSize: 12,

  marketDetailsReady: false,

  tradingPageReady: false,

  realTradingEnabled: false,

  liveMarketEnabled: false,
});

const CATEGORIES = [
  { id: "all", label: "All markets" },
  { id: "crypto", label: "Crypto" },
  { id: "forex", label: "Forex" },
  { id: "watchlist", label: "Watchlist" },
];

const SORT_OPTIONS = [
  { id: "default", label: "Default" },
  { id: "gainers", label: "Top gainers" },
  { id: "losers", label: "Top losers" },
  { id: "name", label: "Name A–Z" },
];

const CARD_STYLE = {
  background: "var(--app-surface)",

  borderColor: "var(--app-border)",
};

// ==========================================
// 02. MARKET UTILITIES
// ==========================================

function changeColor(value) {
  const number = Number(value);

  return number > 0
    ? "#10b981"
    : number < 0
      ? "#ef4444"
      : "var(--app-text)";
}

function formatChange(value) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  const number = Number(value);

  return `${number > 0 ? "+" : ""}${number.toFixed(2)}%`;
}

function Card({
  children,
  className = "",
}) {
  return (
    <section
      className={`premium-card min-w-0 rounded-[26px] border ${className}`}
      style={CARD_STYLE}
    >
      {children}
    </section>
  );
}

// ==========================================
// 03. PREMIUM ICON BUTTON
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
      className="icon-button flex size-11 shrink-0 items-center justify-center rounded-xl border disabled:opacity-40"
      style={{
        color: active
          ? "var(--app-accent)"
          : "var(--app-text)",

        borderColor: active
          ? "var(--app-accent)"
          : "var(--app-border)",

        background: active
          ? "color-mix(in srgb, var(--app-accent) 10%, transparent)"
          : "transparent",
      }}
    >
      <Icon size={19} strokeWidth={1.8} />
    </button>
  );
}

// ==========================================
// 04. MARKETS HEADER
// ==========================================

function MarketsHeader({
  marketContext,
}) {
  const { feedback } =
    useAppPreferences();

  return (
    <header className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="glass-button flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs"
          onClick={() => {
            void feedback("navigation");
          }}
        >
          <ArrowLeft size={16} />

          Dashboard
        </Link>

        <div className="flex items-center gap-2">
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

          <Link
            href="/settings"
            aria-label="Application settings"
            className="icon-button flex size-11 items-center justify-center rounded-xl"
          >
            <Settings size={19} />
          </Link>
        </div>
      </div>

      <div
        className="relative isolate overflow-hidden rounded-[30px] border p-6 sm:p-8"
        style={{
          background:
            "linear-gradient(135deg, color-mix(in srgb, var(--app-accent) 12%, var(--app-surface)), var(--app-surface))",

          borderColor:
            "color-mix(in srgb, var(--app-accent) 30%, var(--app-border))",
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 -top-6 opacity-[0.07]"
        >
          <Globe size={190} strokeWidth={1} />
        </div>

        <div className="relative">
          <p className="gold-text mb-3 flex items-center gap-2 text-[10px] font-semibold tracking-[0.2em]">
            <Sparkles size={14} />

            GLOBAL MARKET TERMINAL
          </p>

          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Markets
          </h1>

          <p className="app-muted mt-3 max-w-lg text-xs leading-relaxed sm:text-sm">
            Explore digital assets and global
            currency pairs through your
            professional trading workspace.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <span className="gold-text rounded-full border border-current px-3 py-1.5 text-[10px] font-medium">
              SAMPLE MARKET DATA
            </span>

            <span className="app-muted flex items-center gap-1 rounded-full border px-3 py-1.5 text-[10px]"
              style={{
                borderColor: "var(--app-border)",
              }}
            >
              <LockKeyhole size={11} />

              Real trading disabled
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}

// ==========================================
// 05. MARKET STATISTICS
// ==========================================

function MarketStatistics({ markets }) {
  const statistics = useMemo(() => {
    return {
      crypto: markets.filter(
        (item) => item.category === "crypto"
      ).length,

      forex: markets.filter(
        (item) => item.category === "forex"
      ).length,

      gainers: markets.filter(
        (item) => Number(item.changePercent) > 0
      ).length,

      losers: markets.filter(
        (item) => Number(item.changePercent) < 0
      ).length,
    };
  }, [markets]);

  const items = [
    {
      label: "Crypto assets",
      value: statistics.crypto,
      icon: Coins,
      color: "var(--app-accent)",
    },
    {
      label: "Forex pairs",
      value: statistics.forex,
      icon: Globe,
      color: "var(--app-accent)",
    },
    {
      label: "Gainers",
      value: statistics.gainers,
      icon: TrendingUp,
      color: "#10b981",
    },
    {
      label: "Losers",
      value: statistics.losers,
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
                style={{ color: item.color }}
              />
            </div>

            <p
              className="text-3xl font-semibold tabular-nums"
              style={{ color: item.color }}
            >
              {item.value}
            </p>

            <p className="app-muted mt-2 text-[10px]">
              Sample market universe
            </p>
          </Card>
        );
      })}
    </div>
  );
}

// ==========================================
// 06. MINI MARKET CHART
// ==========================================

function Sparkline({
  market,
  className = "h-10 w-20",
}) {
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
        index / (values.length - 1) * 120;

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
// 07. ASSET ICON
// ==========================================

function AssetIcon({
  market,
  large = false,
}) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-2xl border font-semibold ${
        large
          ? "size-14 text-2xl"
          : "size-11 text-lg"
      }`}
      style={{
        color: "var(--app-accent)",

        background:
          "color-mix(in srgb, var(--app-accent) 8%, transparent)",

        borderColor:
          "color-mix(in srgb, var(--app-accent) 24%, var(--app-border))",
      }}
    >
      {market.icon ||
        market.symbol?.slice(0, 1) ||
        "•"}
    </div>
  );
}

// ==========================================
// 08. TOP MARKET MOVERS
// ==========================================

function MarketMovers({
  markets,
  formatPrice,
  onSelect,
  ready,
}) {
  const [mode, setMode] =
    useState("gainers");

  const { feedback } =
    useAppPreferences();

  const movers = useMemo(() => {
    const result = markets.filter(
      (market) =>
        mode === "gainers"
          ? Number(market.changePercent) > 0
          : Number(market.changePercent) < 0
    );

    result.sort((a, b) =>
      mode === "gainers"
        ? Number(b.changePercent) -
          Number(a.changePercent)
        : Number(a.changePercent) -
          Number(b.changePercent)
    );

    return result.slice(0, 5);
  }, [markets, mode]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Activity
            size={20}
            className="gold-text"
          />

          Market movers
        </h2>

        <div className="flex gap-2">
          {["gainers", "losers"].map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={mode === item}
              onClick={() => {
                setMode(item);
                void feedback("click");
              }}
              className="rounded-xl border px-3 py-2 text-xs font-medium capitalize"
              style={{
                color: mode === item
                  ? item === "gainers"
                    ? "#10b981"
                    : "#ef4444"
                  : "var(--app-text)",

                borderColor: mode === item
                  ? "currentColor"
                  : "var(--app-border)",
              }}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="flex snap-x gap-3 overflow-x-auto pb-3">
        {movers.map((market) => (
          <button
            key={market.id}
            type="button"
            disabled={!ready}
            onClick={() => onSelect(market.id)}
            className="min-w-[190px] snap-start rounded-[24px] border p-4 text-left disabled:opacity-50 sm:min-w-[220px]"
            style={CARD_STYLE}
          >
            <div className="flex items-center gap-3">
              <AssetIcon market={market} />

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {market.pair}
                </p>

                <p className="app-muted truncate text-[10px]">
                  {market.name}
                </p>
              </div>
            </div>

            <Sparkline
              market={market}
              className="my-4 h-14 w-full"
            />

            <p className="text-lg font-semibold tabular-nums">
              {formatPrice(
                market,
                market.price
              )}
            </p>

            <p
              className="mt-2 text-xs font-medium"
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
          </button>
        ))}

        {movers.length === 0 && (
          <Card className="w-full p-6 text-center">
            <p className="app-muted text-sm">
              No matching market movers.
            </p>
          </Card>
        )}
      </div>
    </section>
  );
}

// ==========================================
// 09. WATCHLIST BUTTON
// ==========================================

function FavoriteButton({
  market,
  favorite,
  onClick,
  disabled,
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={favorite}
      aria-label={
        favorite
          ? `Remove ${market.pair} from watchlist`
          : `Add ${market.pair} to watchlist`
      }
      className="flex size-10 shrink-0 items-center justify-center rounded-xl disabled:opacity-40"
      style={{
        color: favorite
          ? "var(--app-accent)"
          : "var(--app-text)",
      }}
    >
      <Star
        size={19}
        fill={favorite ? "currentColor" : "none"}
        strokeWidth={1.7}
      />
    </button>
  );
}

// ==========================================
// 10. MARKET LIST ITEM
// ==========================================

function MarketListItem({
  market,
  selected,
  favorite,
  ready,
  onSelect,
  onFavorite,
  price,
}) {
  return (
    <div
      className="flex items-center gap-2 rounded-2xl border p-3 sm:gap-4 sm:p-4"
      style={{
        background: selected
          ? "color-mix(in srgb, var(--app-accent) 5%, transparent)"
          : "transparent",

        borderColor: selected
          ? "var(--app-accent)"
          : "var(--app-border)",
      }}
    >
      <button
        type="button"
        disabled={!ready}
        aria-pressed={selected}
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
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
            {price}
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
      </button>

      <FavoriteButton
        market={market}
        favorite={favorite}
        disabled={!ready}
        onClick={onFavorite}
      />
    </div>
  );
}

// ==========================================
// 11. PREMIUM MARKET GRID CARD
// ==========================================

function MarketGridItem({
  market,
  selected,
  favorite,
  ready,
  onSelect,
  onFavorite,
  price,
}) {
  return (
    <article
      className="min-w-0 rounded-[24px] border p-4"
      style={{
        ...CARD_STYLE,

        borderColor: selected
          ? "var(--app-accent)"
          : "var(--app-border)",
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <AssetIcon market={market} />

        <FavoriteButton
          market={market}
          favorite={favorite}
          disabled={!ready}
          onClick={onFavorite}
        />
      </div>

      <button
        type="button"
        disabled={!ready}
        onClick={onSelect}
        aria-pressed={selected}
        className="mt-4 w-full text-left"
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
          {price}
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
      </button>
    </article>
  );
}

// ==========================================
// 12. MARKET FILTERS
// ==========================================

function MarketFilters({
  category,
  setCategory,
  search,
  setSearch,
  sort,
  setSort,
  direction,
  setDirection,
  view,
  setView,
  favoritesCount,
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
            aria-pressed={category === item.id}
            onClick={() => {
              setCategory(item.id);
              void feedback("click");
            }}
            className="flex shrink-0 items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium"
            style={{
              color: category === item.id
                ? "var(--app-accent)"
                : "var(--app-text)",

              background: category === item.id
                ? "color-mix(in srgb, var(--app-accent) 10%, transparent)"
                : "transparent",

              borderColor: category === item.id
                ? "var(--app-accent)"
                : "var(--app-border)",
            }}
          >
            {item.id === "watchlist" && (
              <Star size={14} />
            )}

            {item.label}

            {item.id === "watchlist" && (
              <span className="text-[10px]">
                {favoritesCount}
              </span>
            )}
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
            value={search}
            maxLength={80}
            onChange={(event) => {
              setSearch(event.target.value);
            }}
            aria-label="Search crypto and forex"
            placeholder="Search assets or pairs"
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
          label="Advanced market filters"
          active={showFilters}
          onClick={() => {
            setShowFilters(!showFilters);
            void feedback("click");
          }}
        />
      </div>

      {showFilters && (
        <div
          className="grid grid-cols-2 gap-3 rounded-2xl border p-4"
          style={{
            borderColor: "var(--app-border)",
          }}
        >
          <div className="min-w-0">
            <label
              htmlFor="market-sort"
              className="app-muted mb-2 block text-xs"
            >
              Sort by
            </label>

            <select
              id="market-sort"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
              }}
              className="app-select min-h-11 w-full rounded-xl px-2 text-xs"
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
          </div>

          <div className="min-w-0">
            <label
              htmlFor="market-direction"
              className="app-muted mb-2 block text-xs"
            >
              Price direction
            </label>

            <select
              id="market-direction"
              value={direction}
              onChange={(event) => {
                setDirection(event.target.value);
              }}
              className="app-select min-h-11 w-full rounded-xl px-2 text-xs"
            >
              <option value="all">
                All movements
              </option>

              <option value="up">
                Rising
              </option>

              <option value="down">
                Falling
              </option>

              <option value="neutral">
                Unchanged
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setCategory("all");
              setSort("default");
              setDirection("all");

              void feedback("click");
            }}
            className="glass-button col-span-2 min-h-10 rounded-xl text-xs"
          >
            Reset all filters
          </button>
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <span className="app-muted text-xs">
          Market display
        </span>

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
    </div>
  );
}

// ==========================================
// 13. MARKET EXPLORER ENGINE
// ==========================================

function MarketExplorer({
  marketContext,
  onSelect,
}) {
  const { feedback } =
    useAppPreferences();

  const [category, setCategory] =
    useState("all");

  const [search, setSearch] =
    useState("");

  const [sort, setSort] =
    useState("default");

  const [direction, setDirection] =
    useState("all");

  const [view, setView] =
    useState("list");

  const [page, setPage] =
    useState(1);

  const {
    markets,
    watchlist,
    ready,
    loading,
    selectedMarketId,
    isFavorite,
    toggleFavorite,
    formatPrice,
  } = marketContext;

  const filteredMarkets = useMemo(() => {
    const query =
      search.trim().toLowerCase();

    const result = markets.filter(
      (market) => {
        if (
          category === "watchlist" &&
          !watchlist.includes(market.id)
        ) {
          return false;
        }

        if (
          (category === "crypto" ||
            category === "forex") &&
          market.category !== category
        ) {
          return false;
        }

        const change =
          Number(market.changePercent);

        if (
          direction === "up" &&
          !(change > 0)
        ) {
          return false;
        }

        if (
          direction === "down" &&
          !(change < 0)
        ) {
          return false;
        }

        if (
          direction === "neutral" &&
          change !== 0
        ) {
          return false;
        }

        if (!query) return true;

        return [
          market.name,
          market.symbol,
          market.pair,
        ].some((value) =>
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
    watchlist,
    category,
    search,
    sort,
    direction,
  ]);

  const pageCount = Math.max(
    1,
    Math.ceil(
      filteredMarkets.length /
      MARKET_CONFIG.pageSize
    )
  );

  const currentPage =
    Math.min(page, pageCount);

  const start =
    (currentPage - 1) *
    MARKET_CONFIG.pageSize;

  const visibleMarkets =
    filteredMarkets.slice(
      start,
      start + MARKET_CONFIG.pageSize
    );

  const ItemComponent =
    view === "grid"
      ? MarketGridItem
      : MarketListItem;

  return (
    <Card className="p-4 sm:p-6">
      <div className="mb-5">
        <h2 className="text-lg font-semibold">
          Market explorer
        </h2>

        <p className="app-muted mt-1 text-xs">
          Discover crypto and forex assets
        </p>
      </div>

      <MarketFilters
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
        direction={direction}
        setDirection={(value) => {
          setDirection(value);
          setPage(1);
        }}
        view={view}
        setView={setView}
        favoritesCount={watchlist.length}
      />

      <div className="app-muted my-4 text-[11px]">
        {filteredMarkets.length} markets found
      </div>

      {loading ? (
        <div
          role="status"
          className="flex items-center justify-center gap-3 py-12"
        >
          <LoaderCircle
            size={23}
            className="gold-text motion-safe:animate-spin"
          />

          <span className="app-muted text-xs">
            Loading markets...
          </span>
        </div>
      ) : visibleMarkets.length === 0 ? (
        <div className="py-12 text-center">
          <Search
            size={34}
            className="gold-text mx-auto mb-4"
          />

          <h3 className="text-sm font-semibold">
            No matching markets
          </h3>

          <p className="app-muted mt-2 text-xs">
            Change your filters or add assets
            to your watchlist.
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
              ready={ready}
              selected={
                selectedMarketId === market.id
              }
              favorite={
                isFavorite(market.id)
              }
              price={
                formatPrice(
                  market,
                  market.price
                )
              }
              onSelect={() => {
                onSelect(market.id);
              }}
              onFavorite={() => {
                toggleFavorite(market.id);
                void feedback("click");
              }}
            />
          ))}
        </div>
      )}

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

      <p className="app-muted mt-5 text-[10px] leading-relaxed">
        Market prices retain their original
        quote currencies. All displayed
        observations are sample data.
      </p>
    </Card>
  );
}

// ==========================================
// 14. SELECTED MARKET DETAILS
// ==========================================

function SelectedMarket({
  marketContext,
  currency,
}) {
  const { feedback } =
    useAppPreferences();

  const market =
    marketContext.selectedMarket;

  if (!market) {
    return (
      <Card className="p-10 text-center">
        <ChartCandlestick
          size={38}
          className="gold-text mx-auto mb-4"
        />

        <p className="app-muted text-sm">
          Select an asset to view its chart.
        </p>
      </Card>
    );
  }

  const quoteCurrency =
    market.quoteCurrency ||
    market.quote ||
    market.currency;

  let convertedPrice = null;

  // Crypto prices may be converted for display.
  // Forex pairs retain their original quote.

  if (
    market.category === "crypto" &&
    quoteCurrency &&
    currency.currency !== quoteCurrency
  ) {
    try {
      const result =
        currency.formatDisplayAmount(
          market.price,
          quoteCurrency
        );

      convertedPrice =
        typeof result === "string"
          ? result
          : result?.formatted || null;
    } catch {
      convertedPrice = null;
    }
  }

  const statistics = [
    {
      label: "Open",
      value: market.open,
    },
    {
      label: "High",
      value: market.high,
    },
    {
      label: "Low",
      value: market.low,
    },
  ];

  return (
    <section
      id="selected-market"
      className="min-w-0 scroll-mt-24 space-y-4"
    >
      <Card className="p-5">
        <div className="flex items-center gap-3">
          <AssetIcon
            market={market}
            large
          />

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-semibold">
              {market.pair}
            </h2>

            <p className="app-muted mt-1 text-xs">
              {market.name}
            </p>
          </div>

          <FavoriteButton
            market={market}
            favorite={
              marketContext.isFavorite(
                market.id
              )
            }
            disabled={!marketContext.ready}
            onClick={() => {
              marketContext.toggleFavorite(
                market.id
              );

              void feedback("click");
            }}
          />
        </div>

        <div className="mt-6">
          <p className="app-muted mb-2 text-xs">
            Sample market price
          </p>

          <p className="break-all text-3xl font-semibold tabular-nums">
            {marketContext.formatPrice(
              market,
              market.price
            )}
          </p>

          <p
            className="mt-2 text-sm font-medium"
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

          {convertedPrice && (
            <p className="app-muted mt-3 text-xs">
              Display equivalent:{" "}
              {convertedPrice}
              {" · Indicative conversion"}
            </p>
          )}
        </div>

        <div
          className="my-5 border-t"
          style={{
            borderColor: "var(--app-border)",
          }}
        />

        <div className="grid grid-cols-3 gap-2">
          {statistics.map((item) => (
            <div
              key={item.label}
              className="min-w-0"
            >
              <p className="app-muted mb-2 text-[10px]">
                {item.label}
              </p>

              <p className="break-all text-xs font-semibold tabular-nums">
                {item.value === undefined ||
                item.value === null
                  ? "—"
                  : marketContext.formatPrice(
                      market,
                      item.value
                    )}
              </p>
            </div>
          ))}
        </div>
      </Card>

      <ProfessionalChart
        key={market.id}
        market={market}
        marketId={market.id}
        height={360}
        showHeader={true}
        showToolbar={true}
        showStatistics={true}
      />

      <div className="grid grid-cols-2 gap-3">
        {MARKET_CONFIG.marketDetailsReady ? (
          <Link
            href={`/markets/${encodeURIComponent(market.id)}`}
            className="glass-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs"
          >
            Market details
            <ChevronRight size={15} />
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className="glass-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs opacity-50"
          >
            <LockKeyhole size={13} />

            Full details
          </button>
        )}

        <button
          type="button"
          disabled
          className="gold-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs opacity-50"
        >
          <LockKeyhole size={13} />

          Trade
        </button>
      </div>

      <p className="app-muted text-center text-[10px]">
        Dedicated asset and trading pages
        are not yet enabled.
      </p>
    </section>
  );
}

// ==========================================
// 15. DATA AND RISK DISCLOSURE
// ==========================================

function MarketDisclosure() {
  return (
    <Card className="p-5">
      <div className="flex items-start gap-3">
        <ShieldCheck
          size={23}
          className="gold-text shrink-0"
        />

        <div>
          <h3 className="text-sm font-semibold">
            Market data transparency
          </h3>

          <p className="app-muted mt-2 text-xs leading-relaxed">
            Prices, market movements,
            candles and technical indicators
            are illustrative. Exchange rates
            may also be sample values.
            Real market connectivity and
            order execution are not enabled.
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

// ==========================================
// 16. MAIN MARKETS PAGE
// ==========================================

export default function MarketsPage() {
  const marketContext = useMarket();

  const currency = useCurrency();

  const {
    ready: preferencesReady,
    animationsEnabled,
    feedback,
  } = useAppPreferences();

  function handleSelectMarket(marketId) {
    if (!marketContext.ready) return;

    marketContext.selectMarket(marketId);

    void feedback("click");

    requestAnimationFrame(() => {
      document
        .getElementById("selected-market")
        ?.scrollIntoView({
          block: "start",

          behavior:
            animationsEnabled &&
            !window.matchMedia(
              "(prefers-reduced-motion: reduce)"
            ).matches
              ? "smooth"
              : "auto",
        });
    });
  }

  if (!preferencesReady) {
    return (
      <div
        role="status"
        className="flex min-h-[60dvh] flex-col items-center justify-center gap-4"
      >
        <LoaderCircle
          size={34}
          className="gold-text motion-safe:animate-spin"
        />

        <p className="app-muted text-sm">
          Preparing market terminal...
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

        <MarketsHeader
          marketContext={marketContext}
        />

        {/* MARKET CONNECTION ERROR */}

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

        {/* MARKET STATISTICS */}

        <MarketStatistics
          markets={marketContext.markets}
        />

        {/* TOP GAINERS AND LOSERS */}

        <MarketMovers
          markets={marketContext.markets}
          formatPrice={marketContext.formatPrice}
          ready={marketContext.ready}
          onSelect={handleSelectMarket}
        />

        {/* MARKET EXPLORER AND CHART */}

        <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[1fr_1.15fr]">
          <MarketExplorer
            marketContext={marketContext}
            onSelect={handleSelectMarket}
          />

          <SelectedMarket
            marketContext={marketContext}
            currency={currency}
          />
        </div>

        {/* RISK DISCLOSURE */}

        <MarketDisclosure />

        {/* PREMIUM FOOTER */}

        <footer
          className="space-y-2 border-t py-6 text-center"
          style={{
            borderColor: "var(--app-border)",
          }}
        >
          <p className="gold-text text-[10px] font-semibold tracking-[0.2em]">
            SPL TRADEX PRO
          </p>

          <p className="app-muted text-[10px]">
            Global Crypto & Forex Terminal
          </p>
        </footer>
      </motion.main>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED PREMIUM MARKETS PAGE V1
// ==========================================


"use client";

// SPL TRADEX PRO
// ULTRA PREMIUM REAL MARKETS PAGE V3.0

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { motion, MotionConfig } from "motion/react";

import {
  ArrowLeft, ArrowRight, Globe, Coins,
  Star, Search, RefreshCw, Activity,
  ChevronRight, ShieldCheck, AlertCircle,
  LoaderCircle, LayoutGrid, List,
  LockKeyhole, Settings, Sparkles,
  TrendingUp, TrendingDown, X, Clock3,
  WifiOff, ChartCandlestick,
} from "lucide-react";

import { useMarket } from "@/context/MarketContext";
import { useAppPreferences } from "@/context/AppPreferencesContext";

const PAGE_SIZE = 4;

const CATEGORIES = [
  ["all", "All markets"],
  ["crypto", "Crypto"],
  ["forex", "Forex"],
  ["watchlist", "Watchlist"],
];

const SORT_OPTIONS = [
  ["default", "Default"],
  ["gainers", "Top gainers"],
  ["losers", "Top losers"],
  ["name-asc", "Name A–Z"],
  ["name-desc", "Name Z–A"],
];

const CARD = {
  background: "var(--app-surface)",
  borderColor: "var(--app-border)",
};

function validNumber(value) {
  return typeof value === "number" &&
    Number.isFinite(value);
}

function hasPrice(market) {
  return market.source === "twelve_data" &&
    market.synthetic === false &&
    validNumber(market.price) &&
    market.price > 0;
}

function changeColor(value) {
  if (!validNumber(value)) return "var(--app-muted)";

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
  if (!value) return "Not available";

  const date = new Date(value);

  return Number.isFinite(date.getTime())
    ? date.toLocaleString()
    : "Not available";
}

function Card({ children, className = "" }) {
  return (
    <section
      className={`premium-card min-w-0 rounded-[26px] border ${className}`}
      style={CARD}
    >
      {children}
    </section>
  );
}

function AssetIcon({ market }) {
  return (
    <div
      className="flex size-12 shrink-0 items-center justify-center rounded-2xl border text-xl font-semibold"
      style={{
        color: "var(--app-accent)",
        borderColor: "var(--app-border)",
        background:
          "color-mix(in srgb, var(--app-accent) 10%, transparent)",
      }}
    >
      {market.icon || market.base?.[0] || "•"}
    </div>
  );
}

function MarketStatus({ market }) {
  const available = hasPrice(market);

  const label = !market.providerSupported
    ? "Not configured"
    : !available
      ? "Awaiting data"
      : market.freshness === "recent"
        ? "Recent quote"
        : market.freshness === "delayed"
          ? "Delayed quote"
          : market.freshness === "stale"
            ? "Stale quote"
            : "Time unverified";

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px]"
      style={{
        borderColor: "var(--app-border)",
        color: available && market.freshness === "recent"
          ? "#10b981"
          : "var(--app-accent)",
      }}
    >
      <span
        className="size-1.5 rounded-full"
        style={{ background: "currentColor" }}
      />
      {label}
    </span>
  );
}

function MarketRow({
  market,
  context,
  grid,
  feedback,
  animations,
}) {
  const available = hasPrice(market);
  const favorite = context.isFavorite(market.id);

  return (
    <motion.article
      layout={animations}
      initial={animations ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`rounded-[22px] border p-4 ${
        grid ? "space-y-5" : ""
      }`}
      style={CARD}
    >
      <div className="flex items-center gap-3">
        <AssetIcon market={market} />

        <Link
          href={`/markets/${market.id}`}
          className="min-w-0 flex-1"
          onClick={() => {
            context.selectMarket(market.id);
            void feedback("navigation");
          }}
        >
          <h3 className="truncate text-sm font-semibold">
            {market.pair}
          </h3>

          <p className="app-muted mt-1 truncate text-[11px]">
            {market.name}
          </p>
        </Link>

        <button
          type="button"
          aria-label={favorite ? "Remove from watchlist" : "Add to watchlist"}
          aria-pressed={favorite}
          className="icon-button flex size-10 items-center justify-center rounded-xl"
          onClick={() => {
            context.toggleFavorite(market.id);
            void feedback("click");
          }}
        >
          <Star
            size={19}
            fill={favorite ? "var(--app-accent)" : "none"}
            style={{
              color: favorite
                ? "var(--app-accent)"
                : "var(--app-text)",
            }}
          />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="app-muted text-[10px]">
            Provider price · {market.quote}
          </p>

          <motion.p
            key={String(market.price)}
            initial={animations ? { opacity: 0.5 } : false}
            animate={{ opacity: 1 }}
            className="mt-1 text-xl font-semibold tabular-nums"
          >
            {available ? context.formatPrice(market) : "—"}
          </motion.p>
        </div>

        <div className="text-right">
          <p
            className="text-sm font-semibold tabular-nums"
            style={{ color: changeColor(market.changePercent) }}
          >
            {available ? formatChange(market.changePercent) : "—"}
          </p>
          <p className="app-muted mt-1 text-[10px]">
            Provider change
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <MarketStatus market={market} />

        <Link
          href={`/markets/${market.id}`}
          aria-label={`View ${market.pair} details`}
          className="gold-text flex items-center gap-1 text-xs"
          onClick={() => {
            context.selectMarket(market.id);
            void feedback("navigation");
          }}
        >
          Details <ChevronRight size={15} />
        </Link>
      </div>

      {grid && (
        <div
          className="grid grid-cols-2 gap-3 border-t pt-4"
          style={{ borderColor: "var(--app-border)" }}
        >
          {[
            ["Daily high", market.high],
            ["Daily low", market.low],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="app-muted text-[10px]">{label}</p>
              <p className="mt-1 text-xs font-medium">
                {available && validNumber(value)
                  ? context.formatPrice(market, value)
                  : "—"}
              </p>
            </div>
          ))}
        </div>
      )}
    </motion.article>
  );
}

export default function MarketsPage() {
  const context = useMarket();

  const {
    feedback,
    animationsEnabled,
  } = useAppPreferences();

  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [view, setView] = useState("grid");
  const [page, setPage] = useState(1);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [notice, setNotice] = useState("");
  const [manualBusy, setManualBusy] = useState(false);

  const connection = context.connectionStatus || {};

  const markets = context.markets || [];

  const availableMarkets = useMemo(
    () => markets.filter(hasPrice),
    [markets]
  );

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    const result = markets.filter((market) => {
      if (
        category === "watchlist" &&
        !context.watchlist.includes(market.id)
      ) return false;

      if (
        category !== "all" &&
        category !== "watchlist" &&
        market.category !== category
      ) return false;

      if (availableOnly && !hasPrice(market)) return false;

      return [
        market.pair,
        market.name,
        market.base,
        market.quote,
      ].join(" ").toLowerCase().includes(search);
    });

    if (sortBy === "name-asc") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }

    if (sortBy === "name-desc") {
      result.sort((a, b) => b.name.localeCompare(a.name));
    }

    if (["gainers", "losers"].includes(sortBy)) {
      result.sort((a, b) => {
        const first = hasPrice(a) && validNumber(a.changePercent);
        const second = hasPrice(b) && validNumber(b.changePercent);

        if (!first && !second) return 0;
        if (!first) return 1;
        if (!second) return -1;

        return sortBy === "gainers"
          ? b.changePercent - a.changePercent
          : a.changePercent - b.changePercent;
      });
    }

    return result;
  }, [
    markets, category, query, sortBy,
    availableOnly, context.watchlist,
  ]);

  const totalPages = Math.max(
    1, Math.ceil(filtered.length / PAGE_SIZE)
  );

  const activePage = Math.min(page, totalPages);

  const visibleMarkets = filtered.slice(
    (activePage - 1) * PAGE_SIZE,
    activePage * PAGE_SIZE
  );

  useEffect(() => {
    setPage(1);
  }, [category, query, sortBy, availableOnly]);

  const restricted = connection.status === "restricted";

  const canRefresh =
    context.ready &&
    context.online &&
    !restricted &&
    !context.refreshing &&
    !manualBusy &&
    visibleMarkets.some((market) => market.providerSupported);

  async function refreshVisibleMarkets() {
    if (!canRefresh) return;

    setManualBusy(true);
    setNotice("");

    try {
      const result = await context.refreshMarkets({
        marketIds: visibleMarkets
          .filter((market) => market.providerSupported)
          .map((market) => market.id),
      });

      if (result.success) {
        setNotice(
          result.partial
            ? "Some provider prices are unavailable."
            : `${result.count} market quotes updated.`
        );
      } else {
        setNotice(
          result.reason === "cooldown"
            ? "Please wait at least 60 seconds between requests."
            : "Unable to refresh prices. Check your market access."
        );
      }
    } catch {
      setNotice("Market refresh failed. Please try again later.");
    } finally {
      setManualBusy(false);
    }
  }

  const gainers = availableMarkets.filter(
    (market) => market.changePercent > 0
  ).length;

  const losers = availableMarkets.filter(
    (market) => market.changePercent < 0
  ).length;

  const statusLabel = !context.ready
    ? "Initializing"
    : !context.online
      ? "Offline"
      : restricted
        ? "Private access required"
        : connection.status === "rate_limited"
          ? "API limit reached"
          : context.isProviderConnected
            ? "Provider connected"
            : "Awaiting provider";

  return (
    <MotionConfig
      reducedMotion={animationsEnabled ? "user" : "always"}
    >
      <main className="app-page mx-auto max-w-7xl space-y-6 px-4 pb-8">

        {/* HEADER */}

        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="glass-button flex items-center gap-2 rounded-xl px-4 py-3 text-xs"
          >
            <ArrowLeft size={16} />
            Dashboard
          </Link>

          <Link
            href="/settings"
            aria-label="Settings"
            className="icon-button flex size-11 items-center justify-center rounded-xl"
          >
            <Settings size={19} />
          </Link>
        </div>

        {/* ULTRA PREMIUM HERO */}

        <section
          className="relative isolate overflow-hidden rounded-[30px] border p-6 sm:p-9"
          style={{
            borderColor: "var(--app-accent)",
            background:
              "linear-gradient(135deg, color-mix(in srgb, var(--app-accent) 13%, var(--app-surface)), var(--app-surface))",
          }}
        >
          <Globe
            size={220}
            strokeWidth={0.7}
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-8 opacity-[0.07]"
          />

          <div className="relative space-y-4">
            <p className="gold-text flex items-center gap-2 text-[10px] font-semibold tracking-[0.2em]">
              <Sparkles size={15} />
              SPL GLOBAL MARKET TERMINAL
            </p>

            <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
              Global Markets
            </h1>

            <p className="app-muted max-w-lg text-sm leading-relaxed">
              Explore cryptocurrency and foreign exchange markets
              with actual provider quotes and professional analytics.
            </p>

            <div className="flex flex-wrap gap-2">
              <span className="gold-text flex items-center gap-2 rounded-full border border-current px-3 py-1.5 text-[10px]">
                <Activity size={13} />
                {statusLabel}
              </span>

              <span className="app-muted flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px]"
                style={{ borderColor: "var(--app-border)" }}
              >
                <LockKeyhole size={12} />
                Private testing
              </span>
            </div>
          </div>
        </section>

        {/* MARKET CONNECTION */}

        <Card className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {context.online
                ? <Activity className="gold-text" size={24} />
                : <WifiOff size={24} />}

              <div>
                <h2 className="text-sm font-semibold">
                  Market Data Connection
                </h2>
                <p className="app-muted mt-1 text-xs">
                  Twelve Data · Cached provider quotes
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={!canRefresh}
              onClick={refreshVisibleMarkets}
              className="gold-button flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold disabled:opacity-40"
            >
              <RefreshCw
                size={16}
                className={
                  context.refreshing && animationsEnabled
                    ? "animate-spin" : ""
                }
              />
              {context.refreshing ? "Refreshing..." : "Refresh visible"}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="app-muted">Last successful fetch</p>
              <p className="mt-1">
                {formatDate(context.lastRefreshAt)}
              </p>
            </div>

            <div>
              <p className="app-muted">Refresh interval</p>
              <p className="mt-1">15 minutes</p>
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 border-t pt-4"
            style={{ borderColor: "var(--app-border)" }}
          >
            <span className="text-xs">Automatic quote refresh</span>

            <input
              type="checkbox"
              checked={context.automaticRefresh}
              disabled={restricted || !context.ready}
              onChange={(event) => {
                context.setAutomaticRefresh(event.target.checked);
                void feedback("click");
              }}
              className="size-5 accent-[#c99a42]"
            />
          </label>

          {(context.error || notice || restricted) && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border p-3 text-xs"
              style={{ borderColor: "var(--app-border)" }}
            >
              <AlertCircle size={16} className="shrink-0 gold-text" />
              <span>
                {restricted
                  ? "Provider prices are available only to authorized private testers."
                  : context.error || notice}
              </span>
            </div>
          )}
        </Card>

        {/* MARKET STATISTICS */}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ["Crypto catalogue", markets.filter(m => m.category === "crypto").length, Coins, "var(--app-accent)"],
            ["Forex catalogue", markets.filter(m => m.category === "forex").length, Globe, "var(--app-accent)"],
            ["Quoted gainers", gainers, TrendingUp, "#10b981"],
            ["Quoted losers", losers, TrendingDown, "#ef4444"],
          ].map(([label, value, Icon, color]) => (
            <Card key={label} className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="app-muted text-[11px]">{label}</span>
                <Icon size={19} style={{ color }} />
              </div>

              <p className="mt-4 text-3xl font-semibold tabular-nums"
                style={{ color }}
              >
                {value}
              </p>

              <p className="app-muted mt-2 text-[10px]">
                {availableMarkets.length} quotes available
              </p>
            </Card>
          ))}
        </div>

        {/* MARKET MOVERS */}

        <Card className="space-y-4 p-5">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <TrendingUp size={19} className="gold-text" />
            Top Market Movers
          </h2>

          <p className="app-muted text-xs">
            Based only on received provider quotes.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["Top gainer", context.topGainers?.[0]],
              ["Top loser", context.topLosers?.[0]],
            ].map(([label, market]) => (
              <div
                key={label}
                className="rounded-2xl border p-4"
                style={{ borderColor: "var(--app-border)" }}
              >
                <p className="app-muted text-xs">{label}</p>

                {market && hasPrice(market) ? (
                  <Link
                    href={`/markets/${market.id}`}
                    className="mt-3 flex items-center gap-3"
                  >
                    <AssetIcon market={market} />
                    <div className="flex-1">
                      <p className="text-sm font-semibold">{market.pair}</p>
                      <p className="mt-1 text-xs"
                        style={{ color: changeColor(market.changePercent) }}
                      >
                        {formatChange(market.changePercent)}
                      </p>
                    </div>
                    <ChevronRight size={16} />
                  </Link>
                ) : (
                  <p className="app-muted mt-4 text-xs">
                    No matching provider data
                  </p>
                )}
              </div>
            ))}
          </div>
        </Card>

        {/* MARKET EXPLORER */}

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Market Explorer</h2>
              <p className="app-muted mt-1 text-xs">
                {filtered.length} instruments
              </p>
            </div>

            <div className="flex gap-2">
              {[
                ["grid", LayoutGrid],
                ["list", List],
              ].map(([mode, Icon]) => (
                <button
                  key={mode}
                  type="button"
                  aria-label={`${mode} view`}
                  aria-pressed={view === mode}
                  onClick={() => {
                    setView(mode);
                    void feedback("click");
                  }}
                  className="icon-button flex size-10 items-center justify-center rounded-xl"
                  style={{
                    color: view === mode
                      ? "var(--app-accent)"
                      : "var(--app-text)",
                  }}
                >
                  <Icon size={18} />
                </button>
              ))}
            </div>
          </div>

          {/* CATEGORY FILTER */}

          <div className="flex gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={category === id}
                onClick={() => {
                  setCategory(id);
                  setNotice("");
                  void feedback("click");
                }}
                className={`shrink-0 rounded-xl px-4 py-3 text-xs font-medium ${
                  category === id ? "gold-button" : "glass-button"
                }`}
              >
                {label}
                {id === "watchlist" && ` (${context.watchlistCount})`}
              </button>
            ))}
          </div>

          {/* SEARCH AND SORT */}

          <Card className="space-y-4 p-4">
            <div
              className="flex items-center gap-3 rounded-xl border px-3"
              style={{ borderColor: "var(--app-border)" }}
            >
              <Search size={18} className="app-muted shrink-0" />

              <input
                type="search"
                aria-label="Search markets"
                placeholder="Search Bitcoin, EUR/USD..."
                value={query}
                maxLength={100}
                onChange={(event) => setQuery(event.target.value)}
                className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none"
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

            <div className="flex flex-wrap items-center justify-between gap-3">
              <select
                aria-label="Sort markets"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="app-select rounded-xl border px-3 py-2 text-xs"
              >
                {SORT_OPTIONS.map(([id, label]) => (
                  <option key={id} value={id}>{label}</option>
                ))}
              </select>

              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={(event) => setAvailableOnly(event.target.checked)}
                  className="size-4 accent-[#c99a42]"
                />
                Available quotes only
              </label>
            </div>
          </Card>

          {/* MARKET CARDS */}

          {!context.ready ? (
            <Card className="flex items-center justify-center gap-3 p-10">
              <LoaderCircle size={22} className="gold-text" />
              <p className="app-muted text-sm">Initializing markets...</p>
            </Card>
          ) : visibleMarkets.length ? (
            <div className={`grid gap-3 ${
              view === "grid"
                ? "sm:grid-cols-2 xl:grid-cols-4"
                : "grid-cols-1"
            }`}>
              {visibleMarkets.map((market) => (
                <MarketRow
                  key={market.id}
                  market={market}
                  context={context}
                  grid={view === "grid"}
                  feedback={feedback}
                  animations={animationsEnabled}
                />
              ))}
            </div>
          ) : (
            <Card className="space-y-3 p-10 text-center">
              <Search size={32} className="gold-text mx-auto" />
              <h3 className="font-semibold">No markets found</h3>
              <p className="app-muted text-xs">
                Change your search or market filters.
              </p>
              <button
                type="button"
                className="glass-button rounded-xl px-4 py-3 text-xs"
                onClick={() => {
                  setQuery("");
                  setCategory("all");
                  setSortBy("default");
                  setAvailableOnly(false);
                }}
              >
                Reset filters
              </button>
            </Card>
          )}

          {/* PAGINATION */}

          {filtered.length > 0 && (
            <Card className="flex items-center justify-between gap-3 p-4">
              <button
                type="button"
                disabled={activePage <= 1}
                onClick={() => {
                  setPage(activePage - 1);
                  setNotice("");
                  void feedback("click");
                }}
                className="glass-button rounded-xl p-3 disabled:opacity-30"
                aria-label="Previous page"
              >
                <ArrowLeft size={17} />
              </button>

              <div className="text-center">
                <p className="text-xs font-semibold">
                  Page {activePage} of {totalPages}
                </p>
                <p className="app-muted mt-1 text-[10px]">
                  Refresh visible to request prices
                </p>
              </div>

              <button
                type="button"
                disabled={activePage >= totalPages}
                onClick={() => {
                  setPage(activePage + 1);
                  setNotice("");
                  void feedback("click");
                }}
                className="glass-button rounded-xl p-3 disabled:opacity-30"
                aria-label="Next page"
              >
                <ArrowRight size={17} />
              </button>
            </Card>
          )}
        </section>

        {/* WATCHLIST SHORTCUT */}

        <Link
          href="/watchlist"
          className="premium-card flex items-center gap-4 rounded-[24px] border p-5"
          style={CARD}
          onClick={() => void feedback("navigation")}
        >
          <Star size={25} className="gold-text" />

          <div className="flex-1">
            <h3 className="text-sm font-semibold">My Watchlist</h3>
            <p className="app-muted mt-1 text-xs">
              Manage your favorite market instruments.
            </p>
          </div>

          <ChevronRight size={19} />
        </Link>

        {/* MARKET DATA DISCLOSURE */}

        <Card className="space-y-3 p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck size={19} className="gold-text" />
            Market Data Transparency
          </h3>

          <p className="app-muted text-xs leading-relaxed">
            Prices are retrieved from Twelve Data for authorized
            private testing. Quotes may be cached, delayed or stale.
            Continuous streaming and real-money trading are disabled.
          </p>

          <div className="flex items-start gap-2 text-xs">
            <Clock3 size={15} className="gold-text shrink-0" />
            <span className="app-muted">
              Prices remain in their original quote currency.
              No synthetic prices or artificial charts are generated
              on this page.
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <ChartCandlestick size={16} className="gold-text" />
            <span className="app-muted">
              Historical charts are being integrated into market details.
            </span>
          </div>
        </Card>

        <footer className="app-muted py-4 text-center text-[10px] tracking-widest">
          SPL TRADEX PRO · GLOBAL MARKET TERMINAL
        </footer>

      </main>
    </MotionConfig>
  );
}

// END — SPL TRADEX PRO
// ULTRA PREMIUM REAL MARKETS PAGE V3.0


"use client";

// SPL TRADEX PRO
// ULTRA PREMIUM INDIVIDUAL MARKET DETAILS V3.0
// ACTUAL CRYPTO & FOREX PROVIDER DATA

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import Link from "next/link";
import { useParams } from "next/navigation";
import { motion, MotionConfig } from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  ChartCandlestick,
  TrendingUp,
  TrendingDown,
  Activity,
  Globe,
  Coins,
  Star,
  Bell,
  Share2,
  AlertCircle,
  ShieldCheck,
  LockKeyhole,
  ChevronRight,
  LoaderCircle,
  RefreshCw,
  Info,
  Clock3,
  Sparkles,
  WifiOff,
  Settings,
  Minus,
  CheckCircle2,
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

// 01. PAGE CONFIGURATION

const CONFIG = Object.freeze({
  version: "3.0.0",
  provider: "Twelve Data",
  relatedMarketsLimit: 4,
  paperTradingEnabled: false,
  priceAlertsEnabled: false,
  realTradingEnabled: false,
  streamingEnabled: false,
});

const TABS = [
  ["overview", "Overview"],
  ["technical", "Technical"],
  ["information", "Information"],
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

function formatChange(value) {
  if (!validNumber(value)) return "—";

  return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function changeColor(value) {
  if (!validNumber(value)) return "var(--app-muted)";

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

function formatPrice(context, market, value) {
  if (
    !market ||
    !validNumber(value) ||
    value <= 0
  ) return "—";

  try {
    return context.formatPrice(market, value);
  } catch {
    return "—";
  }
}

function getFreshnessLabel(market) {
  if (!market.providerSupported) {
    return "Provider not configured";
  }

  if (!hasQuote(market)) {
    return "Awaiting provider quote";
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

function getMarketRange(market) {
  if (
    !hasQuote(market) ||
    !validNumber(market.high) ||
    !validNumber(market.low) ||
    market.low <= 0 ||
    market.high <= market.low ||
    market.price < market.low ||
    market.price > market.high
  ) return null;

  return (
    (market.price - market.low) /
    (market.high - market.low)
  ) * 100;
}

// 03. PREMIUM CARD COMPONENT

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
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className="icon-button flex size-11 shrink-0 items-center justify-center rounded-xl border disabled:cursor-not-allowed disabled:opacity-40"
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
        size={19}
        strokeWidth={1.8}
        fill={filled ? "currentColor" : "none"}
        className={spinning ? "motion-safe:animate-spin" : ""}
      />
    </button>
  );
}

// 05. ASSET ICON

function AssetIcon({ market, large = false }) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-[20px] border font-semibold ${
        large
          ? "size-16 text-3xl"
          : "size-11 text-lg"
      }`}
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

// 06. INFORMATION ROW

function InformationRow({ label, value, color }) {
  return (
    <div
      className="flex items-start justify-between gap-4 border-b py-3 last:border-b-0"
      style={{ borderColor: "var(--app-border)" }}
    >
      <span className="app-muted text-xs">
        {label}
      </span>

      <span
        className="max-w-[65%] break-words text-right text-xs font-medium"
        style={{ color }}
      >
        {value ?? "Unavailable"}
      </span>
    </div>
  );
}

// 07. PAGE NAVIGATION

function PageNavigation({
  market,
  context,
  refresh,
  refreshing,
  canRefresh,
}) {
  const { feedback, animationsEnabled } =
    useAppPreferences();

  const [shareStatus, setShareStatus] = useState("");
  const [sharing, setSharing] = useState(false);

  const sharingRef = useRef(false);
  const mountedRef = useRef(false);

  const favorite = context.isFavorite(market.id);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  async function shareMarket() {
    if (sharingRef.current) return;

    sharingRef.current = true;

    setSharing(true);
    setShareStatus("");

    const url =
      `${window.location.origin}/markets/${encodeURIComponent(market.id)}`;

    try {
      // Share only the instrument URL.
      // Never share restricted provider prices.

      if (typeof navigator.share === "function") {
        await navigator.share({
          title: `${market.pair} | SPL Tradex Pro`,
          text: "Explore this market instrument.",
          url,
        });

        if (mountedRef.current) {
          setShareStatus("Market link shared.");
        }
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);

        if (mountedRef.current) {
          setShareStatus("Market link copied.");
          void feedback("success");
        }
      } else if (mountedRef.current) {
        setShareStatus(
          "Copy the market URL from your browser."
        );
      }
    } catch (error) {
      if (
        mountedRef.current &&
        error?.name !== "AbortError"
      ) {
        setShareStatus("Unable to share market link.");
      }
    } finally {
      sharingRef.current = false;

      if (mountedRef.current) {
        setSharing(false);
      }
    }
  }

  return (
    <header className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/markets"
          className="glass-button flex items-center gap-2 rounded-xl px-4 py-3 text-xs"
          onClick={() => void feedback("navigation")}
        >
          <ArrowLeft size={17} />
          Markets
        </Link>

        <div className="flex items-center gap-2">
          <IconButton
            icon={Star}
            label={favorite
              ? "Remove from watchlist"
              : "Add to watchlist"}
            active={favorite}
            filled={favorite}
            pressed={favorite}
            disabled={!context.ready}
            onClick={() => {
              context.toggleFavorite(market.id);
              void feedback("click");
            }}
          />

          <IconButton
            icon={Share2}
            label="Share instrument link"
            disabled={sharing}
            onClick={shareMarket}
          />

          <IconButton
            icon={RefreshCw}
            label="Refresh provider quote"
            disabled={!canRefresh}
            spinning={refreshing && animationsEnabled}
            onClick={refresh}
          />

          <Link
            href="/settings"
            aria-label="Settings"
            className="icon-button hidden size-11 items-center justify-center rounded-xl sm:flex"
          >
            <Settings size={19} />
          </Link>
        </div>
      </div>

      {shareStatus && (
        <p role="status" className="app-muted text-right text-xs">
          {shareStatus}
        </p>
      )}
    </header>
  );
}

// 08. ULTRA PREMIUM PRICE HERO

function MarketHero({
  market,
  context,
  currency,
  restricted,
}) {
  const {
    preferences,
    animationsEnabled,
  } = useAppPreferences();

  const available = !restricted && hasQuote(market);

  const change = available
    ? market.changePercent
    : null;

  const DirectionIcon =
    !validNumber(change) || change === 0
      ? Minus
      : change > 0
        ? ArrowUpRight
        : ArrowDownRight;

  let convertedPrice = null;

  // Original provider quote is always primary.
  // Display-currency conversion is indicative.

  if (
    available &&
    market.category === "crypto" &&
    currency.ready &&
    currency.hasUsableRates &&
    currency.currency !== market.quote
  ) {
    try {
      const result = currency.displayAmount(
        market.price,
        market.quote
      );

      if (
        result &&
        !result.fallback &&
        result.currency === currency.currency &&
        typeof result.formatted === "string"
      ) {
        convertedPrice = result.formatted;
      }
    } catch {
      convertedPrice = null;
    }
  }

  const conversionLabel = currency.isSample
    ? "Indicative equivalent · Sample FX rates"
    : currency.isStale
      ? "Indicative equivalent · Stale FX rates"
      : "Indicative currency equivalent";

  return (
    <section
      className="relative isolate overflow-hidden rounded-[32px] border p-6 sm:p-9"
      style={{
        background:
          preferences.theme === "dark"
            ? "linear-gradient(135deg,#29251a,#151515 55%,#0d0e10)"
            : "linear-gradient(135deg,#fffdf6,#f6ecd6 55%,#ffffff)",

        borderColor:
          "color-mix(in srgb, var(--app-accent) 35%, var(--app-border))",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-yellow-500/10 blur-[90px]"
      />

      <Globe
        aria-hidden="true"
        size={240}
        strokeWidth={0.6}
        className="pointer-events-none absolute -bottom-14 -right-8 opacity-[0.05]"
      />

      <div className="relative z-10">
        <div className="mb-7 flex items-center gap-4">
          <AssetIcon market={market} large />

          <div className="min-w-0 flex-1">
            <p className="gold-text mb-1 text-[10px] font-semibold uppercase tracking-[0.18em]">
              {market.category === "crypto"
                ? "Digital asset terminal"
                : "Foreign exchange terminal"}
            </p>

            <h1 className="break-words text-3xl font-semibold sm:text-4xl">
              {market.pair}
            </h1>

            <p className="app-muted mt-1 text-xs">
              {market.name}
            </p>
          </div>
        </div>

        <p className="app-muted mb-2 text-xs">
          Latest provider quote · {market.quote}
        </p>

        <motion.p
          key={available ? String(market.price) : "unavailable"}
          initial={animationsEnabled ? { opacity: 0.5, y: 4 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="break-all text-4xl font-semibold tracking-tight tabular-nums sm:text-6xl"
        >
          {available
            ? formatPrice(context, market, market.price)
            : "—"}
        </motion.p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span
            className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums"
            style={{
              color: changeColor(change),
              borderColor: "var(--app-border)",

              background:
                validNumber(change) && change > 0
                  ? "rgba(16,185,129,0.08)"
                  : validNumber(change) && change < 0
                    ? "rgba(239,68,68,0.08)"
                    : "transparent",
            }}
          >
            <DirectionIcon size={17} />
            {formatChange(change)}
          </span>

          <span className="app-muted text-xs">
            Provider-reported change
          </span>
        </div>

        {convertedPrice && (
          <div
            className="mt-5 rounded-2xl border p-4"
            style={{ borderColor: "var(--app-border)" }}
          >
            <p className="app-muted text-[10px]">
              {conversionLabel}
            </p>

            <p className="mt-1 text-lg font-semibold">
              ≈ {convertedPrice}
            </p>

            <p className="app-muted mt-1 text-[10px]">
              Display estimate only. Not an execution price.
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          <span className="gold-text flex items-center gap-2 rounded-full border border-current px-3 py-1.5 text-[10px]">
            <Activity size={13} />

            {restricted
              ? "Private access required"
              : getFreshnessLabel(market)}
          </span>

          <span
            className="app-muted flex items-center gap-1 rounded-full border px-3 py-1.5 text-[10px]"
            style={{ borderColor: "var(--app-border)" }}
          >
            <LockKeyhole size={12} />
            Real execution disabled
          </span>
        </div>

        <p className="app-muted mt-5 flex items-center gap-2 text-[10px]">
          <Clock3 size={13} />

          Quote timestamp: {
            available
              ? formatDate(market.updatedAt)
              : "Unavailable"
          }
        </p>
      </div>
    </section>
  );
}

// 09. MARKET CONNECTION CENTER

function MarketConnection({
  market,
  context,
  notice,
  refresh,
  canRefresh,
  refreshing,
  restricted,
}) {
  const available = !restricted && hasQuote(market);

  const status =
    restricted
      ? "Private access required"
      : !context.online
        ? "Offline"
        : context.connectionStatus?.status === "rate_limited"
          ? "API limit reached"
          : context.isProviderConnected
            ? "Provider connected"
            : "Awaiting provider";

  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {context.online
            ? <Activity size={25} className="gold-text" />
            : <WifiOff size={25} className="gold-text" />}

          <div>
            <h2 className="text-sm font-semibold">
              Market Data Connection
            </h2>

            <p className="app-muted mt-1 text-xs">
              {status}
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
          {refreshing ? "Refreshing..." : "Refresh quote"}
        </button>
      </div>

      <InformationRow
        label="Data provider"
        value={CONFIG.provider}
      />

      <InformationRow
        label="Quote availability"
        value={available ? "Available" : "Unavailable"}
      />

      <InformationRow
        label="Provider fetch time"
        value={
          available
            ? formatDate(market.fetchedAt)
            : "Unavailable"
        }
      />

      <InformationRow
        label="Market status"
        value={
          !available
            ? "Unverified"
            : market.marketOpen === true
              ? "Open · Provider reported"
              : market.marketOpen === false
                ? "Closed · Provider reported"
                : "Unverified"
        }
      />

      <InformationRow
        label="Quote age"
        value={
          available &&
          validNumber(market.ageSeconds) &&
          market.ageSeconds >= 0
            ? `${Math.floor(market.ageSeconds / 60)}m ${market.ageSeconds % 60}s`
            : "Unavailable"
        }
      />

      {(notice || restricted || context.error) && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border p-3 text-xs"
          style={{ borderColor: "var(--app-border)" }}
        >
          <AlertCircle size={16} className="gold-text shrink-0" />

          <span className="app-muted">
            {restricted
              ? "Provider data is restricted to authorized private testers."
              : notice || context.error}
          </span>
        </div>
      )}
    </Card>
  );
}

// 10. ACTUAL MARKET STATISTICS

function MarketStatistics({
  market,
  context,
  restricted,
}) {
  const available = !restricted && hasQuote(market);

  const items = [
    ["Open", market.open, Activity, "var(--app-accent)"],
    ["High", market.high, TrendingUp, "#10b981"],
    ["Low", market.low, TrendingDown, "#ef4444"],
    ["Latest price", market.price, ChartCandlestick, "var(--app-accent)"],
    ["Previous close", market.previousClose, Clock3, "var(--app-accent)"],
    ["Volume", market.volume, Activity, "var(--app-accent)"],
  ];

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">
        Market Statistics
      </h2>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {items.map(([label, value, Icon, color]) => (
          <Card key={label} className="p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <span className="app-muted text-xs">
                {label}
              </span>

              <Icon size={18} style={{ color }} />
            </div>

            <p className="break-all text-lg font-semibold tabular-nums">
              {!available
                ? "—"
                : label === "Volume"
                  ? validNumber(value) && value >= 0
                    ? value.toLocaleString()
                    : "—"
                  : formatPrice(context, market, value)}
            </p>

            <p className="app-muted mt-2 text-[10px]">
              Provider observation
            </p>
          </Card>
        ))}
      </div>
    </section>
  );
}

// 11. PROFESSIONAL PRICE RANGE

function PriceRange({ market, context, restricted }) {
  const range = restricted
    ? null
    : getMarketRange(market);

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">
          Provider Price Range
        </h3>

        <Activity size={19} className="gold-text" />
      </div>

      {range !== null ? (
        <>
          <div className="relative mx-2 my-8 h-2 rounded-full bg-gradient-to-r from-red-500 via-yellow-400 to-emerald-500">
            <motion.div
              initial={false}
              animate={{ left: `${range}%` }}
              className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-neutral-800 shadow-md"
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="app-muted text-[10px]">Low</p>

              <p className="mt-1 text-sm font-semibold">
                {formatPrice(context, market, market.low)}
              </p>
            </div>

            <div className="text-right">
              <p className="app-muted text-[10px]">High</p>

              <p className="mt-1 text-sm font-semibold">
                {formatPrice(context, market, market.high)}
              </p>
            </div>
          </div>

          <p className="app-muted mt-5 text-xs leading-relaxed">
            Latest quote is {range.toFixed(1)}% of the distance
            from the reported low to the reported high.
          </p>
        </>
      ) : (
        <p className="app-muted mt-5 text-xs">
          A valid provider price range is not available.
        </p>
      )}
    </Card>
  );
}

// 12. HISTORICAL TECHNICAL ANALYSIS

function TechnicalSummary({
  market,
  context,
  restricted,
}) {
  const { preferences } = useAppPreferences();

  const timeframe = preferences.chartTimeframe || "1h";

  const historical = context.getChartData(
    market.id,
    timeframe
  );

  const statistics = useMemo(() => {
    const unique = new Map();

    if (
      !restricted &&
      historical?.id === market.id &&
      historical?.timeframe === timeframe &&
      historical?.source === "twelve_data" &&
      historical?.synthetic === false &&
      Array.isArray(historical.candles)
    ) {
      for (const candle of historical.candles) {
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
    }

    const closes = [...unique.entries()]
      .sort((a, b) => a[0] - b[0])
      .map((entry) => entry[1]);

    function sma(period) {
      if (closes.length < period) return null;

      return closes
        .slice(-period)
        .reduce((sum, value) => sum + value, 0) / period;
    }

    return {
      count: closes.length,
      sma5: sma(5),
      sma10: sma(10),
      sma20: sma(20),
      sma50: sma(50),
      lastClose: closes.at(-1) ?? null,
    };
  }, [
    historical,
    market.id,
    timeframe,
    restricted,
  ]);

  function indicator(value) {
    return validNumber(value)
      ? formatPrice(context, market, value)
      : "Insufficient data";
  }

  return (
    <Card className="space-y-3 p-5">
      <h3 className="flex items-center gap-2 text-base font-semibold">
        <Activity size={19} className="gold-text" />
        Technical Analysis
      </h3>

      <p className="app-muted text-xs leading-relaxed">
        Moving averages calculated from returned historical
        provider candle closes.
      </p>

      <InformationRow
        label="Selected timeframe"
        value={timeframe}
      />

      <InformationRow
        label="Available candle closes"
        value={statistics.count}
      />

      <InformationRow
        label="Latest candle close"
        value={indicator(statistics.lastClose)}
      />

      <InformationRow
        label="SMA 5"
        value={indicator(statistics.sma5)}
      />

      <InformationRow
        label="SMA 10"
        value={indicator(statistics.sma10)}
      />

      <InformationRow
        label="SMA 20"
        value={indicator(statistics.sma20)}
      />

      <InformationRow
        label="SMA 50"
        value={indicator(statistics.sma50)}
      />

      <div
        className="flex items-start gap-2 rounded-xl border p-3"
        style={{ borderColor: "var(--app-border)" }}
      >
        <Info size={17} className="gold-text shrink-0" />

        <p className="app-muted text-[11px] leading-relaxed">
          Load historical data in the professional chart
          to calculate indicators. The latest candle may
          be incomplete. These calculations are not
          buy or sell recommendations.
        </p>
      </div>
    </Card>
  );
}

// 13. INSTRUMENT INFORMATION

function MarketInformation({ market, restricted }) {
  const crypto = market.category === "crypto";

  const Icon = crypto ? Coins : Globe;

  return (
    <Card className="space-y-3 p-5">
      <h3 className="flex items-center gap-3 text-base font-semibold">
        <Icon size={24} className="gold-text" />
        Instrument Information
      </h3>

      <p className="app-muted text-xs leading-relaxed">
        {crypto
          ? "This instrument represents a digital asset priced in its designated quote currency."
          : "This instrument represents the exchange rate between a base currency and a quote currency."}
      </p>

      {[
        ["Instrument", market.name],
        ["Trading pair", market.pair],
        ["Asset category", crypto ? "Cryptocurrency" : "Foreign exchange"],
        ["Base asset", market.base],
        ["Quote currency", market.quote],
        ["Instrument ID", market.id],
        ["Configured provider", CONFIG.provider],
        ["Provider configured", market.providerSupported ? "Yes" : "No"],
        ["Data availability", !restricted && hasQuote(market) ? "Provider quote received" : "Unavailable"],
        ["Continuous streaming", "Disabled"],
        ["Real order execution", "Disabled"],
      ].map(([label, value]) => (
        <InformationRow
          key={label}
          label={label}
          value={value}
        />
      ))}
    </Card>
  );
}

// 14. ADVANCED DETAILS TABS

function DetailsTabs({
  market,
  context,
  restricted,
}) {
  const [activeTab, setActiveTab] = useState("overview");

  const { feedback } = useAppPreferences();

  const available = !restricted && hasQuote(market);

  return (
    <section className="min-w-0 space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={activeTab === id}
            onClick={() => {
              setActiveTab(id);
              void feedback("click");
            }}
            className={`shrink-0 rounded-xl px-4 py-3 text-xs font-medium ${
              activeTab === id
                ? "gold-button"
                : "glass-button"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <div className="space-y-4">
          <PriceRange
            market={market}
            context={context}
            restricted={restricted}
          />

          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold">
              Market Overview
            </h3>

            <InformationRow
              label="Market category"
              value={market.category === "crypto"
                ? "Cryptocurrency"
                : "Forex"}
            />

            <InformationRow
              label="Price movement"
              value={available
                ? formatChange(market.changePercent)
                : "—"}
              color={changeColor(
                available ? market.changePercent : null
              )}
            />

            <InformationRow
              label="Quote currency"
              value={market.quote}
            />

            <InformationRow
              label="Data freshness"
              value={restricted
                ? "Restricted"
                : getFreshnessLabel(market)}
            />

            <InformationRow
              label="Market feed"
              value={available
                ? "Historical / provider quote"
                : "Unavailable"}
            />
          </Card>
        </div>
      )}

      {activeTab === "technical" && (
        <TechnicalSummary
          market={market}
          context={context}
          restricted={restricted}
        />
      )}

      {activeTab === "information" && (
        <MarketInformation
          market={market}
          restricted={restricted}
        />
      )}
    </section>
  );
}

// 15. RELATED MARKET INSTRUMENTS

function RelatedMarkets({
  market,
  context,
  restricted,
}) {
  const { feedback } = useAppPreferences();

  const related = context.markets
    .filter((item) =>
      item.category === market.category &&
      item.id !== market.id
    )
    .sort((a, b) =>
      Number(hasQuote(b)) - Number(hasQuote(a))
    )
    .slice(0, CONFIG.relatedMarketsLimit);

  if (!related.length) return null;

  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">
          Related Markets
        </h2>

        <Link
          href="/markets"
          className="gold-text flex items-center gap-1 text-xs"
        >
          View all
          <ChevronRight size={15} />
        </Link>
      </div>

      {related.map((item) => {
        const available = !restricted && hasQuote(item);

        return (
          <Link
            key={item.id}
            href={`/markets/${encodeURIComponent(item.id)}`}
            onClick={() => {
              context.selectMarket(item.id);
              void feedback("navigation");
            }}
            className="card-interactive flex items-center gap-3 rounded-2xl border p-3"
            style={{ borderColor: "var(--app-border)" }}
          >
            <AssetIcon market={item} />

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {item.pair}
              </p>

              <p className="app-muted mt-1 truncate text-[10px]">
                {item.name}
              </p>

              <p className="app-muted mt-1 text-[10px]">
                {restricted
                  ? "Restricted"
                  : getFreshnessLabel(item)}
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs font-semibold tabular-nums">
                {available
                  ? formatPrice(context, item, item.price)
                  : "—"}
              </p>

              <p
                className="mt-1 text-[11px] tabular-nums"
                style={{
                  color: changeColor(
                    available ? item.changePercent : null
                  ),
                }}
              >
                {available
                  ? formatChange(item.changePercent)
                  : "—"}
              </p>
            </div>

            <ChevronRight size={16} className="gold-text shrink-0" />
          </Link>
        );
      })}
    </Card>
  );
}

// 16. PREMIUM TRADING ACTION CENTER

function TradingActions({ market }) {
  return (
    <Card gold className="space-y-4 p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <ChartCandlestick size={20} className="gold-text" />
        Trading Terminal
      </h2>

      <p className="app-muted text-xs">
        {market.pair} · Execution unavailable
      </p>

      <div
        className="flex items-center gap-3 rounded-2xl border p-4"
        style={{ borderColor: "var(--app-border)" }}
      >
        <LockKeyhole size={22} className="gold-text" />

        <div>
          <p className="text-xs font-semibold">
            Trading is locked
          </p>

          <p className="app-muted mt-1 text-[10px]">
            Market data integration does not enable order execution.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 text-sm font-semibold text-emerald-500 opacity-60"
        >
          <ArrowUpRight size={19} />
          Buy
          <LockKeyhole size={12} />
        </button>

        <button
          type="button"
          disabled
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/5 text-sm font-semibold text-red-500 opacity-60"
        >
          <ArrowDownRight size={19} />
          Sell
          <LockKeyhole size={12} />
        </button>
      </div>

      <button
        type="button"
        disabled
        className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs opacity-50"
      >
        <Bell size={17} />
        Create price alert
        <LockKeyhole size={12} />
      </button>

      <Link
        href="/watchlist"
        className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs"
      >
        <Star size={17} />
        Open my watchlist
        <ChevronRight size={15} />
      </Link>

      <p className="app-muted text-center text-[10px] leading-relaxed">
        Paper trading, real-money execution and provider-based
        price alerts are not enabled on this page.
      </p>
    </Card>
  );
}

// 17. DATA TRANSPARENCY

function DataDisclosure() {
  return (
    <Card className="p-5">
      <div className="flex items-start gap-3">
        <ShieldCheck size={25} className="gold-text shrink-0" />

        <div>
          <h3 className="text-sm font-semibold">
            Market Data Transparency
          </h3>

          <p className="app-muted mt-2 text-xs leading-relaxed">
            Market quotes and historical candles are supplied
            by Twelve Data when available, for authorized
            private testing. Data may be cached, delayed,
            stale or incomplete. No artificial prices are
            generated on this page.
          </p>

          <p className="app-muted mt-3 text-xs leading-relaxed">
            Technical indicators are informational calculations,
            not investment recommendations. Real-money trading
            and continuous market streaming remain disabled.
          </p>

          <Link
            href="/risk-disclosure"
            className="gold-text mt-4 inline-flex items-center gap-1 text-xs"
          >
            Read risk disclosure
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </Card>
  );
}

// 18. MARKET NOT FOUND

function MarketNotFound() {
  return (
    <div className="mx-auto flex min-h-[65dvh] max-w-md items-center px-4">
      <Card gold className="w-full space-y-5 p-7 text-center">
        <AlertCircle size={44} className="gold-text mx-auto" />

        <h1 className="text-xl font-semibold">
          Market not found
        </h1>

        <p className="app-muted text-sm leading-relaxed">
          This instrument is not available in the current
          cryptocurrency and forex catalogue.
        </p>

        <Link
          href="/markets"
          className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
        >
          <ArrowLeft size={18} />
          Explore markets
        </Link>
      </Card>
    </div>
  );
}

// 19. LOADING STATE

function LoadingState() {
  return (
    <div
      role="status"
      className="flex min-h-[65dvh] flex-col items-center justify-center gap-4"
    >
      <LoaderCircle size={36} className="gold-text motion-safe:animate-spin" />

      <p className="app-muted text-sm">
        Preparing market terminal...
      </p>
    </div>
  );
}

// 20. INDIVIDUAL MARKET WORKSPACE

function MarketWorkspace({ marketId }) {
  const context = useMarket();
  const currency = useCurrency();

  const {
    animationsEnabled,
    feedback,
  } = useAppPreferences();

  const market = context.getMarket(marketId);

  const [notice, setNotice] = useState("");
  const [manualBusy, setManualBusy] = useState(false);

  const mountedRef = useRef(false);
  const requestLockRef = useRef(false);

  const selectMarket = context.selectMarket;

  const restricted =
    context.connectionStatus?.status === "restricted";

  useEffect(() => {
    mountedRef.current = true;

    selectMarket(marketId);

    return () => {
      mountedRef.current = false;
    };
  }, [marketId, selectMarket]);

  const refreshing = manualBusy || context.refreshing;

  const canRefresh = Boolean(
    context.ready &&
    context.online &&
    !restricted &&
    !refreshing &&
    market?.providerSupported
  );

  // 21. INDIVIDUAL QUOTE REFRESH

  async function refreshQuote() {
    if (!canRefresh || requestLockRef.current) return;

    requestLockRef.current = true;

    setManualBusy(true);
    setNotice("");

    try {
      const result = await context.refreshMarkets({
        marketIds: [marketId],
        playFeedback: true,
      });

      if (!mountedRef.current) return;

      if (result.success) {
        setNotice("Provider quote received successfully.");
      } else {
        setNotice(
          result.reason === "cooldown"
            ? "Please wait at least 60 seconds between quote requests."
            : result.reason === "busy"
              ? "Another market request is in progress."
              : "Quote unavailable. Check your provider access."
        );
      }
    } catch {
      if (mountedRef.current) {
        setNotice("Unable to refresh market quote.");
      }
    } finally {
      requestLockRef.current = false;

      if (mountedRef.current) {
        setManualBusy(false);
      }
    }
  }

  if (!market) return <MarketNotFound />;

  // 22. COMPLETE MARKET TERMINAL UI

  return (
    <MotionConfig
      reducedMotion={animationsEnabled ? "user" : "always"}
    >
      <motion.main
        initial={animationsEnabled ? { opacity: 0, y: 10 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: animationsEnabled ? 0.3 : 0 }}
        className="app-page mx-auto w-full max-w-[1440px] space-y-6 px-3 py-5 sm:px-6"
      >

        {/* PAGE NAVIGATION */}

        <PageNavigation
          market={market}
          context={context}
          refresh={refreshQuote}
          refreshing={refreshing}
          canRefresh={canRefresh}
        />

        {/* PREMIUM PRICE HERO */}

        <MarketHero
          market={market}
          context={context}
          currency={currency}
          restricted={restricted}
        />

        {/* MARKET CONNECTION */}

        <MarketConnection
          market={market}
          context={context}
          notice={notice}
          refresh={refreshQuote}
          canRefresh={canRefresh}
          refreshing={refreshing}
          restricted={restricted}
        />

        {/* ACTUAL MARKET STATISTICS */}

        <MarketStatistics
          market={market}
          context={context}
          restricted={restricted}
        />

        {/* PROFESSIONAL HISTORICAL CHART */}

        <section className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <ChartCandlestick size={21} className="gold-text" />
              Professional Chart
            </h2>

            <span className="app-muted text-[10px]">
              Historical provider candles
            </span>
          </div>

          <ProfessionalChart
            key={market.id}
            marketId={market.id}
            height={420}
            showHeader={true}
            showToolbar={true}
            showStatistics={true}
          />
        </section>

        {/* ANALYSIS AND TRADING */}

        <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[1.3fr_1fr]">
          <DetailsTabs
            market={market}
            context={context}
            restricted={restricted}
          />

          <TradingActions market={market} />
        </div>

        {/* RELATED MARKETS */}

        <RelatedMarkets
          market={market}
          context={context}
          restricted={restricted}
        />

        {/* DATA TRANSPARENCY */}

        <DataDisclosure />

        {/* PREMIUM FOOTER */}

        <footer
          className="space-y-3 border-t py-6 text-center"
          style={{ borderColor: "var(--app-border)" }}
        >
          <p className="gold-text flex items-center justify-center gap-2 text-[10px] font-semibold tracking-[0.18em]">
            <Sparkles size={14} />
            SPL TRADEX PRO
          </p>

          <p className="app-muted text-[10px]">
            Professional Global Market Terminal
          </p>
        </footer>

      </motion.main>
    </MotionConfig>
  );
}

// 23. MAIN DYNAMIC MARKET PAGE

export default function MarketDetailsPage() {
  const params = useParams();

  const context = useMarket();

  const {
    ready: preferencesReady,
  } = useAppPreferences();

  const marketId =
    typeof params?.marketId === "string"
      ? params.marketId.toLowerCase()
      : "";

  if (
    !preferencesReady ||
    !context.ready ||
    context.loading
  ) {
    return <LoadingState />;
  }

  if (
    !/^[a-z0-9-]{3,40}$/.test(marketId) ||
    !context.getMarket(marketId)
  ) {
    return <MarketNotFound />;
  }

  return (
    <MarketWorkspace
      key={marketId}
      marketId={marketId}
    />
  );
}

// END — SPL TRADEX PRO
// INDIVIDUAL MARKET DETAILS V3.0

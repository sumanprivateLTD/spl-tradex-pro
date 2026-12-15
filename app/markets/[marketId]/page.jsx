
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED INDIVIDUAL MARKET DETAILS
// VERSION 1.0
// ==========================================

import { useMemo, useState } from "react";

import Link from "next/link";

import { useParams } from "next/navigation";

import {
  motion,
  MotionConfig,
} from "motion/react";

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
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  LockKeyhole,
  ChevronRight,
  LoaderCircle,
  RefreshCw,
  Info,
  Clock3,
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
// 01. PAGE CONFIGURATION
// ==========================================

const DETAILS_CONFIG = Object.freeze({
  version: 1,

  applicationName: "SPL Tradex Pro",

  relatedMarketsLimit: 4,

  paperTradingPageReady: false,

  priceAlertPageReady: false,

  realTradingEnabled: false,

  liveMarketDataEnabled: false,
});

const DETAIL_TABS = [
  { id: "overview", label: "Overview" },
  { id: "technical", label: "Technical" },
  { id: "information", label: "Information" },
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
  market,
  value
) {
  if (!validNumber(value)) {
    return "—";
  }

  try {
    return marketContext.formatPrice(
      market,
      value
    );
  } catch {
    return "—";
  }
}

function getMarketRange(market) {
  if (
    !validNumber(market.high) ||
    !validNumber(market.low) ||
    !validNumber(market.price)
  ) {
    return null;
  }

  const high = Number(market.high);

  const low = Number(market.low);

  const price = Number(market.price);

  if (high <= low) {
    return null;
  }

  return Math.max(
    0,
    Math.min(
      100,
      ((price - low) / (high - low)) * 100
    )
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
                "color-mix(in srgb, var(--app-accent) 28%, var(--app-border))",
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
  filled = false,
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
      }}
    >
      <Icon
        size={19}
        strokeWidth={1.8}
        fill={filled ? "currentColor" : "none"}
      />
    </button>
  );
}

// ==========================================
// 05. MARKET ASSET ICON
// ==========================================

function AssetIcon({
  market,
  large = false,
}) {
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
      {market.icon ||
        market.base?.slice(0, 1) ||
        "•"}
    </div>
  );
}

// ==========================================
// 06. PAGE NAVIGATION
// ==========================================

function PageNavigation({
  market,
  marketContext,
}) {
  const { feedback } =
    useAppPreferences();

  const [shareStatus, setShareStatus] =
    useState("");

  const [sharing, setSharing] =
    useState(false);

  const favorite =
    marketContext.isFavorite(market.id);

  async function shareMarket() {
    if (sharing) return;

    setSharing(true);
    setShareStatus("");

    const url =
      `${window.location.origin}/markets/${encodeURIComponent(market.id)}`;

    try {
      if (typeof navigator.share === "function") {
        await navigator.share({
          title: `${market.pair} | SPL Tradex Pro`,
          text: "Explore this sample market.",
          url,
        });

        setShareStatus("Share completed.");
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);

        setShareStatus("Market link copied.");

        void feedback("success");
      } else {
        setShareStatus(
          "Copy the market URL from your browser."
        );
      }
    } catch (error) {
      if (error?.name !== "AbortError") {
        setShareStatus(
          "Unable to share. Please try again."
        );
      }
    } finally {
      setSharing(false);
    }
  }

  return (
    <header className="space-y-3">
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

        <div className="flex items-center gap-2">
          <IconButton
            icon={Star}
            label={
              favorite
                ? "Remove from watchlist"
                : "Add to watchlist"
            }
            active={favorite}
            filled={favorite}
            disabled={!marketContext.ready}
            onClick={() => {
              marketContext.toggleFavorite(
                market.id
              );

              void feedback("click");
            }}
          />

          <IconButton
            icon={Share2}
            label="Share market"
            disabled={sharing}
            onClick={shareMarket}
          />

          <IconButton
            icon={RefreshCw}
            label="Refresh sample market"
            disabled={
              !marketContext.ready ||
              marketContext.refreshing
            }
            onClick={() => {
              void marketContext.refreshMarkets();
            }}
          />
        </div>
      </div>

      {shareStatus && (
        <p
          role="status"
          className="app-muted text-right text-xs"
        >
          {shareStatus}
        </p>
      )}
    </header>
  );
}

// ==========================================
// 07. MARKET PRICE HERO CARD
// ==========================================

function MarketHero({
  market,
  marketContext,
  currency,
}) {
  const { preferences } =
    useAppPreferences();

  const quoteCurrency =
    market.quote || market.currency;

  const rising =
    Number(market.changePercent) >= 0;

  const DirectionIcon =
    rising
      ? ArrowUpRight
      : ArrowDownRight;

  let convertedPrice = null;

  if (
    market.category === "crypto" &&
    quoteCurrency &&
    currency.currency !== quoteCurrency &&
    validNumber(market.price)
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

  return (
    <section
      className="relative isolate overflow-hidden rounded-[30px] border p-6 sm:p-8"
      style={{
        background:
          preferences.theme === "dark"
            ? "linear-gradient(135deg,#29251a,#151515 55%,#0d0e10)"
            : "linear-gradient(135deg,#fffdf6,#f6ecd6 55%,#ffffff)",

        borderColor:
          "color-mix(in srgb, var(--app-accent) 30%, var(--app-border))",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-yellow-500/10 blur-[90px]"
      />

      <div className="relative z-10">
        <div className="mb-6 flex items-center gap-4">
          <AssetIcon
            market={market}
            large
          />

          <div className="min-w-0 flex-1">
            <p className="gold-text mb-1 text-[10px] font-semibold uppercase tracking-widest">
              {market.category === "crypto"
                ? "Digital asset"
                : "Foreign exchange"}
            </p>

            <h1 className="break-words text-2xl font-semibold sm:text-3xl">
              {market.pair}
            </h1>

            <p className="app-muted mt-1 text-xs">
              {market.name}
            </p>
          </div>
        </div>

        <p className="app-muted mb-2 text-xs">
          Sample market price
        </p>

        <p className="break-all text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">
          {formatPriceSafe(
            marketContext,
            market,
            market.price
          )}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span
            className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold tabular-nums"
            style={{
              color: changeColor(
                market.changePercent
              ),

              background: rising
                ? "rgba(16,185,129,0.08)"
                : "rgba(239,68,68,0.08)",
            }}
          >
            <DirectionIcon size={17} />

            {formatChange(
              market.changePercent
            )}
          </span>

          <span className="app-muted text-xs">
            Sample price movement
          </span>
        </div>

        {convertedPrice && (
          <div
            className="mt-5 rounded-xl border p-3"
            style={{
              borderColor: "var(--app-border)",
            }}
          >
            <p className="app-muted text-[10px]">
              Indicative currency equivalent
            </p>

            <p className="mt-1 text-lg font-semibold">
              {convertedPrice}
            </p>

            <p className="app-muted mt-1 text-[10px]">
              Conversion may use sample rates.
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          <span className="gold-text rounded-full border border-current px-3 py-1.5 text-[10px]">
            SAMPLE DATA
          </span>

          <span className="app-muted flex items-center gap-1 rounded-full border px-3 py-1.5 text-[10px]"
            style={{
              borderColor: "var(--app-border)",
            }}
          >
            <LockKeyhole size={11} />

            Real execution disabled
          </span>
        </div>
      </div>
    </section>
  );
}

// ==========================================
// 08. OHLC MARKET STATISTICS
// ==========================================

function MarketStatistics({
  market,
  marketContext,
}) {
  const items = [
    {
      label: "Open",
      value: market.open,
      icon: Activity,
    },
    {
      label: "High",
      value: market.high,
      icon: TrendingUp,
      color: "#10b981",
    },
    {
      label: "Low",
      value: market.low,
      icon: TrendingDown,
      color: "#ef4444",
    },
    {
      label: "Latest price",
      value: market.price,
      icon: ChartCandlestick,
    },
  ];

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">
        Market statistics
      </h2>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <Card
              key={item.label}
              className="p-4"
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <span className="app-muted text-xs">
                  {item.label}
                </span>

                <Icon
                  size={17}
                  style={{
                    color:
                      item.color ||
                      "var(--app-accent)",
                  }}
                />
              </div>

              <p className="break-all text-lg font-semibold tabular-nums">
                {formatPriceSafe(
                  marketContext,
                  market,
                  item.value
                )}
              </p>

              <p className="app-muted mt-2 text-[10px]">
                Sample observation
              </p>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

// ==========================================
// 09. PRICE RANGE INDICATOR
// ==========================================

function PriceRange({
  market,
  marketContext,
}) {
  const range =
    getMarketRange(market);

  return (
    <Card className="p-5">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-sm font-semibold">
          Sample price range
        </h2>

        <Activity
          size={18}
          className="gold-text"
        />
      </div>

      {range !== null ? (
        <>
          <div className="relative my-7 h-2 rounded-full bg-gradient-to-r from-red-500 via-yellow-400 to-emerald-500">
            <div
              className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-neutral-800 shadow-md"
              style={{
                left: `${range}%`,
              }}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="app-muted text-[10px]">
                Low
              </p>

              <p className="mt-1 text-sm font-semibold">
                {formatPriceSafe(
                  marketContext,
                  market,
                  market.low
                )}
              </p>
            </div>

            <div className="text-right">
              <p className="app-muted text-[10px]">
                High
              </p>

              <p className="mt-1 text-sm font-semibold">
                {formatPriceSafe(
                  marketContext,
                  market,
                  market.high
                )}
              </p>
            </div>
          </div>

          <p className="app-muted mt-5 text-xs">
            Latest price is {range.toFixed(1)}%
            of the distance from the sample
            low to the sample high.
          </p>
        </>
      ) : (
        <p className="app-muted text-xs">
          Price range unavailable.
        </p>
      )}
    </Card>
  );
}

// ==========================================
// 10. PROFESSIONAL CHART
// ==========================================

function ChartSection({ market }) {
  return (
    <section className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <ChartCandlestick
            size={20}
            className="gold-text"
          />

          Professional chart
        </h2>

        <span className="gold-text rounded-full border border-current px-3 py-1 text-[10px]">
          SAMPLE CANDLES
        </span>
      </div>

      <ProfessionalChart
        key={market.id}
        market={market}
        marketId={market.id}
        height={420}
        showHeader={true}
        showToolbar={true}
        showStatistics={true}
      />
    </section>
  );
}

// ==========================================
// 11. INFORMATION ROW
// ==========================================

function InformationRow({
  label,
  value,
}) {
  return (
    <div
      className="flex items-start justify-between gap-4 border-b py-3 last:border-b-0"
      style={{
        borderColor: "var(--app-border)",
      }}
    >
      <span className="app-muted text-xs">
        {label}
      </span>

      <span className="max-w-[65%] break-words text-right text-xs font-medium">
        {value ?? "Unavailable"}
      </span>
    </div>
  );
}

// ==========================================
// 12. TECHNICAL SUMMARY
// ==========================================

function TechnicalSummary({ market }) {
  const candleStatistics = useMemo(() => {
    const candles = Array.isArray(
      market.candles
    )
      ? market.candles
      : [];

    const closes = candles
      .map((candle) => candle.close)
      .filter(validNumber)
      .map(Number);

    function calculateSma(period) {
      if (closes.length < period) {
        return null;
      }

      const recent =
        closes.slice(-period);

      return (
        recent.reduce(
          (sum, value) => sum + value,
          0
        ) / period
      );
    }

    return {
      candleCount: closes.length,

      sma5: calculateSma(5),

      sma10: calculateSma(10),

      sma20: calculateSma(20),
    };
  }, [market.candles]);

  function formatIndicator(value) {
    if (!validNumber(value)) {
      return "Insufficient data";
    }

    return new Intl.NumberFormat(
      "en-US",
      {
        maximumFractionDigits: 8,
      }
    ).format(value);
  }

  return (
    <Card className="p-5">
      <h3 className="mb-2 flex items-center gap-2 text-base font-semibold">
        <Activity
          size={19}
          className="gold-text"
        />

        Technical indicators
      </h3>

      <p className="app-muted mb-4 text-xs leading-relaxed">
        Moving averages calculated from
        available synthetic candle closes.
      </p>

      <InformationRow
        label="Available candle closes"
        value={candleStatistics.candleCount}
      />

      <InformationRow
        label="SMA 5"
        value={formatIndicator(
          candleStatistics.sma5
        )}
      />

      <InformationRow
        label="SMA 10"
        value={formatIndicator(
          candleStatistics.sma10
        )}
      />

      <InformationRow
        label="SMA 20"
        value={formatIndicator(
          candleStatistics.sma20
        )}
      />

      <div
        className="mt-5 flex items-start gap-2 rounded-xl border p-3"
        style={{
          borderColor: "var(--app-border)",
        }}
      >
        <Info
          size={17}
          className="gold-text shrink-0"
        />

        <p className="app-muted text-[11px] leading-relaxed">
          Additional indicators are available
          through the professional chart.
          These sample calculations are not
          live buy or sell signals.
        </p>
      </div>
    </Card>
  );
}

// ==========================================
// 13. MARKET INFORMATION
// ==========================================

function MarketInformation({ market }) {
  const crypto =
    market.category === "crypto";

  const Icon =
    crypto ? Coins : Globe;

  return (
    <Card className="p-5">
      <div className="mb-5 flex items-center gap-3">
        <Icon
          size={24}
          className="gold-text"
        />

        <h3 className="text-base font-semibold">
          Instrument information
        </h3>
      </div>

      <p className="app-muted mb-4 text-xs leading-relaxed">
        {crypto
          ? "This instrument represents a digital asset priced in its designated quote currency."
          : "This instrument represents the exchange rate between a base currency and a quote currency."}
      </p>

      <InformationRow
        label="Instrument"
        value={market.name}
      />

      <InformationRow
        label="Trading pair"
        value={market.pair}
      />

      <InformationRow
        label="Asset category"
        value={
          crypto
            ? "Cryptocurrency"
            : "Foreign exchange"
        }
      />

      <InformationRow
        label="Base asset"
        value={market.base}
      />

      <InformationRow
        label="Quote currency"
        value={market.quote}
      />

      <InformationRow
        label="Instrument ID"
        value={market.id}
      />

      <InformationRow
        label="Data source"
        value="Synthetic market engine"
      />

      <InformationRow
        label="Live connection"
        value="Not enabled"
      />

      <InformationRow
        label="Real execution"
        value="Disabled"
      />
    </Card>
  );
}

// ==========================================
// 14. MARKET DETAILS TABS
// ==========================================

function DetailsTabs({
  market,
  marketContext,
}) {
  const [activeTab, setActiveTab] =
    useState("overview");

  const { feedback } =
    useAppPreferences();

  return (
    <section className="space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-2">
        {DETAIL_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={
              activeTab === tab.id
            }
            onClick={() => {
              setActiveTab(tab.id);

              void feedback("click");
            }}
            className="shrink-0 rounded-xl border px-4 py-3 text-xs font-medium"
            style={{
              color: activeTab === tab.id
                ? "var(--app-accent)"
                : "var(--app-text)",

              background: activeTab === tab.id
                ? "color-mix(in srgb, var(--app-accent) 10%, transparent)"
                : "transparent",

              borderColor: activeTab === tab.id
                ? "var(--app-accent)"
                : "var(--app-border)",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <div className="space-y-4">
          <PriceRange
            market={market}
            marketContext={marketContext}
          />

          <Card className="p-5">
            <h3 className="mb-4 text-sm font-semibold">
              Market overview
            </h3>

            <InformationRow
              label="Market type"
              value={
                market.category === "crypto"
                  ? "Crypto"
                  : "Forex"
              }
            />

            <InformationRow
              label="Price movement"
              value={formatChange(
                market.changePercent
              )}
            />

            <InformationRow
              label="Quote currency"
              value={market.quote}
            />

            <InformationRow
              label="Market feed"
              value="Sample"
            />
          </Card>
        </div>
      )}

      {activeTab === "technical" && (
        <TechnicalSummary
          market={market}
        />
      )}

      {activeTab === "information" && (
        <MarketInformation
          market={market}
        />
      )}
    </section>
  );
}

// ==========================================
// 15. RELATED MARKETS
// ==========================================

function RelatedMarkets({
  market,
  marketContext,
}) {
  const { feedback } =
    useAppPreferences();

  const related =
    marketContext.markets
      .filter(
        (item) =>
          item.category === market.category &&
          item.id !== market.id
      )
      .slice(
        0,
        DETAILS_CONFIG.relatedMarketsLimit
      );

  if (!related.length) {
    return null;
  }

  return (
    <Card className="p-5">
      <div className="mb-5 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">
          Related markets
        </h2>

        <Link
          href="/markets"
          className="gold-text flex items-center gap-1 text-xs"
        >
          View all

          <ChevronRight size={15} />
        </Link>
      </div>

      <div className="space-y-3">
        {related.map((item) => (
          <Link
            key={item.id}
            href={`/markets/${encodeURIComponent(item.id)}`}
            onClick={() => {
              void feedback("navigation");
            }}
            className="card-interactive flex items-center gap-3 rounded-2xl border p-3"
            style={{
              borderColor: "var(--app-border)",
            }}
          >
            <AssetIcon market={item} />

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {item.pair}
              </p>

              <p className="app-muted mt-1 truncate text-[10px]">
                {item.name}
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs font-semibold tabular-nums">
                {formatPriceSafe(
                  marketContext,
                  item,
                  item.price
                )}
              </p>

              <p
                className="mt-1 text-[11px] tabular-nums"
                style={{
                  color: changeColor(
                    item.changePercent
                  ),
                }}
              >
                {formatChange(
                  item.changePercent
                )}
              </p>
            </div>

            <ChevronRight
              size={16}
              className="gold-text shrink-0"
            />
          </Link>
        ))}
      </div>
    </Card>
  );
}

// ==========================================
// 16. TRADING ACTION PANEL
// ==========================================

function TradingActions({ market }) {
  const { feedback } =
    useAppPreferences();

  return (
    <Card
      gold
      className="p-5"
    >
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <ChartCandlestick
          size={20}
          className="gold-text"
        />

        Trading terminal
      </h2>

      <p className="app-muted mt-2 text-xs">
        {market.pair} · Paper trading
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        {["buy", "sell"].map((side) => {
          const buy = side === "buy";

          const Icon =
            buy
              ? ArrowUpRight
              : ArrowDownRight;

          const className =
            "flex min-h-14 items-center justify-center gap-2 rounded-2xl border text-sm font-semibold";

          const style = {
            color: buy
              ? "#10b981"
              : "#ef4444",

            borderColor: buy
              ? "rgba(16,185,129,0.30)"
              : "rgba(239,68,68,0.30)",

            background: buy
              ? "rgba(16,185,129,0.08)"
              : "rgba(239,68,68,0.08)",
          };

          return DETAILS_CONFIG.paperTradingPageReady ? (
            <Link
              key={side}
              href={`/trade?market=${encodeURIComponent(market.id)}&side=${side}`}
              className={className}
              style={style}
              onClick={() => {
                void feedback("navigation");
              }}
            >
              <Icon size={19} />

              {buy ? "Buy" : "Sell"}
            </Link>
          ) : (
            <button
              key={side}
              type="button"
              disabled
              className={`${className} cursor-not-allowed opacity-60`}
              style={style}
            >
              <Icon size={19} />

              {buy ? "Buy" : "Sell"}

              <LockKeyhole size={12} />
            </button>
          );
        })}
      </div>

      {DETAILS_CONFIG.priceAlertPageReady ? (
        <Link
          href={`/alerts/create?market=${encodeURIComponent(market.id)}`}
          className="glass-button mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs"
        >
          <Bell size={17} />

          Create price alert
        </Link>
      ) : (
        <button
          type="button"
          disabled
          className="glass-button mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs opacity-50"
        >
          <Bell size={17} />

          Create price alert

          <LockKeyhole size={12} />
        </button>
      )}

      <p className="app-muted mt-4 text-center text-[10px] leading-relaxed">
        Trading and alert pages are pending.
        Real financial execution remains
        disabled.
      </p>
    </Card>
  );
}

// ==========================================
// 17. DATA TRANSPARENCY
// ==========================================

function DataDisclosure() {
  return (
    <Card className="p-5">
      <div className="flex items-start gap-3">
        <ShieldCheck
          size={24}
          className="gold-text shrink-0"
        />

        <div>
          <h3 className="text-sm font-semibold">
            Market data transparency
          </h3>

          <p className="app-muted mt-2 text-xs leading-relaxed">
            All prices, candle data, market
            movements and technical
            calculations on this page are
            illustrative. They do not
            represent a verified live market
            feed. No real order execution
            is available.
          </p>

          <Link
            href="/risk-disclosure"
            className="gold-text mt-3 inline-flex items-center gap-1 text-xs"
          >
            Read risk disclosure

            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </Card>
  );
}

// ==========================================
// 18. MARKET NOT FOUND
// ==========================================

function MarketNotFound() {
  return (
    <div className="mx-auto flex min-h-[65dvh] max-w-md items-center px-4">
      <Card
        gold
        className="w-full space-y-5 p-7 text-center"
      >
        <AlertCircle
          size={44}
          className="gold-text mx-auto"
        />

        <h1 className="text-xl font-semibold">
          Market not found
        </h1>

        <p className="app-muted text-sm leading-relaxed">
          This instrument is not available
          in the current crypto and forex
          market universe.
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

// ==========================================
// 19. LOADING STATE
// ==========================================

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
        Preparing market details...
      </p>
    </div>
  );
}

// ==========================================
// 20. MAIN MARKET DETAILS PAGE
// ==========================================

export default function MarketDetailsPage() {
  const params = useParams();

  const marketContext = useMarket();

  const currency = useCurrency();

  const {
    ready: preferencesReady,
    animationsEnabled,
  } = useAppPreferences();

  const marketId =
    typeof params?.marketId === "string"
      ? params.marketId.toLowerCase()
      : "";

  const validMarketId =
    /^[a-z0-9-]{3,40}$/.test(marketId);

  const market = validMarketId
    ? marketContext.getMarket(marketId)
    : null;

  if (
    !preferencesReady ||
    !marketContext.ready ||
    marketContext.loading
  ) {
    return <LoadingState />;
  }

  if (!market) {
    return <MarketNotFound />;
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
        key={market.id}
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
        {/* NAVIGATION */}

        <PageNavigation
          market={market}
          marketContext={marketContext}
        />

        {/* CONNECTION ERROR */}

        {marketContext.error && (
          <div
            role="alert"
            className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-xs text-red-500"
          >
            <AlertCircle
              size={19}
              className="shrink-0"
            />

            Market refresh failed.
            Please try again.
          </div>
        )}

        {/* PRICE HERO */}

        <MarketHero
          market={market}
          marketContext={marketContext}
          currency={currency}
        />

        {/* OHLC STATISTICS */}

        <MarketStatistics
          market={market}
          marketContext={marketContext}
        />

        {/* CHART */}

        <ChartSection
          market={market}
        />

        {/* MARKET DETAILS AND TRADING */}

        <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[1.3fr_1fr]">
          <DetailsTabs
            market={market}
            marketContext={marketContext}
          />

          <TradingActions
            market={market}
          />
        </div>

        {/* RELATED MARKETS */}

        <RelatedMarkets
          market={market}
          marketContext={marketContext}
        />

        {/* DATA DISCLOSURE */}

        <DataDisclosure />

        {/* FOOTER */}

        <footer
          className="space-y-3 border-t py-6 text-center"
          style={{
            borderColor: "var(--app-border)",
          }}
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

// ==========================================
// END — SPL TRADEX PRO
// INDIVIDUAL MARKET DETAILS V1
// ==========================================


"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED PREMIUM DASHBOARD
// VERSION 2.0
// ==========================================

import {
  useState,
  useMemo,
  useId,
} from "react";

import Link from "next/link";

import {
  LayoutDashboard,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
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
} from "lucide-react";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import {
  CHART_TYPES,
  formatForexQuote,
} from "@/lib/app-config";

import {
  PremiumButton,
  PremiumIconButton,
  PremiumCard,
  PremiumPageHeader,
  PremiumSectionHeader,
  PremiumStatus,
  PremiumBalanceCard,
  PremiumMarketRow,
  PremiumSearch,
  PremiumSegmentedControl,
  PremiumEmptyState,
  PremiumBanner,
  PremiumLoading,
  MarketConnectionStatus,
  PriceChange,
} from "@/components/ui/PremiumUI";

// ==========================================
// 01. ILLUSTRATIVE MARKET DATA
// NOT LIVE MARKET PRICES
// ==========================================

const SAMPLE_MARKETS = [
  {
    id: "btc-usd",
    symbol: "BTC",
    name: "Bitcoin",
    pair: "BTC/USD",
    category: "crypto",
    currency: "USD",
    icon: "₿",
    values: [
      94210, 94460, 94050, 94900,
      94650, 95400, 95710, 95300,
      96120, 95890, 96820, 97250,
    ],
  },

  {
    id: "eth-usd",
    symbol: "ETH",
    name: "Ethereum",
    pair: "ETH/USD",
    category: "crypto",
    currency: "USD",
    icon: "Ξ",
    values: [
      3510, 3540, 3490, 3505,
      3450, 3472, 3430, 3460,
      3405, 3440, 3420, 3462.5,
    ],
  },

  {
    id: "sol-usd",
    symbol: "SOL",
    name: "Solana",
    pair: "SOL/USD",
    category: "crypto",
    currency: "USD",
    icon: "S",
    values: [
      176.87, 177.4, 176.2, 179.5,
      180.1, 179.8, 182.4, 181.9,
      183.5, 184.2, 183.8, 185.4,
    ],
  },

  {
    id: "bnb-usd",
    symbol: "BNB",
    name: "BNB",
    pair: "BNB/USD",
    category: "crypto",
    currency: "USD",
    icon: "B",
    values: [
      676.8, 678.2, 677.1, 679.4,
      681.2, 680.1, 682.5, 681.9,
      683.4, 684.8, 683.9, 685.2,
    ],
  },

  {
    id: "xrp-usd",
    symbol: "XRP",
    name: "XRP",
    pair: "XRP/USD",
    category: "crypto",
    currency: "USD",
    icon: "X",
    values: [
      2.45, 2.48, 2.42, 2.46,
      2.40, 2.43, 2.39, 2.41,
      2.37, 2.40, 2.36, 2.38,
    ],
  },

  {
    id: "eur-usd",
    symbol: "EUR",
    name: "Euro / Dollar",
    pair: "EUR/USD",
    category: "forex",
    currency: "USD",
    icon: "€",
    values: [
      1.081, 1.082, 1.0802, 1.083,
      1.085, 1.084, 1.086, 1.087,
      1.085, 1.086, 1.087, 1.0884,
    ],
  },

  {
    id: "gbp-usd",
    symbol: "GBP",
    name: "Pound / Dollar",
    pair: "GBP/USD",
    category: "forex",
    currency: "USD",
    icon: "£",
    values: [
      1.274, 1.273, 1.276, 1.275,
      1.272, 1.271, 1.273, 1.272,
      1.268, 1.271, 1.268, 1.2705,
    ],
  },

  {
    id: "usd-jpy",
    symbol: "USD",
    name: "Dollar / Yen",
    pair: "USD/JPY",
    category: "forex",
    currency: "JPY",
    icon: "¥",
    values: [
      149.46, 149.52, 149.41, 149.60,
      149.57, 149.68, 149.63, 149.72,
      149.68, 149.79, 149.75, 149.825,
    ],
  },

  {
    id: "aud-usd",
    symbol: "AUD",
    name: "Australian Dollar / USD",
    pair: "AUD/USD",
    category: "forex",
    currency: "USD",
    icon: "A$",
    values: [
      0.6412, 0.6420, 0.6415, 0.6431,
      0.6428, 0.6438, 0.6432, 0.6441,
      0.6437, 0.6445, 0.6440, 0.6451,
    ],
  },
];

// ==========================================
// 02. DEMONSTRATION PORTFOLIO
// ==========================================

const SAMPLE_PORTFOLIO = Object.freeze({
  balance: 128450.80,
  available: 98450.80,
  locked: 30000,
  changeAmount: 2845.60,
  currency: "USD",
});

// ==========================================
// 03. MARKET DATA CALCULATIONS
// ==========================================

function prepareMarket(asset) {
  const values = asset.values;

  const first = values[0];

  const price =
    values[values.length - 1];

  const changePercent =
    ((price - first) / first) * 100;

  return {
    ...asset,

    price,

    changePercent,

    high: Math.max(...values),

    low: Math.min(...values),
  };
}

const MARKETS =
  SAMPLE_MARKETS.map(prepareMarket);

const PORTFOLIO_CHANGE =
  (
    SAMPLE_PORTFOLIO.changeAmount /
    (
      SAMPLE_PORTFOLIO.balance -
      SAMPLE_PORTFOLIO.changeAmount
    )
  ) * 100;

// ==========================================
// 04. TEMPORARY DASHBOARD HEADER
// Remove after enabling AppShell header
// ==========================================

function DashboardHeader() {
  const {
    preferences,
    ready,
    capabilities,
    toggleTheme,
    togglePrivacyMode,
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
        className="flex min-w-0 items-center gap-3"
      >
        <svg
          viewBox="0 0 40 40"
          className="mark h-11 w-11 shrink-0"
          aria-hidden="true"
        >
          <path
            fill="#08090b"
            d="M13 7H35L30 13H15L12 17H31L35 22L27 33H5L10 27H25L28 23H9L5 18Z"
          />
        </svg>

        <div className="min-w-0">
          <p className="truncate text-base font-bold">
            SPL Tradex{" "}

            <span className="gold-text">
              Pro
            </span>
          </p>

          <p className="gold-text text-[9px] tracking-widest">
            CRYPTO · FOREX
          </p>
        </div>
      </Link>

      <div className="flex items-center gap-1">
        <PremiumIconButton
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
          aria-pressed={preferences.sound}
          disabled={
            !ready ||
            !capabilities.audio
          }
          feedbackEvent={null}
          onClick={() =>
            setSound(!preferences.sound)
          }
        />

        <PremiumIconButton
          icon={
            preferences.theme === "dark"
              ? Sun
              : Moon
          }
          label="Switch application theme"
          disabled={!ready}
          onClick={toggleTheme}
        />

        <Link
          href="/settings"
          aria-label="Open settings"
          className="icon-button"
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
// 05. REUSABLE STATISTICS CARD
// ==========================================

function StatisticCard({
  icon: Icon,
  title,
  value,
  description,
}) {
  return (
    <PremiumCard className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="app-muted text-xs">
          {title}
        </span>

        <Icon
          size={18}
          className="gold-text"
          aria-hidden="true"
        />
      </div>

      <p className="text-xl font-bold">
        {value}
      </p>

      <p className="app-muted mt-2 text-[11px]">
        {description}
      </p>
    </PremiumCard>
  );
}

// ==========================================
// 06. PORTFOLIO MINI CHART
// ==========================================

function PortfolioChart() {
  const gradientId = useId();

  const { preferences } =
    useAppPreferences();

  if (preferences.privacyMode) {
    return (
      <div className="app-muted py-8 text-center text-xs">
        Portfolio chart hidden by privacy mode
      </div>
    );
  }

  return (
    <svg
      viewBox="0 0 600 130"
      className="h-28 w-full"
      role="img"
      aria-label="Illustrative portfolio performance chart"
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="0"
          y1="0"
          x2="0"
          y2="1"
        >
          <stop
            offset="0%"
            stopColor="var(--app-accent)"
            stopOpacity="0.28"
          />

          <stop
            offset="100%"
            stopColor="var(--app-accent)"
            stopOpacity="0"
          />
        </linearGradient>
      </defs>

      <path
        d="M0 110 L35 94 L70 102 L105 72 L140 85 L175 60 L210 70 L245 45 L280 55 L315 32 L350 45 L385 20 L420 30 L455 14 L490 25 L525 8 L560 16 L600 2 V130 H0 Z"
        fill={`url(#${gradientId})`}
      />

      <path
        d="M0 110 L35 94 L70 102 L105 72 L140 85 L175 60 L210 70 L245 45 L280 55 L315 32 L350 45 L385 20 L420 30 L455 14 L490 25 L525 8 L560 16 L600 2"
        fill="none"
        stroke="var(--app-accent)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={
          preferences.animations
            ? "trace"
            : ""
        }
      />
    </svg>
  );
}

// ==========================================
// 07. ADVANCED MARKET CHART
// Supports line, area, candle and bar previews
// ==========================================

function DashboardMarketChart({
  asset,
  chartType,
  showGrid,
  showVolume,
}) {
  const gradientId = useId();

  const {
    animationsEnabled,
  } = useAppPreferences();

  const values = asset.values;

  const width = 600;

  const height = 220;

  const padding = 18;

  const min = Math.min(...values);

  const max = Math.max(...values);

  const range = max - min || 1;

  function getX(index) {
    return (
      padding +
      (
        index /
        (values.length - 1)
      ) *
      (width - padding * 2)
    );
  }

  function getY(value) {
    return (
      190 -
      ((value - min) / range) * 155
    );
  }

  const points = values.map(
    (value, index) => ({
      x: getX(index),
      y: getY(value),
    })
  );

  const linePath = points
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"}${point.x} ${point.y}`
    )
    .join(" ");

  const areaPath =
    `${linePath} L${points.at(-1).x} 200 L${points[0].x} 200 Z`;

  return (
    <div className="chart-container mt-5">
      <svg
        key={`${asset.id}-${chartType}`}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        role="img"
        aria-label={`${asset.pair} illustrative ${chartType} chart`}
      >
        <defs>
          <linearGradient
            id={gradientId}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor="var(--app-accent)"
              stopOpacity="0.25"
            />

            <stop
              offset="100%"
              stopColor="var(--app-accent)"
              stopOpacity="0"
            />
          </linearGradient>
        </defs>

        {/* Chart grid */}

        {showGrid &&
          [35, 75, 115, 155, 195].map(
            (y) => (
              <line
                key={y}
                x1="0"
                y1={y}
                x2={width}
                y2={y}
                stroke="var(--app-border)"
                strokeDasharray="5 5"
              />
            )
          )}

        {/* Area chart */}

        {chartType === "area" && (
          <path
            d={areaPath}
            fill={`url(#${gradientId})`}
          />
        )}

        {/* Line and area chart */}

        {(chartType === "line" ||
          chartType === "area") && (
          <path
            d={linePath}
            fill="none"
            stroke="var(--app-accent)"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={
              animationsEnabled
                ? "trace"
                : ""
            }
          />
        )}

        {/* Synthetic candle and bar previews */}

        {(chartType === "candlestick" ||
          chartType === "bar") &&
          values.map((close, index) => {
            const open =
              values[
                Math.max(0, index - 1)
              ];

            const x = getX(index);

            const openY = getY(open);

            const closeY = getY(close);

            const rising = close >= open;

            const color = rising
              ? "#56dcb0"
              : "#ff7b85";

            const top = Math.min(
              openY,
              closeY
            );

            const bottom = Math.max(
              openY,
              closeY
            );

            return (
              <g key={index}>
                <line
                  x1={x}
                  x2={x}
                  y1={top - 7}
                  y2={bottom + 7}
                  stroke={color}
                  strokeWidth="1.5"
                />

                {chartType ===
                "candlestick" ? (
                  <rect
                    x={x - 8}
                    y={top}
                    width="16"
                    height={Math.max(
                      2,
                      bottom - top
                    )}
                    rx="2"
                    fill={color}
                  />
                ) : (
                  <path
                    d={`M${x - 9} ${openY} H${x} M${x} ${closeY} H${x + 9}`}
                    stroke={color}
                    strokeWidth="2"
                    fill="none"
                  />
                )}
              </g>
            );
          })}

        {/* Synthetic volume bars */}

        {showVolume &&
          values.map((value, index) => {
            const previous =
              values[
                Math.max(0, index - 1)
              ];

            const volumeHeight =
              5 + ((index * 7) % 15);

            return (
              <rect
                key={`volume-${index}`}
                x={getX(index) - 8}
                y={height - volumeHeight}
                width="16"
                height={volumeHeight}
                rx="1"
                fill={
                  value >= previous
                    ? "#56dcb0"
                    : "#ff7b85"
                }
                opacity="0.35"
              />
            );
          })}
      </svg>

      <div className="app-muted mt-2 flex justify-between text-[10px]">
        <span>Sample start</span>

        <span>Sample end</span>
      </div>

      <p className="app-muted mt-3 text-[10px]">
        Illustrative chart. Candle ranges
        and volume are synthetic.
      </p>
    </div>
  );
}

// ==========================================
// 08. QUICK ACTIONS
// ==========================================

const QUICK_ACTIONS = [
  {
    id: "deposit",
    label: "Deposit",
    icon: ArrowDownLeft,
  },

  {
    id: "withdraw",
    label: "Withdraw",
    icon: ArrowUpRight,
  },

  {
    id: "trade",
    label: "Trade",
    icon: ArrowLeftRight,
  },

  {
    id: "history",
    label: "History",
    icon: History,
  },
];

function QuickActions() {
  return (
    <PremiumCard className="p-4">
      <PremiumSectionHeader
        title="Quick actions"
        subtitle="Financial modules coming soon"
      />

      <div className="grid grid-cols-4 gap-2">
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon;

          return (
            <button
              key={action.id}
              type="button"
              disabled
              aria-label={`${action.label}, coming soon`}
              className="glass-card flex min-w-0 cursor-not-allowed flex-col items-center gap-2 p-3 opacity-60"
            >
              <div className="mark flex h-10 w-10 items-center justify-center">
                <Icon
                  size={20}
                  aria-hidden="true"
                />
              </div>

              <span className="text-[10px] font-semibold sm:text-xs">
                {action.label}
              </span>

              <LockKeyhole
                size={11}
                className="app-muted"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </PremiumCard>
  );
}

// ==========================================
// 09. MARKET MOVER CARD
// ==========================================

function MarketMoverCard({
  title,
  icon: Icon,
  assets,
  onSelect,
}) {
  const {
    formatPrice,
    feedback,
  } = useAppPreferences();

  return (
    <PremiumCard className="p-4">
      <div className="mb-4 flex items-center gap-2">
        <Icon
          size={19}
          className="gold-text"
          aria-hidden="true"
        />

        <h2 className="text-sm font-semibold">
          {title}
        </h2>
      </div>

      <div className="space-y-3">
        {assets.length === 0 && (
          <p className="app-muted text-xs">
            No matching sample assets.
          </p>
        )}

        {assets.map((asset) => (
          <button
            key={asset.id}
            type="button"
            className="glass-card flex w-full items-center justify-between gap-2 p-3 text-left"
            onClick={() => {
              void feedback("click");
              onSelect(asset);
            }}
          >
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold">
                {asset.pair}
              </p>

              <p className="app-muted mt-1 text-[11px]">
                {asset.category === "forex"
                  ? formatForexQuote(
                      asset.price,
                      asset.currency
                    )
                  : formatPrice(
                      asset.price,
                      asset.currency
                    )}
              </p>
            </div>

            <PriceChange
              value={asset.changePercent}
              showIcon={false}
            />
          </button>
        ))}
      </div>
    </PremiumCard>
  );
}

// ==========================================
// 10. MAIN PREMIUM DASHBOARD
// ==========================================

export default function HomePage() {
  const {
    preferences,
    ready,
    formatMoney,
    formatPrice,
    formatBalance,
    setChartType,
    feedback,
  } = useAppPreferences();

  const [category, setCategory] =
    useState("crypto");

  const [selectedId, setSelectedId] =
    useState("btc-usd");

  const [search, setSearch] =
    useState("");

  const [favorites, setFavorites] =
    useState([
      "btc-usd",
      "eth-usd",
      "eur-usd",
    ]);

  const [favoritesOnly, setFavoritesOnly] =
    useState(false);

  // ========================================
  // 11. SELECTED MARKET
  // ========================================

  const selectedAsset =
    MARKETS.find(
      (asset) => asset.id === selectedId
    ) || MARKETS[0];

  // ========================================
  // 12. MARKET FILTER ENGINE
  // ========================================

  const categoryMarkets = useMemo(
    () =>
      MARKETS.filter(
        (asset) =>
          asset.category === category
      ),
    [category]
  );

  const filteredMarkets = useMemo(
    () => {
      const query =
        search.trim().toLowerCase();

      return categoryMarkets.filter(
        (asset) => {
          const matchesSearch =
            !query ||
            `${asset.name} ${asset.symbol} ${asset.pair}`
              .toLowerCase()
              .includes(query);

          const matchesFavorites =
            !favoritesOnly ||
            favorites.includes(asset.id);

          return (
            matchesSearch &&
            matchesFavorites
          );
        }
      );
    },
    [
      categoryMarkets,
      search,
      favoritesOnly,
      favorites,
    ]
  );

  // ========================================
  // 13. MARKET STATISTICS
  // ========================================

  const gainers = useMemo(
    () =>
      categoryMarkets
        .filter(
          (asset) =>
            asset.changePercent > 0
        )
        .sort(
          (a, b) =>
            b.changePercent -
            a.changePercent
        ),
    [categoryMarkets]
  );

  const losers = useMemo(
    () =>
      categoryMarkets
        .filter(
          (asset) =>
            asset.changePercent < 0
        )
        .sort(
          (a, b) =>
            a.changePercent -
            b.changePercent
        ),
    [categoryMarkets]
  );

  // ========================================
  // 14. DASHBOARD INTERACTION HANDLERS
  // ========================================

  function handleCategoryChange(next) {
    if (next === category) return;

    setCategory(next);

    setSearch("");

    const first = MARKETS.find(
      (asset) =>
        asset.category === next
    );

    if (first) {
      setSelectedId(first.id);
    }
  }

  function selectAsset(asset) {
    setSelectedId(asset.id);
  }

  function toggleFavorite(assetId) {
    setFavorites((previous) =>
      previous.includes(assetId)
        ? previous.filter(
            (id) => id !== assetId
          )
        : [...previous, assetId]
    );
  }

  function getAssetPrice(asset, value) {
    return asset.category === "forex"
      ? formatForexQuote(
          value,
          asset.currency
        )
      : formatPrice(
          value,
          asset.currency
        );
  }

  // ========================================
  // 15. LOADING STATE
  // ========================================

  if (!ready) {
    return (
      <main className="app-page">
        <PremiumLoading
          message="Preparing your dashboard..."
        />
      </main>
    );
  }

  // ========================================
  // 16. MAIN DASHBOARD LAYOUT
  // ========================================

  return (
    <main
      className={`
        app-page
        mx-auto
        w-full
        max-w-[1440px]
        px-3
        py-5
        sm:px-6
        lg:px-8
        ${
          preferences.compactMode
            ? "space-y-3"
            : "space-y-6"
        }
      `}
    >
      {/* Temporary dashboard header */}

      <DashboardHeader />

      {/* Dashboard heading */}

      <PremiumPageHeader
        title="Dashboard"
        subtitle="Your financial command center"
        icon={LayoutDashboard}
        actions={
          <MarketConnectionStatus
            status="sample"
          />
        }
      />

      {/* Development environment notice */}

      <PremiumBanner
        variant="info"
        title="Demonstration environment"
        dismissible
      >
        Balances, prices and charts are
        illustrative. Real trading, deposits
        and withdrawals are disabled.
      </PremiumBanner>

      {/* ===================================
          17. PORTFOLIO OVERVIEW
      =================================== */}

      <div className="grid items-start gap-5 xl:grid-cols-[1.4fr_1fr]">
        <PremiumBalanceCard
          title="Total portfolio value"
          balance={SAMPLE_PORTFOLIO.balance}
          availableBalance={
            SAMPLE_PORTFOLIO.available
          }
          lockedBalance={
            SAMPLE_PORTFOLIO.locked
          }
          currency="USD"
          changePercent={PORTFOLIO_CHANGE}
          depositEnabled={false}
          withdrawalEnabled={false}
          sample
        >
          <p className="app-muted text-xs">
            Sample portfolio movement
          </p>

          <p className="price-positive mt-1 text-sm font-semibold">
            {preferences.privacyMode
              ? "••••••"
              : `+${formatMoney(
                  SAMPLE_PORTFOLIO.changeAmount,
                  "USD"
                )}`}
          </p>

          <PortfolioChart />
        </PremiumBalanceCard>

        <div className="space-y-5">
          <QuickActions />

          <PremiumCard className="p-4">
            <div className="flex items-center gap-3">
              <div className="mark flex h-11 w-11 items-center justify-center">
                <Coins size={21} />
              </div>

              <div className="flex-1">
                <p className="text-sm font-semibold">
                  Preferred currency
                </p>

                <p className="app-muted mt-1 text-xs">
                  {preferences.currency}
                  {" · "}
                  Sample balances remain USD
                </p>
              </div>

              <Link
                href="/settings"
                aria-label="Change currency preferences"
                className="icon-button"
                onClick={() => {
                  void feedback("navigation");
                }}
              >
                <ChevronRight size={18} />
              </Link>
            </div>
          </PremiumCard>
        </div>
      </div>

      {/* ===================================
          18. MARKET STATISTICS
      =================================== */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatisticCard
          icon={Globe}
          title="Tracked assets"
          value={MARKETS.length}
          description="Illustrative instruments"
        />

        <StatisticCard
          icon={TrendingUp}
          title="Sample gainers"
          value={gainers.length}
          description={`${category} category`}
        />

        <StatisticCard
          icon={TrendingDown}
          title="Sample losers"
          value={losers.length}
          description={`${category} category`}
        />

        <StatisticCard
          icon={Star}
          title="Watchlist"
          value={favorites.length}
          description="Session favorites"
        />
      </div>

      {/* ===================================
          19. MARKET OVERVIEW
      =================================== */}

      <section
        id="markets"
        className="scroll-mt-36 space-y-5"
      >
        <PremiumSectionHeader
          title="Market overview"
          subtitle="Explore crypto and forex instruments"
        />

        <PremiumSegmentedControl
          label="Market category"
          value={category}
          options={[
            {
              label: "Crypto",
              value: "crypto",
            },

            {
              label: "Forex",
              value: "forex",
            },
          ]}
          onChange={handleCategoryChange}
        />

        <div className="grid items-start gap-5 xl:grid-cols-[1.5fr_1fr]">

          {/* ===============================
              20. ADVANCED CHART CARD
          =============================== */}

          <PremiumCard className="p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="mark flex h-12 w-12 shrink-0 items-center justify-center text-xl font-bold">
                  {selectedAsset.icon}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {selectedAsset.name}
                  </p>

                  <p className="app-muted mt-1 text-xs">
                    {selectedAsset.pair}
                  </p>
                </div>
              </div>

              <PremiumIconButton
                icon={Star}
                label={
                  favorites.includes(
                    selectedAsset.id
                  )
                    ? "Remove from watchlist"
                    : "Add to watchlist"
                }
                aria-pressed={
                  favorites.includes(
                    selectedAsset.id
                  )
                }
                className={
                  favorites.includes(
                    selectedAsset.id
                  )
                    ? "gold-text"
                    : ""
                }
                onClick={() =>
                  toggleFavorite(
                    selectedAsset.id
                  )
                }
              />
            </div>

            <div className="mt-5">
              <p className="gold-text text-3xl font-bold tracking-tight sm:text-4xl">
                {getAssetPrice(
                  selectedAsset,
                  selectedAsset.price
                )}
              </p>

              <div className="mt-2 flex items-center gap-2">
                <PriceChange
                  value={
                    selectedAsset.changePercent
                  }
                />

                <span className="app-muted text-xs">
                  Sample period
                </span>
              </div>
            </div>

            <div className="mt-5">
              <PremiumSegmentedControl
                label="Market chart type"
                value={preferences.chartType}
                options={CHART_TYPES.map(
                  (type) => ({
                    value: type,

                    label:
                      type === "candlestick"
                        ? "Candle"
                        : type.charAt(0).toUpperCase() +
                          type.slice(1),
                  })
                )}
                onChange={setChartType}
              />
            </div>

            <DashboardMarketChart
              asset={selectedAsset}
              chartType={
                preferences.chartType
              }
              showGrid={
                preferences.showChartGrid
              }
              showVolume={
                preferences.showVolume
              }
            />

            <div
              className="mt-5 grid grid-cols-2 gap-4 border-t pt-4"
              style={{
                borderColor:
                  "var(--app-border)",
              }}
            >
              <div>
                <p className="app-muted text-xs">
                  Sample high
                </p>

                <p className="price-positive mt-2 font-semibold">
                  {getAssetPrice(
                    selectedAsset,
                    selectedAsset.high
                  )}
                </p>
              </div>

              <div>
                <p className="app-muted text-xs">
                  Sample low
                </p>

                <p className="price-negative mt-2 font-semibold">
                  {getAssetPrice(
                    selectedAsset,
                    selectedAsset.low
                  )}
                </p>
              </div>
            </div>

            <PremiumButton
              icon={ArrowLeftRight}
              fullWidth
              disabled
              className="mt-5"
            >
              Trading coming soon
            </PremiumButton>
          </PremiumCard>

          {/* ===============================
              21. ADVANCED WATCHLIST
          =============================== */}

          <PremiumCard className="p-4">
            <PremiumSectionHeader
              title="Market watchlist"
              subtitle={`${filteredMarkets.length} instruments`}
            />

            <PremiumSearch
              value={search}
              onChange={setSearch}
              placeholder="Search symbol or market..."
            />

            <div className="my-3">
              <PremiumSegmentedControl
                label="Watchlist filter"
                value={
                  favoritesOnly
                    ? "favorites"
                    : "all"
                }
                options={[
                  {
                    label: "All assets",
                    value: "all",
                  },

                  {
                    label: "Favorites",
                    value: "favorites",
                  },
                ]}
                onChange={(value) =>
                  setFavoritesOnly(
                    value === "favorites"
                  )
                }
              />
            </div>

            <div
              className={
                preferences.compactMode
                  ? "space-y-1"
                  : "space-y-2"
              }
            >
              {filteredMarkets.length === 0 ? (
                <PremiumEmptyState
                  title="No markets found"
                  description="Try another symbol or change your filters."
                  actionLabel="Clear filters"
                  onAction={() => {
                    setSearch("");
                    setFavoritesOnly(false);
                  }}
                />
              ) : (
                filteredMarkets.map(
                  (asset) => (
                    <div
                      key={asset.id}
                      className="flex items-center gap-1"
                    >
                      <div
                        className="min-w-0 flex-1 rounded-2xl border"
                        style={{
                          borderColor:
                            selectedId === asset.id
                              ? "var(--app-accent)"
                              : "transparent",
                        }}
                      >
                        <PremiumMarketRow
                          symbol={asset.symbol}
                          name={asset.name}
                          pair={asset.pair}
                          price={asset.price}
                          currency={
                            asset.currency
                          }
                          priceLabel={
                            getAssetPrice(
                              asset,
                              asset.price
                            )
                          }
                          changePercent={
                            asset.changePercent
                          }
                          assetIcon={asset.icon}
                          onClick={() =>
                            selectAsset(asset)
                          }
                        />
                      </div>

                      <PremiumIconButton
                        icon={Star}
                        label={
                          favorites.includes(
                            asset.id
                          )
                            ? `Remove ${asset.pair} from favorites`
                            : `Add ${asset.pair} to favorites`
                        }
                        aria-pressed={
                          favorites.includes(
                            asset.id
                          )
                        }
                        className={
                          favorites.includes(
                            asset.id
                          )
                            ? "gold-text"
                            : ""
                        }
                        onClick={() =>
                          toggleFavorite(
                            asset.id
                          )
                        }
                      />
                    </div>
                  )
                )
              )}
            </div>
          </PremiumCard>
        </div>

        {/* =================================
            22. TOP MARKET MOVERS
        ================================= */}

        <div className="grid gap-4 md:grid-cols-2">
          <MarketMoverCard
            title="Top sample gainers"
            icon={TrendingUp}
            assets={gainers.slice(0, 3)}
            onSelect={selectAsset}
          />

          <MarketMoverCard
            title="Top sample losers"
            icon={TrendingDown}
            assets={losers.slice(0, 3)}
            onSelect={selectAsset}
          />
        </div>
      </section>

      {/* ===================================
          23. WALLET OVERVIEW
      =================================== */}

      <PremiumCard className="p-5">
        <PremiumSectionHeader
          title="Wallet overview"
          subtitle="Illustrative wallet information"
        />

        <div className="grid gap-3 sm:grid-cols-3">
          {[
            {
              label: "Total balance",
              amount:
                SAMPLE_PORTFOLIO.balance,
            },

            {
              label: "Available balance",
              amount:
                SAMPLE_PORTFOLIO.available,
            },

            {
              label: "Locked balance",
              amount:
                SAMPLE_PORTFOLIO.locked,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="glass-card p-4"
            >
              <Wallet
                size={19}
                className="gold-text mb-3"
              />

              <p className="app-muted text-xs">
                {item.label}
              </p>

              <p className="mt-2 break-words text-lg font-bold">
                {formatBalance(
                  item.amount,
                  "USD"
                )}
              </p>
            </div>
          ))}
        </div>

        <PremiumButton
          variant="glass"
          icon={History}
          disabled
          fullWidth
          className="mt-4"
        >
          Transaction history coming soon
        </PremiumButton>
      </PremiumCard>

      {/* ===================================
          24. PLATFORM STATUS
      =================================== */}

      <PremiumCard className="p-5">
        <div className="flex items-center gap-3">
          <div className="mark flex h-12 w-12 shrink-0 items-center justify-center">
            <ShieldCheck size={24} />
          </div>

          <div className="flex-1">
            <p className="text-sm font-semibold">
              Platform status
            </p>

            <p className="app-muted mt-1 text-xs">
              Development environment
            </p>
          </div>

          <PremiumStatus status="info">
            Demo
          </PremiumStatus>
        </div>

        <div className="mt-4 space-y-3">
          {[
            {
              label: "Market data",
              status: "info",
              value: "Sample",
            },

            {
              label: "Real trading",
              status: "neutral",
              value: "Disabled",
            },

            {
              label: "Wallet transactions",
              status: "neutral",
              value: "Disabled",
            },

            {
              label: "Account synchronization",
              status: "neutral",
              value: "Not connected",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-3"
            >
              <span className="app-muted text-xs">
                {item.label}
              </span>

              <PremiumStatus
                status={item.status}
              >
                {item.value}
              </PremiumStatus>
            </div>
          ))}
        </div>
      </PremiumCard>
    </main>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED PREMIUM DASHBOARD V2
// ==========================================

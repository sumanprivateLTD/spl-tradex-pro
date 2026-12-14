
// ==========================================
// SPL TRADEX PRO
// CENTRALIZED ADVANCED MARKET DATA ENGINE
// VERSION 1.0
// ==========================================

import {
  formatMarketPrice,
  formatForexQuote,
} from "./app-config";

// ==========================================
// 01. MARKET ENGINE CONFIGURATION
// ==========================================

export const MARKET_CONFIG = Object.freeze({
  mode: "sample",

  liveEnabled: false,

  refreshIntervalMs: 15000,

  staleAfterMs: 60000,

  defaultCategory: "all",

  defaultSort: "default",

  defaultTimeframe: "1h",

  defaultChartType: "candlestick",

  watchlistStorageKey:
    "spl_tradex_pro_watchlist_v1",

  maximumWatchlistSize: 100,

  maximumSearchLength: 100,
});

// ==========================================
// 02. MARKET CATEGORIES
// ==========================================

export const MARKET_CATEGORIES = [
  {
    id: "all",
    label: "All markets",
  },

  {
    id: "crypto",
    label: "Crypto",
  },

  {
    id: "forex",
    label: "Forex",
  },
];

// ==========================================
// 03. MARKET SORT OPTIONS
// ==========================================

export const MARKET_SORT_OPTIONS = [
  {
    value: "default",
    label: "Default",
  },

  {
    value: "gainers",
    label: "Top gainers",
  },

  {
    value: "losers",
    label: "Top losers",
  },

  {
    value: "name-asc",
    label: "Name A–Z",
  },

  {
    value: "name-desc",
    label: "Name Z–A",
  },
];

// ==========================================
// 04. CRYPTO INSTRUMENTS
// ALL PRICES ARE ILLUSTRATIVE
// ==========================================

const CRYPTO_INSTRUMENTS = [
  {
    id: "btc-usd",
    symbol: "BTC",
    name: "Bitcoin",
    base: "BTC",
    quote: "USD",
    icon: "₿",
    price: 97250,
    change: 3.23,
  },

  {
    id: "eth-usd",
    symbol: "ETH",
    name: "Ethereum",
    base: "ETH",
    quote: "USD",
    icon: "Ξ",
    price: 3462.5,
    change: -1.35,
  },

  {
    id: "sol-usd",
    symbol: "SOL",
    name: "Solana",
    base: "SOL",
    quote: "USD",
    icon: "S",
    price: 185.4,
    change: 4.82,
  },

  {
    id: "bnb-usd",
    symbol: "BNB",
    name: "BNB",
    base: "BNB",
    quote: "USD",
    icon: "B",
    price: 685.2,
    change: 1.24,
  },

  {
    id: "xrp-usd",
    symbol: "XRP",
    name: "XRP",
    base: "XRP",
    quote: "USD",
    icon: "X",
    price: 2.38,
    change: -2.86,
  },

  {
    id: "ada-usd",
    symbol: "ADA",
    name: "Cardano",
    base: "ADA",
    quote: "USD",
    icon: "A",
    price: 0.98,
    change: 2.15,
  },

  {
    id: "doge-usd",
    symbol: "DOGE",
    name: "Dogecoin",
    base: "DOGE",
    quote: "USD",
    icon: "Ð",
    price: 0.325,
    change: -1.82,
  },

  {
    id: "avax-usd",
    symbol: "AVAX",
    name: "Avalanche",
    base: "AVAX",
    quote: "USD",
    icon: "A",
    price: 42.85,
    change: 3.45,
  },

  {
    id: "link-usd",
    symbol: "LINK",
    name: "Chainlink",
    base: "LINK",
    quote: "USD",
    icon: "L",
    price: 24.65,
    change: 1.62,
  },

  {
    id: "dot-usd",
    symbol: "DOT",
    name: "Polkadot",
    base: "DOT",
    quote: "USD",
    icon: "P",
    price: 7.85,
    change: -0.94,
  },

  {
    id: "ltc-usd",
    symbol: "LTC",
    name: "Litecoin",
    base: "LTC",
    quote: "USD",
    icon: "Ł",
    price: 112.45,
    change: 0.86,
  },

  {
    id: "trx-usd",
    symbol: "TRX",
    name: "TRON",
    base: "TRX",
    quote: "USD",
    icon: "T",
    price: 0.245,
    change: 1.12,
  },
];

// ==========================================
// 05. FOREX INSTRUMENTS
// ALL QUOTES ARE ILLUSTRATIVE
// ==========================================

const FOREX_INSTRUMENTS = [
  {
    id: "eur-usd",
    symbol: "EUR",
    name: "Euro / US Dollar",
    base: "EUR",
    quote: "USD",
    icon: "€",
    price: 1.0884,
    change: 0.68,
  },

  {
    id: "gbp-usd",
    symbol: "GBP",
    name: "British Pound / US Dollar",
    base: "GBP",
    quote: "USD",
    icon: "£",
    price: 1.2705,
    change: -0.27,
  },

  {
    id: "usd-jpy",
    symbol: "USD",
    name: "US Dollar / Japanese Yen",
    base: "USD",
    quote: "JPY",
    icon: "¥",
    price: 149.825,
    change: 0.24,
  },

  {
    id: "aud-usd",
    symbol: "AUD",
    name: "Australian Dollar / US Dollar",
    base: "AUD",
    quote: "USD",
    icon: "A$",
    price: 0.6451,
    change: 0.61,
  },

  {
    id: "usd-cad",
    symbol: "USD",
    name: "US Dollar / Canadian Dollar",
    base: "USD",
    quote: "CAD",
    icon: "C$",
    price: 1.3852,
    change: -0.18,
  },

  {
    id: "usd-chf",
    symbol: "USD",
    name: "US Dollar / Swiss Franc",
    base: "USD",
    quote: "CHF",
    icon: "Fr",
    price: 0.8952,
    change: 0.12,
  },

  {
    id: "nzd-usd",
    symbol: "NZD",
    name: "New Zealand Dollar / US Dollar",
    base: "NZD",
    quote: "USD",
    icon: "N$",
    price: 0.5824,
    change: -0.34,
  },

  {
    id: "eur-gbp",
    symbol: "EUR",
    name: "Euro / British Pound",
    base: "EUR",
    quote: "GBP",
    icon: "€",
    price: 0.8567,
    change: 0.22,
  },

  {
    id: "eur-jpy",
    symbol: "EUR",
    name: "Euro / Japanese Yen",
    base: "EUR",
    quote: "JPY",
    icon: "€",
    price: 163.07,
    change: 0.45,
  },

  {
    id: "gbp-jpy",
    symbol: "GBP",
    name: "British Pound / Japanese Yen",
    base: "GBP",
    quote: "JPY",
    icon: "£",
    price: 190.35,
    change: -0.16,
  },
];

// ==========================================
// 06. NUMERIC UTILITIES
// ==========================================

function toFiniteNumber(value, fallback = 0) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    typeof value === "boolean"
  ) {
    return fallback;
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : fallback;
}

function roundNumber(value, digits = 8) {
  return Number(value.toFixed(digits));
}

function calculateChange(open, close) {
  if (open <= 0) return 0;

  return ((close - open) / open) * 100;
}

// ==========================================
// 07. DETERMINISTIC SAMPLE PRICE SERIES
// No random price simulation
// ==========================================

function createSampleSeries(
  price,
  change,
  category
) {
  const openingPrice =
    price / (1 + change / 100);

  const volatility =
    category === "crypto"
      ? 0.008
      : 0.0008;

  const count = 24;

  return Array.from(
    { length: count },
    (_, index) => {
      const progress =
        index / (count - 1);

      const trend =
        openingPrice +
        (price - openingPrice) *
          progress;

      const wave =
        Math.sin(index * 1.7) *
        Math.sin(Math.PI * progress) *
        price *
        volatility;

      if (index === 0) {
        return roundNumber(openingPrice);
      }

      if (index === count - 1) {
        return price;
      }

      return roundNumber(
        Math.max(0.00000001, trend + wave)
      );
    }
  );
}

// ==========================================
// 08. SYNTHETIC OHLC DATA GENERATOR
// Not historical market data
// ==========================================

function createSampleCandles(
  values,
  category
) {
  const spread =
    category === "crypto"
      ? 0.0015
      : 0.00015;

  return values.map((close, index) => {
    const open =
      values[Math.max(0, index - 1)];

    const high =
      Math.max(open, close) *
      (1 + spread);

    const low =
      Math.min(open, close) *
      (1 - spread);

    return {
      index,

      open: roundNumber(open),

      high: roundNumber(high),

      low: roundNumber(low),

      close: roundNumber(close),

      // Synthetic volume units.
      // Not exchange-reported volume.

      volume:
        category === "crypto"
          ? 100 + ((index * 173) % 900)
          : null,

      synthetic: true,
    };
  });
}

// ==========================================
// 09. MARKET NORMALIZATION
// ==========================================

function normalizeSampleInstrument(
  instrument,
  category
) {
  const price = toFiniteNumber(
    instrument.price
  );

  const values = createSampleSeries(
    price,
    instrument.change,
    category
  );

  const candles = createSampleCandles(
    values,
    category
  );

  const open = values[0];

  const changePercent =
    calculateChange(open, price);

  return {
    id: instrument.id,

    symbol: instrument.symbol,

    name: instrument.name,

    base: instrument.base,

    quote: instrument.quote,

    currency: instrument.quote,

    pair:
      `${instrument.base}/${instrument.quote}`,

    category,

    icon: instrument.icon,

    price,

    open,

    high: Math.max(
      ...candles.map((item) => item.high)
    ),

    low: Math.min(
      ...candles.map((item) => item.low)
    ),

    changeAmount:
      roundNumber(price - open),

    changePercent:
      roundNumber(changePercent, 4),

    direction:
      changePercent > 0
        ? "positive"
        : changePercent < 0
          ? "negative"
          : "neutral",

    values,

    candles,

    source: "sample",

    status: "sample",

    isLive: false,

    tradable: false,

    synthetic: true,

    updatedAt: null,
  };
}

// ==========================================
// 10. CENTRAL MARKET REGISTRY
// ==========================================

const MARKET_REGISTRY = [
  ...CRYPTO_INSTRUMENTS.map(
    (instrument) =>
      normalizeSampleInstrument(
        instrument,
        "crypto"
      )
  ),

  ...FOREX_INSTRUMENTS.map(
    (instrument) =>
      normalizeSampleInstrument(
        instrument,
        "forex"
      )
  ),
];

const MARKET_MAP = new Map(
  MARKET_REGISTRY.map((market) => [
    market.id,
    market,
  ])
);

function cloneMarket(market) {
  return {
    ...market,

    values: [...market.values],

    candles: market.candles.map(
      (candle) => ({ ...candle })
    ),
  };
}

// ==========================================
// 11. GET ALL MARKETS
// ==========================================

export function getAllMarkets() {
  return MARKET_REGISTRY.map(cloneMarket);
}

// ==========================================
// 12. GET INDIVIDUAL MARKET
// ==========================================

export function getMarketById(id) {
  const normalizedId =
    String(id ?? "")
      .trim()
      .toLowerCase();

  const market =
    MARKET_MAP.get(normalizedId);

  return market
    ? cloneMarket(market)
    : null;
}

// ==========================================
// 13. GET MARKET BY TRADING PAIR
// ==========================================

export function getMarketByPair(pair) {
  const normalizedPair =
    String(pair ?? "")
      .trim()
      .toUpperCase()
      .replaceAll("-", "/");

  const market =
    MARKET_REGISTRY.find(
      (item) =>
        item.pair === normalizedPair
    );

  return market
    ? cloneMarket(market)
    : null;
}

// ==========================================
// 14. MARKET CATEGORY FILTER
// ==========================================

export function getMarketsByCategory(
  category = "all"
) {
  if (category === "all") {
    return getAllMarkets();
  }

  return MARKET_REGISTRY
    .filter(
      (market) =>
        market.category === category
    )
    .map(cloneMarket);
}

// ==========================================
// 15. ADVANCED MARKET SEARCH
// ==========================================

export function searchMarkets(
  query = "",
  markets = getAllMarkets()
) {
  const search = String(query ?? "")
    .trim()
    .toLowerCase()
    .slice(
      0,
      MARKET_CONFIG.maximumSearchLength
    );

  if (!search) {
    return [...markets];
  }

  return markets.filter((market) => {
    const searchable = [
      market.id,
      market.symbol,
      market.name,
      market.pair,
      market.base,
      market.quote,
      market.category,
    ]
      .join(" ")
      .toLowerCase();

    return searchable.includes(search);
  });
}

// ==========================================
// 16. ADVANCED MARKET SORTING
// ==========================================

export function sortMarkets(
  markets,
  sortBy = "default"
) {
  const result = [...markets];

  switch (sortBy) {
    case "gainers":
      return result.sort(
        (a, b) =>
          b.changePercent -
          a.changePercent
      );

    case "losers":
      return result.sort(
        (a, b) =>
          a.changePercent -
          b.changePercent
      );

    case "name-asc":
      return result.sort(
        (a, b) =>
          a.name.localeCompare(b.name)
      );

    case "name-desc":
      return result.sort(
        (a, b) =>
          b.name.localeCompare(a.name)
      );

    default:
      return result;
  }
}

// ==========================================
// 17. COMPLETE MARKET SCANNER
// ==========================================

export function filterMarkets({
  category = "all",
  query = "",
  sortBy = "default",
  favoritesOnly = false,
  favorites = [],
  direction = "all",
} = {}) {
  let markets =
    getMarketsByCategory(category);

  markets = searchMarkets(
    query,
    markets
  );

  if (favoritesOnly) {
    const favoriteSet = new Set(
      Array.isArray(favorites)
        ? favorites
        : []
    );

    markets = markets.filter(
      (market) =>
        favoriteSet.has(market.id)
    );
  }

  if (
    [
      "positive",
      "negative",
      "neutral",
    ].includes(direction)
  ) {
    markets = markets.filter(
      (market) =>
        market.direction === direction
    );
  }

  return sortMarkets(markets, sortBy);
}

// ==========================================
// 18. TOP GAINERS
// ==========================================

export function getTopGainers(
  category = "all",
  limit = 5
) {
  const safeLimit = Math.max(
    0,
    Math.min(
      100,
      Math.floor(toFiniteNumber(limit, 5))
    )
  );

  return getMarketsByCategory(category)
    .filter(
      (market) =>
        market.changePercent > 0
    )
    .sort(
      (a, b) =>
        b.changePercent -
        a.changePercent
    )
    .slice(0, safeLimit);
}

// ==========================================
// 19. TOP LOSERS
// ==========================================

export function getTopLosers(
  category = "all",
  limit = 5
) {
  const safeLimit = Math.max(
    0,
    Math.min(
      100,
      Math.floor(toFiniteNumber(limit, 5))
    )
  );

  return getMarketsByCategory(category)
    .filter(
      (market) =>
        market.changePercent < 0
    )
    .sort(
      (a, b) =>
        a.changePercent -
        b.changePercent
    )
    .slice(0, safeLimit);
}

// ==========================================
// 20. MARKET STATISTICS
// ==========================================

export function getMarketStatistics(
  category = "all"
) {
  const markets =
    getMarketsByCategory(category);

  const total = markets.length;

  const gainers = markets.filter(
    (market) =>
      market.changePercent > 0
  ).length;

  const losers = markets.filter(
    (market) =>
      market.changePercent < 0
  ).length;

  const unchanged =
    total - gainers - losers;

  const averageChange =
    total > 0
      ? markets.reduce(
          (sum, market) =>
            sum + market.changePercent,
          0
        ) / total
      : 0;

  return {
    total,

    gainers,

    losers,

    unchanged,

    averageChange:
      roundNumber(averageChange, 4),

    cryptoCount: markets.filter(
      (market) =>
        market.category === "crypto"
    ).length,

    forexCount: markets.filter(
      (market) =>
        market.category === "forex"
    ).length,

    // Sample breadth, not a live
    // market sentiment indicator.

    positivePercentage:
      total > 0
        ? (gainers / total) * 100
        : 0,

    negativePercentage:
      total > 0
        ? (losers / total) * 100
        : 0,

    source: "sample",
  };
}

// ==========================================
// 21. MARKET PRICE FORMATTER
// Preserve original quote currency
// ==========================================

export function formatAssetPrice(
  market,
  value = market?.price
) {
  if (
    !market ||
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  if (market.category === "forex") {
    return formatForexQuote(
      Number(value),
      market.quote
    );
  }

  return formatMarketPrice(
    Number(value),
    market.quote
  );
}

// ==========================================
// 22. GET SAMPLE CHART DATA
// ==========================================

export function getMarketChartData(id) {
  const market = getMarketById(id);

  if (!market) return null;

  return {
    id: market.id,

    pair: market.pair,

    currency: market.quote,

    values: market.values,

    candles: market.candles,

    source: "sample",

    timeframe: null,

    synthetic: true,
  };
}

// ==========================================
// 23. DEFAULT MARKET WATCHLIST
// ==========================================

export const DEFAULT_WATCHLIST =
  Object.freeze([
    "btc-usd",
    "eth-usd",
    "sol-usd",
    "eur-usd",
    "gbp-usd",
    "usd-jpy",
  ]);

// ==========================================
// 24. WATCHLIST VALIDATION
// ==========================================

export function normalizeWatchlist(
  watchlist
) {
  if (!Array.isArray(watchlist)) {
    return [...DEFAULT_WATCHLIST];
  }

  return [...new Set(watchlist)]
    .filter(
      (id) =>
        typeof id === "string" &&
        MARKET_MAP.has(id)
    )
    .slice(
      0,
      MARKET_CONFIG.maximumWatchlistSize
    );
}

// ==========================================
// 25. READ SAVED WATCHLIST
// ==========================================

export function readWatchlist() {
  if (typeof window === "undefined") {
    return [...DEFAULT_WATCHLIST];
  }

  try {
    const saved =
      window.localStorage.getItem(
        MARKET_CONFIG.watchlistStorageKey
      );

    if (!saved) {
      return [...DEFAULT_WATCHLIST];
    }

    return normalizeWatchlist(
      JSON.parse(saved)
    );
  } catch {
    return [...DEFAULT_WATCHLIST];
  }
}

// ==========================================
// 26. SAVE WATCHLIST
// ==========================================

export function saveWatchlist(watchlist) {
  const normalized =
    normalizeWatchlist(watchlist);

  if (typeof window === "undefined") {
    return {
      success: false,
      watchlist: normalized,
    };
  }

  try {
    window.localStorage.setItem(
      MARKET_CONFIG.watchlistStorageKey,
      JSON.stringify(normalized)
    );

    return {
      success: true,
      watchlist: normalized,
    };
  } catch {
    return {
      success: false,
      watchlist: normalized,
    };
  }
}

// ==========================================
// 27. TOGGLE WATCHLIST ASSET
// ==========================================

export function toggleWatchlistAsset(
  watchlist,
  marketId
) {
  const normalized =
    normalizeWatchlist(watchlist);

  if (!MARKET_MAP.has(marketId)) {
    return normalized;
  }

  if (normalized.includes(marketId)) {
    return normalized.filter(
      (id) => id !== marketId
    );
  }

  if (
    normalized.length >=
    MARKET_CONFIG.maximumWatchlistSize
  ) {
    return normalized;
  }

  return [...normalized, marketId];
}

// ==========================================
// 28. GET WATCHLIST MARKETS
// ==========================================

export function getWatchlistMarkets(
  watchlist
) {
  return normalizeWatchlist(watchlist)
    .map(getMarketById)
    .filter(Boolean);
}

// ==========================================
// 29. MARKET DATA FRESHNESS
// For future verified live quotes
// ==========================================

export function isMarketDataStale(
  market,
  now = Date.now()
) {
  if (
    !market ||
    market.source !== "live" ||
    market.isLive !== true ||
    !market.updatedAt
  ) {
    return true;
  }

  const timestamp =
    typeof market.updatedAt === "number"
      ? market.updatedAt
      : Date.parse(market.updatedAt);

  if (!Number.isFinite(timestamp)) {
    return true;
  }

  const age = now - timestamp;

  return (
    age < 0 ||
    age > MARKET_CONFIG.staleAfterMs
  );
}

// ==========================================
// 30. MARKET ENGINE STATUS
// ==========================================

export function getMarketEngineStatus() {
  return {
    mode: "sample",

    status: "sample",

    liveConnected: false,

    tradingEnabled: false,

    totalInstruments:
      MARKET_REGISTRY.length,

    cryptoInstruments:
      CRYPTO_INSTRUMENTS.length,

    forexInstruments:
      FOREX_INSTRUMENTS.length,

    lastLiveUpdate: null,

    message:
      "Illustrative market data. Live provider is not connected.",
  };
}

// ==========================================
// 31. PUBLIC MARKET ENGINE INTERFACE
// ==========================================

export const marketEngine = Object.freeze({
  getAll: getAllMarkets,

  getById: getMarketById,

  getByPair: getMarketByPair,

  getByCategory: getMarketsByCategory,

  search: searchMarkets,

  sort: sortMarkets,

  filter: filterMarkets,

  getGainers: getTopGainers,

  getLosers: getTopLosers,

  getStatistics: getMarketStatistics,

  getChartData: getMarketChartData,

  formatPrice: formatAssetPrice,

  getStatus: getMarketEngineStatus,

  isStale: isMarketDataStale,

  readWatchlist,

  saveWatchlist,

  toggleWatchlistAsset,

  getWatchlistMarkets,
});

// ==========================================
// END — SPL TRADEX PRO
// CENTRALIZED MARKET DATA ENGINE V1
// ==========================================

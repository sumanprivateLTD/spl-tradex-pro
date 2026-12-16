
// SPL TRADEX PRO
// ADVANCED MARKET DATA ENGINE V2.0
// CRYPTO & FOREX PROVIDER COMPATIBLE

import {
  formatMarketPrice,
  formatForexQuote,
} from "./app-config";

// 01. GLOBAL CONFIGURATION

export const MARKET_CONFIG = Object.freeze({
  version: "2.0.0",
  mode: "provider_data",
  provider: "Twelve Data",

  liveEnabled: false,
  providerEnabled: true,
  streamingEnabled: false,
  tradingEnabled: false,

  refreshIntervalMs: 900000,
  staleAfterMs: 900000,
  chartCacheMs: 1800000,

  defaultCategory: "all",
  defaultSort: "default",
  defaultTimeframe: "1h",
  defaultChartType: "candlestick",

  maximumMarketsPerRequest: 4,
  maximumWatchlistSize: 100,
  maximumSearchLength: 100,

  watchlistStorageKey:
    "spl_tradex_pro_watchlist_v1",
});

export const MARKET_CATEGORIES = [
  { id: "all", label: "All markets" },
  { id: "crypto", label: "Crypto" },
  { id: "forex", label: "Forex" },
];

export const MARKET_SORT_OPTIONS = [
  { value: "default", label: "Default" },
  { value: "gainers", label: "Top gainers" },
  { value: "losers", label: "Top losers" },
  { value: "name-asc", label: "Name A–Z" },
  { value: "name-desc", label: "Name Z–A" },
];

// 02. CRYPTO MARKET CATALOGUE

const CRYPTO = [
  ["BTC", "Bitcoin", "₿", true],
  ["ETH", "Ethereum", "Ξ", true],
  ["SOL", "Solana", "S", true],
  ["BNB", "BNB", "B", true],
  ["XRP", "XRP", "X", true],
  ["ADA", "Cardano", "A", true],
  ["DOGE", "Dogecoin", "Ð", true],
  ["AVAX", "Avalanche", "A", true],
  ["LINK", "Chainlink", "L", false],
  ["DOT", "Polkadot", "P", false],
  ["LTC", "Litecoin", "Ł", true],
  ["TRX", "TRON", "T", false],
];

// 03. FOREX MARKET CATALOGUE

const FOREX = [
  ["EUR", "USD", "Euro / US Dollar", "€", true],
  ["GBP", "USD", "British Pound / US Dollar", "£", true],
  ["USD", "JPY", "US Dollar / Japanese Yen", "¥", true],
  ["AUD", "USD", "Australian Dollar / US Dollar", "A$", true],
  ["USD", "CAD", "US Dollar / Canadian Dollar", "C$", true],
  ["USD", "CHF", "US Dollar / Swiss Franc", "Fr", true],
  ["NZD", "USD", "New Zealand Dollar / US Dollar", "N$", true],
  ["EUR", "GBP", "Euro / British Pound", "€", true],
  ["EUR", "JPY", "Euro / Japanese Yen", "€", false],
  ["GBP", "JPY", "British Pound / Japanese Yen", "£", false],
];

// 04. SAFE MARKET NORMALIZATION

function createInstrument({
  base,
  quote,
  name,
  icon,
  category,
  providerSupported,
}) {
  return Object.freeze({
    id: `${base}-${quote}`.toLowerCase(),
    symbol: base,
    pair: `${base}/${quote}`,
    providerSymbol: `${base}/${quote}`,

    base,
    quote,
    currency: quote,
    name,
    icon,
    category,
    providerSupported,

    price: null,
    open: null,
    high: null,
    low: null,
    previousClose: null,

    changeAmount: null,
    changePercent: null,
    direction: "unknown",
    volume: null,

    values: Object.freeze([]),
    candles: Object.freeze([]),

    timestamp: null,
    updatedAt: null,
    fetchedAt: null,
    marketOpen: null,

    provider: null,
    source: "unavailable",
    status: "unavailable",
    freshness: "unknown",

    synthetic: false,
    isLive: false,
    tradable: false,
  });
}

const MARKET_REGISTRY = Object.freeze([
  ...CRYPTO.map(([base, name, icon, supported]) =>
    createInstrument({
      base,
      quote: "USD",
      name,
      icon,
      category: "crypto",
      providerSupported: supported,
    })
  ),

  ...FOREX.map(([base, quote, name, icon, supported]) =>
    createInstrument({
      base,
      quote,
      name,
      icon,
      category: "forex",
      providerSupported: supported,
    })
  ),
]);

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
    candles: market.candles.map((item) => ({
      ...item,
    })),
  };
}

function finite(value) {
  return typeof value === "number" &&
    Number.isFinite(value)
      ? value
      : null;
}

function positive(value) {
  const number = finite(value);
  return number !== null && number > 0
    ? number
    : null;
}

// 05. MARKET REGISTRY

export function getAllMarkets() {
  return MARKET_REGISTRY.map(cloneMarket);
}

export function getMarketById(id) {
  const market = MARKET_MAP.get(
    String(id ?? "").trim().toLowerCase()
  );

  return market ? cloneMarket(market) : null;
}

export function getMarketByPair(pair) {
  return getMarketById(
    String(pair ?? "").replaceAll("/", "-")
  );
}

export function getSupportedMarkets() {
  return getAllMarkets().filter(
    (market) => market.providerSupported
  );
}

export function getMarketsByCategory(
  category = "all",
  markets = getAllMarkets()
) {
  if (!Array.isArray(markets)) return [];

  return markets.filter(
    (market) =>
      category === "all" ||
      market.category === category
  );
}

// 06. PROVIDER QUOTE VALIDATION

export function normalizeProviderQuote(raw) {
  const market = getMarketById(raw?.id);

  if (
    !market ||
    !market.providerSupported ||
    raw.source !== "twelve_data" ||
    raw.synthetic !== false ||
    raw.symbol !== market.providerSymbol ||
    raw.currency !== market.quote
  ) return null;

  const price = positive(raw.price);

  if (price === null) return null;

  const changePercent = finite(raw.changePercent);
  const volume = finite(raw.volume);

  const timestamp =
    Number.isSafeInteger(raw.timestamp) &&
    raw.timestamp > 0 &&
    raw.timestamp <= Date.now() / 1000 + 60
      ? raw.timestamp
      : null;

  return {
    ...market,

    price,
    open: positive(raw.open),
    high: positive(raw.high),
    low: positive(raw.low),
    previousClose: positive(raw.previousClose),

    changeAmount: finite(raw.changeAmount),
    changePercent,

    direction:
      changePercent === null
        ? "unknown"
        : changePercent > 0
          ? "positive"
          : changePercent < 0
            ? "negative"
            : "neutral",

    volume:
      volume !== null && volume >= 0
        ? volume
        : null,

    marketOpen:
      typeof raw.marketOpen === "boolean"
        ? raw.marketOpen
        : null,

    timestamp,

    updatedAt: timestamp
      ? new Date(timestamp * 1000).toISOString()
      : null,

    fetchedAt: raw.fetchedAt || null,
    cached: raw.cached === true,

    provider: "Twelve Data",
    source: "twelve_data",
    status: "provider_data",

    synthetic: false,
    isLive: false,
    tradable: false,
  };
}

// 07. PROVIDER DATA FRESHNESS

export function getMarketFreshness(
  market,
  now = Date.now()
) {
  if (
    !market ||
    market.source !== "twelve_data" ||
    positive(market.price) === null
  ) {
    return {
      status: "unavailable",
      ageSeconds: null,
      stale: true,
    };
  }

  const timestamp = Number.isSafeInteger(
    market.timestamp
  )
    ? market.timestamp * 1000
    : Date.parse(market.updatedAt || "");

  if (!Number.isFinite(timestamp)) {
    return {
      status: "unknown",
      ageSeconds: null,
      stale: true,
    };
  }

  const age = now - timestamp;

  if (age < 0) {
    return {
      status: "unknown",
      ageSeconds: null,
      stale: true,
    };
  }

  return {
    status:
      age <= 60000
        ? "recent"
        : age <= MARKET_CONFIG.staleAfterMs
          ? "delayed"
          : "stale",

    ageSeconds: Math.floor(age / 1000),
    stale: age > MARKET_CONFIG.staleAfterMs,
  };
}

export function isMarketDataStale(
  market,
  now = Date.now()
) {
  return getMarketFreshness(market, now).stale;
}

// 08. MARKET SEARCH

export function searchMarkets(
  query = "",
  markets = getAllMarkets()
) {
  if (!Array.isArray(markets)) return [];

  const search = String(query ?? "")
    .trim()
    .toLowerCase()
    .slice(0, MARKET_CONFIG.maximumSearchLength);

  if (!search) return [...markets];

  return markets.filter((market) =>
    [
      market.id,
      market.symbol,
      market.name,
      market.pair,
      market.base,
      market.quote,
      market.category,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search)
  );
}

// 09. ADVANCED SORTING

export function sortMarkets(
  markets = [],
  sortBy = "default"
) {
  const result = Array.isArray(markets)
    ? [...markets]
    : [];

  if (sortBy === "name-asc") {
    return result.sort(
      (a, b) => a.name.localeCompare(b.name)
    );
  }

  if (sortBy === "name-desc") {
    return result.sort(
      (a, b) => b.name.localeCompare(a.name)
    );
  }

  if (["gainers", "losers"].includes(sortBy)) {
    return result.sort((a, b) => {
      const first = finite(a.changePercent);
      const second = finite(b.changePercent);

      if (first === null && second === null) return 0;
      if (first === null) return 1;
      if (second === null) return -1;

      return sortBy === "gainers"
        ? second - first
        : first - second;
    });
  }

  return result;
}

// 10. ADVANCED MARKET SCANNER

export function filterMarkets({
  category = "all",
  query = "",
  sortBy = "default",
  favoritesOnly = false,
  favorites = [],
  direction = "all",
  markets = getAllMarkets(),
  availableOnly = false,
} = {}) {
  let result = getMarketsByCategory(
    category,
    markets
  );

  result = searchMarkets(query, result);

  if (favoritesOnly) {
    const ids = new Set(
      Array.isArray(favorites) ? favorites : []
    );

    result = result.filter(
      (market) => ids.has(market.id)
    );
  }

  if (direction !== "all") {
    result = result.filter(
      (market) => market.direction === direction
    );
  }

  if (availableOnly) {
    result = result.filter(
      (market) =>
        market.source === "twelve_data" &&
        positive(market.price) !== null
    );
  }

  return sortMarkets(result, sortBy);
}

// 11. MARKET MOVERS

export function getTopGainers(
  category = "all",
  limit = 5,
  markets = getAllMarkets()
) {
  return sortMarkets(
    getMarketsByCategory(category, markets)
      .filter((market) =>
        market.source === "twelve_data" &&
        finite(market.changePercent) !== null &&
        market.changePercent > 0
      ),
    "gainers"
  ).slice(0, Math.max(0, Math.min(100, limit)));
}

export function getTopLosers(
  category = "all",
  limit = 5,
  markets = getAllMarkets()
) {
  return sortMarkets(
    getMarketsByCategory(category, markets)
      .filter((market) =>
        market.source === "twelve_data" &&
        finite(market.changePercent) !== null &&
        market.changePercent < 0
      ),
    "losers"
  ).slice(0, Math.max(0, Math.min(100, limit)));
}

// 12. ACTUAL MARKET STATISTICS

export function getMarketStatistics(
  category = "all",
  markets = getAllMarkets()
) {
  const items = getMarketsByCategory(
    category,
    markets
  );

  const available = items.filter(
    (market) =>
      market.source === "twelve_data" &&
      positive(market.price) !== null
  );

  const measured = available.filter(
    (market) => finite(market.changePercent) !== null
  );

  const gainers = measured.filter(
    (market) => market.changePercent > 0
  ).length;

  const losers = measured.filter(
    (market) => market.changePercent < 0
  ).length;

  const count = measured.length;

  return {
    total: items.length,
    available: available.length,
    unavailable: items.length - available.length,

    measured: count,
    gainers,
    losers,
    unchanged: count - gainers - losers,

    averageChange: count
      ? measured.reduce(
          (sum, market) => sum + market.changePercent,
          0
        ) / count
      : null,

    cryptoCount: items.filter(
      (market) => market.category === "crypto"
    ).length,

    forexCount: items.filter(
      (market) => market.category === "forex"
    ).length,

    positivePercentage: count
      ? gainers / count * 100
      : null,

    negativePercentage: count
      ? losers / count * 100
      : null,

    partial: count < items.length,

    source: available.length
      ? "twelve_data"
      : "unavailable",
  };
}

// 13. PROFESSIONAL PRICE FORMATTING

export function formatAssetPrice(
  market,
  value = market?.price
) {
  if (
    !market ||
    finite(value) === null ||
    value <= 0
  ) return "—";

  if (market.category === "forex") {
    return formatForexQuote(
      value,
      market.quote
    );
  }

  return formatMarketPrice(
    value,
    market.quote
  );
}

export function formatMarketChange(value) {
  if (finite(value) === null) return "—";

  return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
}

// 14. REAL CANDLE VALIDATION

export function normalizeMarketCandles(records) {
  if (!Array.isArray(records)) return [];

  const unique = new Map();

  for (const item of records) {
    if (!item || item.synthetic === true) continue;

    const {
      time,
      open,
      high,
      low,
      close,
    } = item;

    if (
      !Number.isSafeInteger(time) ||
      time <= 0 ||
      time > Date.now() / 1000 + 60 ||
      ![open, high, low, close].every(
        (value) => positive(value) !== null
      ) ||
      high < Math.max(open, close, low) ||
      low > Math.min(open, close, high)
    ) continue;

    const volume = finite(item.volume);

    unique.set(time, {
      time,
      open,
      high,
      low,
      close,

      volume:
        volume !== null && volume >= 0
          ? volume
          : null,

      synthetic: false,
    });
  }

  return [...unique.values()].sort(
    (a, b) => a.time - b.time
  );
}

// 15. HISTORICAL CHART DATA

export function getMarketChartData(
  id,
  markets = getAllMarkets()
) {
  const market = markets.find(
    (item) =>
      item.id === String(id ?? "").toLowerCase()
  );

  if (!market) return null;

  const candles =
    market.chartSource === "twelve_data"
      ? normalizeMarketCandles(market.candles)
      : [];

  return {
    id: market.id,
    pair: market.pair,
    currency: market.quote,

    values: candles.map((item) => item.close),
    candles,

    source: candles.length
      ? "twelve_data"
      : "unavailable",

    timeframe: candles.length
      ? market.chartTimeframe || null
      : null,

    synthetic: false,
    isLive: false,
  };
}

// 16. WATCHLIST CONFIGURATION

export const DEFAULT_WATCHLIST = Object.freeze([
  "btc-usd",
  "eth-usd",
  "sol-usd",
  "eur-usd",
  "gbp-usd",
  "usd-jpy",
]);

export function normalizeWatchlist(watchlist) {
  if (!Array.isArray(watchlist)) {
    return [...DEFAULT_WATCHLIST];
  }

  return [...new Set(watchlist)]
    .filter(
      (id) =>
        typeof id === "string" &&
        MARKET_MAP.has(id)
    )
    .slice(0, MARKET_CONFIG.maximumWatchlistSize);
}

export function readWatchlist() {
  if (typeof window === "undefined") {
    return [...DEFAULT_WATCHLIST];
  }

  try {
    const saved = window.localStorage.getItem(
      MARKET_CONFIG.watchlistStorageKey
    );

    return saved
      ? normalizeWatchlist(JSON.parse(saved))
      : [...DEFAULT_WATCHLIST];
  } catch {
    return [...DEFAULT_WATCHLIST];
  }
}

export function saveWatchlist(watchlist) {
  const normalized = normalizeWatchlist(watchlist);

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

export function toggleWatchlistAsset(
  watchlist,
  marketId
) {
  const normalized = normalizeWatchlist(watchlist);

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
  ) return normalized;

  return [...normalized, marketId];
}

export function getWatchlistMarkets(
  watchlist,
  markets = getAllMarkets()
) {
  const map = new Map(
    markets.map((market) => [
      market.id,
      market,
    ])
  );

  return normalizeWatchlist(watchlist)
    .map((id) => map.get(id))
    .filter(Boolean);
}

// 17. MARKET ENGINE STATUS

export function getMarketEngineStatus() {
  return {
    version: MARKET_CONFIG.version,

    mode: "provider_data",
    status: "idle",
    provider: "Twelve Data",

    providerEnabled: true,
    providerConnected: false,
    liveConnected: false,

    streamingEnabled: false,
    tradingEnabled: false,

    totalInstruments: MARKET_REGISTRY.length,

    supportedInstruments:
      getSupportedMarkets().length,

    cryptoInstruments: CRYPTO.length,
    forexInstruments: FOREX.length,

    lastLiveUpdate: null,

    message:
      "Waiting for authorized provider data.",
  };
}

// 18. PUBLIC MARKET ENGINE INTERFACE

export const marketEngine = Object.freeze({
  getAll: getAllMarkets,
  getById: getMarketById,
  getByPair: getMarketByPair,
  getByCategory: getMarketsByCategory,
  getSupported: getSupportedMarkets,

  search: searchMarkets,
  sort: sortMarkets,
  filter: filterMarkets,

  getGainers: getTopGainers,
  getLosers: getTopLosers,
  getStatistics: getMarketStatistics,

  normalizeQuote: normalizeProviderQuote,
  normalizeCandles: normalizeMarketCandles,

  getChartData: getMarketChartData,
  formatPrice: formatAssetPrice,
  formatChange: formatMarketChange,

  getFreshness: getMarketFreshness,
  isStale: isMarketDataStale,
  getStatus: getMarketEngineStatus,

  readWatchlist,
  saveWatchlist,
  toggleWatchlistAsset,
  getWatchlistMarkets,
});

// END — SPL TRADEX PRO
// ADVANCED MARKET DATA ENGINE V2.0

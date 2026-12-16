
import "server-only";

// SPL TRADEX PRO
// LIVE MARKET ENGINE V1.0
// TWELVE DATA SERVER-SIDE INTEGRATION

const API_BASE = "https://api.twelvedata.com";

export const LIVE_MARKET_CONFIG = Object.freeze({
  version: "1.0.0",
  provider: "Twelve Data",
  minuteCreditLimit: 8,
  dailyCreditLimit: 800,
  quoteCacheMs: 15 * 60 * 1000,
  candleCacheMs: 30 * 60 * 1000,
  requestTimeoutMs: 12000,
  maxCandles: 200,
  publicDistributionEnabled: false,
  realTradingEnabled: false,
  websocketEnabled: false,
});

export const LIVE_MARKETS = Object.freeze([
  { id: "btc-usd", symbol: "BTC/USD", name: "Bitcoin", category: "crypto" },
  { id: "eth-usd", symbol: "ETH/USD", name: "Ethereum", category: "crypto" },
  { id: "sol-usd", symbol: "SOL/USD", name: "Solana", category: "crypto" },
  { id: "bnb-usd", symbol: "BNB/USD", name: "BNB", category: "crypto" },
  { id: "xrp-usd", symbol: "XRP/USD", name: "XRP", category: "crypto" },
  { id: "ada-usd", symbol: "ADA/USD", name: "Cardano", category: "crypto" },
  { id: "doge-usd", symbol: "DOGE/USD", name: "Dogecoin", category: "crypto" },
  { id: "avax-usd", symbol: "AVAX/USD", name: "Avalanche", category: "crypto" },
  { id: "ltc-usd", symbol: "LTC/USD", name: "Litecoin", category: "crypto" },
  { id: "eur-usd", symbol: "EUR/USD", name: "Euro / US Dollar", category: "forex" },
  { id: "gbp-usd", symbol: "GBP/USD", name: "British Pound / US Dollar", category: "forex" },
  { id: "usd-jpy", symbol: "USD/JPY", name: "US Dollar / Japanese Yen", category: "forex" },
  { id: "aud-usd", symbol: "AUD/USD", name: "Australian Dollar / US Dollar", category: "forex" },
  { id: "usd-cad", symbol: "USD/CAD", name: "US Dollar / Canadian Dollar", category: "forex" },
  { id: "usd-chf", symbol: "USD/CHF", name: "US Dollar / Swiss Franc", category: "forex" },
  { id: "nzd-usd", symbol: "NZD/USD", name: "New Zealand Dollar / US Dollar", category: "forex" },
  { id: "eur-gbp", symbol: "EUR/GBP", name: "Euro / British Pound", category: "forex" },
].map(Object.freeze));

export const LIVE_TIMEFRAMES = Object.freeze({
  "1m": "1min",
  "5m": "5min",
  "15m": "15min",
  "30m": "30min",
  "1h": "1h",
  "4h": "4h",
  "1d": "1day",
  "1w": "1week",
  "1M": "1month",
});

const cache = new Map();
const pendingRequests = new Map();

const usage = {
  minute: Math.floor(Date.now() / 60000),
  day: new Date().toISOString().slice(0, 10),
  minuteCredits: 0,
  dailyCredits: 0,
  blockedUntil: 0,
};

function marketError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function failure(error) {
  return {
    success: false,
    provider: LIVE_MARKET_CONFIG.provider,
    error: {
      code: error?.code || "MARKET_UNAVAILABLE",
      message: error?.code
        ? error.message
        : "Market data is currently unavailable.",
    },
  };
}

function getApiKey() {
  const key = process.env.TWELVE_DATA_API_KEY?.trim();

  if (!key) {
    throw marketError(
      "API_KEY_MISSING",
      "Market data provider is not configured."
    );
  }

  if (process.env.MARKET_DATA_MODE !== "live") {
    throw marketError(
      "LIVE_MODE_DISABLED",
      "Live market mode is disabled."
    );
  }

  return key;
}

function resetCreditWindows() {
  const minute = Math.floor(Date.now() / 60000);
  const day = new Date().toISOString().slice(0, 10);

  if (usage.minute !== minute) {
    usage.minute = minute;
    usage.minuteCredits = 0;
  }

  if (usage.day !== day) {
    usage.day = day;
    usage.dailyCredits = 0;
  }
}

function reserveCredits(cost = 1) {
  resetCreditWindows();

  if (Date.now() < usage.blockedUntil) {
    throw marketError(
      "PROVIDER_RATE_LIMIT",
      "Market provider is temporarily rate limited."
    );
  }

  if (
    usage.minuteCredits + cost >
    LIVE_MARKET_CONFIG.minuteCreditLimit
  ) {
    throw marketError(
      "MINUTE_LIMIT",
      "Market refresh limit reached. Try again later."
    );
  }

  if (
    usage.dailyCredits + cost >
    LIVE_MARKET_CONFIG.dailyCreditLimit
  ) {
    throw marketError(
      "DAILY_LIMIT",
      "Daily market data limit reached."
    );
  }

  usage.minuteCredits += cost;
  usage.dailyCredits += cost;
}

function numberOrNull(value) {
  if (
    value == null ||
    String(value).trim() === ""
  ) return null;

  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : null;
}

function positiveNumber(value) {
  const number = numberOrNull(value);

  return number !== null && number > 0
    ? number
    : null;
}

function timestampFromProvider(value) {
  if (value == null || value === "") return null;

  const number = Number(value);

  if (
    Number.isFinite(number) &&
    number > 0 &&
    number < 253402300800
  ) {
    return Math.floor(number);
  }

  return null;
}

function candleTimestamp(value) {
  if (typeof value !== "string") return null;

  const normalized = value.trim().replace(" ", "T");

  const utc = /^\d{4}-\d{2}-\d{2}$/.test(normalized)
    ? `${normalized}T00:00:00Z`
    : /(?:Z|[+-]\d{2}:\d{2})$/i.test(normalized)
      ? normalized
      : `${normalized}Z`;

  const milliseconds = Date.parse(utc);

  return Number.isFinite(milliseconds)
    ? Math.floor(milliseconds / 1000)
    : null;
}

export function getLiveMarket(identifier) {
  const value = String(identifier || "")
    .trim()
    .toLowerCase();

  return LIVE_MARKETS.find(
    (market) =>
      market.id === value ||
      market.symbol.toLowerCase() === value
  ) || null;
}

function requireMarket(identifier) {
  const market = getLiveMarket(identifier);

  if (!market) {
    throw marketError(
      "UNSUPPORTED_MARKET",
      "The selected market is not supported."
    );
  }

  return market;
}

function pruneCache() {
  const now = Date.now();

  for (const [key, entry] of cache) {
    if (entry.expiresAt <= now) {
      cache.delete(key);
    }
  }

  while (cache.size > 250) {
    cache.delete(cache.keys().next().value);
  }
}

async function requestProvider(endpoint, parameters) {
  const apiKey = getApiKey();

  if (!["quote", "time_series"].includes(endpoint)) {
    throw marketError(
      "INVALID_ENDPOINT",
      "Unsupported market endpoint."
    );
  }

  reserveCredits(1);

  const url = new URL(`${API_BASE}/${endpoint}`);

  for (const [key, value] of Object.entries(parameters)) {
    url.searchParams.set(key, String(value));
  }

  url.searchParams.set("apikey", apiKey);

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    LIVE_MARKET_CONFIG.requestTimeoutMs
  );

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
    });

    if (response.status === 429) {
      usage.blockedUntil = Date.now() + 60000;

      throw marketError(
        "PROVIDER_RATE_LIMIT",
        "Market provider credit limit reached."
      );
    }

    if (!response.ok) {
      throw marketError(
        "PROVIDER_HTTP_ERROR",
        "Market provider request failed."
      );
    }

    const data = await response.json();

    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data)
    ) {
      throw marketError(
        "INVALID_RESPONSE",
        "Invalid market provider response."
      );
    }

    if (data.status === "error" || data.code >= 400) {
      if (Number(data.code) === 429) {
        usage.blockedUntil = Date.now() + 60000;

        throw marketError(
          "PROVIDER_RATE_LIMIT",
          "Market provider credit limit reached."
        );
      }

      throw marketError(
        "PROVIDER_REJECTED",
        "Market data request was rejected."
      );
    }

    return data;
  } catch (error) {
    if (error?.name === "AbortError") {
      throw marketError(
        "REQUEST_TIMEOUT",
        "Market provider request timed out."
      );
    }

    if (error?.code) throw error;

    throw marketError(
      "NETWORK_ERROR",
      "Unable to connect to market provider."
    );
  } finally {
    clearTimeout(timeout);
  }
}

async function cachedRequest(key, ttl, loader) {
  pruneCache();

  const existing = cache.get(key);

  if (existing && existing.expiresAt > Date.now()) {
    return {
      data: existing.data,
      fetchedAt: existing.fetchedAt,
      cached: true,
    };
  }

  if (pendingRequests.has(key)) {
    return pendingRequests.get(key);
  }

  const request = (async () => {
    const data = await loader();
    const fetchedAt = new Date().toISOString();

    cache.set(key, {
      data,
      fetchedAt,
      expiresAt: Date.now() + ttl,
    });

    return {
      data,
      fetchedAt,
      cached: false,
    };
  })();

  pendingRequests.set(key, request);

  try {
    return await request;
  } finally {
    pendingRequests.delete(key);
  }
}

function normalizeQuote(raw, market) {
  const price = positiveNumber(raw.close);

  if (price === null) {
    throw marketError(
      "INVALID_PRICE",
      "Provider returned an invalid market price."
    );
  }

  if (
    typeof raw.symbol !== "string" ||
    raw.symbol.toUpperCase() !== market.symbol
  ) {
    throw marketError(
      "SYMBOL_MISMATCH",
      "Provider returned an unexpected market symbol."
    );
  }

  const change = numberOrNull(raw.change);
  const changePercent = numberOrNull(raw.percent_change);
  const timestamp = timestampFromProvider(raw.timestamp);

  const [base, quote] = market.symbol.split("/");

  return {
    id: market.id,
    symbol: market.symbol,
    name: market.name,
    category: market.category,

    base,
    quote,
    currency: quote,

    price,
    open: positiveNumber(raw.open),
    high: positiveNumber(raw.high),
    low: positiveNumber(raw.low),
    previousClose: positiveNumber(raw.previous_close),

    changeAmount: change,
    changePercent,

    direction:
      change === null
        ? "unknown"
        : change > 0
          ? "up"
          : change < 0
            ? "down"
            : "neutral",

    volume: numberOrNull(raw.volume),

    marketOpen:
      typeof raw.is_market_open === "boolean"
        ? raw.is_market_open
        : null,

    timestamp,

    updatedAt: timestamp
      ? new Date(timestamp * 1000).toISOString()
      : null,

    provider: "Twelve Data",
    source: "twelve_data",
    status: "provider_data",
    isLive: false,
    synthetic: false,
    tradable: false,
  };
}

function normalizeCandles(values) {
  if (!Array.isArray(values)) {
    throw marketError(
      "INVALID_CANDLES",
      "Provider returned invalid chart data."
    );
  }

  const unique = new Map();

  for (const item of values) {
    const time = candleTimestamp(item.datetime);
    const open = positiveNumber(item.open);
    const high = positiveNumber(item.high);
    const low = positiveNumber(item.low);
    const close = positiveNumber(item.close);
    const volume = numberOrNull(item.volume);

    if (
      time === null ||
      open === null ||
      high === null ||
      low === null ||
      close === null
    ) continue;

    if (
      high < Math.max(open, close, low) ||
      low > Math.min(open, close, high)
    ) continue;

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
    });
  }

  const candles = [...unique.values()].sort(
    (a, b) => a.time - b.time
  );

  if (!candles.length) {
    throw marketError(
      "EMPTY_CHART",
      "No valid chart data is available."
    );
  }

  return candles;
}

// FETCH ACTUAL MARKET QUOTE

export async function getLiveQuote(identifier) {
  try {
    getApiKey();

    const market = requireMarket(identifier);

    const result = await cachedRequest(
      `quote:${market.symbol}`,
      LIVE_MARKET_CONFIG.quoteCacheMs,
      async () => {
        const raw = await requestProvider("quote", {
          symbol: market.symbol,
          interval: "1day",
        });

        return normalizeQuote(raw, market);
      }
    );

    return {
      success: true,
      provider: LIVE_MARKET_CONFIG.provider,
      mode: "provider_data",
      cached: result.cached,
      fetchedAt: result.fetchedAt,
      data: result.data,
    };
  } catch (error) {
    return failure(error);
  }
}

// FETCH SELECTED MARKET QUOTES

export async function getLiveQuotes(identifiers = []) {
  if (!Array.isArray(identifiers)) {
    return failure(
      marketError(
        "INVALID_MARKETS",
        "Market identifiers must be an array."
      )
    );
  }

  const markets = [
    ...new Set(
      identifiers.map(
        (item) => String(item).trim().toLowerCase()
      )
    ),
  ];

  if (markets.length < 1 || markets.length > 4) {
    return failure(
      marketError(
        "INVALID_MARKET_COUNT",
        "Select between one and four markets."
      )
    );
  }

  const results = await Promise.all(
    markets.map(getLiveQuote)
  );

  const quotes = results
    .filter((result) => result.success)
    .map((result) => ({
      ...result.data,
      cached: result.cached,
      fetchedAt: result.fetchedAt,
    }));

  const errors = results.flatMap(
    (result, index) =>
      result.success
        ? []
        : [{
            market: markets[index],
            ...result.error,
          }]
  );

  return {
    success: quotes.length > 0,
    partial: quotes.length > 0 && errors.length > 0,
    provider: LIVE_MARKET_CONFIG.provider,
    mode: "provider_data",
    data: quotes,
    errors,
  };
}

// FETCH ACTUAL HISTORICAL OHLC CANDLES

export async function getLiveCandles(
  identifier,
  timeframe = "1h",
  limit = 100
) {
  try {
    getApiKey();

    const market = requireMarket(identifier);

    if (
      !Object.hasOwn(LIVE_TIMEFRAMES, timeframe)
    ) {
      throw marketError(
        "INVALID_TIMEFRAME",
        "Unsupported chart timeframe."
      );
    }

    const interval = LIVE_TIMEFRAMES[timeframe];
    const outputSize = Number(limit);

    if (
      !Number.isInteger(outputSize) ||
      outputSize < 10 ||
      outputSize > LIVE_MARKET_CONFIG.maxCandles
    ) {
      throw marketError(
        "INVALID_CANDLE_LIMIT",
        "Chart size must be between 10 and 200."
      );
    }

    const key =
      `candles:${market.symbol}:${interval}:${outputSize}`;

    const result = await cachedRequest(
      key,
      LIVE_MARKET_CONFIG.candleCacheMs,
      async () => {
        const raw = await requestProvider(
          "time_series",
          {
            symbol: market.symbol,
            interval,
            outputsize: outputSize,
            timezone: "UTC",
            order: "ASC",
            format: "JSON",
          }
        );

        if (
          raw.meta?.symbol?.toUpperCase() !==
          market.symbol
        ) {
          throw marketError(
            "SYMBOL_MISMATCH",
            "Provider returned an unexpected chart symbol."
          );
        }

        return normalizeCandles(raw.values);
      }
    );

    return {
      success: true,
      provider: LIVE_MARKET_CONFIG.provider,
      mode: "provider_data",
      marketId: market.id,
      symbol: market.symbol,
      category: market.category,
      timeframe,
      interval,
      cached: result.cached,
      fetchedAt: result.fetchedAt,
      synthetic: false,
      isLive: false,
      data: result.data,
    };
  } catch (error) {
    return failure(error);
  }
}

// MARKET ENGINE CONFIGURATION STATUS

export function getLiveMarketEngineStatus() {
  resetCreditWindows();

  const configured = Boolean(
    process.env.TWELVE_DATA_API_KEY?.trim()
  );

  const enabled =
    process.env.MARKET_DATA_MODE === "live";

  return {
    version: LIVE_MARKET_CONFIG.version,
    provider: LIVE_MARKET_CONFIG.provider,
    configured,
    enabled,
    ready: configured && enabled,

    connectionVerified: false,

    supportedMarkets: LIVE_MARKETS.length,

    cryptoMarkets: LIVE_MARKETS.filter(
      (market) => market.category === "crypto"
    ).length,

    forexMarkets: LIVE_MARKETS.filter(
      (market) => market.category === "forex"
    ).length,

    creditUsage: {
      scope: "local_server_instance",
      minuteUsed: usage.minuteCredits,
      minuteLimit: LIVE_MARKET_CONFIG.minuteCreditLimit,
      dailyUsed: usage.dailyCredits,
      dailyLimit: LIVE_MARKET_CONFIG.dailyCreditLimit,
    },

    cacheEntries: cache.size,
    pendingRequests: pendingRequests.size,

    rateLimited: Date.now() < usage.blockedUntil,

    websocketEnabled: false,
    publicDistributionEnabled: false,
    realTradingEnabled: false,
  };
}

// END — SPL TRADEX PRO
// LIVE MARKET ENGINE V1.0

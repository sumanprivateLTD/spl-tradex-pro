
import "server-only";

// ============================================
// SPL TRADEX PRO
// ADVANCED MARKET DATA ENGINE V2.0
// TWELVE DATA SERVER-SIDE INTEGRATION
// ============================================

const API_BASE = "https://api.twelvedata.com";

// 01. GLOBAL ENGINE CONFIGURATION

export const LIVE_MARKET_CONFIG = Object.freeze({
  version: "2.0.0",
  provider: "Twelve Data",

  minuteCreditLimit: 8,
  dailyCreditLimit: 800,

  quoteCacheMs: 15 * 60 * 1000,
  candleCacheMs: 30 * 60 * 1000,

  requestTimeoutMs: 12000,
  providerCooldownMs: 60000,

  maxCandles: 200,
  maxMarketsPerRequest: 4,
  maxCacheEntries: 250,

  quoteInterval: "1day",

  publicDistributionEnabled: false,
  realTradingEnabled: false,
  websocketEnabled: false,
  streamingEnabled: false,
});

// 02. SUPPORTED GLOBAL MARKETS

export const LIVE_MARKETS = Object.freeze([
  {
    id: "btc-usd",
    symbol: "BTC/USD",
    name: "Bitcoin",
    category: "crypto",
  },
  {
    id: "eth-usd",
    symbol: "ETH/USD",
    name: "Ethereum",
    category: "crypto",
  },
  {
    id: "sol-usd",
    symbol: "SOL/USD",
    name: "Solana",
    category: "crypto",
  },
  {
    id: "bnb-usd",
    symbol: "BNB/USD",
    name: "BNB",
    category: "crypto",
  },
  {
    id: "xrp-usd",
    symbol: "XRP/USD",
    name: "XRP",
    category: "crypto",
  },
  {
    id: "ada-usd",
    symbol: "ADA/USD",
    name: "Cardano",
    category: "crypto",
  },
  {
    id: "doge-usd",
    symbol: "DOGE/USD",
    name: "Dogecoin",
    category: "crypto",
  },
  {
    id: "avax-usd",
    symbol: "AVAX/USD",
    name: "Avalanche",
    category: "crypto",
  },
  {
    id: "ltc-usd",
    symbol: "LTC/USD",
    name: "Litecoin",
    category: "crypto",
  },
  {
    id: "eur-usd",
    symbol: "EUR/USD",
    name: "Euro / US Dollar",
    category: "forex",
  },
  {
    id: "gbp-usd",
    symbol: "GBP/USD",
    name: "British Pound / US Dollar",
    category: "forex",
  },
  {
    id: "usd-jpy",
    symbol: "USD/JPY",
    name: "US Dollar / Japanese Yen",
    category: "forex",
  },
  {
    id: "aud-usd",
    symbol: "AUD/USD",
    name: "Australian Dollar / US Dollar",
    category: "forex",
  },
  {
    id: "usd-cad",
    symbol: "USD/CAD",
    name: "US Dollar / Canadian Dollar",
    category: "forex",
  },
  {
    id: "usd-chf",
    symbol: "USD/CHF",
    name: "US Dollar / Swiss Franc",
    category: "forex",
  },
  {
    id: "nzd-usd",
    symbol: "NZD/USD",
    name: "New Zealand Dollar / US Dollar",
    category: "forex",
  },
  {
    id: "eur-gbp",
    symbol: "EUR/GBP",
    name: "Euro / British Pound",
    category: "forex",
  },
].map(Object.freeze));

// 03. PROFESSIONAL CHART TIMEFRAMES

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

// 04. SERVER INSTANCE STORAGE

const cache = new Map();
const pendingRequests = new Map();

const usage = {
  day: new Date().toISOString().slice(0, 10),
  dailyCredits: 0,
  minuteReservations: [],
  blockedUntil: 0,
};

const diagnostics = {
  providerRequests: 0,
  successfulRequests: 0,
  failedRequests: 0,
  cacheHits: 0,
  sharedRequests: 0,
  rateLimitEvents: 0,
  lastSuccessfulRequestAt: null,
  lastFailedRequestAt: null,
};

// 05. STANDARD MARKET ERRORS

class MarketEngineError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "MarketEngineError";
    this.code = code;
  }
}

function marketError(code, message) {
  return new MarketEngineError(code, message);
}

function failure(error) {
  const known =
    error instanceof MarketEngineError;

  return {
    success: false,
    provider: LIVE_MARKET_CONFIG.provider,

    error: {
      code: known
        ? error.code
        : "MARKET_UNAVAILABLE",

      message: known
        ? error.message
        : "Market data is currently unavailable.",
    },
  };
}

// 06. SECURE PROVIDER CONFIGURATION

function getApiKey() {
  const key =
    process.env.TWELVE_DATA_API_KEY?.trim();

  if (!key) {
    throw marketError(
      "API_KEY_MISSING",
      "Market data provider is not configured."
    );
  }

  if (process.env.MARKET_DATA_MODE !== "live") {
    throw marketError(
      "LIVE_MODE_DISABLED",
      "Market data mode is disabled."
    );
  }

  return key;
}

// 07. ROLLING CREDIT WINDOWS

function resetCreditWindows() {
  const now = Date.now();

  const day =
    new Date(now).toISOString().slice(0, 10);

  if (usage.day !== day) {
    usage.day = day;
    usage.dailyCredits = 0;
  }

  usage.minuteReservations =
    usage.minuteReservations.filter(
      (entry) => entry.time > now - 60000
    );
}

function getMinuteCredits() {
  return usage.minuteReservations.reduce(
    (total, entry) => total + entry.cost,
    0
  );
}

function reserveCredits(cost = 1) {
  resetCreditWindows();

  if (!Number.isSafeInteger(cost) || cost < 1) {
    throw marketError(
      "INVALID_CREDIT_COST",
      "Invalid market request cost."
    );
  }

  if (Date.now() < usage.blockedUntil) {
    throw marketError(
      "PROVIDER_RATE_LIMIT",
      "Market provider is temporarily rate limited."
    );
  }

  if (
    getMinuteCredits() + cost >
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

  usage.minuteReservations.push({
    time: Date.now(),
    cost,
  });

  usage.dailyCredits += cost;
}

// 08. PROVIDER RATE LIMIT PROTECTION

function activateProviderCooldown(response) {
  const now = Date.now();

  let delay =
    LIVE_MARKET_CONFIG.providerCooldownMs;

  const retryAfter =
    response?.headers?.get("retry-after");

  if (retryAfter) {
    const seconds = Number(retryAfter);

    if (
      Number.isFinite(seconds) &&
      seconds >= 0
    ) {
      delay = Math.max(
        delay,
        seconds * 1000
      );
    } else {
      const retryDate = Date.parse(retryAfter);

      if (Number.isFinite(retryDate)) {
        delay = Math.max(
          delay,
          retryDate - now
        );
      }
    }
  }

  usage.blockedUntil = Math.max(
    usage.blockedUntil,
    now + delay
  );

  diagnostics.rateLimitEvents += 1;
}

// 09. SAFE NUMERIC UTILITIES

function numberOrNull(value) {
  if (
    typeof value !== "number" &&
    typeof value !== "string"
  ) return null;

  if (String(value).trim() === "") {
    return null;
  }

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

function nonNegativeNumber(value) {
  const number = numberOrNull(value);

  return number !== null && number >= 0
    ? number
    : null;
}

// 10. TIMESTAMP VALIDATION

function timestampFromProvider(value) {
  const number = numberOrNull(value);

  if (
    number === null ||
    number <= 0 ||
    number > Date.now() / 1000 + 60
  ) {
    return null;
  }

  return Math.floor(number);
}

function timestampToIso(timestamp) {
  return timestamp === null
    ? null
    : new Date(timestamp * 1000).toISOString();
}

function candleTimestamp(value) {
  if (typeof value !== "string") {
    return null;
  }

  const normalized =
    value.trim().replace(" ", "T");

  const utc =
    /^\d{4}-\d{2}-\d{2}$/.test(normalized)
      ? `${normalized}T00:00:00Z`
      : /(?:Z|[+-]\d{2}:\d{2})$/i.test(normalized)
        ? normalized
        : `${normalized}Z`;

  const milliseconds = Date.parse(utc);

  if (!Number.isFinite(milliseconds)) {
    return null;
  }

  return timestampFromProvider(
    Math.floor(milliseconds / 1000)
  );
}

// 11. MARKET FRESHNESS CLASSIFICATION

export function getQuoteFreshness(
  quote,
  now = Date.now()
) {
  if (
    !quote ||
    positiveNumber(quote.price) === null
  ) {
    return {
      freshness: "unavailable",
      ageSeconds: null,
      timestampVerified: false,
    };
  }

  // A daily candle timestamp is NOT
  // a verified last-price update timestamp.

  const timestamp =
    quote.priceTimestampVerified === true
      ? timestampFromProvider(
          quote.priceTimestamp
        )
      : null;

  if (timestamp === null) {
    return {
      freshness: "unknown",
      ageSeconds: null,
      timestampVerified: false,
    };
  }

  const ageSeconds = Math.max(
    0,
    Math.floor(now / 1000 - timestamp)
  );

  return {
    freshness:
      ageSeconds <= 60
        ? "recent"
        : ageSeconds <= 900
          ? "delayed"
          : "stale",

    ageSeconds,
    timestampVerified: true,
  };
}

// 12. RESPONSE CACHE FRESHNESS

function getFetchFreshness(
  fetchedAt,
  ttl
) {
  const timestamp = Date.parse(fetchedAt);

  if (!Number.isFinite(timestamp)) {
    return {
      fetchAgeSeconds: null,
      cacheFreshness: "unknown",
    };
  }

  const age = Math.max(
    0,
    Date.now() - timestamp
  );

  return {
    fetchAgeSeconds: Math.floor(age / 1000),

    cacheFreshness:
      age < ttl ? "within_ttl" : "expired",
  };
}

// 13. MARKET LOOKUP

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

// 14. CACHE MANAGEMENT

function pruneCache() {
  const now = Date.now();

  for (const [key, entry] of cache) {
    if (entry.expiresAt <= now) {
      cache.delete(key);
    }
  }

  while (
    cache.size >
    LIVE_MARKET_CONFIG.maxCacheEntries
  ) {
    cache.delete(
      cache.keys().next().value
    );
  }
}

// 15. SECURE PROVIDER REQUEST ENGINE

async function requestProvider(
  endpoint,
  parameters
) {
  const apiKey = getApiKey();

  if (
    !["quote", "time_series"].includes(endpoint)
  ) {
    throw marketError(
      "INVALID_ENDPOINT",
      "Unsupported market endpoint."
    );
  }

  reserveCredits(1);

  const url = new URL(
    `${API_BASE}/${endpoint}`
  );

  for (
    const [key, value] of
    Object.entries(parameters)
  ) {
    url.searchParams.set(
      key,
      String(value)
    );
  }

  url.searchParams.set(
    "apikey",
    apiKey
  );

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    LIVE_MARKET_CONFIG.requestTimeoutMs
  );

  diagnostics.providerRequests += 1;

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
      activateProviderCooldown(response);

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

    if (
      data.status === "error" ||
      Number(data.code) >= 400
    ) {
      if (Number(data.code) === 429) {
        activateProviderCooldown(response);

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

    diagnostics.successfulRequests += 1;

    diagnostics.lastSuccessfulRequestAt =
      new Date().toISOString();

    return data;

  } catch (error) {
    diagnostics.failedRequests += 1;

    diagnostics.lastFailedRequestAt =
      new Date().toISOString();

    if (error?.name === "AbortError") {
      throw marketError(
        "REQUEST_TIMEOUT",
        "Market provider request timed out."
      );
    }

    if (error instanceof MarketEngineError) {
      throw error;
    }

    // Never expose provider URL, API key,
    // raw network errors or internal stack traces.

    throw marketError(
      "NETWORK_ERROR",
      "Unable to connect to market provider."
    );

  } finally {
    clearTimeout(timeout);
  }
}

// 16. INTELLIGENT REQUEST CACHE

async function cachedRequest(
  key,
  ttl,
  loader
) {
  pruneCache();

  const existing = cache.get(key);

  if (
    existing &&
    existing.expiresAt > Date.now()
  ) {
    diagnostics.cacheHits += 1;

    // Move recently accessed entry
    // to the end of the cache.

    cache.delete(key);
    cache.set(key, existing);

    return {
      data: existing.data,
      fetchedAt: existing.fetchedAt,
      cached: true,
      sharedRequest: false,
    };
  }

  // Duplicate concurrent requests share
  // the same provider request.

  if (pendingRequests.has(key)) {
    diagnostics.sharedRequests += 1;

    const shared =
      await pendingRequests.get(key);

    return {
      ...shared,
      sharedRequest: true,
    };
  }

  const request = (async () => {
    const data = await loader();

    const fetchedAt =
      new Date().toISOString();

    cache.set(key, {
      data,
      fetchedAt,
      expiresAt: Date.now() + ttl,
    });

    pruneCache();

    return {
      data,
      fetchedAt,
      cached: false,
      sharedRequest: false,
    };
  })();

  pendingRequests.set(
    key,
    request
  );

  try {
    return await request;
  } finally {
    pendingRequests.delete(key);
  }
}

// 17. PROVIDER MARKET SESSION STATUS

function normalizeMarketSession(raw) {
  const marketOpen =
    typeof raw.is_market_open === "boolean"
      ? raw.is_market_open
      : null;

  return {
    marketOpen,

    marketSession:
      marketOpen === true
        ? "open"
        : marketOpen === false
          ? "closed"
          : "unknown",

    marketSessionSource:
      marketOpen === null
        ? null
        : "provider",
  };
}

// 18. PROFESSIONAL QUOTE NORMALIZATION

function normalizeQuote(raw, market) {
  if (
    typeof raw.symbol !== "string" ||
    raw.symbol.toUpperCase() !== market.symbol
  ) {
    throw marketError(
      "SYMBOL_MISMATCH",
      "Provider returned an unexpected market symbol."
    );
  }

  const price = positiveNumber(raw.close);

  if (price === null) {
    throw marketError(
      "INVALID_PRICE",
      "Provider returned an invalid market price."
    );
  }

  const open = positiveNumber(raw.open);
  const high = positiveNumber(raw.high);
  const low = positiveNumber(raw.low);

  const previousClose =
    positiveNumber(raw.previous_close);

  const change = numberOrNull(raw.change);

  const changePercent =
    numberOrNull(raw.percent_change);

  const periodTimestamp =
    timestampFromProvider(raw.timestamp);

  const [base, quote] =
    market.symbol.split("/");

  const session =
    normalizeMarketSession(raw);

  // Validate optional daily OHLC range.
  // Invalid optional values remain unavailable.

  const validRange =
    high !== null &&
    low !== null &&
    high >= low &&
    high >= price &&
    low <= price &&
    (
      open === null ||
      (high >= open && low <= open)
    );

  return {
    id: market.id,
    symbol: market.symbol,
    name: market.name,
    category: market.category,

    base,
    quote,
    currency: quote,

    price,

    open,
    high: validRange ? high : null,
    low: validRange ? low : null,
    previousClose,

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

    volume: nonNegativeNumber(raw.volume),

    ...session,

    // Daily statistics and price freshness
    // are deliberately separated.

    quoteInterval:
      LIVE_MARKET_CONFIG.quoteInterval,

    priceType: "provider_quote_close",

    periodTimestamp,

    periodStartedAt:
      timestampToIso(periodTimestamp),

    providerTimestamp: periodTimestamp,

    providerTimestampType:
      "quote_period_timestamp",

    // Do not treat the period start as
    // a verified last-price update time.

    priceTimestamp: null,
    priceTimestampVerified: false,

    timestamp: null,
    updatedAt: null,

    freshness: "unknown",
    ageSeconds: null,

    provider: LIVE_MARKET_CONFIG.provider,
    source: "twelve_data",
    status: "provider_data",

    isLive: false,
    synthetic: false,
    tradable: false,
  };
}

// 19. HISTORICAL CANDLE NORMALIZATION

function normalizeCandles(values) {
  if (!Array.isArray(values)) {
    throw marketError(
      "INVALID_CANDLES",
      "Provider returned invalid chart data."
    );
  }

  const unique = new Map();

  for (const item of values) {
    if (
      !item ||
      typeof item !== "object"
    ) continue;

    const time =
      candleTimestamp(item.datetime);

    const open =
      positiveNumber(item.open);

    const high =
      positiveNumber(item.high);

    const low =
      positiveNumber(item.low);

    const close =
      positiveNumber(item.close);

    const volume =
      nonNegativeNumber(item.volume);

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
      volume,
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

// 20. ACTUAL PROVIDER MARKET QUOTE

export async function getLiveQuote(identifier) {
  try {
    getApiKey();

    const market =
      requireMarket(identifier);

    const result = await cachedRequest(
      `quote:v2:${market.symbol}`,

      LIVE_MARKET_CONFIG.quoteCacheMs,

      async () => {
        const raw = await requestProvider(
          "quote",
          {
            symbol: market.symbol,

            interval:
              LIVE_MARKET_CONFIG.quoteInterval,
          }
        );

        return normalizeQuote(
          raw,
          market
        );
      }
    );

    const freshness =
      getQuoteFreshness(result.data);

    const fetchFreshness =
      getFetchFreshness(
        result.fetchedAt,
        LIVE_MARKET_CONFIG.quoteCacheMs
      );

    return {
      success: true,

      provider:
        LIVE_MARKET_CONFIG.provider,

      mode: "provider_data",

      cached: result.cached,
      sharedRequest: result.sharedRequest,
      fetchedAt: result.fetchedAt,

      data: {
        ...result.data,
        ...freshness,
        ...fetchFreshness,
      },
    };

  } catch (error) {
    return failure(error);
  }
}

// 21. MULTI-MARKET QUOTE ENGINE

export async function getLiveQuotes(
  identifiers = []
) {
  if (!Array.isArray(identifiers)) {
    return failure(
      marketError(
        "INVALID_MARKETS",
        "Market identifiers must be an array."
      )
    );
  }

  if (
    identifiers.length < 1 ||
    identifiers.length >
      LIVE_MARKET_CONFIG.maxMarketsPerRequest
  ) {
    return failure(
      marketError(
        "INVALID_MARKET_COUNT",
        "Select between one and four markets."
      )
    );
  }

  // Normalize aliases before deduplication.

  const markets = [
    ...new Set(
      identifiers.map((identifier) => {
        const market =
          getLiveMarket(identifier);

        return market?.id ||
          String(identifier)
            .trim()
            .toLowerCase();
      })
    ),
  ];

  const results = await Promise.all(
    markets.map(getLiveQuote)
  );

  const quotes = results
    .filter((result) => result.success)
    .map((result) => ({
      ...result.data,

      cached: result.cached,

      sharedRequest:
        result.sharedRequest,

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

    partial:
      quotes.length > 0 &&
      errors.length > 0,

    provider:
      LIVE_MARKET_CONFIG.provider,

    mode: "provider_data",

    requestedMarkets: markets.length,
    returnedMarkets: quotes.length,

    cachedMarkets: quotes.filter(
      (quote) => quote.cached
    ).length,

    data: quotes,
    errors,
  };
}

// 22. PROFESSIONAL HISTORICAL CHART ENGINE

export async function getLiveCandles(
  identifier,
  timeframe = "1h",
  limit = 100
) {
  try {
    getApiKey();

    const market =
      requireMarket(identifier);

    if (
      !Object.hasOwn(
        LIVE_TIMEFRAMES,
        timeframe
      )
    ) {
      throw marketError(
        "INVALID_TIMEFRAME",
        "Unsupported chart timeframe."
      );
    }

    const interval =
      LIVE_TIMEFRAMES[timeframe];

    const outputSize = Number(limit);

    if (
      !Number.isInteger(outputSize) ||
      outputSize < 10 ||
      outputSize >
        LIVE_MARKET_CONFIG.maxCandles
    ) {
      throw marketError(
        "INVALID_CANDLE_LIMIT",
        "Chart size must be between 10 and 200."
      );
    }

    const key =
      `candles:v2:${market.symbol}:${interval}:${outputSize}`;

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

        if (
          raw.meta?.interval &&
          raw.meta.interval !== interval
        ) {
          throw marketError(
            "INTERVAL_MISMATCH",
            "Provider returned an unexpected chart interval."
          );
        }

        return normalizeCandles(
          raw.values
        ).slice(-outputSize);
      }
    );

    const candles = result.data;

    const first = candles[0];

    const last =
      candles[candles.length - 1];

    return {
      success: true,

      provider:
        LIVE_MARKET_CONFIG.provider,

      mode: "provider_data",

      marketId: market.id,
      symbol: market.symbol,
      category: market.category,

      timeframe,
      interval,

      cached: result.cached,

      sharedRequest:
        result.sharedRequest,

      fetchedAt: result.fetchedAt,

      ...getFetchFreshness(
        result.fetchedAt,
        LIVE_MARKET_CONFIG.candleCacheMs
      ),

      firstCandleAt:
        timestampToIso(first.time),

      lastCandleAt:
        timestampToIso(last.time),

      requestedCandles: outputSize,
      returnedCandles: candles.length,

      volumeAvailable: candles.some(
        (candle) => candle.volume !== null
      ),

      lastCandleMayBeIncomplete: true,

      synthetic: false,
      isLive: false,

      data: candles,
    };

  } catch (error) {
    return failure(error);
  }
}

// 23. ENGINE CONNECTION STATUS

export function getLiveMarketEngineStatus() {
  resetCreditWindows();
  pruneCache();

  const configured = Boolean(
    process.env.TWELVE_DATA_API_KEY?.trim()
  );

  const enabled =
    process.env.MARKET_DATA_MODE === "live";

  const minuteUsed = getMinuteCredits();

  const rateLimited =
    Date.now() < usage.blockedUntil;

  return {
    version:
      LIVE_MARKET_CONFIG.version,

    provider:
      LIVE_MARKET_CONFIG.provider,

    configured,
    enabled,

    ready: configured && enabled,

    connectionVerified:
      configured &&
      enabled &&
      Boolean(
        diagnostics.lastSuccessfulRequestAt
      ),

    lastSuccessfulRequestAt:
      diagnostics.lastSuccessfulRequestAt,

    lastFailedRequestAt:
      diagnostics.lastFailedRequestAt,

    supportedMarkets:
      LIVE_MARKETS.length,

    cryptoMarkets: LIVE_MARKETS.filter(
      (market) =>
        market.category === "crypto"
    ).length,

    forexMarkets: LIVE_MARKETS.filter(
      (market) =>
        market.category === "forex"
    ).length,

    creditUsage: {
      scope: "local_server_instance",

      minuteUsed,

      minuteLimit:
        LIVE_MARKET_CONFIG.minuteCreditLimit,

      minuteRemaining: Math.max(
        0,
        LIVE_MARKET_CONFIG.minuteCreditLimit -
          minuteUsed
      ),

      dailyUsed: usage.dailyCredits,

      dailyLimit:
        LIVE_MARKET_CONFIG.dailyCreditLimit,

      dailyRemaining: Math.max(
        0,
        LIVE_MARKET_CONFIG.dailyCreditLimit -
          usage.dailyCredits
      ),

      dailyWindow: "UTC",

      globallyEnforced: false,
    },

    cacheEntries: cache.size,

    pendingRequests:
      pendingRequests.size,

    diagnostics: {
      ...diagnostics,
    },

    rateLimited,

    rateLimitUntil:
      rateLimited
        ? new Date(
            usage.blockedUntil
          ).toISOString()
        : null,

    websocketEnabled: false,
    streamingEnabled: false,

    publicDistributionEnabled: false,
    realTradingEnabled: false,
  };
}

// ============================================
// END — SPL TRADEX PRO
// ADVANCED MARKET DATA ENGINE V2.0
// ============================================

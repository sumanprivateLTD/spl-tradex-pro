
import "server-only";

import { NextResponse } from "next/server";

import {
  getSecureAccountAccess,
} from "@/lib/supabase/server";

import {
  getLiveMarket,
  getLiveCandles,
  getLiveMarketEngineStatus,
  LIVE_TIMEFRAMES,
  LIVE_MARKET_CONFIG,
} from "@/lib/live-market-engine";

// ==========================================
// SPL TRADEX PRO
// ADVANCED SECURE CANDLESTICK API
// VERSION 3.0.0
// MANDATORY TOTP & AAL2 AUTHORIZATION
// ==========================================

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export const revalidate = 0;

// ==========================================
// 01. API CONFIGURATION
// ==========================================

const CONFIG = Object.freeze({
  version: "3.0.0",

  provider: "Twelve Data",

  source: "twelve_data",

  defaultMarket: "btc-usd",

  defaultTimeframe: "1h",

  defaultLimit: 100,

  minimumLimit: 10,

  maximumLimit: 200,

  maximumQueryLength: 256,

  maximumFutureSeconds: 60,

  mandatoryMfa: true,

  requiredAssuranceLevel: "aal2",

  privateTesterAccess: true,

  publicDistributionEnabled: false,

  streamingEnabled: false,

  realTradingEnabled: false,
});

// ==========================================
// 02. PROVIDER RATE LIMIT CODES
// ==========================================

const RATE_LIMIT_CODES = new Set([
  "MINUTE_LIMIT",

  "DAILY_LIMIT",

  "PROVIDER_RATE_LIMIT",
]);

// ==========================================
// 03. SECURE RESPONSE ENGINE
// ==========================================

function respond(
  payload,
  status = 200,
  headers = {}
) {
  return NextResponse.json(
    payload,
    {
      status,

      headers: {
        ...headers,

        "Cache-Control":
          "private, no-store, max-age=0, must-revalidate",

        "Pragma":
          "no-cache",

        "Expires":
          "0",

        "X-Content-Type-Options":
          "nosniff",

        "X-Frame-Options":
          "DENY",

        "X-Robots-Tag":
          "noindex, nofollow, noarchive",

        "Referrer-Policy":
          "no-referrer",

        "Vary":
          "Cookie",
      },
    }
  );
}

// ==========================================
// 04. STANDARD ERROR RESPONSE
// ==========================================

function fail(
  code,
  message,
  status = 500,
  headers = {},
  details = {}
) {
  return respond(
    {
      success: false,

      version: CONFIG.version,

      error: {
        ...details,

        code,

        message,
      },
    },

    status,

    headers
  );
}

// ==========================================
// 05. UUID VALIDATION
// ==========================================

function isValidUuid(value) {
  return (
    typeof value === "string" &&

    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value
    )
  );
}

// ==========================================
// 06. PRIVATE TESTER ALLOWLIST
// ==========================================

function getPrivateTesterIds() {
  const raw =
    process.env.MARKET_TEST_USER_IDS ??
    "";

  const entries = raw
    .split(",")
    .map(
      (value) =>
        value.trim().toLowerCase()
    )
    .filter(Boolean);

  if (
    entries.length === 0 ||

    entries.some(
      (value) =>
        !isValidUuid(value)
    )
  ) {
    return null;
  }

  return new Set(entries);
}

// ==========================================
// 07. INDEPENDENT SERVER AUTHORIZATION
//
// Never trust browser security flags.
// Never rely exclusively on root proxy.
// ==========================================

async function authorizeRequest() {
  const decision =
    await getSecureAccountAccess();

  if (
    decision.success !== true ||

    decision.allowed !== true
  ) {
    return {
      authorized: false,

      status:
        decision.error?.status ?? 503,

      code:
        decision.error?.code ??
        "AUTHORIZATION_UNAVAILABLE",

      message:
        decision.error?.message ??
        "Account security could not be verified.",

      requiredAction:
        decision.requiredAction ??
        "retry",

      requiredPath:
        decision.requiredPath ??
        null,
    };
  }

  const account =
    decision.account;

  if (
    account?.authenticated !== true ||

    account.canAccessAccount !== true ||

    account.emailVerified !== true ||

    account.authenticatorEnabled !== true ||

    account.mfaVerified !== true ||

    account.assuranceLevel !== "aal2" ||

    !isValidUuid(account.userId)
  ) {
    return {
      authorized: false,

      status: 503,

      code: "SECURITY_STATE_INVALID",

      message:
        "Account security could not be confirmed.",
    };
  }

  const allowedIds =
    getPrivateTesterIds();

  if (!allowedIds) {
    return {
      authorized: false,

      status: 503,

      code: "PRIVATE_ACCESS_NOT_CONFIGURED",

      message:
        "Private market testing is not configured.",
    };
  }

  if (
    !allowedIds.has(
      account.userId.toLowerCase()
    )
  ) {
    return {
      authorized: false,

      status: 403,

      code: "PRIVATE_MARKET_ACCESS_REQUIRED",

      message:
        "Chart data is restricted to authorized testers.",
    };
  }

  return {
    authorized: true,
  };
}

// ==========================================
// 08. STRICT REQUEST VALIDATION
// ==========================================

function parseQuery(url) {
  if (
    url.search.length >
    CONFIG.maximumQueryLength
  ) {
    return {
      valid: false,

      message:
        "Chart query is too long.",
    };
  }

  const searchParams =
    url.searchParams;

  const allowedParameters =
    new Set([
      "market",

      "timeframe",

      "limit",
    ]);

  for (
    const key of
    searchParams.keys()
  ) {
    if (
      !allowedParameters.has(key)
    ) {
      return {
        valid: false,

        message:
          "Unsupported query parameter.",
      };
    }

    if (
      searchParams.getAll(key).length > 1
    ) {
      return {
        valid: false,

        message:
          "Duplicate parameters are not allowed.",
      };
    }
  }

  const identifier =
    searchParams.get("market") ??
    CONFIG.defaultMarket;

  const timeframe =
    searchParams.get("timeframe") ??
    CONFIG.defaultTimeframe;

  const rawLimit =
    searchParams.get("limit") ??
    String(CONFIG.defaultLimit);

  if (
    !/^[a-zA-Z0-9/-]{1,32}$/.test(
      identifier
    )
  ) {
    return {
      valid: false,

      message:
        "Invalid market identifier.",
    };
  }

  const market =
    getLiveMarket(identifier);

  if (!market?.id) {
    return {
      valid: false,

      message:
        "Unsupported market instrument.",
    };
  }

  if (
    !Object.hasOwn(
      LIVE_TIMEFRAMES,
      timeframe
    )
  ) {
    return {
      valid: false,

      message:
        "Unsupported chart timeframe.",
    };
  }

  if (
    !/^\d{1,3}$/.test(rawLimit)
  ) {
    return {
      valid: false,

      message:
        "Invalid candle limit.",
    };
  }

  const limit =
    Number(rawLimit);

  if (
    !Number.isSafeInteger(limit) ||

    limit < CONFIG.minimumLimit ||

    limit > CONFIG.maximumLimit
  ) {
    return {
      valid: false,

      message:
        "Candle limit must be between 10 and 200.",
    };
  }

  return {
    valid: true,

    market,

    timeframe,

    interval:
      LIVE_TIMEFRAMES[timeframe],

    limit,
  };
}

// ==========================================
// 09. PROVIDER RESPONSE IDENTITY
//
// Ensure the returned chart belongs
// to the exact requested instrument.
// ==========================================

function validateProviderResponse(
  result,
  parsed
) {
  return Boolean(
    result?.success === true &&

    result.provider ===
      CONFIG.provider &&

    result.mode ===
      "provider_data" &&

    result.synthetic === false &&

    result.marketId ===
      parsed.market.id &&

    result.symbol ===
      parsed.market.symbol &&

    result.timeframe ===
      parsed.timeframe &&

    result.interval ===
      parsed.interval &&

    Array.isArray(result.data)
  );
}

// ==========================================
// 10. NUMBER VALIDATION
// ==========================================

function isPositiveNumber(value) {
  return (
    typeof value === "number" &&

    Number.isFinite(value) &&

    value > 0
  );
}

function isNonNegativeNumber(value) {
  return (
    typeof value === "number" &&

    Number.isFinite(value) &&

    value >= 0
  );
}

// ==========================================
// 11. CANDLE TIMESTAMP VALIDATION
// ==========================================

function isValidCandleTimestamp(
  timestamp,
  now
) {
  return (
    Number.isSafeInteger(timestamp) &&

    timestamp > 0 &&

    timestamp <=
      now +
      CONFIG.maximumFutureSeconds
  );
}

// ==========================================
// 12. ADVANCED OHLC VALIDATION
//
// Reject impossible prices.
// Reject invalid timestamps.
// Never generate replacement candles.
// ==========================================

function normalizeCandle(
  item,
  now
) {
  if (
    !item ||

    typeof item !== "object"
  ) {
    return null;
  }

  const {
    time,

    open,

    high,

    low,

    close,

    volume,
  } = item;

  if (
    !isValidCandleTimestamp(
      time,
      now
    )
  ) {
    return null;
  }

  if (
    ![
      open,

      high,

      low,

      close,
    ].every(isPositiveNumber)
  ) {
    return null;
  }

  if (
    high < low ||

    high < open ||

    high < close ||

    low > open ||

    low > close
  ) {
    return null;
  }

  return {
    time,

    open,

    high,

    low,

    close,

    volume:
      isNonNegativeNumber(volume)
        ? volume
        : null,
  };
}

// ==========================================
// 13. DUPLICATE CANDLE VALIDATION
// ==========================================

function candlesMatch(first, second) {
  return (
    first.time === second.time &&

    first.open === second.open &&

    first.high === second.high &&

    first.low === second.low &&

    first.close === second.close &&

    first.volume === second.volume
  );
}

// ==========================================
// 14. CHART DATA NORMALIZATION
//
// Sort chronologically.
// Remove identical duplicates.
// Reject conflicting duplicate candles.
// ==========================================

function normalizeChartData(
  records,
  limit
) {
  const unique = new Map();

  const conflicts = new Set();

  const now =
    Math.floor(Date.now() / 1000);

  let invalidRecords = 0;

  let duplicateRecords = 0;

  if (!Array.isArray(records)) {
    return {
      candles: [],

      receivedRecords: 0,

      invalidRecords: 0,

      duplicateRecords: 0,

      conflictingTimestamps: 0,
    };
  }

  for (const item of records) {
    const candle =
      normalizeCandle(
        item,
        now
      );

    if (!candle) {
      invalidRecords += 1;

      continue;
    }

    if (
      conflicts.has(candle.time)
    ) {
      duplicateRecords += 1;

      continue;
    }

    const existing =
      unique.get(candle.time);

    if (existing) {
      duplicateRecords += 1;

      if (
        !candlesMatch(
          existing,
          candle
        )
      ) {
        unique.delete(candle.time);

        conflicts.add(candle.time);
      }

      continue;
    }

    unique.set(
      candle.time,
      candle
    );
  }

  const candles =
    [...unique.values()]
      .sort(
        (a, b) =>
          a.time - b.time
      )
      .slice(-limit);

  return {
    candles,

    receivedRecords:
      records.length,

    invalidRecords,

    duplicateRecords,

    conflictingTimestamps:
      conflicts.size,
  };
}

// ==========================================
// 15. SAFE ISO TIMESTAMP
// ==========================================

function timestampToIso(timestamp) {
  if (
    !Number.isSafeInteger(timestamp) ||

    timestamp <= 0
  ) {
    return null;
  }

  try {
    return new Date(
      timestamp * 1000
    ).toISOString();
  } catch {
    return null;
  }
}

// ==========================================
// 16. FETCH TIMESTAMP NORMALIZATION
// ==========================================

function normalizeFetchedAt(value) {
  if (
    typeof value !== "string" &&

    typeof value !== "number"
  ) {
    return null;
  }

  let timestamp =
    typeof value === "number"
      ? value
      : Date.parse(value);

  if (
    typeof value === "number" &&

    timestamp < 1e12
  ) {
    timestamp *= 1000;
  }

  if (
    !Number.isFinite(timestamp) ||

    timestamp <= 0 ||

    timestamp > Date.now() + 60000
  ) {
    return null;
  }

  try {
    return new Date(
      timestamp
    ).toISOString();
  } catch {
    return null;
  }
}

// ==========================================
// 17. CACHE FRESHNESS
//
// A recently fetched historical candle
// is not necessarily a live market price.
// ==========================================

function getCacheFreshness(fetchedAt) {
  if (!fetchedAt) {
    return {
      fetchAgeSeconds: null,

      cacheFreshness: "unknown",
    };
  }

  const timestamp =
    Date.parse(fetchedAt);

  const ttl =
    Number(
      LIVE_MARKET_CONFIG.candleCacheMs
    );

  if (
    !Number.isFinite(timestamp) ||

    !Number.isFinite(ttl) ||

    ttl <= 0
  ) {
    return {
      fetchAgeSeconds: null,

      cacheFreshness: "unknown",
    };
  }

  const ageMs =
    Math.max(
      0,

      Date.now() - timestamp
    );

  return {
    fetchAgeSeconds:
      Math.floor(ageMs / 1000),

    cacheFreshness:
      ageMs <= ttl
        ? "within_ttl"
        : "expired",
  };
}

// ==========================================
// 18. CHART SUMMARY ENGINE
// ==========================================

function buildChartSummary(candles) {
  if (!candles.length) {
    return null;
  }

  const first =
    candles[0];

  const last =
    candles[candles.length - 1];

  let high =
    first.high;

  let low =
    first.low;

  let totalVolume = 0;

  let completeVolume = true;

  for (const candle of candles) {
    high =
      Math.max(
        high,
        candle.high
      );

    low =
      Math.min(
        low,
        candle.low
      );

    if (candle.volume === null) {
      completeVolume = false;
    } else {
      totalVolume += candle.volume;
    }
  }

  const rawChangeAmount =
    last.close - first.open;

  const rawChangePercent =
    (
      rawChangeAmount /
      first.open
    ) * 100;

  const changeAmount =
    Number.isFinite(rawChangeAmount)
      ? rawChangeAmount
      : null;

  const changePercent =
    Number.isFinite(rawChangePercent)
      ? rawChangePercent
      : null;

  const volumeAvailable =
    completeVolume &&

    Number.isFinite(totalVolume);

  return {
    scope:
      "returned_chart_period",

    candleCount:
      candles.length,

    startTime:
      first.time,

    endTime:
      last.time,

    startAt:
      timestampToIso(first.time),

    endAt:
      timestampToIso(last.time),

    open:
      first.open,

    close:
      last.close,

    high,

    low,

    changeAmount,

    changePercent,

    direction:
      changeAmount === null
        ? "unknown"
        : changeAmount > 0
          ? "up"
          : changeAmount < 0
            ? "down"
            : "neutral",

    volume:
      volumeAvailable
        ? totalVolume
        : null,

    volumeAvailable,

    lastCandleMayBeIncomplete:
      true,
  };
}

// ==========================================
// 19. PROVIDER RETRY TIMING
// ==========================================

function getRetryAfterSeconds() {
  const engine =
    getLiveMarketEngineStatus();

  const raw =
    engine?.rateLimitUntil;

  if (
    raw === null ||

    raw === undefined
  ) {
    return 60;
  }

  let timestamp =
    typeof raw === "number"
      ? raw
      : Date.parse(raw);

  if (
    !Number.isFinite(timestamp)
  ) {
    return 60;
  }

  if (timestamp < 1e12) {
    timestamp *= 1000;
  }

  return Math.max(
    60,

    Math.ceil(
      (timestamp - Date.now()) /
      1000
    )
  );
}

// ==========================================
// 20. PROVIDER ERROR HANDLING
// ==========================================

function handleProviderFailure(result) {
  const code =
    result?.error?.code;

  if (
    RATE_LIMIT_CODES.has(code)
  ) {
    const dailyLimit =
      code === "DAILY_LIMIT";

    return fail(
      "MARKET_RATE_LIMIT",

      dailyLimit
        ? "Daily market data allowance reached."
        : "Market refresh limit reached. Try again later.",

      429,

      dailyLimit
        ? {}
        : {
            "Retry-After":
              String(
                getRetryAfterSeconds()
              ),
          }
    );
  }

  return fail(
    "CHART_DATA_UNAVAILABLE",

    "Unable to retrieve historical chart data.",

    503
  );
}

// ==========================================
// 21. CHART DELIVERY STATUS
// ==========================================

function getDeliveryStatus(result) {
  if (result.cached === true) {
    return "cached";
  }

  if (result.sharedRequest === true) {
    return "shared_or_provider";
  }

  return "provider_response";
}

// ==========================================
// 22. SECURE HISTORICAL CANDLES ENDPOINT
// ==========================================

export async function GET(request) {
  const startedAt =
    Date.now();

  try {
    // ======================================
    // A. CROSS-SITE REQUEST PROTECTION
    // ======================================

    if (
      request.headers.get(
        "sec-fetch-site"
      ) === "cross-site"
    ) {
      return fail(
        "CROSS_SITE_REQUEST_DENIED",

        "Cross-site requests are not allowed.",

        403
      );
    }

    // ======================================
    // B. INDEPENDENT MFA AUTHORIZATION
    // ======================================

    const authorization =
      await authorizeRequest();

    if (
      authorization.authorized !== true
    ) {
      const details = {};

      if (
        authorization.requiredAction
      ) {
        details.requiredAction =
          authorization.requiredAction;
      }

      if (
        authorization.requiredPath
      ) {
        details.requiredPath =
          authorization.requiredPath;
      }

      return fail(
        authorization.code,

        authorization.message,

        authorization.status,

        {},

        details
      );
    }

    // ======================================
    // C. VALIDATE CHART QUERY
    // ======================================

    const url =
      new URL(request.url);

    const parsed =
      parseQuery(url);

    if (!parsed.valid) {
      return fail(
        "INVALID_CHART_QUERY",

        parsed.message,

        400
      );
    }

    // ======================================
    // D. VERIFY PROVIDER AVAILABILITY
    // ======================================

    const engine =
      getLiveMarketEngineStatus();

    if (engine.ready !== true) {
      return fail(
        "MARKET_PROVIDER_UNAVAILABLE",

        "Market data provider is not configured.",

        503
      );
    }

    // ======================================
    // E. FETCH ACTUAL HISTORICAL DATA
    // ======================================

    const result =
      await getLiveCandles(
        parsed.market.id,

        parsed.timeframe,

        parsed.limit
      );

    if (
      result?.success !== true
    ) {
      return handleProviderFailure(
        result
      );
    }

    // ======================================
    // F. VERIFY PROVIDER RESPONSE
    // ======================================

    if (
      !validateProviderResponse(
        result,
        parsed
      )
    ) {
      return fail(
        "INVALID_PROVIDER_RESPONSE",

        "Chart provider response could not be validated.",

        503
      );
    }

    // ======================================
    // G. NORMALIZE OHLC CANDLES
    // ======================================

    const normalized =
      normalizeChartData(
        result.data,

        parsed.limit
      );

    const candles =
      normalized.candles;

    if (candles.length === 0) {
      return fail(
        "EMPTY_CHART",

        "No valid chart candles are available.",

        503
      );
    }

    // ======================================
    // H. GENERATE CHART SUMMARY
    // ======================================

    const summary =
      buildChartSummary(
        candles
      );

    const first =
      candles[0];

    const last =
      candles[candles.length - 1];

    const partial =
      candles.length < parsed.limit ||

      normalized.invalidRecords > 0 ||

      normalized.conflictingTimestamps > 0;

    // ======================================
    // I. FETCH CACHE METADATA
    // ======================================

    const fetchedAt =
      normalizeFetchedAt(
        result.fetchedAt
      );

    const cacheMetadata =
      getCacheFreshness(
        fetchedAt
      );

    const [
      baseCurrency,

      quoteCurrency,
    ] = parsed.market.symbol.split("/");

    // ======================================
    // J. SECURE CHART RESPONSE
    // ======================================

    return respond({
      success: true,

      version:
        CONFIG.version,

      engineVersion:
        LIVE_MARKET_CONFIG.version,

      provider:
        CONFIG.provider,

      source:
        CONFIG.source,

      mode:
        "provider_data",

      connectionStatus:
        partial
          ? "partial"
          : "connected",

      deliveryStatus:
        getDeliveryStatus(result),

      partial,

      market: {
        id:
          parsed.market.id,

        symbol:
          parsed.market.symbol,

        name:
          parsed.market.name ??
          parsed.market.symbol,

        category:
          parsed.market.category,

        base:
          baseCurrency,

        quote:
          quoteCurrency,

        currency:
          quoteCurrency,
      },

      timeframe:
        parsed.timeframe,

      interval:
        parsed.interval,

      requestedCandles:
        parsed.limit,

      returnedCandles:
        candles.length,

      firstCandleAt:
        timestampToIso(first.time),

      lastCandleAt:
        timestampToIso(last.time),

      cached:
        result.cached === true,

      sharedRequest:
        result.sharedRequest === true,

      fetchedAt,

      ...cacheMetadata,

      generatedAt:
        new Date().toISOString(),

      processingTimeMs:
        Math.max(
          0,

          Date.now() - startedAt
        ),

      refreshIntervalSeconds:
        LIVE_MARKET_CONFIG.candleCacheMs /
        1000,

      timezone:
        "UTC",

      timestampUnit:
        "seconds",

      timestampType:
        "candle_period_start",

      priceType:
        "historical_ohlc",

      volumeAvailable:
        summary.volumeAvailable,

      lastCandleMayBeIncomplete:
        true,

      authorization: {
        authenticated: true,

        emailVerified: true,

        authenticatorVerified: true,

        assuranceLevel: "aal2",

        privateTester: true,
      },

      validation: {
        providerIdentityValidated:
          true,

        ohlcValidated:
          true,

        timestampValidated:
          true,

        chronologicalOrder:
          true,

        duplicateTimestampsRemoved:
          true,

        receivedRecords:
          normalized.receivedRecords,

        invalidRecords:
          normalized.invalidRecords,

        duplicateRecords:
          normalized.duplicateRecords,

        conflictingTimestamps:
          normalized.conflictingTimestamps,

        syntheticCandlesGenerated:
          false,

        missingPeriodsFilled:
          false,
      },

      synthetic:
        false,

      isLive:
        false,

      tradable:
        false,

      streamingEnabled:
        false,

      publicDistributionEnabled:
        false,

      realTradingEnabled:
        false,

      summary,

      data:
        candles,
    });

  } catch {
    // Never expose credentials,
    // authentication tokens or stack traces.

    return fail(
      "INTERNAL_CHART_ERROR",

      "Chart service is temporarily unavailable.",

      500
    );
  }
}

// ==========================================
// 23. UNSUPPORTED HTTP METHODS
// ==========================================

function methodNotAllowed() {
  return fail(
    "METHOD_NOT_ALLOWED",

    "Only GET requests are supported.",

    405,

    {
      Allow: "GET",
    }
  );
}

export const POST =
  methodNotAllowed;

export const PUT =
  methodNotAllowed;

export const PATCH =
  methodNotAllowed;

export const DELETE =
  methodNotAllowed;

export const OPTIONS =
  methodNotAllowed;

export const HEAD =
  methodNotAllowed;

// ==========================================
// END — SPL TRADEX PRO
// SECURE CANDLESTICK API V3.0.0
// ==========================================

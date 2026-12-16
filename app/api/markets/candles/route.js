
import "server-only";

import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

import {
  getLiveMarket,
  getLiveCandles,
  getLiveMarketEngineStatus,
  LIVE_TIMEFRAMES,
  LIVE_MARKET_CONFIG,
} from "@/lib/live-market-engine";

// SPL TRADEX PRO
// ADVANCED HISTORICAL CANDLESTICK API V1.0
// REAL CRYPTO AND FOREX CHART DATA

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONFIG = Object.freeze({
  version: "1.0.0",
  defaultMarket: "btc-usd",
  defaultTimeframe: "1h",
  defaultLimit: 100,
  minimumLimit: 10,
  maximumLimit: 200,
  publicDistributionEnabled: false,
  streamingEnabled: false,
  realTradingEnabled: false,
});

const RATE_LIMIT_CODES = new Set([
  "MINUTE_LIMIT",
  "DAILY_LIMIT",
  "PROVIDER_RATE_LIMIT",
]);

// SECURE RESPONSE ENGINE

function respond(payload, status = 200, headers = {}) {
  return NextResponse.json(payload, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
      ...headers,
    },
  });
}

function fail(code, message, status, headers = {}) {
  return respond(
    {
      success: false,
      error: {
        code,
        message,
      },
    },
    status,
    headers
  );
}

// PRIVATE TESTER AUTHORIZATION

async function authorizeRequest() {
  const allowedIds = new Set(
    String(process.env.MARKET_TEST_USER_IDS || "")
      .split(",")
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean)
  );

  if (!allowedIds.size) {
    return {
      authorized: false,
      status: 503,
      code: "PRIVATE_ACCESS_NOT_CONFIGURED",
      message: "Private market testing is not configured.",
    };
  }

  try {
    const supabase = await getSupabaseServerClient();

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user || user.is_anonymous) {
      return {
        authorized: false,
        status: 401,
        code: "AUTHENTICATION_REQUIRED",
        message: "Sign in to access chart data.",
      };
    }

    if (!user.email_confirmed_at) {
      return {
        authorized: false,
        status: 403,
        code: "EMAIL_VERIFICATION_REQUIRED",
        message: "Verify your email address first.",
      };
    }

    if (!allowedIds.has(user.id.toLowerCase())) {
      return {
        authorized: false,
        status: 403,
        code: "PRIVATE_MARKET_ACCESS_REQUIRED",
        message: "Chart data is restricted to authorized testers.",
      };
    }

    const {
      data: assurance,
      error: assuranceError,
    } = await supabase.auth.mfa
      .getAuthenticatorAssuranceLevel();

    if (
      assuranceError ||
      !["aal1", "aal2"].includes(assurance?.currentLevel)
    ) {
      return {
        authorized: false,
        status: 503,
        code: "SESSION_VERIFICATION_FAILED",
        message: "Unable to verify session security.",
      };
    }

    if (
      assurance.nextLevel === "aal2" &&
      assurance.currentLevel !== "aal2"
    ) {
      return {
        authorized: false,
        status: 403,
        code: "MFA_REQUIRED",
        message: "Complete multi-factor authentication.",
      };
    }

    return {
      authorized: true,
    };
  } catch {
    return {
      authorized: false,
      status: 503,
      code: "AUTH_SERVICE_UNAVAILABLE",
      message: "Authentication service is unavailable.",
    };
  }
}

// REQUEST VALIDATION

function parseQuery(searchParams) {
  const allowedParameters = new Set([
    "market",
    "timeframe",
    "limit",
  ]);

  for (const key of searchParams.keys()) {
    if (!allowedParameters.has(key)) {
      return {
        valid: false,
        message: "Unsupported query parameter.",
      };
    }

    if (searchParams.getAll(key).length > 1) {
      return {
        valid: false,
        message: "Duplicate parameters are not allowed.",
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

  if (!/^[a-zA-Z0-9/-]{1,32}$/.test(identifier)) {
    return {
      valid: false,
      message: "Invalid market identifier.",
    };
  }

  const market = getLiveMarket(identifier);

  if (!market) {
    return {
      valid: false,
      message: "Unsupported market instrument.",
    };
  }

  if (!Object.hasOwn(LIVE_TIMEFRAMES, timeframe)) {
    return {
      valid: false,
      message: "Unsupported chart timeframe.",
    };
  }

  if (!/^\d{1,3}$/.test(rawLimit)) {
    return {
      valid: false,
      message: "Invalid candle limit.",
    };
  }

  const limit = Number(rawLimit);

  if (
    !Number.isInteger(limit) ||
    limit < CONFIG.minimumLimit ||
    limit > CONFIG.maximumLimit
  ) {
    return {
      valid: false,
      message: "Candle limit must be between 10 and 200.",
    };
  }

  return {
    valid: true,
    market,
    timeframe,
    limit,
  };
}

// CHART DATA VALIDATION

function normalizeChartData(records) {
  if (!Array.isArray(records)) return [];

  const unique = new Map();
  const now = Math.floor(Date.now() / 1000);

  for (const item of records) {
    if (!item || typeof item !== "object") {
      continue;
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
      !Number.isSafeInteger(time) ||
      time <= 0 ||
      time > now + 60
    ) {
      continue;
    }

    if (
      ![open, high, low, close].every(
        (value) =>
          typeof value === "number" &&
          Number.isFinite(value) &&
          value > 0
      )
    ) {
      continue;
    }

    if (
      high < Math.max(open, close, low) ||
      low > Math.min(open, close, high)
    ) {
      continue;
    }

    unique.set(time, {
      time,
      open,
      high,
      low,
      close,
      volume:
        typeof volume === "number" &&
        Number.isFinite(volume) &&
        volume >= 0
          ? volume
          : null,
    });
  }

  return [...unique.values()].sort(
    (a, b) => a.time - b.time
  );
}

// CHART SUMMARY ENGINE

function buildChartSummary(candles) {
  if (!candles.length) return null;

  const first = candles[0];
  const last = candles[candles.length - 1];

  let high = first.high;
  let low = first.low;
  let totalVolume = 0;
  let completeVolume = true;

  for (const candle of candles) {
    high = Math.max(high, candle.high);
    low = Math.min(low, candle.low);

    if (candle.volume === null) {
      completeVolume = false;
    } else {
      totalVolume += candle.volume;
    }
  }

  const changeAmount = last.close - first.open;

  const changePercent =
    (changeAmount / first.open) * 100;

  return {
    scope: "returned_chart_period",

    candleCount: candles.length,

    startTime: first.time,
    endTime: last.time,

    startAt: new Date(
      first.time * 1000
    ).toISOString(),

    endAt: new Date(
      last.time * 1000
    ).toISOString(),

    open: first.open,
    close: last.close,

    high,
    low,

    changeAmount,
    changePercent,

    direction:
      changeAmount > 0
        ? "up"
        : changeAmount < 0
          ? "down"
          : "neutral",

    volume:
      completeVolume &&
      Number.isFinite(totalVolume)
        ? totalVolume
        : null,

    volumeAvailable: completeVolume,

    lastCandleMayBeIncomplete: true,
  };
}

// SECURE HISTORICAL CANDLES ENDPOINT

export async function GET(request) {
  try {
    if (
      request.headers.get("sec-fetch-site") === "cross-site"
    ) {
      return fail(
        "CROSS_SITE_REQUEST_DENIED",
        "Cross-site requests are not allowed.",
        403
      );
    }

    const authorization = await authorizeRequest();

    if (!authorization.authorized) {
      return fail(
        authorization.code,
        authorization.message,
        authorization.status
      );
    }

    const engine = getLiveMarketEngineStatus();

    if (!engine.ready) {
      return fail(
        "MARKET_PROVIDER_UNAVAILABLE",
        "Market data provider is not configured.",
        503
      );
    }

    const url = new URL(request.url);

    const parsed = parseQuery(url.searchParams);

    if (!parsed.valid) {
      return fail(
        "INVALID_CHART_QUERY",
        parsed.message,
        400
      );
    }

    // Fetch real provider OHLC data.

    const result = await getLiveCandles(
      parsed.market.id,
      parsed.timeframe,
      parsed.limit
    );

    if (!result.success) {
      const code = result.error?.code;

      if (RATE_LIMIT_CODES.has(code)) {
        const dailyLimit = code === "DAILY_LIMIT";

        return fail(
          "MARKET_RATE_LIMIT",
          dailyLimit
            ? "Daily market data allowance reached."
            : "Market refresh limit reached. Try again later.",
          429,
          dailyLimit
            ? {}
            : { "Retry-After": "60" }
        );
      }

      return fail(
        "CHART_DATA_UNAVAILABLE",
        "Unable to retrieve historical chart data.",
        503
      );
    }

    const candles = normalizeChartData(
      result.data
    ).slice(-parsed.limit);

    if (!candles.length) {
      return fail(
        "EMPTY_CHART",
        "No valid chart candles are available.",
        503
      );
    }

    const summary = buildChartSummary(candles);

    return respond({
      success: true,

      version: CONFIG.version,

      provider: "Twelve Data",
      source: "twelve_data",
      mode: "provider_data",

      connectionStatus: "connected",

      market: {
        id: parsed.market.id,
        symbol: parsed.market.symbol,
        name: parsed.market.name,
        category: parsed.market.category,
      },

      timeframe: parsed.timeframe,

      interval:
        LIVE_TIMEFRAMES[parsed.timeframe],

      requestedCandles: parsed.limit,
      returnedCandles: candles.length,

      cached: Boolean(result.cached),

      fetchedAt: result.fetchedAt || null,

      generatedAt: new Date().toISOString(),

      refreshIntervalSeconds:
        LIVE_MARKET_CONFIG.candleCacheMs / 1000,

      timezone: "UTC",
      timestampUnit: "seconds",

      synthetic: false,
      isLive: false,

      streamingEnabled: false,
      publicDistributionEnabled: false,
      realTradingEnabled: false,

      summary,

      data: candles,
    });
  } catch {
    return fail(
      "INTERNAL_CHART_ERROR",
      "Chart service is temporarily unavailable.",
      500
    );
  }
}

// BLOCK UNSUPPORTED HTTP OPERATIONS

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

export const POST = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
export const OPTIONS = methodNotAllowed;

// END — SPL TRADEX PRO
// ADVANCED HISTORICAL CANDLESTICK API V1.0

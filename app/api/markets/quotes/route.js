
import "server-only";

import { NextResponse } from "next/server";

import {
  getSecureAccountAccess,
} from "@/lib/supabase/server";

import {
  LIVE_MARKET_CONFIG,
  getLiveQuotes,
  getLiveMarket,
  getLiveMarketEngineStatus,
  getQuoteFreshness,
} from "@/lib/live-market-engine";

// ==========================================
// SPL TRADEX PRO
// ADVANCED SECURE MARKET QUOTES API
// VERSION 3.0.0
// MANDATORY MFA AUTHORIZATION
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

  maxMarkets: 4,

  maxQueryLength: 256,

  refreshIntervalSeconds: 900,

  mandatoryMfa: true,

  requiredAssuranceLevel: "aal2",

  privateTesterAccess: true,

  publicAccess: false,

  publicDistributionEnabled: false,

  streamingEnabled: false,

  realTradingEnabled: false,
});

// ==========================================
// 02. DEFAULT MARKET SELECTION
// ==========================================

const DEFAULT_MARKETS = Object.freeze([
  "btc-usd",
  "eth-usd",
  "eur-usd",
  "gbp-usd",
]);

// ==========================================
// 03. SECURE RESPONSE HEADERS
// ==========================================

function respond(
  payload,
  status = 200,
  extraHeaders = {}
) {
  return NextResponse.json(
    payload,
    {
      status,

      headers: {
        ...extraHeaders,

        "Cache-Control":
          "private, no-store, max-age=0, must-revalidate",

        "Pragma": "no-cache",

        "Expires": "0",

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
// 05. INTERNAL VALIDATION
// ==========================================

function isValidUuid(value) {
  return (
    typeof value === "string" &&

    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value
    )
  );
}

function finiteNumber(value) {
  if (
    value === null ||

    value === undefined ||

    typeof value === "boolean" ||

    (
      typeof value === "string" &&
      !value.trim()
    )
  ) {
    return null;
  }

  if (
    typeof value !== "number" &&
    typeof value !== "string"
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : null;
}

function positiveNumber(value) {
  const number =
    finiteNumber(value);

  return (
    number !== null &&
    number > 0
  )
    ? number
    : null;
}

function nonNegativeNumber(value) {
  const number =
    finiteNumber(value);

  return (
    number !== null &&
    number >= 0
  )
    ? number
    : null;
}

// ==========================================
// 06. PRIVATE TESTER ALLOWLIST
//
// Never expose tester IDs in responses.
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
// Never trust the root proxy alone.
// Every request must pass its own
// authentication and MFA checks.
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
        decision.requiredAction ?? "retry",

      requiredPath:
        decision.requiredPath ?? null,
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
        "Market data is restricted to authorized testers.",
    };
  }

  return {
    authorized: true,
  };
}

// ==========================================
// 08. MARKET QUERY VALIDATION
// ==========================================

function parseMarkets(searchParams) {
  for (const key of searchParams.keys()) {
    if (key !== "markets") {
      return {
        valid: false,

        message:
          "Unsupported query parameter.",
      };
    }
  }

  const entries =
    searchParams.getAll("markets");

  if (entries.length > 1) {
    return {
      valid: false,

      message:
        "Duplicate market parameters are not allowed.",
    };
  }

  const raw = entries[0];

  if (raw === undefined) {
    return {
      valid: true,

      markets: [...DEFAULT_MARKETS],
    };
  }

  if (
    !raw.trim() ||

    raw.length > CONFIG.maxQueryLength
  ) {
    return {
      valid: false,

      message:
        "Invalid market query.",
    };
  }

  const requested = raw
    .split(",")
    .map(
      (value) => value.trim()
    );

  if (
    requested.length < 1 ||

    requested.length > CONFIG.maxMarkets
  ) {
    return {
      valid: false,

      message:
        "Select between one and four markets.",
    };
  }

  const markets = new Set();

  for (const identifier of requested) {
    if (
      !identifier ||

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
          "An unsupported market was requested.",
      };
    }

    markets.add(market.id);
  }

  return {
    valid: true,

    markets: [...markets],
  };
}

// ==========================================
// 09. PROVIDER RATE LIMIT HANDLING
// ==========================================

function isRateLimited(code) {
  return [
    "MINUTE_LIMIT",

    "DAILY_LIMIT",

    "PROVIDER_RATE_LIMIT",
  ].includes(code);
}

function getRetryAfterSeconds(engine) {
  const raw =
    engine?.rateLimitUntil;

  if (
    raw === null ||
    raw === undefined
  ) {
    return 60;
  }

  const timestamp =
    typeof raw === "number"
      ? raw
      : Date.parse(raw);

  if (!Number.isFinite(timestamp)) {
    return 60;
  }

  const timestampMs =
    timestamp < 1e12
      ? timestamp * 1000
      : timestamp;

  return Math.max(
    60,

    Math.ceil(
      (timestampMs - Date.now()) /
      1000
    )
  );
}

// ==========================================
// 10. SAFE TIMESTAMP VALIDATION
// ==========================================

function normalizeUnixTimestamp(value) {
  const timestamp =
    positiveNumber(value);

  if (
    timestamp === null ||

    !Number.isSafeInteger(timestamp) ||

    timestamp >
      Math.floor(Date.now() / 1000) + 60
  ) {
    return null;
  }

  return timestamp;
}

function timestampToIso(timestamp) {
  if (timestamp === null) {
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

  return new Date(
    timestamp
  ).toISOString();
}

// ==========================================
// 11. FETCH CACHE FRESHNESS
//
// Fetch freshness is different from
// actual market price freshness.
// ==========================================

function getFetchFreshness(fetchedAt) {
  if (!fetchedAt) {
    return {
      fetchAgeSeconds: null,

      cacheFreshness: "unknown",
    };
  }

  const timestamp =
    Date.parse(fetchedAt);

  if (!Number.isFinite(timestamp)) {
    return {
      fetchAgeSeconds: null,

      cacheFreshness: "unknown",
    };
  }

  const ageSeconds =
    Math.max(
      0,

      Math.floor(
        (Date.now() - timestamp) /
        1000
      )
    );

  const ttlSeconds =
    CONFIG.refreshIntervalSeconds;

  return {
    fetchAgeSeconds: ageSeconds,

    cacheFreshness:
      ageSeconds <= ttlSeconds
        ? "within_ttl"
        : "expired",
  };
}

// ==========================================
// 12. MARKET PRICE DIRECTION
// ==========================================

function getPriceDirection(
  changeAmount,
  changePercent
) {
  const change =
    changeAmount ?? changePercent;

  if (change === null) {
    return "unknown";
  }

  if (change > 0) {
    return "up";
  }

  if (change < 0) {
    return "down";
  }

  return "neutral";
}

// ==========================================
// 13. VERIFIED PROVIDER QUOTE
//
// Only explicit fields are returned.
//
// Never expose raw provider responses,
// credentials or unknown provider fields.
// ==========================================

function normalizeProviderQuote(
  quote,
  requestedMarkets
) {
  if (
    !quote ||

    typeof quote !== "object" ||

    quote.source !== CONFIG.source ||

    quote.synthetic !== false ||

    !requestedMarkets.includes(
      quote.id
    )
  ) {
    return null;
  }

  const market =
    getLiveMarket(quote.id);

  if (!market) {
    return null;
  }

  if (
    quote.symbol !== market.symbol
  ) {
    return null;
  }

  const [
    baseCurrency,
    quoteCurrency,
  ] = market.symbol.split("/");

  if (
    !baseCurrency ||

    !quoteCurrency ||

    quote.currency !== quoteCurrency
  ) {
    return null;
  }

  const price =
    positiveNumber(quote.price);

  if (price === null) {
    return null;
  }

  const open =
    positiveNumber(quote.open);

  let high =
    positiveNumber(quote.high);

  let low =
    positiveNumber(quote.low);

  if (
    high !== null &&

    low !== null &&

    high < low
  ) {
    high = null;

    low = null;
  }

  const previousClose =
    positiveNumber(
      quote.previousClose
    );

  const changeAmount =
    finiteNumber(
      quote.changeAmount
    );

  const changePercent =
    finiteNumber(
      quote.changePercent
    );

  // ======================================
  // VERIFIED MARKET PRICE TIMESTAMP
  //
  // A daily quote period timestamp
  // is NOT an actual live price timestamp.
  // ======================================

  const periodTimestamp =
    normalizeUnixTimestamp(
      quote.periodTimestamp
    );

  const priceTimestamp =
    quote.priceTimestampVerified === true
      ? normalizeUnixTimestamp(
          quote.priceTimestamp
        )
      : null;

  const priceTimestampVerified =
    priceTimestamp !== null;

  const freshnessResult =
    priceTimestampVerified
      ? getQuoteFreshness({
          priceTimestamp,

          priceTimestampVerified: true,
        })
      : {
          freshness: "unknown",

          ageSeconds: null,
        };

  const freshness =
    [
      "recent",

      "delayed",

      "stale",

      "unknown",
    ].includes(
      freshnessResult?.freshness
    )
      ? freshnessResult.freshness
      : "unknown";

  const ageSeconds =
    freshness === "unknown"
      ? null
      : nonNegativeNumber(
          freshnessResult?.ageSeconds
        );

  const fetchedAt =
    normalizeFetchedAt(
      quote.fetchedAt
    );

  const fetchFreshness =
    getFetchFreshness(fetchedAt);

  const marketOpen =
    typeof quote.marketOpen === "boolean"
      ? quote.marketOpen
      : null;

  const marketSession =
    marketOpen === true
      ? "open"
      : marketOpen === false
        ? "closed"
        : "unknown";

  return {
    id: market.id,

    symbol: market.symbol,

    name:
      market.name ??
      market.symbol,

    category:
      market.category,

    base:
      baseCurrency,

    quote:
      quoteCurrency,

    currency:
      quoteCurrency,

    price,

    open,

    high,

    low,

    previousClose,

    changeAmount,

    changePercent,

    direction:
      getPriceDirection(
        changeAmount,
        changePercent
      ),

    volume:
      nonNegativeNumber(
        quote.volume
      ),

    marketOpen,

    marketSession,

    marketSessionSource:
      marketOpen === null
        ? null
        : "provider",

    quoteInterval:
      "1day",

    priceType:
      "provider_quote_close",

    periodTimestamp,

    periodStartedAt:
      timestampToIso(
        periodTimestamp
      ),

    providerTimestamp:
      periodTimestamp,

    providerTimestampType:
      "quote_period_timestamp",

    priceTimestamp,

    priceTimestampVerified,

    timestampVerified:
      priceTimestampVerified,

    timestamp:
      priceTimestamp,

    updatedAt:
      timestampToIso(
        priceTimestamp
      ),

    freshness,

    ageSeconds,

    fetchedAt,

    ...fetchFreshness,

    cached:
      quote.cached === true,

    sharedRequest:
      quote.sharedRequest === true,

    source:
      CONFIG.source,

    provider:
      CONFIG.provider,

    status:
      "provider_data",

    synthetic: false,

    isLive: false,

    tradable: false,
  };
}

// ==========================================
// 14. SAFE PROVIDER ERROR SUMMARY
// ==========================================

function sanitizeProviderErrors(
  errors,
  requestedMarkets
) {
  if (!Array.isArray(errors)) {
    return [];
  }

  return errors
    .slice(0, CONFIG.maxMarkets)
    .map((error) => {
      const market =
        getLiveMarket(
          typeof error?.market === "string"
            ? error.market
            : ""
        );

      const marketId =
        market &&
        requestedMarkets.includes(market.id)
          ? market.id
          : null;

      const code =
        typeof error?.code === "string" &&

        /^[A-Z0-9_]{1,64}$/.test(
          error.code
        )
          ? error.code
          : "MARKET_DATA_UNAVAILABLE";

      return {
        market: marketId,

        code,
      };
    });
}

// ==========================================
// 15. FAILED PROVIDER REQUEST
// ==========================================

function handleProviderFailure(result) {
  const errors =
    Array.isArray(result?.errors) &&
    result.errors.length > 0
      ? result.errors
      : [
          result?.error,
        ].filter(Boolean);

  const limited =
    errors.length > 0 &&

    errors.every(
      (error) =>
        isRateLimited(error?.code)
    );

  if (limited) {
    const dailyLimit =
      errors.some(
        (error) =>
          error?.code === "DAILY_LIMIT"
      );

    const engine =
      getLiveMarketEngineStatus();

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
                getRetryAfterSeconds(
                  engine
                )
              ),
          }
    );
  }

  return fail(
    "MARKET_DATA_UNAVAILABLE",

    "Unable to retrieve market prices.",

    503
  );
}

// ==========================================
// 16. DELIVERY STATUS
// ==========================================

function getDeliveryStatus(quotes) {
  const cachedCount =
    quotes.filter(
      (quote) => quote.cached
    ).length;

  const sharedCount =
    quotes.filter(
      (quote) => quote.sharedRequest
    ).length;

  if (
    cachedCount === quotes.length
  ) {
    return "cached";
  }

  if (cachedCount > 0) {
    return "mixed";
  }

  if (sharedCount > 0) {
    return "shared_or_provider";
  }

  return "provider_response";
}

// ==========================================
// 17. SECURE MARKET QUOTES ENDPOINT
// ==========================================

export async function GET(request) {
  const startedAt = Date.now();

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
    // B. INDEPENDENT SERVER AUTHORIZATION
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
    // C. REQUEST VALIDATION
    // ======================================

    const url =
      new URL(request.url);

    const parsed =
      parseMarkets(
        url.searchParams
      );

    if (!parsed.valid) {
      return fail(
        "INVALID_MARKET_QUERY",

        parsed.message,

        400
      );
    }

    // ======================================
    // D. PROVIDER AVAILABILITY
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
    // E. FETCH ACTUAL PROVIDER DATA
    // ======================================

    const result =
      await getLiveQuotes(
        parsed.markets
      );

    if (result?.success !== true) {
      return handleProviderFailure(
        result
      );
    }

    if (!Array.isArray(result.data)) {
      return fail(
        "INVALID_PROVIDER_RESPONSE",

        "Market data could not be validated.",

        503
      );
    }

    // ======================================
    // F. VALIDATE PROVIDER QUOTES
    // ======================================

    const validatedQuotes =
      new Map();

    for (const rawQuote of result.data) {
      const quote =
        normalizeProviderQuote(
          rawQuote,
          parsed.markets
        );

      if (
        quote &&
        !validatedQuotes.has(quote.id)
      ) {
        validatedQuotes.set(
          quote.id,
          quote
        );
      }
    }

    const quotes =
      parsed.markets
        .map(
          (id) =>
            validatedQuotes.get(id)
        )
        .filter(Boolean);

    if (quotes.length === 0) {
      return fail(
        "NO_VALID_MARKET_DATA",

        "No valid market prices are currently available.",

        503
      );
    }

    // ======================================
    // G. PARTIAL RESPONSE HANDLING
    // ======================================

    const unavailableMarkets =
      parsed.markets.filter(
        (id) =>
          !validatedQuotes.has(id)
      );

    const partial =
      Boolean(result.partial) ||

      unavailableMarkets.length > 0;

    const cachedMarkets =
      quotes.filter(
        (quote) => quote.cached
      ).length;

    const verifiedPriceCount =
      quotes.filter(
        (quote) =>
          quote.priceTimestampVerified
      ).length;

    const errors =
      sanitizeProviderErrors(
        result.errors,

        parsed.markets
      );

    for (const id of unavailableMarkets) {
      if (
        !errors.some(
          (error) =>
            error.market === id
        )
      ) {
        errors.push({
          market: id,

          code:
            "MARKET_DATA_UNAVAILABLE",
        });
      }
    }

    // ======================================
    // H. VERIFIED MARKET RESPONSE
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
        getDeliveryStatus(quotes),

      partial,

      requestedMarkets:
        parsed.markets.length,

      returnedMarkets:
        quotes.length,

      unavailableMarkets,

      cachedMarkets,

      generatedAt:
        new Date().toISOString(),

      processingTimeMs:
        Math.max(
          0,
          Date.now() - startedAt
        ),

      refreshIntervalSeconds:
        CONFIG.refreshIntervalSeconds,

      quoteInterval:
        "1day",

      timestampUnit:
        "seconds",

      freshnessPolicy: {
        recentMaxSeconds: 60,

        delayedMaxSeconds: 900,

        requiresVerifiedPriceTimestamp:
          true,

        fetchTimestampIsPriceTimestamp:
          false,

        periodTimestampIsPriceTimestamp:
          false,
      },

      priceFreshnessVerified:
        verifiedPriceCount ===
        quotes.length,

      authorization: {
        authenticated: true,

        emailVerified: true,

        authenticatorVerified: true,

        assuranceLevel: "aal2",

        privateTester: true,
      },

      streamingEnabled: false,

      isLive: false,

      publicDistributionEnabled: false,

      realTradingEnabled: false,

      statistics: {
        requested:
          parsed.markets.length,

        returned:
          quotes.length,

        unavailable:
          unavailableMarkets.length,

        cached:
          cachedMarkets,

        verifiedPriceTimestamps:
          verifiedPriceCount,

        recent:
          quotes.filter(
            (quote) =>
              quote.freshness === "recent"
          ).length,

        delayed:
          quotes.filter(
            (quote) =>
              quote.freshness === "delayed"
          ).length,

        stale:
          quotes.filter(
            (quote) =>
              quote.freshness === "stale"
          ).length,

        unknown:
          quotes.filter(
            (quote) =>
              quote.freshness === "unknown"
          ).length,
      },

      data: quotes,

      errors,
    });

  } catch {
    // Never expose internal errors,
    // tokens or provider credentials.

    return fail(
      "INTERNAL_MARKET_ERROR",

      "Market data service is temporarily unavailable.",

      500
    );
  }
}

// ==========================================
// 18. UNSUPPORTED HTTP METHODS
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
// SECURE MARKET QUOTES API V3.0.0
// ==========================================

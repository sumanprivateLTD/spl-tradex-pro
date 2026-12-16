
import "server-only";

import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

import {
  getLiveQuotes,
  getLiveMarket,
  getLiveMarketEngineStatus,
} from "@/lib/live-market-engine";

// SPL TRADEX PRO
// SECURE MARKET QUOTES API V1.0

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONFIG = Object.freeze({
  version: "1.0.0",
  maxMarkets: 4,
  maxQueryLength: 256,
  publicAccess: false,
  realTradingEnabled: false,
});

const DEFAULT_MARKETS = [
  "btc-usd",
  "eth-usd",
  "eur-usd",
  "gbp-usd",
];

function respond(payload, status = 200, extraHeaders = {}) {
  return NextResponse.json(payload, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
      ...extraHeaders,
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

// VERIFIED PRIVATE TESTER AUTHORIZATION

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
        message: "Sign in to access market data.",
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
        message: "Market data is restricted to authorized testers.",
      };
    }

    const {
      data: assurance,
      error: assuranceError,
    } = await supabase.auth.mfa
      .getAuthenticatorAssuranceLevel();

    if (assuranceError || !assurance?.currentLevel) {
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

// MARKET QUERY VALIDATION

function parseMarkets(searchParams) {
  const entries = searchParams.getAll("markets");

  if (entries.length > 1) {
    return {
      valid: false,
      message: "Duplicate market parameters are not allowed.",
    };
  }

  const raw = entries[0];

  if (raw === undefined) {
    return {
      valid: true,
      markets: DEFAULT_MARKETS,
    };
  }

  if (
    !raw.trim() ||
    raw.length > CONFIG.maxQueryLength
  ) {
    return {
      valid: false,
      message: "Invalid market query.",
    };
  }

  const requested = raw
    .split(",")
    .map((value) => value.trim());

  if (
    requested.length < 1 ||
    requested.length > CONFIG.maxMarkets
  ) {
    return {
      valid: false,
      message: "Select between one and four markets.",
    };
  }

  const markets = [];

  for (const identifier of requested) {
    if (
      !identifier ||
      !/^[a-zA-Z0-9/-]{1,32}$/.test(identifier)
    ) {
      return {
        valid: false,
        message: "Invalid market identifier.",
      };
    }

    const market = getLiveMarket(identifier);

    if (!market) {
      return {
        valid: false,
        message: "An unsupported market was requested.",
      };
    }

    markets.push(market.id);
  }

  return {
    valid: true,
    markets: [...new Set(markets)],
  };
}

function isRateLimited(code) {
  return [
    "MINUTE_LIMIT",
    "DAILY_LIMIT",
    "PROVIDER_RATE_LIMIT",
  ].includes(code);
}

function classifyFreshness(quote) {
  const timestamp = Number(quote.timestamp);

  if (
    !Number.isFinite(timestamp) ||
    timestamp <= 0
  ) {
    return {
      freshness: "unknown",
      ageSeconds: null,
    };
  }

  const ageSeconds =
    Math.floor(Date.now() / 1000) - timestamp;

  if (ageSeconds < 0) {
    return {
      freshness: "unknown",
      ageSeconds: null,
    };
  }

  return {
    freshness:
      ageSeconds <= 60
        ? "recent"
        : ageSeconds <= 900
          ? "delayed"
          : "stale",

    ageSeconds,
  };
}

// SECURE MARKET QUOTES ENDPOINT

export async function GET(request) {
  try {
    // Reject explicitly cross-site browser requests.

    if (
      request.headers.get("sec-fetch-site") === "cross-site"
    ) {
      return fail(
        "CROSS_SITE_REQUEST_DENIED",
        "Cross-site requests are not allowed.",
        403
      );
    }

    // Verify account and private tester access.

    const authorization = await authorizeRequest();

    if (!authorization.authorized) {
      return fail(
        authorization.code,
        authorization.message,
        authorization.status
      );
    }

    // Verify market provider configuration.

    const engine = getLiveMarketEngineStatus();

    if (!engine.ready) {
      return fail(
        "MARKET_PROVIDER_UNAVAILABLE",
        "Market data provider is not configured.",
        503
      );
    }

    // Validate request parameters.

    const url = new URL(request.url);

    const parsed = parseMarkets(url.searchParams);

    if (!parsed.valid) {
      return fail(
        "INVALID_MARKET_QUERY",
        parsed.message,
        400
      );
    }

    // Fetch actual provider quotes.

    const result = await getLiveQuotes(parsed.markets);

    if (!result.success) {
      const errors = result.errors || [
        result.error,
      ].filter(Boolean);

      const limited =
        errors.length > 0 &&
        errors.every((error) =>
          isRateLimited(error.code)
        );

      if (limited) {
        const dailyLimit = errors.some(
          (error) => error.code === "DAILY_LIMIT"
        );

        return fail(
          "MARKET_RATE_LIMIT",
          dailyLimit
            ? "Daily market data allowance reached."
            : "Market refresh limit reached. Try again later.",
          429,
          dailyLimit ? {} : { "Retry-After": "60" }
        );
      }

      return fail(
        "MARKET_DATA_UNAVAILABLE",
        "Unable to retrieve market prices.",
        503
      );
    }

    // Preserve provider timestamps.
    // Never represent cached data as streaming data.

    const quotes = result.data.map((quote) => {
      const freshness = classifyFreshness(quote);

      return {
        ...quote,

        ...freshness,

        source: "twelve_data",
        provider: "Twelve Data",

        status: "provider_data",
        synthetic: false,
        isLive: false,
        tradable: false,
      };
    });

    return respond({
      success: true,

      version: CONFIG.version,
      provider: "Twelve Data",
      mode: "provider_data",

      connectionStatus: result.partial
        ? "partial"
        : "connected",

      partial: Boolean(result.partial),

      requestedMarkets: parsed.markets.length,
      returnedMarkets: quotes.length,

      generatedAt: new Date().toISOString(),

      refreshIntervalSeconds: 900,

      streamingEnabled: false,
      publicDistributionEnabled: false,
      realTradingEnabled: false,

      data: quotes,

      errors: (result.errors || []).map(
        (error) => ({
          market: error.market,
          code: error.code,
        })
      ),
    });
  } catch {
    return fail(
      "INTERNAL_MARKET_ERROR",
      "Market data service is temporarily unavailable.",
      500
    );
  }
}

// BLOCK UNSUPPORTED OPERATIONS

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
// SECURE MARKET QUOTES API V1.0

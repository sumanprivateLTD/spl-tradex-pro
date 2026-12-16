
import { NextResponse } from "next/server";

import {
  SESSION_STATUS,
  refreshSupabaseSession,
  copySessionCookies,
  applySessionCacheControl,
} from "./lib/supabase/proxy";

// ==========================================
// SPL TRADEX PRO
// GLOBAL SECURITY & MARKET API GATEWAY
// VERSION 3.1.0
// ==========================================

const ROUTE_SECURITY_CONFIG = Object.freeze({
  version: 3.1,
  applicationName: "SPL Tradex Pro",

  requireAuthenticationForDashboard: true,
  requireAuthenticationForDemo: true,

  authenticationPagesReady: true,
  callbackReady: true,

  marketDataEnabled: true,
  marketStreamingEnabled: false,

  realTradingEnabled: false,
  realDepositsEnabled: false,
  realWithdrawalsEnabled: false,
  adminAuthorizationReady: false,

  loginPath: "/login",
  registrationPath: "/register",
  verificationPath: "/verify-email",
  mfaPath: "/auth/mfa",
  recoveryPath: "/reset-password",
  callbackPath: "/auth/callback",
});

// ==========================================
// 01. PUBLIC INFORMATION ROUTES
// ==========================================

const PUBLIC_ROUTES = Object.freeze([
  "/about",
  "/help",
  "/support",
  "/privacy",
  "/terms",
  "/risk-disclosure",
]);

// ==========================================
// 02. PUBLIC AUTHENTICATION ROUTES
// ==========================================

const AUTH_ROUTES = Object.freeze([
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/auth/mfa",
  "/auth/callback",
]);

// ==========================================
// 03. PROTECTED DASHBOARD ROUTES
// ==========================================

const DASHBOARD_ROUTES = Object.freeze([
  "/",
  "/markets",
  "/settings",
]);

// ==========================================
// 04. PROTECTED DEMO ROUTES
// ==========================================

const DEMO_ROUTES = Object.freeze([
  "/trade",
  "/wallet",
  "/portfolio",
  "/orders",
  "/positions",
  "/watchlist",
  "/notifications",
  "/alerts",
  "/transactions",
]);

// ==========================================
// 05. PROTECTED ACCOUNT ROUTES
// ==========================================

const ACCOUNT_ROUTES = Object.freeze([
  "/account",
  "/profile",
  "/security",
  "/devices",
  "/sessions",
  "/kyc",
  "/identity",
  "/bank-accounts",
  "/payment-methods",
]);

// ==========================================
// 06. ADMIN SECURITY LOCK
// ==========================================

const ADMIN_ROUTES = Object.freeze([
  "/admin",
  "/api/admin",
  "/api/internal",
]);

// ==========================================
// 07. PUBLIC READ-ONLY API ROUTES
// ==========================================

const PUBLIC_API_ROUTES = Object.freeze([
  "/api/health",
  "/api/markets",
  "/api/currency/rates",
]);

// ==========================================
// 08. SECURE MARKET DATA API ROUTES
//
// Exact paths only.
// Authentication and verified email required.
// Private tester and MFA checks are enforced
// inside the individual market API handlers.
// ==========================================

const MARKET_API_ROUTES = Object.freeze([
  "/api/markets/quotes",
  "/api/markets/candles",
]);

// ==========================================
// 09. RESERVED AUTHENTICATION APIs
// ==========================================

const AUTH_API_ROUTES = Object.freeze([
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/callback",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/auth/verify-email",
]);

// ==========================================
// 10. FINANCIAL API SECURITY LOCK
// ==========================================

const FINANCIAL_API_ROUTES = Object.freeze([
  "/api/wallet",
  "/api/payments",
  "/api/deposits",
  "/api/withdrawals",
  "/api/transfers",
  "/api/trading",
  "/api/orders",
  "/api/positions",
  "/api/bank-accounts",
  "/api/payment-methods",
  "/api/transactions",
  "/api/webhooks",
]);

// ==========================================
// 11. RESERVED FINANCIAL PAGES
// ==========================================

const FINANCIAL_PAGE_ROUTES = Object.freeze([
  "/wallet/deposit",
  "/wallet/withdraw",
  "/wallet/withdrawal",
  "/wallet/transfer",
  "/bank-accounts",
  "/payment-methods",
]);

// ==========================================
// 12. ROUTE CLASSIFICATION
// ==========================================

const ROUTE_TYPE = Object.freeze({
  PUBLIC: "public",
  PUBLIC_API: "public_api",
  AUTH: "auth",
  AUTH_API: "auth_api",
  CALLBACK: "callback",
  DASHBOARD: "dashboard",
  DEMO: "demo",
  PROTECTED: "protected",
  PROTECTED_API: "protected_api",
  MARKET_API: "market_api",
  ADMIN: "admin",
  FINANCIAL_DISABLED: "financial_disabled",
});

// ==========================================
// 13. SAFE PATH NORMALIZATION
// ==========================================

function normalizePathname(value) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.length > 4096
  ) {
    return null;
  }

  if (
    /[\u0000-\u001f\u007f\\]/.test(value) ||
    /%(?:2f|5c|00|25)/i.test(value)
  ) {
    return null;
  }

  try {
    const decoded = decodeURIComponent(value);

    if (
      /[\u0000-\u001f\u007f\\]/.test(decoded) ||
      decoded.includes("//") ||
      decoded.split("/").some(
        (segment) =>
          segment === "." ||
          segment === ".."
      )
    ) {
      return null;
    }

    return decoded === "/"
      ? "/"
      : decoded.replace(/\/+$/, "");

  } catch {
    return null;
  }
}

// ==========================================
// 14. ROUTE MATCHING
// ==========================================

function matchesRoute(pathname, route) {
  if (route === "/") {
    return pathname === "/";
  }

  return (
    pathname === route ||
    pathname.startsWith(`${route}/`)
  );
}

function matchesAnyRoute(pathname, routes) {
  return routes.some(
    (route) => matchesRoute(pathname, route)
  );
}

function isApiRequest(pathname) {
  return matchesRoute(pathname, "/api");
}

function isReadOnlyMethod(method) {
  return method === "GET" || method === "HEAD";
}

function isMarketApiRoute(pathname) {
  return MARKET_API_ROUTES.includes(pathname);
}

// ==========================================
// 15. ADVANCED ROUTE CLASSIFIER
// ==========================================

function classifyRoute(pathname, method) {
  // Administrative access remains disabled.

  if (matchesAnyRoute(pathname, ADMIN_ROUTES)) {
    return ROUTE_TYPE.ADMIN;
  }

  // Real financial operations remain disabled.

  if (
    matchesAnyRoute(
      pathname,
      FINANCIAL_API_ROUTES
    )
  ) {
    return ROUTE_TYPE.FINANCIAL_DISABLED;
  }

  // Authentication callback.

  if (
    pathname === ROUTE_SECURITY_CONFIG.callbackPath
  ) {
    return ROUTE_TYPE.CALLBACK;
  }

  // API classification.

  if (isApiRequest(pathname)) {
    if (AUTH_API_ROUTES.includes(pathname)) {
      return ROUTE_TYPE.AUTH_API;
    }

    // Secure market APIs must never be
    // classified as public API routes.

    if (isMarketApiRoute(pathname)) {
      return ROUTE_TYPE.MARKET_API;
    }

    if (
      isReadOnlyMethod(method) &&
      PUBLIC_API_ROUTES.includes(pathname)
    ) {
      return ROUTE_TYPE.PUBLIC_API;
    }

    return ROUTE_TYPE.PROTECTED_API;
  }

  // Authentication pages.

  if (AUTH_ROUTES.includes(pathname)) {
    return ROUTE_TYPE.AUTH;
  }

  // Protected financial and account pages.

  if (
    matchesAnyRoute(
      pathname,
      FINANCIAL_PAGE_ROUTES
    ) ||
    matchesAnyRoute(pathname, ACCOUNT_ROUTES)
  ) {
    return ROUTE_TYPE.PROTECTED;
  }

  // Dashboard protection.

  if (
    matchesAnyRoute(
      pathname,
      DASHBOARD_ROUTES
    )
  ) {
    return ROUTE_SECURITY_CONFIG
      .requireAuthenticationForDashboard
      ? ROUTE_TYPE.DASHBOARD
      : ROUTE_TYPE.PUBLIC;
  }

  // Demo workspace protection.

  if (matchesAnyRoute(pathname, DEMO_ROUTES)) {
    return ROUTE_SECURITY_CONFIG
      .requireAuthenticationForDemo
      ? ROUTE_TYPE.PROTECTED
      : ROUTE_TYPE.DEMO;
  }

  // Public information pages.

  if (PUBLIC_ROUTES.includes(pathname)) {
    return ROUTE_TYPE.PUBLIC;
  }

  // Unknown routes remain protected.

  return ROUTE_TYPE.PROTECTED;
}

// ==========================================
// 16. SECURITY RESPONSE HEADERS
// ==========================================

function applySecurityHeaders(response) {
  response.headers.set(
    "X-Content-Type-Options",
    "nosniff"
  );

  response.headers.set(
    "X-Frame-Options",
    "DENY"
  );

  response.headers.set(
    "Referrer-Policy",
    "strict-origin-when-cross-origin"
  );

  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );

  response.headers.set(
    "X-Robots-Tag",
    "noindex, nofollow, noarchive"
  );

  return applySessionCacheControl(response);
}

// ==========================================
// 17. STANDARD SECURITY RESPONSE
// ==========================================

function createSecurityResponse({
  session = null,
  code = "ACCESS_DENIED",
  message = "Access denied.",
  status = 403,
} = {}) {
  let response = NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
      },
    },
    {
      status,
    }
  );

  if (session?.response) {
    response = copySessionCookies(
      session.response,
      response
    );
  }

  return applySecurityHeaders(response);
}

// ==========================================
// 18. TRUSTED APPLICATION ORIGIN
// ==========================================

function getTrustedOrigin(request) {
  const configuredUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim();

  if (configuredUrl) {
    const url = new URL(configuredUrl);

    const localDevelopment =
      process.env.NODE_ENV !== "production" &&
      [
        "localhost",
        "127.0.0.1",
      ].includes(url.hostname);

    if (
      url.protocol !== "https:" &&
      !(
        localDevelopment &&
        url.protocol === "http:"
      )
    ) {
      throw new Error(
        "Invalid application origin."
      );
    }

    if (
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== "/"
    ) {
      throw new Error(
        "Invalid application URL."
      );
    }

    return url.origin;
  }

  const requestUrl = new URL(request.url);

  const deploymentHost =
    process.env.VERCEL_URL?.trim();

  const productionHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();

  const allowedHosts = [
    deploymentHost,
    productionHost,
  ].filter(Boolean);

  if (
    requestUrl.protocol === "https:" &&
    allowedHosts.includes(requestUrl.host)
  ) {
    return requestUrl.origin;
  }

  if (
    process.env.NODE_ENV !== "production" &&
    [
      "localhost",
      "127.0.0.1",
    ].includes(requestUrl.hostname) &&
    ["http:", "https:"].includes(
      requestUrl.protocol
    )
  ) {
    return requestUrl.origin;
  }

  throw new Error(
    "Application origin is not configured."
  );
}

// ==========================================
// 19. SAFE AUTHENTICATION REDIRECT
// ==========================================

function createAuthRedirect(
  request,
  session,
  pathname,
  returnTo = null,
  authError = null
) {
  const allowedDestinations = [
    "/login",
    "/verify-email",
    "/auth/mfa",
    "/reset-password",
  ];

  if (!allowedDestinations.includes(pathname)) {
    return createSecurityResponse({
      session,
      code: "INVALID_REDIRECT",
      message: "Invalid authentication destination.",
      status: 400,
    });
  }

  const origin = getTrustedOrigin(request);

  const destination = new URL(
    pathname,
    origin
  );

  if (returnTo) {
    const safePath =
      normalizePathname(returnTo);

    if (
      safePath &&
      !isApiRequest(safePath) &&
      !AUTH_ROUTES.includes(safePath) &&
      !matchesAnyRoute(
        safePath,
        ADMIN_ROUTES
      )
    ) {
      destination.searchParams.set(
        "next",
        safePath
      );
    }
  }

  if (
    authError === "auth_unavailable" ||
    authError === "session_failed"
  ) {
    destination.searchParams.set(
      "auth_error",
      authError
    );
  }

  let response = NextResponse.redirect(
    destination,
    303
  );

  if (session?.response) {
    response = copySessionCookies(
      session.response,
      response
    );
  }

  return applySecurityHeaders(response);
}

// ==========================================
// 20. VERIFIED SESSION CHECK
// ==========================================

function hasVerifiedSession(session) {
  return Boolean(
    session?.authenticated &&
    session.status ===
      SESSION_STATUS.AUTHENTICATED &&
    session.identity?.id
  );
}

function isAuthUnavailable(session) {
  return [
    SESSION_STATUS.NOT_CONFIGURED,
    SESSION_STATUS.UNAVAILABLE,
  ].includes(session?.status);
}

// ==========================================
// 21. AUTHENTICATION ENTRY GUARD
// ==========================================

function handleUnauthenticatedRequest(
  request,
  session,
  pathname,
  method
) {
  const unavailable =
    isAuthUnavailable(session);

  // APIs receive JSON errors instead
  // of authentication page redirects.

  if (
    isApiRequest(pathname) ||
    !isReadOnlyMethod(method)
  ) {
    return createSecurityResponse({
      session,

      code: unavailable
        ? "AUTH_SERVICE_UNAVAILABLE"
        : "AUTHENTICATION_REQUIRED",

      message: unavailable
        ? "Authentication is temporarily unavailable."
        : "A verified account session is required.",

      status: unavailable ? 503 : 401,
    });
  }

  return createAuthRedirect(
    request,
    session,
    ROUTE_SECURITY_CONFIG.loginPath,
    pathname,
    unavailable
      ? "auth_unavailable"
      : null
  );
}

// ==========================================
// 22. EMAIL VERIFICATION GUARD
// ==========================================

function handleUnverifiedEmail(
  request,
  session,
  pathname,
  method
) {
  if (
    isApiRequest(pathname) ||
    !isReadOnlyMethod(method)
  ) {
    return createSecurityResponse({
      session,
      code: "EMAIL_VERIFICATION_REQUIRED",
      message:
        "Verify your email address before continuing.",
      status: 403,
    });
  }

  return createAuthRedirect(
    request,
    session,
    ROUTE_SECURITY_CONFIG.verificationPath,
    pathname
  );
}

// ==========================================
// 23. SECURE CALLBACK HANDLING
// ==========================================

function handleCallbackRequest(method) {
  if (method !== "GET") {
    const response =
      createSecurityResponse({
        code: "METHOD_NOT_ALLOWED",
        message:
          "This callback method is not supported.",
        status: 405,
      });

    response.headers.set(
      "Allow",
      "GET"
    );

    return response;
  }

  const response =
    applySecurityHeaders(
      NextResponse.next()
    );

  response.headers.set(
    "Referrer-Policy",
    "no-referrer"
  );

  return response;
}

// ==========================================
// 24. SECURE MARKET API HANDLING
//
// Called only after verified authentication
// and email verification have succeeded.
//
// The API route handlers must independently
// verify user identity, private tester access,
// MFA assurance and provider configuration.
// ==========================================

function handleMarketApiRequest(
  request,
  session,
  pathname,
  method
) {
  // Global market data feature lock.

  if (!ROUTE_SECURITY_CONFIG.marketDataEnabled) {
    return createSecurityResponse({
      session,
      code: "MARKET_DATA_DISABLED",
      message:
        "Market data services are temporarily disabled.",
      status: 503,
    });
  }

  // Exact market endpoint allowlist.

  if (!isMarketApiRoute(pathname)) {
    return createSecurityResponse({
      session,
      code: "MARKET_ENDPOINT_NOT_ALLOWED",
      message:
        "This market endpoint is not available.",
      status: 403,
    });
  }

  // Market APIs are strictly GET-only.

  if (method !== "GET") {
    const response = createSecurityResponse({
      session,
      code: "METHOD_NOT_ALLOWED",
      message:
        "Market data endpoints support GET requests only.",
      status: 405,
    });

    response.headers.set(
      "Allow",
      "GET"
    );

    return response;
  }

  // Reject browser requests identified
  // as originating from another site.

  const fetchSite = request.headers.get(
    "sec-fetch-site"
  );

  if (fetchSite === "cross-site") {
    return createSecurityResponse({
      session,
      code: "CROSS_SITE_REQUEST_DENIED",
      message:
        "Cross-site market data requests are not allowed.",
      status: 403,
    });
  }

  // Preserve refreshed Supabase cookies
  // and request headers.
  //
  // The market route handler performs
  // its own final authorization checks.

  const response = applySecurityHeaders(
    session.response
  );

  response.headers.set(
    "Cache-Control",
    "private, no-store, max-age=0"
  );

  return response;
}

// ==========================================
// 25. GLOBAL AUTHENTICATION PROXY
// ==========================================

export async function proxy(request) {
  const method =
    request.method.toUpperCase();

  const pathname =
    normalizePathname(
      request.nextUrl.pathname
    );

  if (!pathname) {
    return createSecurityResponse({
      code: "INVALID_REQUEST_PATH",
      message: "The requested path is invalid.",
      status: 400,
    });
  }

  const routeType =
    classifyRoute(pathname, method);

  try {
    // ======================================
    // A. ADMIN SECURITY LOCK
    // ======================================

    if (routeType === ROUTE_TYPE.ADMIN) {
      return createSecurityResponse({
        code: "ADMIN_ACCESS_DISABLED",
        message:
          "Administrative access is not available.",
        status: 403,
      });
    }

    // ======================================
    // B. REAL FINANCIAL API LOCK
    // ======================================

    if (
      routeType ===
      ROUTE_TYPE.FINANCIAL_DISABLED
    ) {
      return createSecurityResponse({
        code: "FINANCIAL_OPERATIONS_DISABLED",
        message:
          "Real financial operations are disabled.",
        status: 503,
      });
    }

    // ======================================
    // C. AUTHENTICATION CALLBACK
    // ======================================

    if (routeType === ROUTE_TYPE.CALLBACK) {
      return handleCallbackRequest(method);
    }

    // ======================================
    // D. VERIFIED SESSION REFRESH
    // ======================================

    const session =
      await refreshSupabaseSession(request);

    // ======================================
    // E. PUBLIC INFORMATION PAGES
    // ======================================

    if (
      [
        ROUTE_TYPE.PUBLIC,
        ROUTE_TYPE.PUBLIC_API,
        ROUTE_TYPE.DEMO,
      ].includes(routeType)
    ) {
      return applySecurityHeaders(
        session.response
      );
    }

    // ======================================
    // F. AUTHENTICATION PAGES
    // ======================================

    if (routeType === ROUTE_TYPE.AUTH) {
      return applySecurityHeaders(
        session.response
      );
    }

    // ======================================
    // G. RESERVED AUTHENTICATION APIs
    // ======================================

    if (routeType === ROUTE_TYPE.AUTH_API) {
      return createSecurityResponse({
        session,
        code: "AUTH_API_NOT_ENABLED",
        message:
          "This authentication endpoint is not available yet.",
        status: 503,
      });
    }

    // ======================================
    // H. MANDATORY AUTHENTICATION ENTRY
    // ======================================

    if (!hasVerifiedSession(session)) {
      return handleUnauthenticatedRequest(
        request,
        session,
        pathname,
        method
      );
    }

    // ======================================
    // I. VERIFIED EMAIL REQUIRED
    // ======================================

    if (!session.identity?.emailVerified) {
      return handleUnverifiedEmail(
        request,
        session,
        pathname,
        method
      );
    }

    // ======================================
    // J. SECURE REAL MARKET API ACCESS
    //
    // NEW IN VERSION 3.1
    //
    // Allow authenticated GET requests
    // to quotes and historical candles.
    //
    // This resolves the previous
    // PROTECTED_API_NOT_ENABLED error
    // for these exact endpoints.
    // ======================================

    if (routeType === ROUTE_TYPE.MARKET_API) {
      return handleMarketApiRequest(
        request,
        session,
        pathname,
        method
      );
    }

    // ======================================
    // K. UNKNOWN PROTECTED API SECURITY LOCK
    // ======================================

    if (
      routeType === ROUTE_TYPE.PROTECTED_API
    ) {
      return createSecurityResponse({
        session,
        code: "PROTECTED_API_NOT_ENABLED",
        message:
          "This protected service is not available yet.",
        status: 503,
      });
    }

    // ======================================
    // L. PROTECTED MUTATION SECURITY LOCK
    // ======================================

    if (!isReadOnlyMethod(method)) {
      return createSecurityResponse({
        session,
        code: "PROTECTED_ACTION_DISABLED",
        message:
          "This protected action is not available yet.",
        status: 503,
      });
    }

    // ======================================
    // M. FINANCIAL PAGE SECURITY LOCK
    // ======================================

    if (
      matchesAnyRoute(
        pathname,
        FINANCIAL_PAGE_ROUTES
      )
    ) {
      return createSecurityResponse({
        session,
        code: "FINANCIAL_PAGE_NOT_ENABLED",
        message:
          "This financial service is not available yet.",
        status: 503,
      });
    }

    // ======================================
    // N. VERIFIED SESSION PAGE ACCESS
    //
    // Resource ownership and MFA assurance
    // must be enforced separately.
    // ======================================

    return applySecurityHeaders(
      session.response
    );

  } catch {
    return createSecurityResponse({
      code: "SECURITY_GATEWAY_UNAVAILABLE",
      message:
        "The security gateway is temporarily unavailable.",
      status: 503,
    });
  }
}

// ==========================================
// 26. NEXT.JS 16 REQUEST MATCHER
// ==========================================

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico$|manifest.webmanifest$|robots.txt$|sitemap.xml$).*)",
  ],
};

// ==========================================
// END — SPL TRADEX PRO
// GLOBAL SECURITY & MARKET API GATEWAY
// VERSION 3.1.0
// ==========================================

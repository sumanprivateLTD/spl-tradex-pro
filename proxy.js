
// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL ROUTE PROTECTION
// VERSION 2.0
// ==========================================

import { NextResponse } from "next/server";

import {
  SESSION_STATUS,
  refreshSupabaseSession,
  createSessionErrorResponse,
  copySessionCookies,
  applySessionCacheControl,
} from "./lib/supabase/proxy";

// ==========================================
// 01. GLOBAL SECURITY CONFIGURATION
// ==========================================

const ROUTE_SECURITY_CONFIG = Object.freeze({
  version: 2,

  applicationName: "SPL Tradex Pro",

  authenticationPagesReady: true,

  callbackReady: true,

  // Public demo remains available
  // during application development.

  requireAuthenticationForDemo: false,

  // Real financial services remain locked.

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
// 02. PUBLIC APPLICATION ROUTES
// ==========================================

const PUBLIC_ROUTES = Object.freeze([
  "/",
  "/markets",
  "/settings",
  "/about",
  "/help",
  "/support",
  "/privacy",
  "/terms",
  "/risk-disclosure",
]);

// ==========================================
// 03. AUTHENTICATION ROUTES
//
// Exact matching prevents future unknown
// authentication subroutes from becoming
// public automatically.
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
// 04. DEMO APPLICATION ROUTES
//
// Never expose real account balances,
// real orders or financial records here
// without independent authorization.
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

const PROTECTED_ROUTES = Object.freeze([
  "/account",
  "/profile",
  "/security",
  "/devices",
  "/sessions",
  "/kyc",
  "/identity",
  "/bank-accounts",
  "/payment-methods",
  "/wallet/deposit",
  "/wallet/withdraw",
  "/wallet/withdrawal",
  "/wallet/transfer",
]);

// ==========================================
// 06. ADMINISTRATIVE ROUTES
// ==========================================

const ADMIN_ROUTES = Object.freeze([
  "/admin",
  "/api/admin",
  "/api/internal",
]);

// ==========================================
// 07. PUBLIC API ALLOWLIST
// ==========================================

const PUBLIC_API_ROUTES = Object.freeze([
  "/api/health",
  "/api/markets",
  "/api/currency/rates",
]);

// ==========================================
// 08. AUTHENTICATION API ALLOWLIST
//
// Each endpoint must implement its own
// validation, rate limits and authorization.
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
// 09. REAL FINANCIAL API SAFETY LOCK
// ==========================================

const DISABLED_FINANCIAL_API_ROUTES =
  Object.freeze([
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
// 10. RESERVED FINANCIAL PAGE ROUTES
//
// These pages may display development
// interfaces but must not execute real
// financial operations.
// ==========================================

const FINANCIAL_PAGE_ROUTES =
  Object.freeze([
    "/wallet/deposit",
    "/wallet/withdraw",
    "/wallet/withdrawal",
    "/wallet/transfer",
    "/bank-accounts",
    "/payment-methods",
  ]);

// ==========================================
// 11. ROUTE TYPES
// ==========================================

const ROUTE_TYPE = Object.freeze({
  PUBLIC: "public",

  PUBLIC_API: "public_api",

  AUTH: "auth",

  AUTH_API: "auth_api",

  CALLBACK: "callback",

  DEMO: "demo",

  PROTECTED: "protected",

  PROTECTED_API: "protected_api",

  ADMIN: "admin",

  FINANCIAL_DISABLED: "financial_disabled",
});

// ==========================================
// 12. PATH NORMALIZATION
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

  // Reject ambiguous encoded separators,
  // control characters and backslashes.

  if (
    /[\u0000-\u001f\u007f\\]/.test(value) ||
    /%(?:2f|5c|00|25)/i.test(value)
  ) {
    return null;
  }

  try {
    const decoded =
      decodeURIComponent(value);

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

    if (decoded === "/") {
      return "/";
    }

    return decoded.replace(/\/+$/, "");

  } catch {
    return null;
  }
}

// ==========================================
// 13. ROUTE MATCHING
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
    (route) =>
      matchesRoute(pathname, route)
  );
}

function isApiRequest(pathname) {
  return matchesRoute(
    pathname,
    "/api"
  );
}

function isReadOnlyMethod(method) {
  return (
    method === "GET" ||
    method === "HEAD"
  );
}

// ==========================================
// 14. ADVANCED ROUTE CLASSIFICATION
//
// Priority:
// Admin > Financial > Callback >
// API > Protected > Auth > Demo > Public
// ==========================================

function classifyRoute(pathname, method) {
  if (
    matchesAnyRoute(
      pathname,
      ADMIN_ROUTES
    )
  ) {
    return ROUTE_TYPE.ADMIN;
  }

  if (
    matchesAnyRoute(
      pathname,
      DISABLED_FINANCIAL_API_ROUTES
    )
  ) {
    return ROUTE_TYPE.FINANCIAL_DISABLED;
  }

  if (
    pathname ===
    ROUTE_SECURITY_CONFIG.callbackPath
  ) {
    return ROUTE_TYPE.CALLBACK;
  }

  if (isApiRequest(pathname)) {
    if (
      AUTH_API_ROUTES.includes(pathname)
    ) {
      return ROUTE_TYPE.AUTH_API;
    }

    if (
      isReadOnlyMethod(method) &&
      PUBLIC_API_ROUTES.includes(pathname)
    ) {
      return ROUTE_TYPE.PUBLIC_API;
    }

    return ROUTE_TYPE.PROTECTED_API;
  }

  if (
    matchesAnyRoute(
      pathname,
      PROTECTED_ROUTES
    )
  ) {
    return ROUTE_TYPE.PROTECTED;
  }

  if (AUTH_ROUTES.includes(pathname)) {
    return ROUTE_TYPE.AUTH;
  }

  if (
    matchesAnyRoute(
      pathname,
      DEMO_ROUTES
    )
  ) {
    return ROUTE_SECURITY_CONFIG
      .requireAuthenticationForDemo
        ? ROUTE_TYPE.PROTECTED
        : ROUTE_TYPE.DEMO;
  }

  if (
    PUBLIC_ROUTES.includes(pathname)
  ) {
    return ROUTE_TYPE.PUBLIC;
  }

  // Unknown routes fail closed.

  return ROUTE_TYPE.PROTECTED;
}

// ==========================================
// 15. SECURITY RESPONSE HEADERS
// ==========================================

function applySecurityHeaders(
  response,
  {
    privateResponse = true,
  } = {}
) {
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

  if (privateResponse) {
    response.headers.set(
      "X-Robots-Tag",
      "noindex, nofollow, noarchive"
    );

    return applySessionCacheControl(
      response
    );
  }

  return response;
}

// ==========================================
// 16. STANDARD SECURITY RESPONSE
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
// 17. TRUSTED REDIRECT ORIGIN
//
// Production requires an explicitly
// configured HTTPS application URL.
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

  if (
    process.env.NODE_ENV !== "production"
  ) {
    const url = new URL(request.url);

    if (
      [
        "localhost",
        "127.0.0.1",
      ].includes(url.hostname)
    ) {
      return url.origin;
    }
  }

  throw new Error(
    "Application origin is not configured."
  );
}

// ==========================================
// 18. SAFE AUTHENTICATION REDIRECT
//
// Only known authentication destinations
// are accepted. Never forward credentials
// or arbitrary query strings.
// ==========================================

function createAuthRedirect(
  request,
  session,
  pathname,
  returnTo = null
) {
  const allowedDestinations = [
    "/login",
    "/verify-email",
    "/auth/mfa",
    "/reset-password",
  ];

  if (
    !allowedDestinations.includes(pathname)
  ) {
    return createSecurityResponse({
      session,

      code: "INVALID_REDIRECT",

      message:
        "The authentication destination is invalid.",

      status: 400,
    });
  }

  const origin =
    getTrustedOrigin(request);

  const destination =
    new URL(pathname, origin);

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

  const redirectResponse =
    NextResponse.redirect(
      destination,
      303
    );

  const response =
    session?.response
      ? copySessionCookies(
          session.response,
          redirectResponse
        )
      : redirectResponse;

  return applySecurityHeaders(response);
}

// ==========================================
// 19. AUTHENTICATION SERVICE STATUS
// ==========================================

function isAuthUnavailable(session) {
  return [
    SESSION_STATUS.NOT_CONFIGURED,
    SESSION_STATUS.UNAVAILABLE,
  ].includes(session?.status);
}

function hasVerifiedSession(session) {
  return Boolean(
    session?.authenticated &&
    session.status ===
      SESSION_STATUS.AUTHENTICATED &&
    session.identity?.id
  );
}

// ==========================================
// 20. PROTECTED ROUTE RESPONSE
// ==========================================

function handleUnauthenticatedRequest(
  request,
  session,
  pathname,
  method
) {
  if (isAuthUnavailable(session)) {
    return createSecurityResponse({
      session,

      code: "AUTH_SERVICE_UNAVAILABLE",

      message:
        "Authentication is temporarily unavailable.",

      status: 503,
    });
  }

  if (isApiRequest(pathname)) {
    return applySecurityHeaders(
      createSessionErrorResponse(
        session
      )
    );
  }

  // Do not redirect protected mutations.

  if (!isReadOnlyMethod(method)) {
    return createSecurityResponse({
      session,

      code: "AUTHENTICATION_REQUIRED",

      message:
        "A verified account session is required.",

      status: 401,
    });
  }

  return createAuthRedirect(
    request,

    session,

    ROUTE_SECURITY_CONFIG.loginPath,

    pathname
  );
}

// ==========================================
// 21. EMAIL VERIFICATION GUARD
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
// 22. MFA SECURITY BOUNDARY
//
// The current session proxy does not
// return a verified assurance level.
//
// Do not assume that an authenticated
// session has completed MFA.
//
// Protected handlers must independently
// enforce the required assurance level.
// ==========================================

function handleProtectedApi(
  session
) {
  // Until individual protected API
  // handlers have been implemented and
  // audited, keep them disabled.

  return createSecurityResponse({
    session,

    code: "PROTECTED_API_NOT_ENABLED",

    message:
      "This protected service is not available yet.",

    status: 503,
  });
}

// ==========================================
// 23. AUTHENTICATION CALLBACK BYPASS
//
// The callback route performs its own
// credential exchange and validation.
//
// Do not refresh the existing session
// before exchanging a new callback code.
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
// 24. GLOBAL REQUEST PROXY
//
// Next.js 16 convention.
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

      message:
        "The requested path is invalid.",

      status: 400,
    });
  }

  const routeType =
    classifyRoute(
      pathname,
      method
    );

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
        code:
          "FINANCIAL_OPERATIONS_DISABLED",

        message:
          "Real financial operations are currently disabled.",

        status: 503,
      });
    }

    // ======================================
    // C. SECURE CALLBACK
    // ======================================

    if (
      routeType === ROUTE_TYPE.CALLBACK
    ) {
      return handleCallbackRequest(
        method
      );
    }

    // ======================================
    // D. REFRESH VERIFIED SESSION
    // ======================================

    const session =
      await refreshSupabaseSession(
        request
      );

    // ======================================
    // E. PUBLIC APPLICATION ROUTES
    // ======================================

    if (
      [
        ROUTE_TYPE.PUBLIC,
        ROUTE_TYPE.PUBLIC_API,
        ROUTE_TYPE.DEMO,
      ].includes(routeType)
    ) {
      return applySecurityHeaders(
        session.response,

        {
          privateResponse: true,
        }
      );
    }

    // ======================================
    // F. AUTHENTICATION PAGES
    //
    // Keep login, registration, recovery,
    // verification and MFA accessible.
    //
    // Avoid automatic redirect loops.
    // AuthContext manages page-level flow.
    // ======================================

    if (
      routeType === ROUTE_TYPE.AUTH
    ) {
      return applySecurityHeaders(
        session.response
      );
    }

    // ======================================
    // G. AUTHENTICATION API ROUTES
    //
    // These handlers are not yet enabled.
    // Existing browser Supabase auth
    // continues to work independently.
    // ======================================

    if (
      routeType === ROUTE_TYPE.AUTH_API
    ) {
      return createSecurityResponse({
        session,

        code: "AUTH_API_NOT_ENABLED",

        message:
          "This authentication endpoint is not available yet.",

        status: 503,
      });
    }

    // ======================================
    // H. VERIFIED ACCOUNT SESSION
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
    //
    // Applies to every protected route.
    // ======================================

    if (
      !session.identity?.emailVerified
    ) {
      return handleUnverifiedEmail(
        request,

        session,

        pathname,

        method
      );
    }

    // ======================================
    // J. PROTECTED API SAFETY LOCK
    // ======================================

    if (
      routeType ===
      ROUTE_TYPE.PROTECTED_API
    ) {
      return handleProtectedApi(
        session
      );
    }

    // ======================================
    // K. PROTECTED MUTATION SAFETY LOCK
    //
    // Enable individual Server Actions
    // only after authorization is added.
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
    // L. FINANCIAL PAGE SAFETY LOCK
    //
    // Future development pages can be
    // enabled individually after review.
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
    // M. PROTECTED PAGE ACCESS
    //
    // This is only a preliminary gate.
    // Pages must independently enforce
    // MFA, ownership and authorization
    // before returning private data.
    // ======================================

    return applySecurityHeaders(
      session.response
    );

  } catch {
    // Never expose internal errors,
    // session tokens or credentials.

    return createSecurityResponse({
      code: "SECURITY_GATEWAY_UNAVAILABLE",

      message:
        "The security gateway is temporarily unavailable.",

      status: 503,
    });
  }
}

// ==========================================
// 25. NEXT.JS REQUEST MATCHER
//
// Keep API routes included.
// Exclude known framework static assets.
// ==========================================

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico$|manifest.webmanifest$|robots.txt$|sitemap.xml$).*)",
  ],
};

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL ROUTE PROTECTION V2
// ==========================================

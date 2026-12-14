
import { NextResponse } from "next/server";

import {
  SESSION_STATUS,
  refreshSupabaseSession,
  copySessionCookies,
  applySessionCacheControl,
} from "./lib/supabase/proxy";

// ==========================================
// SPL TRADEX PRO
// GLOBAL AUTHENTICATION ENTRY PROTECTION
// VERSION 3.0
// ==========================================

const ROUTE_SECURITY_CONFIG = Object.freeze({
  version: 3,
  applicationName: "SPL Tradex Pro",

  requireAuthenticationForDashboard: true,
  requireAuthenticationForDemo: true,

  authenticationPagesReady: true,
  callbackReady: true,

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
// 08. RESERVED AUTHENTICATION APIs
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
// 09. FINANCIAL API SECURITY LOCK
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
// 10. RESERVED FINANCIAL PAGES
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
// 11. ROUTE CLASSIFICATION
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
  ADMIN: "admin",
  FINANCIAL_DISABLED: "financial_disabled",
});

// ==========================================
// 12. SAFE PATH NORMALIZATION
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
    (route) => matchesRoute(pathname, route)
  );
}

function isApiRequest(pathname) {
  return matchesRoute(pathname, "/api");
}

function isReadOnlyMethod(method) {
  return method === "GET" || method === "HEAD";
}

// ==========================================
// 14. ADVANCED ROUTE CLASSIFIER
// ==========================================

function classifyRoute(pathname, method) {
  if (matchesAnyRoute(pathname, ADMIN_ROUTES)) {
    return ROUTE_TYPE.ADMIN;
  }

  if (
    matchesAnyRoute(
      pathname,
      FINANCIAL_API_ROUTES
    )
  ) {
    return ROUTE_TYPE.FINANCIAL_DISABLED;
  }

  if (
    pathname === ROUTE_SECURITY_CONFIG.callbackPath
  ) {
    return ROUTE_TYPE.CALLBACK;
  }

  if (isApiRequest(pathname)) {
    if (AUTH_API_ROUTES.includes(pathname)) {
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

  if (AUTH_ROUTES.includes(pathname)) {
    return ROUTE_TYPE.AUTH;
  }

  if (
    matchesAnyRoute(
      pathname,
      FINANCIAL_PAGE_ROUTES
    ) ||
    matchesAnyRoute(pathname, ACCOUNT_ROUTES)
  ) {
    return ROUTE_TYPE.PROTECTED;
  }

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

  if (matchesAnyRoute(pathname, DEMO_ROUTES)) {
    return ROUTE_SECURITY_CONFIG
      .requireAuthenticationForDemo
      ? ROUTE_TYPE.PROTECTED
      : ROUTE_TYPE.DEMO;
  }

  if (PUBLIC_ROUTES.includes(pathname)) {
    return ROUTE_TYPE.PUBLIC;
  }

  // Unknown routes remain protected.

  return ROUTE_TYPE.PROTECTED;
}

// ==========================================
// 15. SECURITY RESPONSE HEADERS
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
// 17. TRUSTED APPLICATION ORIGIN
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

  // Allow same-origin navigation on the
  // current Vercel deployment.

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
// 18. SAFE AUTHENTICATION REDIRECT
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
// 19. VERIFIED SESSION CHECK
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
// 20. AUTHENTICATION ENTRY GUARD
// ==========================================

function handleUnauthenticatedRequest(
  request,
  session,
  pathname,
  method
) {
  const unavailable =
    isAuthUnavailable(session);

  // API requests and mutations must
  // receive an error instead of HTML.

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

  // IMPORTANT:
  // Missing Supabase configuration must
  // not expose the dashboard.
  //
  // Show the login page with an appropriate
  // authentication availability warning.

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
// 22. SECURE CALLBACK HANDLING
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
// 23. GLOBAL AUTHENTICATION PROXY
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
    //
    // Login, registration and recovery
    // remain accessible without a session.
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
    //
    // Home dashboard is no longer public.
    // Guests are redirected to /login.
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
    // J. PROTECTED API SECURITY LOCK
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
    // K. PROTECTED MUTATION SECURITY LOCK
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
    // L. FINANCIAL PAGE SECURITY LOCK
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
    // M. VERIFIED SESSION PAGE ACCESS
    //
    // This proxy verifies identity and email.
    // MFA assurance and resource ownership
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
// 24. NEXT.JS 16 REQUEST MATCHER
// ==========================================

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico$|manifest.webmanifest$|robots.txt$|sitemap.xml$).*)",
  ],
};

// ==========================================
// END — SPL TRADEX PRO
// GLOBAL AUTHENTICATION ENTRY PROTECTION V3
// ==========================================

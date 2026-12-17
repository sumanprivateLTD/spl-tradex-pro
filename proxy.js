
import { NextResponse } from "next/server";

import {
  SESSION_STATUS,
  SESSION_MFA_STATUS,
  refreshSupabaseSession,
  copySessionCookies,
  applySessionCacheControl,
  getSessionAccessDecision,
} from "./lib/supabase/proxy";

// ==========================================
// SPL TRADEX PRO
// GLOBAL SECURITY & AUTHORIZATION GATEWAY
// VERSION 4.0.0
// MANDATORY SERVER-SIDE MFA
// ==========================================

// ==========================================
// 01. GLOBAL SECURITY CONFIGURATION
// ==========================================

const ROUTE_SECURITY_CONFIG = Object.freeze({
  version: "4.0.0",

  applicationName: "SPL Tradex Pro",

  requireAuthentication: true,

  requireVerifiedEmail: true,

  mandatoryMfa: true,

  requiredFactorType: "totp",

  requiredAssuranceLevel: "aal2",

  authenticationPagesReady: true,

  callbackReady: true,

  marketDataEnabled: true,

  marketStreamingEnabled: false,

  realTradingEnabled: false,

  realDepositsEnabled: false,

  realWithdrawalsEnabled: false,

  adminAuthorizationReady: false,

  sessionMfaExpirationImplemented: false,

  withdrawalMfaImplemented: false,

  loginPath: "/login",

  registrationPath: "/register",

  verificationPath: "/verify-email",

  mfaPath: "/auth/mfa",

  recoveryPath: "/reset-password",

  callbackPath: "/auth/callback",

  dashboardPath: "/",
});

// ==========================================
// 02. PUBLIC INFORMATION ROUTES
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
// 03. AUTHENTICATION ROUTES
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
// 04. PROTECTED DASHBOARD ROUTES
// ==========================================

const DASHBOARD_ROUTES = Object.freeze([
  "/",
  "/markets",
  "/settings",
]);

// ==========================================
// 05. PROTECTED WORKSPACE ROUTES
// ==========================================

const WORKSPACE_ROUTES = Object.freeze([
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
// 06. PROTECTED ACCOUNT ROUTES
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
// 07. ADMIN SECURITY LOCK
// ==========================================

const ADMIN_ROUTES = Object.freeze([
  "/admin",
  "/api/admin",
  "/api/internal",
]);

// ==========================================
// 08. PUBLIC READ-ONLY APIs
// ==========================================

const PUBLIC_API_ROUTES = Object.freeze([
  "/api/health",
  "/api/markets",
  "/api/currency/rates",
]);

// ==========================================
// 09. PRIVATE MARKET DATA APIs
// ==========================================

const MARKET_API_ROUTES = Object.freeze([
  "/api/markets/quotes",
  "/api/markets/candles",
]);

// ==========================================
// 10. RESERVED AUTHENTICATION APIs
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
// 11. FINANCIAL API SECURITY LOCK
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
// 12. RESERVED FINANCIAL PAGES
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
// 13. ROUTE CLASSIFICATION TYPES
// ==========================================

const ROUTE_TYPE = Object.freeze({
  PUBLIC: "public",

  PUBLIC_API: "public_api",

  AUTH: "auth",

  AUTH_API: "auth_api",

  CALLBACK: "callback",

  DASHBOARD: "dashboard",

  WORKSPACE: "workspace",

  PROTECTED: "protected",

  PROTECTED_API: "protected_api",

  MARKET_API: "market_api",

  ADMIN: "admin",

  FINANCIAL_API_DISABLED:
    "financial_api_disabled",

  FINANCIAL_PAGE_DISABLED:
    "financial_page_disabled",
});

// ==========================================
// 14. SAFE PATH NORMALIZATION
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
    const decoded =
      decodeURIComponent(value);

    if (
      /[\u0000-\u001f\u007f\\?#]/.test(
        decoded
      ) ||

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
// 15. ROUTE MATCHING UTILITIES
// ==========================================

function matchesRoute(pathname, route) {
  if (route === "/") {
    return pathname === "/";
  }

  return (
    pathname === route ||

    pathname.startsWith(
      `${route}/`
    )
  );
}

function matchesAnyRoute(
  pathname,
  routes
) {
  return routes.some(
    (route) =>
      matchesRoute(
        pathname,
        route
      )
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

function isMarketApiRoute(pathname) {
  return MARKET_API_ROUTES.includes(
    pathname
  );
}

// ==========================================
// 16. ADVANCED ROUTE CLASSIFIER
// ==========================================

function classifyRoute(
  pathname,
  method
) {
  // Administrative routes remain locked.

  if (
    matchesAnyRoute(
      pathname,
      ADMIN_ROUTES
    )
  ) {
    return ROUTE_TYPE.ADMIN;
  }

  // Financial API operations remain locked.

  if (
    matchesAnyRoute(
      pathname,
      FINANCIAL_API_ROUTES
    )
  ) {
    return ROUTE_TYPE
      .FINANCIAL_API_DISABLED;
  }

  // Authentication callback.

  if (
    pathname ===
    ROUTE_SECURITY_CONFIG.callbackPath
  ) {
    return ROUTE_TYPE.CALLBACK;
  }

  // API route classification.

  if (isApiRequest(pathname)) {
    if (
      AUTH_API_ROUTES.includes(
        pathname
      )
    ) {
      return ROUTE_TYPE.AUTH_API;
    }

    if (
      isMarketApiRoute(pathname)
    ) {
      return ROUTE_TYPE.MARKET_API;
    }

    if (
      isReadOnlyMethod(method) &&

      PUBLIC_API_ROUTES.includes(
        pathname
      )
    ) {
      return ROUTE_TYPE.PUBLIC_API;
    }

    return ROUTE_TYPE.PROTECTED_API;
  }

  // Authentication pages must remain
  // reachable before MFA verification.

  if (
    AUTH_ROUTES.includes(pathname)
  ) {
    return ROUTE_TYPE.AUTH;
  }

  // Reserved financial pages.

  if (
    matchesAnyRoute(
      pathname,
      FINANCIAL_PAGE_ROUTES
    )
  ) {
    return ROUTE_TYPE
      .FINANCIAL_PAGE_DISABLED;
  }

  // Protected account pages.

  if (
    matchesAnyRoute(
      pathname,
      ACCOUNT_ROUTES
    )
  ) {
    return ROUTE_TYPE.PROTECTED;
  }

  // Protected dashboard pages.

  if (
    matchesAnyRoute(
      pathname,
      DASHBOARD_ROUTES
    )
  ) {
    return ROUTE_TYPE.DASHBOARD;
  }

  // Protected workspace pages.

  if (
    matchesAnyRoute(
      pathname,
      WORKSPACE_ROUTES
    )
  ) {
    return ROUTE_TYPE.WORKSPACE;
  }

  // Public information pages.

  if (
    PUBLIC_ROUTES.includes(pathname)
  ) {
    return ROUTE_TYPE.PUBLIC;
  }

  // Fail closed for unknown routes.

  return ROUTE_TYPE.PROTECTED;
}

// ==========================================
// 17. SECURITY RESPONSE HEADERS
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

  const existingVary =
    response.headers.get("Vary") || "";

  const varyValues =
    existingVary
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);

  if (
    !varyValues.includes("*") &&

    !varyValues.some(
      (value) =>
        value.toLowerCase() === "cookie"
    )
  ) {
    varyValues.push("Cookie");
  }

  if (varyValues.length > 0) {
    response.headers.set(
      "Vary",
      varyValues.join(", ")
    );
  }

  return applySessionCacheControl(
    response
  );
}

// ==========================================
// 18. STANDARD SECURITY ERROR RESPONSE
// ==========================================

function createSecurityResponse({
  session = null,

  code = "ACCESS_DENIED",

  message = "Access denied.",

  status = 403,

  requiredAction = null,

  requiredPath = null,
} = {}) {
  const error = {
    code,
    message,
  };

  if (requiredAction) {
    error.requiredAction =
      requiredAction;
  }

  if (requiredPath) {
    error.requiredPath =
      requiredPath;
  }

  let response =
    NextResponse.json(
      {
        success: false,
        error,
      },
      {
        status,
      }
    );

  if (session?.response) {
    response =
      copySessionCookies(
        session.response,
        response
      );
  }

  return applySecurityHeaders(
    response
  );
}

// ==========================================
// 19. TRUSTED APPLICATION ORIGIN
// ==========================================

function getTrustedOrigin(request) {
  const configuredUrl =
    process.env
      .NEXT_PUBLIC_APP_URL
      ?.trim();

  if (configuredUrl) {
    const url =
      new URL(configuredUrl);

    const localDevelopment =
      process.env.NODE_ENV !==
        "production" &&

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

  const requestUrl =
    new URL(request.url);

  const allowedHosts = [
    process.env.VERCEL_URL?.trim(),

    process.env
      .VERCEL_PROJECT_PRODUCTION_URL
      ?.trim(),
  ].filter(Boolean);

  if (
    requestUrl.protocol === "https:" &&

    allowedHosts.includes(
      requestUrl.host
    )
  ) {
    return requestUrl.origin;
  }

  if (
    process.env.NODE_ENV !==
      "production" &&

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
// 20. SAFE RETURN DESTINATION
// ==========================================

function getSafeReturnPath(value) {
  const pathname =
    normalizePathname(value);

  if (!pathname) {
    return null;
  }

  const routeType =
    classifyRoute(
      pathname,
      "GET"
    );

  if (
    [
      ROUTE_TYPE.DASHBOARD,

      ROUTE_TYPE.WORKSPACE,

      ROUTE_TYPE.PROTECTED,
    ].includes(routeType)
  ) {
    return pathname;
  }

  return null;
}

// ==========================================
// 21. SECURE AUTHENTICATION REDIRECT
// ==========================================

function createAuthRedirect(
  request,

  session,

  pathname,

  {
    returnTo = null,

    reason = null,
  } = {}
) {
  const allowedDestinations = [
    "/",

    "/login",

    "/verify-email",

    "/auth/mfa",

    "/reset-password",
  ];

  if (
    !allowedDestinations.includes(
      pathname
    )
  ) {
    return createSecurityResponse({
      session,

      code: "INVALID_REDIRECT",

      message:
        "Invalid authentication destination.",

      status: 400,
    });
  }

  const origin =
    getTrustedOrigin(request);

  const destination =
    new URL(
      pathname,
      origin
    );

  const safeReturnPath =
    getSafeReturnPath(returnTo);

  if (
    safeReturnPath &&

    pathname !== "/"
  ) {
    destination.searchParams.set(
      "next",
      safeReturnPath
    );
  }

  const allowedReasons = [
    "auth_unavailable",

    "session_failed",

    "email_required",

    "mfa_enrollment_required",

    "mfa_verification_required",
  ];

  if (
    allowedReasons.includes(reason)
  ) {
    destination.searchParams.set(
      "reason",
      reason
    );
  }

  let response =
    NextResponse.redirect(
      destination,
      303
    );

  if (session?.response) {
    response =
      copySessionCookies(
        session.response,
        response
      );
  }

  response =
    applySecurityHeaders(response);

  response.headers.set(
    "Referrer-Policy",
    "no-referrer"
  );

  return response;
}

// ==========================================
// 22. VERIFIED SESSION CHECK
// ==========================================

function hasVerifiedSession(session) {
  return Boolean(
    session?.authenticated === true &&

    session.status ===
      SESSION_STATUS.AUTHENTICATED &&

    session.identity?.id &&

    session.identity?.isAnonymous !== true
  );
}

// ==========================================
// 23. AUTHENTICATION AVAILABILITY
// ==========================================

function isAuthUnavailable(session) {
  return [
    SESSION_STATUS.NOT_CONFIGURED,

    SESSION_STATUS.UNAVAILABLE,
  ].includes(session?.status);
}

// ==========================================
// 24. UNAUTHENTICATED REQUEST HANDLER
// ==========================================

function handleUnauthenticatedRequest(
  request,

  session,

  pathname,

  method
) {
  const unavailable =
    isAuthUnavailable(session);

  if (unavailable) {
    return createSecurityResponse({
      session,

      code: "AUTH_SERVICE_UNAVAILABLE",

      message:
        "Authentication is temporarily unavailable. Please try again.",

      status: 503,

      requiredAction: "retry",
    });
  }

  if (
    isApiRequest(pathname) ||

    !isReadOnlyMethod(method)
  ) {
    return createSecurityResponse({
      session,

      code: "AUTHENTICATION_REQUIRED",

      message:
        "A verified account session is required.",

      status: 401,

      requiredAction: "login",

      requiredPath:
        ROUTE_SECURITY_CONFIG.loginPath,
    });
  }

  return createAuthRedirect(
    request,

    session,

    ROUTE_SECURITY_CONFIG.loginPath,

    {
      returnTo: pathname,
    }
  );
}

// ==========================================
// 25. EMAIL VERIFICATION GUARD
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

      requiredAction: "verify_email",

      requiredPath:
        ROUTE_SECURITY_CONFIG
          .verificationPath,
    });
  }

  return createAuthRedirect(
    request,

    session,

    ROUTE_SECURITY_CONFIG
      .verificationPath,

    {
      returnTo: pathname,

      reason: "email_required",
    }
  );
}

// ==========================================
// 26. MANDATORY MFA ACCESS CHECK
// ==========================================

function hasMandatoryMfa(session) {
  if (!hasVerifiedSession(session)) {
    return false;
  }

  if (
    session.identity.emailVerified !== true
  ) {
    return false;
  }

  const assurance =
    session.assurance;

  return Boolean(
    session.canAccessAccount === true &&

    session.mfaVerified === true &&

    assurance?.available === true &&

    assurance.status ===
      SESSION_MFA_STATUS.VERIFIED &&

    assurance.authenticatorEnabled === true &&

    assurance.verifiedFactorCount > 0 &&

    assurance.currentLevel === "aal2" &&

    assurance.nextLevel === "aal2" &&

    assurance.requiresMfa === false &&

    assurance.mfaVerified === true
  );
}

// ==========================================
// 27. MANDATORY MFA REQUEST HANDLER
// ==========================================

function handleMandatoryMfa(
  request,

  session,

  pathname,

  method
) {
  const decision =
    getSessionAccessDecision(
      session
    );

  // Inconsistent security results
  // must never grant account access.

  if (decision.allowed) {
    return createSecurityResponse({
      session,

      code: "SECURITY_STATE_INCONSISTENT",

      message:
        "Account security could not be confirmed.",

      status: 503,

      requiredAction: "retry",
    });
  }

  const code =
    decision.error?.code ||
    "MFA_STATUS_UNAVAILABLE";

  const status =
    decision.error?.status || 503;

  const message =
    decision.error?.message ||
    "Authenticator security could not be confirmed.";

  const requiresEnrollment =
    code === "MFA_ENROLLMENT_REQUIRED";

  const requiresVerification =
    code === "MFA_VERIFICATION_REQUIRED";

  // Fail closed when the MFA service
  // is unavailable or inconsistent.

  if (
    !requiresEnrollment &&
    !requiresVerification
  ) {
    return createSecurityResponse({
      session,

      code,

      message,

      status,

      requiredAction: "retry",
    });
  }

  const requiredAction =
    requiresEnrollment
      ? "enroll_authenticator"
      : "verify_authenticator";

  // API requests must receive JSON.
  // Never redirect an API to HTML.

  if (
    isApiRequest(pathname) ||

    !isReadOnlyMethod(method)
  ) {
    return createSecurityResponse({
      session,

      code,

      message,

      status: 403,

      requiredAction,

      requiredPath:
        ROUTE_SECURITY_CONFIG.mfaPath,
    });
  }

  return createAuthRedirect(
    request,

    session,

    ROUTE_SECURITY_CONFIG.mfaPath,

    {
      returnTo: pathname,

      reason: requiresEnrollment
        ? "mfa_enrollment_required"
        : "mfa_verification_required",
    }
  );
}

// ==========================================
// 28. SECURE AUTH CALLBACK HANDLER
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
// 29. AUTHENTICATION PAGE HANDLER
//
// Keep login, OTP, recovery and MFA
// reachable while account setup is incomplete.
//
// The dashboard is independently protected.
// ==========================================

function handleAuthPage(
  session,

  method
) {
  if (!isReadOnlyMethod(method)) {
    return createSecurityResponse({
      session,

      code: "METHOD_NOT_ALLOWED",

      message:
        "This authentication page does not support that request method.",

      status: 405,
    });
  }

  const response =
    applySecurityHeaders(
      session.response
    );

  response.headers.set(
    "Referrer-Policy",
    "no-referrer"
  );

  return response;
}

// ==========================================
// 30. PRIVATE MARKET API HANDLER
// ==========================================

function handleMarketApiRequest(
  request,

  session,

  pathname,

  method
) {
  // Mandatory MFA is independently
  // checked again before API forwarding.

  if (!hasMandatoryMfa(session)) {
    return handleMandatoryMfa(
      request,
      session,
      pathname,
      method
    );
  }

  if (
    !ROUTE_SECURITY_CONFIG
      .marketDataEnabled
  ) {
    return createSecurityResponse({
      session,

      code: "MARKET_DATA_DISABLED",

      message:
        "Market data services are temporarily disabled.",

      status: 503,
    });
  }

  if (
    !isMarketApiRoute(pathname)
  ) {
    return createSecurityResponse({
      session,

      code: "MARKET_ENDPOINT_NOT_ALLOWED",

      message:
        "This market endpoint is not available.",

      status: 403,
    });
  }

  if (method !== "GET") {
    const response =
      createSecurityResponse({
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

  const fetchSite =
    request.headers.get(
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

  // Individual API handlers must still
  // enforce private tester authorization
  // and their own security checks.

  const response =
    applySecurityHeaders(
      session.response
    );

  response.headers.set(
    "Cache-Control",
    "private, no-store, max-age=0"
  );

  return response;
}

// ==========================================
// 31. GLOBAL SECURITY GATEWAY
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

    if (
      routeType === ROUTE_TYPE.ADMIN
    ) {
      return createSecurityResponse({
        code: "ADMIN_ACCESS_DISABLED",

        message:
          "Administrative access is not available.",

        status: 403,
      });
    }

    // ======================================
    // B. FINANCIAL API SECURITY LOCK
    // ======================================

    if (
      routeType ===
      ROUTE_TYPE.FINANCIAL_API_DISABLED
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

    if (
      routeType ===
      ROUTE_TYPE.CALLBACK
    ) {
      return handleCallbackRequest(
        method
      );
    }

    // ======================================
    // D. RESERVED AUTHENTICATION APIs
    // ======================================

    if (
      routeType === ROUTE_TYPE.AUTH_API
    ) {
      return createSecurityResponse({
        code: "AUTH_API_NOT_ENABLED",

        message:
          "This authentication endpoint is not available yet.",

        status: 503,
      });
    }

    // ======================================
    // E. PUBLIC ROUTE OPTIMIZATION
    //
    // Public and authentication pages
    // do not require an MFA lookup.
    // Protected routes always do.
    // ======================================

    const publicRoute = [
      ROUTE_TYPE.PUBLIC,

      ROUTE_TYPE.PUBLIC_API,

      ROUTE_TYPE.AUTH,
    ].includes(routeType);

    // ======================================
    // F. VERIFIED SESSION REFRESH
    // ======================================

    const session =
      await refreshSupabaseSession(
        request,

        {
          checkMfa: !publicRoute,
        }
      );

    // ======================================
    // G. PUBLIC INFORMATION ACCESS
    // ======================================

    if (
      routeType === ROUTE_TYPE.PUBLIC ||

      routeType === ROUTE_TYPE.PUBLIC_API
    ) {
      if (!isReadOnlyMethod(method)) {
        return createSecurityResponse({
          session,

          code: "METHOD_NOT_ALLOWED",

          message:
            "This public endpoint is read-only.",

          status: 405,
        });
      }

      return applySecurityHeaders(
        session.response
      );
    }

    // ======================================
    // H. AUTHENTICATION PAGE ACCESS
    //
    // Never block the MFA setup page
    // because the user has not enrolled.
    // ======================================

    if (
      routeType === ROUTE_TYPE.AUTH
    ) {
      return handleAuthPage(
        session,
        method
      );
    }

    // ======================================
    // I. VERIFIED IDENTITY REQUIRED
    // ======================================

    if (
      !hasVerifiedSession(session)
    ) {
      return handleUnauthenticatedRequest(
        request,

        session,

        pathname,

        method
      );
    }

    // ======================================
    // J. VERIFIED EMAIL REQUIRED
    // ======================================

    if (
      session.identity?.emailVerified !== true
    ) {
      return handleUnverifiedEmail(
        request,

        session,

        pathname,

        method
      );
    }

    // ======================================
    // K. MANDATORY SERVER-SIDE MFA
    //
    // No registered TOTP:
    // Redirect to authenticator setup.
    //
    // Registered TOTP but AAL1:
    // Redirect to authenticator challenge.
    //
    // Verified TOTP and AAL2:
    // Continue authorization.
    //
    // Unknown security status:
    // Deny access.
    // ======================================

    if (
      !hasMandatoryMfa(session)
    ) {
      return handleMandatoryMfa(
        request,

        session,

        pathname,

        method
      );
    }

    // ======================================
    // L. PRIVATE MARKET API ACCESS
    // ======================================

    if (
      routeType ===
      ROUTE_TYPE.MARKET_API
    ) {
      return handleMarketApiRequest(
        request,

        session,

        pathname,

        method
      );
    }

    // ======================================
    // M. UNKNOWN PROTECTED API LOCK
    // ======================================

    if (
      routeType ===
      ROUTE_TYPE.PROTECTED_API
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
    // N. PROTECTED MUTATION LOCK
    // ======================================

    if (
      !isReadOnlyMethod(method)
    ) {
      return createSecurityResponse({
        session,

        code: "PROTECTED_ACTION_DISABLED",

        message:
          "This protected action is not available yet.",

        status: 503,
      });
    }

    // ======================================
    // O. FINANCIAL PAGE SECURITY LOCK
    // ======================================

    if (
      routeType ===
      ROUTE_TYPE.FINANCIAL_PAGE_DISABLED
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
    // P. VERIFIED ACCOUNT ACCESS
    //
    // Identity verified.
    // Email verified.
    // Registered TOTP verified.
    // AAL2 assurance confirmed.
    //
    // Resource-level authorization and
    // database RLS remain independently
    // required.
    // ======================================

    return applySecurityHeaders(
      session.response
    );

  } catch {
    // Never expose internal credentials,
    // authentication tokens or stack traces.

    return createSecurityResponse({
      code: "SECURITY_GATEWAY_UNAVAILABLE",

      message:
        "The security gateway is temporarily unavailable.",

      status: 503,

      requiredAction: "retry",
    });
  }
}

// ==========================================
// 32. NEXT.JS 16 REQUEST MATCHER
// ==========================================

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico$|manifest.webmanifest$|robots.txt$|sitemap.xml$).*)",
  ],
};

// ==========================================
// END — SPL TRADEX PRO
// GLOBAL SECURITY GATEWAY V4.0.0
// ==========================================

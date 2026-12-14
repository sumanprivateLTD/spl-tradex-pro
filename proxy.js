
// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL ROUTE PROTECTION
// VERSION 1.0
// ==========================================

import { NextResponse } from "next/server";

import {
  SESSION_STATUS,
  refreshSupabaseSession,
  createLoginRedirect,
  createSessionErrorResponse,
  copySessionCookies,
  applySessionCacheControl,
} from "./lib/supabase/proxy";

// ==========================================
// 01. GLOBAL SECURITY CONFIGURATION
// ==========================================

const ROUTE_SECURITY_CONFIG = Object.freeze({
  version: 1,

  applicationName: "SPL Tradex Pro",

  // Keep disabled until authentication
  // pages have been implemented.

  authenticationPagesReady: false,

  // Existing public demo application
  // remains accessible during development.

  requireAuthenticationForDemo: false,

  // Admin routes remain blocked until
  // database-backed authorization exists.

  adminAuthorizationReady: false,

  loginPath: "/login",

  verificationPath: "/verify-email",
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
// ==========================================

const AUTH_ROUTES = Object.freeze([
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/auth",
]);

// ==========================================
// 04. DEMO APPLICATION ROUTES
//
// These routes must never expose real
// financial data without authorization.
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
//
// Only explicitly approved read-only
// endpoints are public.
// ==========================================

const PUBLIC_API_ROUTES = Object.freeze([
  "/api/health",
  "/api/markets",
  "/api/currency/rates",
]);

// ==========================================
// 08. AUTHENTICATION API ALLOWLIST
//
// Authentication endpoints must perform
// their own validation and rate limiting.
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
// 09. VERIFIED EMAIL REQUIREMENTS
// ==========================================

const VERIFIED_EMAIL_ROUTES = Object.freeze([
  "/wallet/deposit",
  "/wallet/withdraw",
  "/wallet/withdrawal",
  "/wallet/transfer",
  "/bank-accounts",
  "/payment-methods",
  "/kyc",
  "/identity",
  "/api/wallet",
  "/api/payments",
  "/api/withdrawals",
  "/api/deposits",
  "/api/trading",
  "/api/bank-accounts",
  "/api/payment-methods",
  "/api/kyc",
]);

// ==========================================
// 10. FINANCIAL API SAFETY LOCK
//
// Real financial operations remain
// disabled until secure backend,
// compliance and authorization exist.
// ==========================================

const DISABLED_FINANCIAL_API_ROUTES =
  Object.freeze([
    "/api/wallet",
    "/api/payments",
    "/api/deposits",
    "/api/withdrawals",
    "/api/transfers",
    "/api/trading",
    "/api/bank-accounts",
    "/api/payment-methods",
  ]);

// ==========================================
// 11. ROUTE MATCHING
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
  return routes.some((route) =>
    matchesRoute(pathname, route)
  );
}

// ==========================================
// 12. API REQUEST DETECTION
// ==========================================

function isApiRequest(pathname) {
  return matchesRoute(pathname, "/api");
}

function isReadOnlyMethod(method) {
  return (
    method === "GET" ||
    method === "HEAD"
  );
}

// ==========================================
// 13. ROUTE CLASSIFICATION ENGINE
//
// Priority matters:
// Admin > financial locks > protected
// routes > authentication > demo > public.
// ==========================================

function classifyRoute(pathname, method) {
  if (
    matchesAnyRoute(pathname, ADMIN_ROUTES)
  ) {
    return "admin";
  }

  if (
    matchesAnyRoute(
      pathname,
      DISABLED_FINANCIAL_API_ROUTES
    )
  ) {
    return "financial_disabled";
  }

  if (isApiRequest(pathname)) {
    if (
      AUTH_API_ROUTES.includes(pathname)
    ) {
      return "auth_api";
    }

    if (
      isReadOnlyMethod(method) &&
      PUBLIC_API_ROUTES.includes(pathname)
    ) {
      return "public_api";
    }

    // Unknown API endpoints fail closed.

    return "protected_api";
  }

  if (
    matchesAnyRoute(
      pathname,
      PROTECTED_ROUTES
    )
  ) {
    return "protected";
  }

  if (
    matchesAnyRoute(pathname, AUTH_ROUTES)
  ) {
    return "auth";
  }

  if (
    matchesAnyRoute(pathname, DEMO_ROUTES)
  ) {
    return ROUTE_SECURITY_CONFIG
      .requireAuthenticationForDemo
      ? "protected"
      : "demo";
  }

  if (
    matchesAnyRoute(pathname, PUBLIC_ROUTES)
  ) {
    return "public";
  }

  // Unclassified page routes require
  // authentication by default.

  return "protected";
}

// ==========================================
// 14. STANDARD SECURITY RESPONSE
// ==========================================

function createSecurityResponse(
  session,

  {
    code = "ACCESS_DENIED",

    message = "Access denied.",

    status = 403,
  } = {}
) {
  const response = NextResponse.json(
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

  return copySessionCookies(
    session.response,

    response
  );
}

// ==========================================
// 15. PROTECTED PAGE RESPONSE
// ==========================================

function createProtectedPageResponse(
  request,
  session
) {
  const authUnavailable = [
    SESSION_STATUS.NOT_CONFIGURED,
    SESSION_STATUS.UNAVAILABLE,
  ].includes(session.status);

  if (authUnavailable) {
    return createSecurityResponse(
      session,

      {
        code: "AUTH_SERVICE_UNAVAILABLE",

        message:
          "Authentication is temporarily unavailable.",

        status: 503,
      }
    );
  }

  if (
    !ROUTE_SECURITY_CONFIG
      .authenticationPagesReady
  ) {
    return createSecurityResponse(
      session,

      {
        code: "AUTHENTICATION_REQUIRED",

        message:
          "Authentication is required. The login interface is not available yet.",

        status: 401,
      }
    );
  }

  return createLoginRedirect(
    request,

    session.response,

    {
      loginPath:
        ROUTE_SECURITY_CONFIG.loginPath,
    }
  );
}

// ==========================================
// 16. EMAIL VERIFICATION RESPONSE
// ==========================================

function createEmailVerificationResponse(
  request,
  session
) {
  if (
    isApiRequest(
      request.nextUrl.pathname
    ) ||

    !ROUTE_SECURITY_CONFIG
      .authenticationPagesReady
  ) {
    return createSecurityResponse(
      session,

      {
        code: "EMAIL_VERIFICATION_REQUIRED",

        message:
          "Verify your email address before continuing.",

        status: 403,
      }
    );
  }

  const destination = new URL(
    ROUTE_SECURITY_CONFIG.verificationPath,

    request.url
  );

  const response =
    NextResponse.redirect(
      destination,

      303
    );

  return copySessionCookies(
    session.response,

    response
  );
}

// ==========================================
// 17. GLOBAL REQUEST PROXY
//
// Next.js 16 proxy convention.
//
// Proxy checks are preliminary.
// Every protected API and Server Action
// must independently verify authorization.
// ==========================================

export async function proxy(request) {
  const pathname =
    request.nextUrl.pathname;

  const method =
    request.method.toUpperCase();

  const routeType =
    classifyRoute(pathname, method);

  try {
    // ======================================
    // REFRESH AND VERIFY USER SESSION
    // ======================================

    const session =
      await refreshSupabaseSession(
        request
      );

    // ======================================
    // ADMIN SECURITY LOCK
    //
    // No client metadata or browser
    // preference can grant admin access.
    // ======================================

    if (routeType === "admin") {
      return createSecurityResponse(
        session,

        {
          code: "ADMIN_ACCESS_DISABLED",

          message:
            "Administrative access is not available.",

          status: 403,
        }
      );
    }

    // ======================================
    // REAL FINANCIAL API SAFETY LOCK
    // ======================================

    if (
      routeType === "financial_disabled"
    ) {
      return createSecurityResponse(
        session,

        {
          code:
            "FINANCIAL_OPERATIONS_DISABLED",

          message:
            "Real financial operations are currently disabled.",

          status: 503,
        }
      );
    }

    // ======================================
    // PUBLIC AND DEMO ROUTES
    // ======================================

    if (
      [
        "public",
        "public_api",
        "demo",
        "auth",
        "auth_api",
      ].includes(routeType)
    ) {
      return session.response;
    }

    // ======================================
    // PROTECTED ROUTE AUTHENTICATION
    // ======================================

    if (!session.authenticated) {
      if (isApiRequest(pathname)) {
        return createSessionErrorResponse(
          session
        );
      }

      return createProtectedPageResponse(
        request,

        session
      );
    }

    // ======================================
    // VERIFIED EMAIL REQUIREMENT
    // ======================================

    if (
      matchesAnyRoute(
        pathname,

        VERIFIED_EMAIL_ROUTES
      ) &&

      !session.identity?.emailVerified
    ) {
      return createEmailVerificationResponse(
        request,

        session
      );
    }

    // ======================================
    // AUTHENTICATED REQUEST
    //
    // Downstream handlers must enforce
    // ownership, roles, MFA and RLS.
    // ======================================

    return session.response;

  } catch {
    // ======================================
    // FAIL-CLOSED SECURITY HANDLING
    //
    // Never expose internal errors,
    // credentials or session tokens.
    // ======================================

    const response = NextResponse.json(
      {
        success: false,

        error: {
          code: "SECURITY_GATEWAY_UNAVAILABLE",

          message:
            "The security gateway is temporarily unavailable.",
        },
      },

      {
        status: 503,
      }
    );

    return applySessionCacheControl(
      response
    );
  }
}

// ==========================================
// 18. NEXT.JS REQUEST MATCHER
//
// Exclude known static framework assets.
// API requests remain included.
//
// Keep matcher values static so Next.js
// can analyze them during compilation.
// ==========================================

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico$|manifest.webmanifest$|robots.txt$|sitemap.xml$).*)",
  ],
};

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL ROUTE PROTECTION V1
// ==========================================

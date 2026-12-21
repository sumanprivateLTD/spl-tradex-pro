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
// GLOBAL SECURITY GATEWAY V5.2.0
// SECURE ACCOUNT IDENTITY INTEGRATION
// ==========================================

const CONFIG = Object.freeze({
  version: "5.2.0",
  mandatoryMfa: true,
  requiredAssuranceLevel: "aal2",
  marketDataEnabled: true,
  partnerRoutesEnabled: true,
  accountIdentityEnabled: true,
  realTradingEnabled: false,
  realDepositsEnabled: false,
  realWithdrawalsEnabled: false,
  sessionMfaExpirationImplemented: false,
  withdrawalMfaImplemented: false,
});

// ==========================================
// 01. ROUTE CONFIGURATION
// ==========================================

const PUBLIC_ROUTES = [
  "/about",
  "/help",
  "/support",
  "/privacy",
  "/terms",
  "/risk-disclosure",
];

const AUTH_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/auth/mfa",
  "/partner/login",
];

const PARTNER_PUBLIC_ROUTES = [
  "/partner/access-denied",
  "/partner/unavailable",
];

const PARTNER_ENABLED_PAGE_ROUTES =
  Object.freeze([
    "/partner/dashboard",
  ]);

const PUBLIC_API_ROUTES = [
  "/api/health",
  "/api/markets",
  "/api/currency/rates",
];

const MARKET_API_ROUTES = [
  "/api/markets/quotes",
  "/api/markets/candles",
];

// Exact secure account API allowlist.
// Never classify these APIs as public.

const ACCOUNT_API_ROUTES =
  Object.freeze([
    "/api/account/identity",
  ]);

const AUTH_API_ROUTES = [
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/callback",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/auth/verify-email",
];

const LOCKED_ADMIN_ROUTES = [
  "/admin",
  "/api/admin",
  "/api/internal",
];

const FINANCIAL_API_ROUTES = [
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
];

const FINANCIAL_PAGE_ROUTES = [
  "/wallet/deposit",
  "/wallet/withdraw",
  "/wallet/withdrawal",
  "/wallet/transfer",
  "/bank-accounts",
  "/payment-methods",
];

const PARTNER_API_ROUTES =
  Object.freeze([]);

// ==========================================
// 02. SAFE PATH NORMALIZATION
// ==========================================

function normalizePathname(value) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.length > 4096 ||
    /[\u0000-\u001f\u007f\\]/.test(value) ||
    /%(?:2f|5c|00|25)/i.test(value)
  ) {
    return null;
  }

  try {
    const decoded =
      decodeURIComponent(value);

    if (
      /[\u0000-\u001f\u007f\\?#]/.test(decoded) ||
      decoded.includes("//") ||
      decoded.split("/").some(
        (part) =>
          part === "." ||
          part === ".."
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

function matches(path, route) {
  return (
    path === route ||
    (
      route !== "/" &&
      path.startsWith(`${route}/`)
    )
  );
}

function matchesAny(path, routes) {
  return routes.some(
    (route) => matches(path, route)
  );
}

function isApi(path) {
  return matches(path, "/api");
}

function isPartner(path) {
  return matches(path, "/partner");
}

function isReadOnly(method) {
  return (
    method === "GET" ||
    method === "HEAD"
  );
}

// ==========================================
// 03. ROUTE CLASSIFICATION
// ==========================================

function classifyRoute(path, method) {
  if (
    matchesAny(path, LOCKED_ADMIN_ROUTES)
  ) {
    return "admin_locked";
  }

  if (
    matchesAny(path, FINANCIAL_API_ROUTES)
  ) {
    return "financial_api_locked";
  }

  if (path === "/auth/callback") {
    return "callback";
  }

  if (isApi(path)) {
    if (AUTH_API_ROUTES.includes(path)) {
      return "auth_api_locked";
    }

    if (matches(path, "/api/partner")) {
      return PARTNER_API_ROUTES.includes(path)
        ? "partner_api"
        : "partner_api_locked";
    }

    if (ACCOUNT_API_ROUTES.includes(path)) {
      return "account_api";
    }

    if (MARKET_API_ROUTES.includes(path)) {
      return "market_api";
    }

    if (
      isReadOnly(method) &&
      PUBLIC_API_ROUTES.includes(path)
    ) {
      return "public_api";
    }

    return "protected_api_locked";
  }

  if (AUTH_ROUTES.includes(path)) {
    return "auth";
  }

  if (PARTNER_PUBLIC_ROUTES.includes(path)) {
    return "partner_public";
  }

  if (isPartner(path)) {
    return "partner_page";
  }

  if (
    matchesAny(path, FINANCIAL_PAGE_ROUTES)
  ) {
    return "financial_page_locked";
  }

  if (PUBLIC_ROUTES.includes(path)) {
    return "public";
  }

  return "protected";
}

// ==========================================
// 04. SECURITY RESPONSE HEADERS
// ==========================================

function secureHeaders(response) {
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

  const vary = (
    response.headers.get("Vary") || ""
  )
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  if (
    !vary.includes("*") &&
    !vary.some(
      (value) =>
        value.toLowerCase() === "cookie"
    )
  ) {
    vary.push("Cookie");
  }

  response.headers.set(
    "Vary",
    vary.join(", ")
  );

  return applySessionCacheControl(response);
}

function securityResponse({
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
    error.requiredAction = requiredAction;
  }

  if (requiredPath) {
    error.requiredPath = requiredPath;
  }

  let response = NextResponse.json(
    {
      success: false,
      error,
    },
    { status }
  );

  if (session?.response) {
    response = copySessionCookies(
      session.response,
      response
    );
  }

  return secureHeaders(response);
}

// ==========================================
// 05. TRUSTED APPLICATION ORIGIN
// ==========================================

function getTrustedOrigin(request) {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL?.trim();

  if (configured) {
    const url = new URL(configured);

    const local =
      process.env.NODE_ENV !== "production" &&
      ["localhost", "127.0.0.1"].includes(
        url.hostname
      );

    if (
      url.protocol !== "https:" &&
      !(local && url.protocol === "http:")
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

  const url = new URL(request.url);

  const allowedHosts = [
    process.env.VERCEL_URL?.trim(),
    process.env
      .VERCEL_PROJECT_PRODUCTION_URL?.trim(),
  ].filter(Boolean);

  if (
    url.protocol === "https:" &&
    allowedHosts.includes(url.host)
  ) {
    return url.origin;
  }

  if (
    process.env.NODE_ENV !== "production" &&
    ["localhost", "127.0.0.1"].includes(
      url.hostname
    ) &&
    ["http:", "https:"].includes(
      url.protocol
    )
  ) {
    return url.origin;
  }

  throw new Error(
    "Application origin unavailable."
  );
}

// ==========================================
// 06. SAFE RETURN PATH
// ==========================================

function getSafeReturnPath(value) {
  const path = normalizePathname(value);

  if (!path) return null;

  const type = classifyRoute(
    path,
    "GET"
  );

  return [
    "protected",
    "partner_page",
  ].includes(type)
    ? path
    : null;
}

// ==========================================
// 07. AUTHENTICATION REDIRECT
// ==========================================

function authRedirect(
  request,
  session,
  destination,
  options = {}
) {
  const allowed = [
    "/",
    "/login",
    "/partner/login",
    "/verify-email",
    "/auth/mfa",
    "/reset-password",
    "/partner/access-denied",
    "/partner/unavailable",
  ];

  if (!allowed.includes(destination)) {
    return securityResponse({
      session,
      code: "INVALID_REDIRECT",
      message:
        "Invalid authentication destination.",
      status: 400,
    });
  }

  const url = new URL(
    destination,
    getTrustedOrigin(request)
  );

  const next = getSafeReturnPath(
    options.returnTo
  );

  if (next && destination !== "/") {
    url.searchParams.set(
      "next",
      next
    );
  }

  const reasons = [
    "auth_unavailable",
    "session_failed",
    "email_required",
    "mfa_enrollment_required",
    "mfa_verification_required",
  ];

  if (reasons.includes(options.reason)) {
    url.searchParams.set(
      "reason",
      options.reason
    );
  }

  let response = NextResponse.redirect(
    url,
    303
  );

  if (session?.response) {
    response = copySessionCookies(
      session.response,
      response
    );
  }

  response = secureHeaders(response);

  response.headers.set(
    "Referrer-Policy",
    "no-referrer"
  );

  return response;
}

// ==========================================
// 08. VERIFIED SESSION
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

function hasMandatoryMfa(session) {
  if (
    !hasVerifiedSession(session) ||
    session.identity.emailVerified !== true
  ) {
    return false;
  }

  const assurance = session.assurance;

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
// 09. UNAUTHENTICATED ACCESS
// ==========================================

function handleUnauthenticated(
  request,
  session,
  path,
  method
) {
  if (
    [
      SESSION_STATUS.NOT_CONFIGURED,
      SESSION_STATUS.UNAVAILABLE,
    ].includes(session?.status)
  ) {
    return securityResponse({
      session,
      code: "AUTH_SERVICE_UNAVAILABLE",
      message:
        "Authentication is temporarily unavailable.",
      status: 503,
      requiredAction: "retry",
    });
  }

  const loginPath =
    isPartner(path) ||
    matches(path, "/api/partner")
      ? "/partner/login"
      : "/login";

  if (
    isApi(path) ||
    !isReadOnly(method)
  ) {
    return securityResponse({
      session,
      code: "AUTHENTICATION_REQUIRED",
      message:
        "A verified account session is required.",
      status: 401,
      requiredAction: "login",
      requiredPath: loginPath,
    });
  }

  return authRedirect(
    request,
    session,
    loginPath,
    { returnTo: path }
  );
}

// ==========================================
// 10. EMAIL VERIFICATION
// ==========================================

function handleUnverifiedEmail(
  request,
  session,
  path,
  method
) {
  if (
    isApi(path) ||
    !isReadOnly(method)
  ) {
    return securityResponse({
      session,
      code: "EMAIL_VERIFICATION_REQUIRED",
      message:
        "Verify your email address.",
      status: 403,
      requiredAction: "verify_email",
      requiredPath: "/verify-email",
    });
  }

  return authRedirect(
    request,
    session,
    "/verify-email",
    {
      returnTo: path,
      reason: "email_required",
    }
  );
}

// ==========================================
// 11. MANDATORY MFA
// ==========================================

function handleMfa(
  request,
  session,
  path,
  method
) {
  const decision =
    getSessionAccessDecision(session);

  if (decision.allowed) {
    return securityResponse({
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

  const enrollment =
    code === "MFA_ENROLLMENT_REQUIRED";

  const verification =
    code === "MFA_VERIFICATION_REQUIRED";

  if (!enrollment && !verification) {
    return securityResponse({
      session,
      code,
      message:
        "Authenticator security could not be confirmed.",
      status:
        decision.error?.status || 503,
      requiredAction: "retry",
    });
  }

  if (
    isApi(path) ||
    !isReadOnly(method)
  ) {
    return securityResponse({
      session,
      code,
      message:
        "Authenticator verification is required.",
      status: 403,
      requiredAction: enrollment
        ? "enroll_authenticator"
        : "verify_authenticator",
      requiredPath: "/auth/mfa",
    });
  }

  return authRedirect(
    request,
    session,
    "/auth/mfa",
    {
      returnTo: path,
      reason: enrollment
        ? "mfa_enrollment_required"
        : "mfa_verification_required",
    }
  );
}

// ==========================================
// 12. PRIVATE MARKET API
// ==========================================

function handleMarketApi(
  request,
  session,
  path,
  method
) {
  if (!hasMandatoryMfa(session)) {
    return handleMfa(
      request,
      session,
      path,
      method
    );
  }

  if (
    !CONFIG.marketDataEnabled ||
    !MARKET_API_ROUTES.includes(path)
  ) {
    return securityResponse({
      session,
      code: "MARKET_DATA_DISABLED",
      message:
        "Market data is unavailable.",
      status: 503,
    });
  }

  if (method !== "GET") {
    const response = securityResponse({
      session,
      code: "METHOD_NOT_ALLOWED",
      message: "GET requests only.",
      status: 405,
    });

    response.headers.set(
      "Allow",
      "GET"
    );

    return response;
  }

  if (
    request.headers.get("sec-fetch-site") ===
    "cross-site"
  ) {
    return securityResponse({
      session,
      code: "CROSS_SITE_REQUEST_DENIED",
      message:
        "Cross-site requests are not allowed.",
      status: 403,
    });
  }

  return secureHeaders(session.response);
}

// ==========================================
// 13. SECURE ACCOUNT IDENTITY API
// ==========================================

function secureAccountApiHeaders(response) {
  response = secureHeaders(response);

  response.headers.set(
    "Cache-Control",
    "private, no-store, no-cache, max-age=0, must-revalidate"
  );

  response.headers.set(
    "CDN-Cache-Control",
    "no-store"
  );

  response.headers.set(
    "Vercel-CDN-Cache-Control",
    "no-store"
  );

  response.headers.set(
    "Cross-Origin-Resource-Policy",
    "same-origin"
  );

  response.headers.set(
    "Referrer-Policy",
    "no-referrer"
  );

  return response;
}

function handleAccountApi(
  request,
  session,
  path,
  method
) {
  if (
    !CONFIG.accountIdentityEnabled ||
    !ACCOUNT_API_ROUTES.includes(path)
  ) {
    return secureAccountApiHeaders(
      securityResponse({
        session,
        code: "ACCOUNT_API_NOT_ENABLED",
        message:
          "Account identity service is unavailable.",
        status: 503,
      })
    );
  }

  if (!hasMandatoryMfa(session)) {
    return secureAccountApiHeaders(
      handleMfa(
        request,
        session,
        path,
        method
      )
    );
  }

  if (method !== "GET") {
    const response =
      secureAccountApiHeaders(
        securityResponse({
          session,
          code: "METHOD_NOT_ALLOWED",
          message:
            "Only GET requests are supported.",
          status: 405,
        })
      );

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

  if (
    fetchSite === "cross-site" ||
    fetchSite === "same-site"
  ) {
    return secureAccountApiHeaders(
      securityResponse({
        session,
        code: "CROSS_ORIGIN_REQUEST_DENIED",
        message:
          "Cross-origin requests are not allowed.",
        status: 403,
      })
    );
  }

  const origin =
    request.headers.get("origin");

  if (
    origin &&
    origin !== new URL(request.url).origin
  ) {
    return secureAccountApiHeaders(
      securityResponse({
        session,
        code: "INVALID_REQUEST_ORIGIN",
        message:
          "Request origin is not allowed.",
        status: 403,
      })
    );
  }

  // Reject all client-supplied identifiers
  // and query parameters.

  if (request.nextUrl.search) {
    return secureAccountApiHeaders(
      securityResponse({
        session,
        code: "INVALID_REQUEST_PARAMETERS",
        message:
          "Query parameters are not supported.",
        status: 400,
      })
    );
  }

  if (!session?.response) {
    return secureAccountApiHeaders(
      securityResponse({
        session,
        code: "ACCOUNT_SESSION_UNAVAILABLE",
        message:
          "Secure account session is unavailable.",
        status: 503,
        requiredAction: "retry",
      })
    );
  }

  // Gateway authorization is not sufficient.
  //
  // The API handler independently verifies:
  // - authenticated server user
  // - verified email
  // - mandatory TOTP and AAL2
  // - database RLS
  // - active account status
  // - resource ownership
  //
  // Never forward client-supplied user IDs.

  return secureAccountApiHeaders(
    session.response
  );
}

// ==========================================
// 14. SECURE PARTNER PAGE GATEWAY
// ==========================================

function handlePartnerPage(
  request,
  session,
  path,
  method
) {
  if (!CONFIG.partnerRoutesEnabled) {
    return securityResponse({
      session,
      code: "PARTNER_PORTAL_DISABLED",
      message:
        "Partner Portal is unavailable.",
      status: 503,
    });
  }

  if (!hasMandatoryMfa(session)) {
    return handleMfa(
      request,
      session,
      path,
      method
    );
  }

  if (!isReadOnly(method)) {
    return securityResponse({
      session,
      code: "PARTNER_MUTATION_DISABLED",
      message:
        "Administrative mutations are not enabled.",
      status: 503,
    });
  }

  if (
    !PARTNER_ENABLED_PAGE_ROUTES.includes(path)
  ) {
    return securityResponse({
      session,
      code: "PARTNER_PAGE_NOT_ENABLED",
      message:
        "This Partner page is not available yet.",
      status: 503,
    });
  }

  if (!session?.response) {
    return securityResponse({
      session,
      code: "PARTNER_SESSION_UNAVAILABLE",
      message:
        "Secure Partner session is unavailable.",
      status: 503,
      requiredAction: "retry",
    });
  }

  // Partner dashboard independently
  // verifies database roles and permissions.

  return secureHeaders(session.response);
}

// ==========================================
// 15. GLOBAL SECURITY GATEWAY
// ==========================================

export async function proxy(request) {
  const method =
    request.method.toUpperCase();

  const path = normalizePathname(
    request.nextUrl.pathname
  );

  if (!path) {
    return securityResponse({
      code: "INVALID_REQUEST_PATH",
      message:
        "Invalid request path.",
      status: 400,
    });
  }

  const type = classifyRoute(
    path,
    method
  );

  try {
    if (type === "admin_locked") {
      return securityResponse({
        code: "ADMIN_ACCESS_DISABLED",
        message:
          "Administrative access is unavailable.",
        status: 403,
      });
    }

    if (type === "financial_api_locked") {
      return securityResponse({
        code: "FINANCIAL_OPERATIONS_DISABLED",
        message:
          "Real financial operations are disabled.",
        status: 503,
      });
    }

    if (type === "callback") {
      if (method !== "GET") {
        const response =
          securityResponse({
            code: "METHOD_NOT_ALLOWED",
            message: "GET requests only.",
            status: 405,
          });

        response.headers.set(
          "Allow",
          "GET"
        );

        return response;
      }

      const response = secureHeaders(
        NextResponse.next()
      );

      response.headers.set(
        "Referrer-Policy",
        "no-referrer"
      );

      return response;
    }

    if (type === "auth_api_locked") {
      return securityResponse({
        code: "AUTH_API_NOT_ENABLED",
        message:
          "Authentication endpoint unavailable.",
        status: 503,
      });
    }

    if (type === "partner_api_locked") {
      return securityResponse({
        code: "PARTNER_API_NOT_ENABLED",
        message:
          "Partner API is not available yet.",
        status: 503,
      });
    }

    const publicRoute = [
      "public",
      "public_api",
      "auth",
      "partner_public",
    ].includes(type);

    const session =
      await refreshSupabaseSession(
        request,
        {
          checkMfa: !publicRoute,
        }
      );

    if (publicRoute) {
      if (!isReadOnly(method)) {
        return securityResponse({
          session,
          code: "METHOD_NOT_ALLOWED",
          message:
            "This route is read-only.",
          status: 405,
        });
      }

      const response = secureHeaders(
        session.response
      );

      if (
        type === "auth" ||
        type === "partner_public"
      ) {
        response.headers.set(
          "Referrer-Policy",
          "no-referrer"
        );
      }

      return response;
    }

    if (!hasVerifiedSession(session)) {
      const response =
        handleUnauthenticated(
          request,
          session,
          path,
          method
        );

      return type === "account_api"
        ? secureAccountApiHeaders(response)
        : response;
    }

    if (
      session.identity.emailVerified !== true
    ) {
      const response =
        handleUnverifiedEmail(
          request,
          session,
          path,
          method
        );

      return type === "account_api"
        ? secureAccountApiHeaders(response)
        : response;
    }

    if (!hasMandatoryMfa(session)) {
      const response = handleMfa(
        request,
        session,
        path,
        method
      );

      return type === "account_api"
        ? secureAccountApiHeaders(response)
        : response;
    }

    // Secure account identity API.
    // Authentication and MFA have already
    // been independently checked above.

    if (type === "account_api") {
      return handleAccountApi(
        request,
        session,
        path,
        method
      );
    }

    if (type === "market_api") {
      return handleMarketApi(
        request,
        session,
        path,
        method
      );
    }

    if (type === "partner_page") {
      return handlePartnerPage(
        request,
        session,
        path,
        method
      );
    }

    if (type === "partner_api") {
      return securityResponse({
        session,
        code: "PARTNER_API_NOT_ENABLED",
        message:
          "Partner API is unavailable.",
        status: 503,
      });
    }

    if (type === "protected_api_locked") {
      return securityResponse({
        session,
        code: "PROTECTED_API_NOT_ENABLED",
        message:
          "Protected service unavailable.",
        status: 503,
      });
    }

    if (!isReadOnly(method)) {
      return securityResponse({
        session,
        code: "PROTECTED_ACTION_DISABLED",
        message:
          "Protected actions are not enabled.",
        status: 503,
      });
    }

    if (type === "financial_page_locked") {
      return securityResponse({
        session,
        code: "FINANCIAL_PAGE_NOT_ENABLED",
        message:
          "Financial service unavailable.",
        status: 503,
      });
    }

    return secureHeaders(session.response);
  } catch {
    const response = securityResponse({
      code: "SECURITY_GATEWAY_UNAVAILABLE",
      message:
        "Security gateway temporarily unavailable.",
      status: 503,
      requiredAction: "retry",
    });

    return type === "account_api"
      ? secureAccountApiHeaders(response)
      : response;
  }
}

// ==========================================
// 16. NEXT.JS REQUEST MATCHER
// ==========================================

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico$|manifest.webmanifest$|robots.txt$|sitemap.xml$).*)",
  ],
};

// ==========================================
// END — GLOBAL SECURITY GATEWAY V5.2.0
// SPL TRADEX PRO
// ==========================================


import "server-only";

// ==========================================
// SPL TRADEX PRO
// ADVANCED SECURE SESSION REFRESH ENGINE
// VERSION 1.0
// ==========================================

import {
  createServerClient,
} from "@supabase/ssr";

import {
  NextResponse,
} from "next/server";

import {
  getSupabaseServerConfigStatus,
} from "./server";

// ==========================================
// 01. SESSION PROXY CONFIGURATION
// ==========================================

export const SESSION_PROXY_CONFIG =
  Object.freeze({
    version: 1,

    applicationName: "SPL Tradex Pro",

    secureCookies:
      process.env.NODE_ENV === "production",

    sameSite: "lax",

    cookiePath: "/",

    schema: "public",

    preventSessionCaching: true,

    verifyUserIdentity: true,
  });

// ==========================================
// 02. SESSION STATUS CONSTANTS
// ==========================================

export const SESSION_STATUS =
  Object.freeze({
    AUTHENTICATED: "authenticated",

    UNAUTHENTICATED: "unauthenticated",

    NOT_CONFIGURED: "not_configured",

    UNAVAILABLE: "unavailable",
  });

// ==========================================
// 03. STANDARD SESSION ERROR
// ==========================================

export class SessionProxyError extends Error {
  constructor(code, message, status = 500) {
    super(message);

    this.name = "SessionProxyError";

    this.code = code;

    this.status = status;
  }
}

// ==========================================
// 04. SECURE RESPONSE CACHE CONTROL
//
// Authentication responses must not
// be shared through public caches.
// ==========================================

export function applySessionCacheControl(
  response
) {
  response.headers.set(
    "Cache-Control",

    "private, no-store, max-age=0, must-revalidate"
  );

  response.headers.set(
    "Pragma",

    "no-cache"
  );

  response.headers.set(
    "Expires",

    "0"
  );

  return response;
}

// ==========================================
// 05. CREATE REQUEST RESPONSE
// ==========================================

function createSessionResponse(request) {
  return applySessionCacheControl(
    NextResponse.next({
      request,
    })
  );
}

// ==========================================
// 06. SAFE RESPONSE COOKIE COPYING
//
// Preserve refreshed authentication cookies
// when creating redirects or error responses.
// ==========================================

export function copySessionCookies(
  sourceResponse,

  targetResponse
) {
  for (
    const cookie of
    sourceResponse.cookies.getAll()
  ) {
    targetResponse.cookies.set(cookie);
  }

  return applySessionCacheControl(
    targetResponse
  );
}

// ==========================================
// 07. AUTHENTICATION ERROR CLASSIFICATION
// ==========================================

function classifySessionError(error) {
  const code =
    error?.code ?? "";

  const status =
    Number(error?.status ?? 0);

  const invalidSessionCodes = [
    "session_not_found",

    "session_expired",

    "refresh_token_not_found",

    "refresh_token_already_used",

    "bad_jwt",

    "user_not_found",
  ];

  if (
    error?.name ===
      "AuthSessionMissingError" ||

    status === 401 ||

    invalidSessionCodes.includes(code)
  ) {
    return {
      sessionStatus:
        SESSION_STATUS.UNAUTHENTICATED,

      code: "SESSION_REQUIRED",

      message:
        "A valid authenticated session is required.",

      status: 401,
    };
  }

  return {
    sessionStatus:
      SESSION_STATUS.UNAVAILABLE,

    code: "SESSION_VERIFICATION_FAILED",

    message:
      "Unable to verify the authenticated session.",

    status: 503,
  };
}

// ==========================================
// 08. SAFE USER IDENTITY SUMMARY
//
// Never expose access tokens, refresh
// tokens or complete user metadata.
// ==========================================

function createIdentitySummary(user) {
  if (!user?.id) {
    return null;
  }

  return {
    id: user.id,

    email:
      user.email ?? null,

    emailVerified:
      Boolean(
        user.email &&
        user.email_confirmed_at
      ),
  };
}

// ==========================================
// 09. STANDARD SESSION RESULT
// ==========================================

function createSessionResult({
  response,

  status,

  identity = null,

  error = null,

  cookiesUpdated = false,
}) {
  return {
    response,

    status,

    authenticated:
      status ===
      SESSION_STATUS.AUTHENTICATED,

    identity,

    cookiesUpdated,

    error,
  };
}

// ==========================================
// 10. ADVANCED SESSION REFRESH
//
// Request-scoped Supabase client.
//
// Supabase manages token expiration,
// refresh tokens and session validation.
//
// Never manually decode a JWT and treat
// it as proof of authentication.
// ==========================================

export async function refreshSupabaseSession(
  request
) {
  let response =
    createSessionResponse(request);

  let cookiesUpdated = false;

  const config =
    getSupabaseServerConfigStatus();

  // Keep the development application
  // accessible before Supabase setup.

  if (!config.configured) {
    return createSessionResult({
      response,

      status:
        SESSION_STATUS.NOT_CONFIGURED,

      error: {
        code: "SUPABASE_NOT_CONFIGURED",

        message:
          "Authentication service is not configured.",

        status: 503,
      },
    });
  }

  try {
    const url =
      process.env
        .NEXT_PUBLIC_SUPABASE_URL
        .trim();

    const key =
      process.env
        .NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
        .trim();

    // ======================================
    // CREATE REQUEST-SCOPED CLIENT
    // ======================================

    const supabase =
      createServerClient(
        url,

        key,

        {
          db: {
            schema:
              SESSION_PROXY_CONFIG.schema,
          },

          cookieOptions: {
            path:
              SESSION_PROXY_CONFIG.cookiePath,

            sameSite:
              SESSION_PROXY_CONFIG.sameSite,

            secure:
              SESSION_PROXY_CONFIG.secureCookies,
          },

          cookies: {
            getAll() {
              return request.cookies.getAll();
            },

            setAll(
              cookiesToSet,

              responseHeaders
            ) {
              // Update incoming request cookies
              // for downstream Server Components.

              for (
                const {
                  name,
                  value,
                } of cookiesToSet
              ) {
                request.cookies.set(
                  name,

                  value
                );
              }

              // Preserve previously written
              // response cookies.

              const previousResponse =
                response;

              response =
                createSessionResponse(
                  request
                );

              copySessionCookies(
                previousResponse,

                response
              );

              // Synchronize refreshed cookies
              // with the user's browser.

              for (
                const {
                  name,
                  value,
                  options,
                } of cookiesToSet
              ) {
                response.cookies.set(
                  name,

                  value,

                  options
                );
              }

              // Preserve Supabase-provided
              // cache prevention headers.

              if (responseHeaders) {
                const headers =
                  new Headers(responseHeaders);

                for (
                  const name of [
                    "cache-control",
                    "pragma",
                    "expires",
                  ]
                ) {
                  const value =
                    headers.get(name);

                  if (value !== null) {
                    response.headers.set(
                      name,

                      value
                    );
                  }
                }
              }

              applySessionCacheControl(
                response
              );

              cookiesUpdated =
                cookiesUpdated ||
                cookiesToSet.length > 0;
            },
          },
        }
      );

    // ======================================
    // VERIFY USER IMMEDIATELY
    //
    // Avoid unrelated operations between
    // createServerClient and getUser.
    // ======================================

    const {
      data,
      error,
    } = await supabase.auth.getUser();

    // ======================================
    // INVALID OR UNAVAILABLE SESSION
    // ======================================

    if (error) {
      const failure =
        classifySessionError(error);

      return createSessionResult({
        response,

        status:
          failure.sessionStatus,

        cookiesUpdated,

        error: {
          code: failure.code,

          message: failure.message,

          status: failure.status,
        },
      });
    }

    // ======================================
    // NO AUTHENTICATED USER
    // ======================================

    if (!data?.user?.id) {
      return createSessionResult({
        response,

        status:
          SESSION_STATUS.UNAUTHENTICATED,

        cookiesUpdated,

        error: {
          code: "SESSION_REQUIRED",

          message:
            "Authentication is required.",

          status: 401,
        },
      });
    }

    // ======================================
    // VERIFIED AUTHENTICATED SESSION
    // ======================================

    return createSessionResult({
      response,

      status:
        SESSION_STATUS.AUTHENTICATED,

      identity:
        createIdentitySummary(
          data.user
        ),

      cookiesUpdated,
    });

  } catch {
    // Do not expose internal authentication
    // errors, credentials or session tokens.

    return createSessionResult({
      response,

      status:
        SESSION_STATUS.UNAVAILABLE,

      cookiesUpdated,

      error: {
        code: "AUTH_SERVICE_UNAVAILABLE",

        message:
          "Authentication service is temporarily unavailable.",

        status: 503,
      },
    });
  }
}

// ==========================================
// 11. SAFE INTERNAL REDIRECT VALIDATION
//
// Prevent external redirects and
// protocol-relative redirect attacks.
// ==========================================

export function normalizeInternalRedirect(
  value,

  fallback = "/"
) {
  function validatePath(input) {
    if (
      typeof input !== "string" ||

      input.length > 2048 ||

      !input.startsWith("/") ||

      input.startsWith("//") ||

      /[\u0000-\u001f\u007f\\]/.test(input)
    ) {
      return null;
    }

    try {
      const decoded =
        decodeURIComponent(input);

      if (
        decoded.startsWith("//") ||

        /[\u0000-\u001f\u007f\\]/.test(decoded)
      ) {
        return null;
      }

      const origin =
        "https://spl-tradex.invalid";

      const url =
        new URL(input, origin);

      if (
        url.origin !== origin ||

        url.username ||

        url.password
      ) {
        return null;
      }

      return (
        url.pathname +
        url.search +
        url.hash
      );

    } catch {
      return null;
    }
  }

  return (
    validatePath(value) ??

    validatePath(fallback) ??

    "/"
  );
}

// ==========================================
// 12. SAFE LOGIN REDIRECT
//
// Use only after the login page has
// been implemented.
// ==========================================

export function createLoginRedirect(
  request,

  sessionResponse,

  {
    loginPath = "/login",

    returnTo = null,
  } = {}
) {
  const safeLoginPath =
    normalizeInternalRedirect(
      loginPath,

      "/login"
    );

  const destination =
    new URL(
      safeLoginPath,

      request.url
    );

  const requestedPath =
    returnTo ??
    (
      request.nextUrl.pathname +
      request.nextUrl.search
    );

  const safeReturnTo =
    normalizeInternalRedirect(
      requestedPath,

      "/"
    );

  destination.searchParams.set(
    "next",

    safeReturnTo
  );

  // 303 avoids replaying a POST request
  // against the login endpoint.

  const redirectResponse =
    NextResponse.redirect(
      destination,

      303
    );

  return copySessionCookies(
    sessionResponse,

    redirectResponse
  );
}

// ==========================================
// 13. AUTHENTICATION ERROR RESPONSE
//
// Intended for protected API endpoints.
// ==========================================

export function createSessionErrorResponse(
  sessionResult
) {
  const error =
    sessionResult.error ?? {
      code: "ACCESS_DENIED",

      message: "Access denied.",

      status: 403,
    };

  const response =
    NextResponse.json(
      {
        success: false,

        error: {
          code: error.code,

          message: error.message,
        },
      },

      {
        status: error.status,
      }
    );

  return copySessionCookies(
    sessionResult.response,

    response
  );
}

// ==========================================
// 14. AUTHENTICATED SESSION GUARD
//
// Authentication is not authorization.
// Resource ownership and database RLS
// must also be enforced.
// ==========================================

export function requireVerifiedSession(
  sessionResult
) {
  if (
    !sessionResult?.authenticated ||

    sessionResult.status !==
      SESSION_STATUS.AUTHENTICATED ||

    !sessionResult.identity?.id
  ) {
    throw new SessionProxyError(
      sessionResult?.error?.code ??
        "SESSION_REQUIRED",

      sessionResult?.error?.message ??
        "Authentication is required.",

      sessionResult?.error?.status ??
        401
    );
  }

  return sessionResult.identity;
}

// ==========================================
// 15. VERIFIED EMAIL GUARD
// ==========================================

export function requireSessionVerifiedEmail(
  sessionResult
) {
  const identity =
    requireVerifiedSession(
      sessionResult
    );

  if (!identity.emailVerified) {
    throw new SessionProxyError(
      "EMAIL_VERIFICATION_REQUIRED",

      "Verify your email address before continuing.",

      403
    );
  }

  return identity;
}

// ==========================================
// 16. SESSION PROXY ENGINE STATUS
// ==========================================

export function getSessionProxyStatus() {
  const config =
    getSupabaseServerConfigStatus();

  return {
    version:
      SESSION_PROXY_CONFIG.version,

    configured:
      config.configured,

    requestScopedClient: true,

    cookieSynchronization: true,

    automaticSessionRefresh: true,

    verifiedIdentityRequired: true,

    publicCachePrevention: true,

    secureCookies:
      SESSION_PROXY_CONFIG.secureCookies,

    safeInternalRedirects: true,

    rootProxyIntegrationVerified: false,

    backendConnectionVerified: false,

    databaseAuthorizationVerified: false,

    errors:
      config.errors,
  };
}

// ==========================================
// 17. PUBLIC SESSION ENGINE INTERFACE
// ==========================================

export const sessionProxy =
  Object.freeze({
    refresh:
      refreshSupabaseSession,

    requireSession:
      requireVerifiedSession,

    requireVerifiedEmail:
      requireSessionVerifiedEmail,

    createLoginRedirect,

    createErrorResponse:
      createSessionErrorResponse,

    normalizeRedirect:
      normalizeInternalRedirect,

    copyCookies:
      copySessionCookies,

    applyCacheControl:
      applySessionCacheControl,

    getStatus:
      getSessionProxyStatus,
  });

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED SECURE SESSION REFRESH ENGINE V1
// ==========================================

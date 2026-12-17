
import "server-only";

// ==========================================
// SPL TRADEX PRO
// ADVANCED SECURE SESSION ENGINE
// VERSION 2.0
// MANDATORY SERVER-SIDE MFA ASSURANCE
// ==========================================

import { createServerClient } from "@supabase/ssr";

import { NextResponse } from "next/server";

import {
  getSupabaseServerConfigStatus,
} from "./server";

// ==========================================
// 01. SECURITY CONFIGURATION
// ==========================================

export const SESSION_PROXY_CONFIG =
  Object.freeze({
    version: 2,

    applicationName: "SPL Tradex Pro",

    secureCookies:
      process.env.NODE_ENV === "production",

    sameSite: "lax",

    cookiePath: "/",

    schema: "public",

    preventSessionCaching: true,

    verifyUserIdentity: true,

    requireVerifiedEmail: true,

    mandatoryMfa: true,

    requiredFactorType: "totp",

    requiredAssuranceLevel: "aal2",

    sessionMfaExpirationImplemented: false,

    withdrawalMfaImplemented: false,
  });

// ==========================================
// 02. SESSION STATUS
// ==========================================

export const SESSION_STATUS =
  Object.freeze({
    AUTHENTICATED: "authenticated",

    UNAUTHENTICATED: "unauthenticated",

    NOT_CONFIGURED: "not_configured",

    UNAVAILABLE: "unavailable",
  });

// ==========================================
// 03. MFA SECURITY STATUS
// ==========================================

export const SESSION_MFA_STATUS =
  Object.freeze({
    NOT_CHECKED: "not_checked",

    EMAIL_REQUIRED: "email_required",

    ENROLLMENT_REQUIRED: "enrollment_required",

    CHALLENGE_REQUIRED: "challenge_required",

    VERIFIED: "verified",

    UNAVAILABLE: "unavailable",
  });

// ==========================================
// 04. STANDARD SECURITY ERROR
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
// 05. SECURE CACHE CONTROL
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

  response.headers.set(
    "X-Content-Type-Options",
    "nosniff"
  );

  return response;
}

// ==========================================
// 06. CREATE SESSION RESPONSE
// ==========================================

function createSessionResponse(request) {
  return applySessionCacheControl(
    NextResponse.next({
      request,
    })
  );
}

// ==========================================
// 07. SECURE COOKIE SYNCHRONIZATION
// ==========================================

export function copySessionCookies(
  sourceResponse,
  targetResponse
) {
  if (sourceResponse?.cookies) {
    for (
      const cookie of
      sourceResponse.cookies.getAll()
    ) {
      targetResponse.cookies.set(cookie);
    }
  }

  return applySessionCacheControl(
    targetResponse
  );
}

// ==========================================
// 08. SESSION ERROR CLASSIFICATION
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
// 09. VERIFIED IDENTITY SUMMARY
// ==========================================

function createIdentitySummary(user) {
  if (
    !user?.id ||
    user.is_anonymous === true
  ) {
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

    isAnonymous: false,
  };
}

// ==========================================
// 10. DEFAULT MFA SECURITY STATE
// ==========================================

function createMfaState(
  status = SESSION_MFA_STATUS.NOT_CHECKED
) {
  return {
    status,

    mandatoryMfa: true,

    available: false,

    currentLevel: null,

    nextLevel: null,

    authenticatorEnabled: false,

    verifiedFactorCount: 0,

    requiresMfaEnrollment: false,

    requiresMfaChallenge: false,

    requiresMfa: true,

    mfaVerified: false,

    checkedAt: null,

    error: null,
  };
}

// ==========================================
// 11. STANDARD SESSION RESULT
// ==========================================

function createSessionResult({
  response,

  status,

  identity = null,

  assurance = createMfaState(),

  error = null,

  cookiesUpdated = false,
}) {
  const authenticated = Boolean(
    status === SESSION_STATUS.AUTHENTICATED &&
    identity?.id &&
    identity.isAnonymous !== true
  );

  const emailVerified = Boolean(
    authenticated &&
    identity.emailVerified === true
  );

  const mfaVerified = Boolean(
    emailVerified &&
    assurance.available === true &&
    assurance.status ===
      SESSION_MFA_STATUS.VERIFIED &&
    assurance.currentLevel === "aal2" &&
    assurance.nextLevel === "aal2" &&
    assurance.authenticatorEnabled === true &&
    assurance.verifiedFactorCount > 0 &&
    assurance.mfaVerified === true
  );

  return {
    response,

    status,

    authenticated,

    identity,

    emailVerified,

    assurance,

    mandatoryMfa: true,

    authenticatorEnabled:
      assurance.authenticatorEnabled,

    requiresMfaEnrollment:
      emailVerified &&
      assurance.requiresMfaEnrollment,

    requiresMfaChallenge:
      emailVerified &&
      assurance.requiresMfaChallenge,

    requiresMfa:
      emailVerified &&
      !mfaVerified,

    mfaVerified,

    canAccessAccount:
      authenticated &&
      emailVerified &&
      mfaVerified,

    cookiesUpdated,

    error,
  };
}

// ==========================================
// 12. MFA FAILURE STATE
// ==========================================

function createUnavailableMfaState() {
  return {
    ...createMfaState(
      SESSION_MFA_STATUS.UNAVAILABLE
    ),

    error: {
      code: "MFA_STATUS_UNAVAILABLE",

      message:
        "Authenticator security could not be confirmed.",

      status: 503,
    },
  };
}

// ==========================================
// 13. VERIFIED SERVER MFA ASSURANCE
//
// This function uses the request-scoped
// Supabase client.
//
// Never trusts localStorage, browser flags,
// request headers or unverified JWT claims.
// ==========================================

async function readVerifiedMfaAssurance(
  supabase,
  identity
) {
  if (!identity?.emailVerified) {
    return createMfaState(
      SESSION_MFA_STATUS.EMAIL_REQUIRED
    );
  }

  try {
    // Read verified authentication claims.

    const claimsResult =
      await supabase.auth.getClaims();

    if (claimsResult.error) {
      return createUnavailableMfaState();
    }

    const claims =
      claimsResult.data?.claims;

    if (
      !claims ||
      claims.sub !== identity.id ||
      typeof claims.session_id !== "string" ||
      !claims.session_id ||
      !["aal1", "aal2"].includes(
        claims.aal
      )
    ) {
      return createUnavailableMfaState();
    }

    // Read registered authentication factors.

    const factorsResult =
      await supabase.auth.mfa.listFactors();

    if (
      factorsResult.error ||
      !Array.isArray(
        factorsResult.data?.all
      )
    ) {
      return createUnavailableMfaState();
    }

    const verifiedTotpFactors =
      factorsResult.data.all.filter(
        (factor) =>
          factor?.factor_type === "totp" &&
          factor.status === "verified" &&
          typeof factor.id === "string" &&
          factor.id.length > 0
      );

    // Read current authentication assurance.

    const assuranceResult =
      await supabase.auth.mfa
        .getAuthenticatorAssuranceLevel();

    if (assuranceResult.error) {
      return createUnavailableMfaState();
    }

    const currentLevel =
      assuranceResult.data?.currentLevel;

    const nextLevel =
      assuranceResult.data?.nextLevel;

    if (
      !["aal1", "aal2"].includes(
        currentLevel
      ) ||

      !["aal1", "aal2"].includes(
        nextLevel
      ) ||

      currentLevel !== claims.aal
    ) {
      return createUnavailableMfaState();
    }

    // Confirm the session still belongs
    // to the original verified identity.

    const finalClaimsResult =
      await supabase.auth.getClaims();

    const finalClaims =
      finalClaimsResult.data?.claims;

    if (
      finalClaimsResult.error ||

      finalClaims?.sub !== identity.id ||

      finalClaims?.session_id !==
        claims.session_id ||

      finalClaims?.aal !== currentLevel
    ) {
      return createUnavailableMfaState();
    }

    const verifiedFactorCount =
      verifiedTotpFactors.length;

    const authenticatorEnabled =
      verifiedFactorCount > 0;

    if (
      authenticatorEnabled &&
      nextLevel !== "aal2"
    ) {
      return createUnavailableMfaState();
    }

    const mfaVerified = Boolean(
      authenticatorEnabled &&
      currentLevel === "aal2" &&
      nextLevel === "aal2"
    );

    const requiresMfaEnrollment =
      !authenticatorEnabled;

    const requiresMfaChallenge =
      authenticatorEnabled &&
      !mfaVerified;

    let status =
      SESSION_MFA_STATUS.ENROLLMENT_REQUIRED;

    if (mfaVerified) {
      status =
        SESSION_MFA_STATUS.VERIFIED;
    } else if (requiresMfaChallenge) {
      status =
        SESSION_MFA_STATUS.CHALLENGE_REQUIRED;
    }

    return {
      status,

      mandatoryMfa: true,

      available: true,

      currentLevel,

      nextLevel,

      authenticatorEnabled,

      verifiedFactorCount,

      requiresMfaEnrollment,

      requiresMfaChallenge,

      requiresMfa:
        !mfaVerified,

      mfaVerified,

      checkedAt:
        new Date().toISOString(),

      error: null,
    };
  } catch {
    return createUnavailableMfaState();
  }
}

// ==========================================
// 14. SECURE REQUEST SESSION REFRESH
// ==========================================

export async function refreshSupabaseSession(
  request,

  {
    checkMfa = true,
  } = {}
) {
  let response =
    createSessionResponse(request);

  let cookiesUpdated = false;

  const config =
    getSupabaseServerConfigStatus();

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
    // REQUEST-SCOPED SUPABASE CLIENT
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
              // Update incoming request cookies.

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

              // Synchronize browser cookies.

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

              if (responseHeaders) {
                const headers =
                  new Headers(
                    responseHeaders
                  );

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
    // VERIFY AUTHENTICATED USER
    // ======================================

    const {
      data,
      error,
    } = await supabase.auth.getUser();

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

    const identity =
      createIdentitySummary(
        data?.user
      );

    if (!identity) {
      return createSessionResult({
        response,

        status:
          SESSION_STATUS.UNAUTHENTICATED,

        cookiesUpdated,

        error: {
          code: "SESSION_REQUIRED",

          message:
            "A verified account session is required.",

          status: 401,
        },
      });
    }

    // ======================================
    // EMAIL VERIFICATION STATE
    // ======================================

    if (!identity.emailVerified) {
      return createSessionResult({
        response,

        status:
          SESSION_STATUS.AUTHENTICATED,

        identity,

        assurance:
          createMfaState(
            SESSION_MFA_STATUS.EMAIL_REQUIRED
          ),

        cookiesUpdated,
      });
    }

    // ======================================
    // OPTIONAL PUBLIC ROUTE OPTIMIZATION
    //
    // Skipping MFA never grants account access.
    // ======================================

    if (checkMfa !== true) {
      return createSessionResult({
        response,

        status:
          SESSION_STATUS.AUTHENTICATED,

        identity,

        assurance:
          createMfaState(),

        cookiesUpdated,
      });
    }

    // ======================================
    // MANDATORY SERVER-SIDE MFA CHECK
    // ======================================

    const assurance =
      await readVerifiedMfaAssurance(
        supabase,
        identity
      );

    return createSessionResult({
      response,

      status:
        SESSION_STATUS.AUTHENTICATED,

      identity,

      assurance,

      cookiesUpdated,
    });
  } catch {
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
// 15. SAFE INTERNAL REDIRECT VALIDATION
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

      /[\u0000-\u001f\u007f\\]/.test(
        input
      )
    ) {
      return null;
    }

    try {
      const decoded =
        decodeURIComponent(input);

      if (
        decoded.startsWith("//") ||

        /[\u0000-\u001f\u007f\\]/.test(
          decoded
        )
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
// 16. TRUSTED APPLICATION ORIGIN
// ==========================================

function getTrustedApplicationOrigin(
  request
) {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL?.trim();

  const url = new URL(
    configured || request.url
  );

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
    throw new SessionProxyError(
      "INVALID_APPLICATION_ORIGIN",

      "Application origin is invalid.",

      503
    );
  }

  if (
    url.username ||
    url.password
  ) {
    throw new SessionProxyError(
      "INVALID_APPLICATION_ORIGIN",

      "Application origin is invalid.",

      503
    );
  }

  if (
    configured &&
    (
      url.pathname !== "/" ||
      url.search ||
      url.hash
    )
  ) {
    throw new SessionProxyError(
      "INVALID_APPLICATION_ORIGIN",

      "Application origin is invalid.",

      503
    );
  }

  if (
    !configured &&
    !localDevelopment &&
    ![
      process.env.VERCEL_URL?.trim(),

      process.env
        .VERCEL_PROJECT_PRODUCTION_URL
        ?.trim(),
    ].filter(Boolean).includes(url.host)
  ) {
    throw new SessionProxyError(
      "APPLICATION_ORIGIN_UNAVAILABLE",

      "Application origin is not configured.",

      503
    );
  }

  return url.origin;
}

// ==========================================
// 17. SAFE LOGIN REDIRECT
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

  const origin =
    getTrustedApplicationOrigin(
      request
    );

  const destination =
    new URL(
      safeLoginPath,
      origin
    );

  const requestedPath =
    returnTo ??
    (
      request.nextUrl.pathname +
      request.nextUrl.search
    );

  destination.searchParams.set(
    "next",

    normalizeInternalRedirect(
      requestedPath,
      "/"
    )
  );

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
// 18. SECURE MFA REDIRECT
// ==========================================

export function createMfaRedirect(
  request,

  sessionResult
) {
  const identity =
    requireSessionVerifiedEmail(
      sessionResult
    );

  if (!identity?.id) {
    throw new SessionProxyError(
      "SESSION_REQUIRED",

      "A verified account is required.",

      401
    );
  }

  const origin =
    getTrustedApplicationOrigin(
      request
    );

  const destination =
    new URL(
      "/auth/mfa",
      origin
    );

  const redirectResponse =
    NextResponse.redirect(
      destination,
      303
    );

  redirectResponse.headers.set(
    "Referrer-Policy",
    "no-referrer"
  );

  return copySessionCookies(
    sessionResult.response,
    redirectResponse
  );
}

// ==========================================
// 19. STANDARD SESSION ERROR RESPONSE
// ==========================================

export function createSessionErrorResponse(
  sessionResult
) {
  const error =
    sessionResult.error ??
    sessionResult.assurance?.error ??
    {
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
// 20. VERIFIED SESSION GUARD
// ==========================================

export function requireVerifiedSession(
  sessionResult
) {
  if (
    !sessionResult?.authenticated ||

    sessionResult.status !==
      SESSION_STATUS.AUTHENTICATED ||

    !sessionResult.identity?.id ||

    sessionResult.identity.isAnonymous === true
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
// 21. VERIFIED EMAIL GUARD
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
// 22. MANDATORY MFA SECURITY GUARD
// ==========================================

export function requireSessionMfa(
  sessionResult
) {
  const identity =
    requireSessionVerifiedEmail(
      sessionResult
    );

  const assurance =
    sessionResult.assurance;

  // Unknown or unavailable MFA state
  // must never grant access.

  if (
    !assurance ||
    assurance.available !== true
  ) {
    throw new SessionProxyError(
      "MFA_STATUS_UNAVAILABLE",

      "Authenticator security could not be confirmed.",

      503
    );
  }

  // First-time authenticator enrollment.

  if (
    assurance.requiresMfaEnrollment ||
    !assurance.authenticatorEnabled ||
    assurance.verifiedFactorCount <= 0
  ) {
    throw new SessionProxyError(
      "MFA_ENROLLMENT_REQUIRED",

      "Set up your authenticator before continuing.",

      403
    );
  }

  // Existing authenticator verification.

  if (
    assurance.status !==
      SESSION_MFA_STATUS.VERIFIED ||

    assurance.currentLevel !== "aal2" ||

    assurance.nextLevel !== "aal2" ||

    assurance.requiresMfaChallenge ||

    assurance.requiresMfa !== false ||

    assurance.mfaVerified !== true ||

    sessionResult.mfaVerified !== true ||

    sessionResult.canAccessAccount !== true
  ) {
    throw new SessionProxyError(
      "MFA_VERIFICATION_REQUIRED",

      "Verify your authenticator before continuing.",

      403
    );
  }

  return {
    ...identity,

    authenticatorEnabled: true,

    assuranceLevel: "aal2",

    mfaVerified: true,
  };
}

// ==========================================
// 23. SECURE ACCOUNT ACCESS GUARD
// ==========================================

export function requireSecureAccountSession(
  sessionResult
) {
  return requireSessionMfa(
    sessionResult
  );
}

// ==========================================
// 24. SAFE MFA ACCESS DECISION
// ==========================================

export function getSessionAccessDecision(
  sessionResult
) {
  try {
    const identity =
      requireSecureAccountSession(
        sessionResult
      );

    return {
      allowed: true,

      identity,

      requiredAction: "none",

      requiredPath: null,

      error: null,
    };
  } catch (error) {
    const code =
      error instanceof SessionProxyError
        ? error.code
        : "SECURITY_STATUS_UNAVAILABLE";

    const status =
      error instanceof SessionProxyError
        ? error.status
        : 503;

    let requiredAction = "retry";

    let requiredPath = null;

    if (status === 401) {
      requiredAction = "login";

      requiredPath = "/login";
    } else if (
      code === "EMAIL_VERIFICATION_REQUIRED"
    ) {
      requiredAction = "verify_email";

      requiredPath = "/verify-email";
    } else if (
      code === "MFA_ENROLLMENT_REQUIRED"
    ) {
      requiredAction = "enroll_authenticator";

      requiredPath = "/auth/mfa";
    } else if (
      code === "MFA_VERIFICATION_REQUIRED"
    ) {
      requiredAction = "verify_authenticator";

      requiredPath = "/auth/mfa";
    }

    return {
      allowed: false,

      identity: null,

      requiredAction,

      requiredPath,

      error: {
        code,

        message:
          error instanceof SessionProxyError
            ? error.message
            : "Account security is unavailable.",

        status,
      },
    };
  }
}

// ==========================================
// 25. ENGINE DIAGNOSTICS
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

    verifiedEmailRequired: true,

    verifiedClaimsSupported: true,

    mandatoryMfaSupported: true,

    verifiedTotpFactorRequired: true,

    requiredAssuranceLevel: "aal2",

    failClosedMfaGuard: true,

    publicCachePrevention: true,

    secureCookies:
      SESSION_PROXY_CONFIG.secureCookies,

    safeInternalRedirects: true,

    rootProxyIntegrationVerified: false,

    backendConnectionVerified: false,

    databaseAuthorizationVerified: false,

    sessionMfaExpirationImplemented: false,

    withdrawalMfaImplemented: false,

    errors:
      config.errors,
  };
}

// ==========================================
// 26. PUBLIC SESSION ENGINE INTERFACE
// ==========================================

export const sessionProxy =
  Object.freeze({
    config:
      SESSION_PROXY_CONFIG,

    refresh:
      refreshSupabaseSession,

    requireSession:
      requireVerifiedSession,

    requireVerifiedEmail:
      requireSessionVerifiedEmail,

    requireMfa:
      requireSessionMfa,

    requireSecureAccount:
      requireSecureAccountSession,

    getAccessDecision:
      getSessionAccessDecision,

    createLoginRedirect,

    createMfaRedirect,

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
// SECURE SESSION ENGINE V2.0
// ==========================================


import "server-only";

import { NextResponse } from "next/server";

import {
  getSupabaseActionClient,
} from "@/lib/supabase/server";

// ==========================================
// SPL TRADEX PRO
// SECURE AUTHENTICATION CALLBACK
// VERSION 1.0
// ==========================================

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

// ==========================================
// 01. CALLBACK CONFIGURATION
// ==========================================

const CALLBACK_CONFIG = Object.freeze({
  version: 1,

  defaultRedirect: "/",

  loginPath: "/login",

  verificationPath: "/verify-email",

  recoveryPath: "/reset-password",

  mfaPath: "/auth/mfa",

  maxCodeLength: 4096,

  maxTokenLength: 4096,

  maxUrlLength: 16384,
});

// ==========================================
// 02. SAFE REDIRECT ALLOWLIST
// ==========================================

const ALLOWED_REDIRECTS = new Set([
  "/",
  "/login",
  "/verify-email",
  "/reset-password",
  "/auth/mfa",
  "/settings",
]);

const ALLOWED_OTP_TYPES = new Set([
  "signup",
  "email",
  "recovery",
]);

// ==========================================
// 03. CALLBACK ERROR CODES
// ==========================================

const CALLBACK_ERRORS = Object.freeze({
  INVALID_REQUEST: "invalid_request",

  INVALID_LINK: "invalid_link",

  EXPIRED_LINK: "expired_link",

  AUTH_UNAVAILABLE: "auth_unavailable",

  SESSION_FAILED: "session_failed",

  VERIFICATION_FAILED: "verification_failed",

  SECURITY_CHECK_FAILED: "security_check_failed",
});

// ==========================================
// 04. TRUSTED APPLICATION ORIGIN
//
// Do not trust arbitrary forwarded headers.
// Configure NEXT_PUBLIC_APP_URL in Vercel.
// ==========================================

function getApplicationOrigin(request) {
  const configuredUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim();

  if (configuredUrl) {
    const url = new URL(configuredUrl);

    const localDevelopment =
      process.env.NODE_ENV !== "production" &&
      ["localhost", "127.0.0.1"].includes(
        url.hostname
      );

    if (
      url.protocol !== "https:" &&
      !(localDevelopment &&
        url.protocol === "http:")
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
      ["localhost", "127.0.0.1"].includes(
        url.hostname
      )
    ) {
      return url.origin;
    }
  }

  throw new Error(
    "Application origin is not configured."
  );
}

// ==========================================
// 05. SECURITY RESPONSE HEADERS
// ==========================================

function applySecurityHeaders(response) {
  response.headers.set(
    "Cache-Control",
    "private, no-store, no-cache, max-age=0, must-revalidate"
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
    "Referrer-Policy",
    "no-referrer"
  );

  response.headers.set(
    "X-Content-Type-Options",
    "nosniff"
  );

  response.headers.set(
    "X-Robots-Tag",
    "noindex, nofollow, noarchive"
  );

  response.headers.set(
    "X-Frame-Options",
    "DENY"
  );

  return response;
}

// ==========================================
// 06. SAFE INTERNAL REDIRECT
// ==========================================

function normalizeRedirect(value) {
  if (
    typeof value !== "string" ||
    !ALLOWED_REDIRECTS.has(value)
  ) {
    return CALLBACK_CONFIG.defaultRedirect;
  }

  return value;
}

// ==========================================
// 07. CREATE REDIRECT RESPONSE
// ==========================================

function createRedirect(
  origin,
  pathname,
  parameters = {}
) {
  const safePath =
    normalizeRedirect(pathname);

  const destination =
    new URL(safePath, origin);

  for (
    const [key, value]
    of Object.entries(parameters)
  ) {
    if (
      typeof value === "string" &&
      value.length <= 128
    ) {
      destination.searchParams.set(
        key,
        value
      );
    }
  }

  return applySecurityHeaders(
    NextResponse.redirect(
      destination,
      303
    )
  );
}

// ==========================================
// 08. CALLBACK ERROR REDIRECT
//
// Never forward raw Supabase errors,
// authorization codes or access tokens.
// ==========================================

function createErrorRedirect(
  origin,
  errorCode,
  recovery = false
) {
  const destination =
    recovery
      ? "/forgot-password"
      : CALLBACK_CONFIG.loginPath;

  const url =
    new URL(destination, origin);

  url.searchParams.set(
    "auth_error",
    errorCode
  );

  return applySecurityHeaders(
    NextResponse.redirect(
      url,
      303
    )
  );
}

// ==========================================
// 09. SAFE ERROR RESPONSE
// ==========================================

function createUnavailableResponse() {
  return applySecurityHeaders(
    NextResponse.json(
      {
        success: false,

        error: {
          code: "AUTH_CALLBACK_UNAVAILABLE",

          message:
            "Authentication is temporarily unavailable.",
        },
      },

      {
        status: 503,
      }
    )
  );
}

// ==========================================
// 10. PARAMETER VALIDATION
// ==========================================

function isValidCredential(
  value,
  maximumLength
) {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= maximumLength &&
    !/[\s\x00-\x1F\x7F]/.test(value)
  );
}

function hasDuplicateParameters(
  searchParams
) {
  const protectedParameters = [
    "code",
    "token_hash",
    "type",
    "next",
    "error",
    "error_code",
    "error_description",
  ];

  return protectedParameters.some(
    (parameter) =>
      searchParams.getAll(parameter).length > 1
  );
}

// ==========================================
// 11. CLASSIFY AUTHENTICATION ERRORS
// ==========================================

function classifyCallbackError(error) {
  const code =
    String(error?.code ?? "");

  if (
    [
      "otp_expired",
      "flow_state_expired",
      "flow_state_not_found",
    ].includes(code)
  ) {
    return CALLBACK_ERRORS.EXPIRED_LINK;
  }

  if (
    [
      "bad_code_verifier",
      "validation_failed",
      "invalid_credentials",
      "bad_jwt",
    ].includes(code)
  ) {
    return CALLBACK_ERRORS.INVALID_LINK;
  }

  const status =
    Number(error?.status ?? 0);

  if (
    status >= 500 ||
    status === 429
  ) {
    return CALLBACK_ERRORS.AUTH_UNAVAILABLE;
  }

  return CALLBACK_ERRORS.VERIFICATION_FAILED;
}

// ==========================================
// 12. PKCE SESSION EXCHANGE
// ==========================================

async function exchangeAuthorizationCode(
  client,
  code
) {
  const {
    data,
    error,
  } = await client.auth.exchangeCodeForSession(
    code
  );

  if (error) {
    return {
      success: false,

      error:
        classifyCallbackError(error),
    };
  }

  if (
    !data?.session ||
    !data?.user?.id
  ) {
    return {
      success: false,

      error:
        CALLBACK_ERRORS.SESSION_FAILED,
    };
  }

  return {
    success: true,

    userId: data.user.id,
  };
}

// ==========================================
// 13. EMAIL TOKEN HASH VERIFICATION
//
// Requires matching Supabase email templates.
// ==========================================

async function verifyEmailToken(
  client,
  tokenHash,
  type
) {
  const {
    data,
    error,
  } = await client.auth.verifyOtp({
    token_hash: tokenHash,

    type,
  });

  if (error) {
    return {
      success: false,

      error:
        classifyCallbackError(error),
    };
  }

  if (
    !data?.session ||
    !data?.user?.id
  ) {
    return {
      success: false,

      error:
        CALLBACK_ERRORS.SESSION_FAILED,
    };
  }

  return {
    success: true,

    userId: data.user.id,
  };
}

// ==========================================
// 14. VERIFIED USER CHECK
// ==========================================

async function verifyAuthenticatedUser(
  client,
  expectedUserId
) {
  const {
    data,
    error,
  } = await client.auth.getUser();

  const user = data?.user;

  if (
    error ||
    !user?.id ||
    user.id !== expectedUserId ||
    user.is_anonymous === true
  ) {
    return {
      success: false,
    };
  }

  return {
    success: true,

    emailVerified: Boolean(
      user.email &&
      user.email_confirmed_at
    ),
  };
}

// ==========================================
// 15. MFA ASSURANCE VERIFICATION
// ==========================================

async function getAssuranceStatus(client) {
  const {
    data,
    error,
  } = await client.auth.mfa
    .getAuthenticatorAssuranceLevel();

  if (
    error ||
    !data ||
    !["aal1", "aal2"].includes(
      data.currentLevel
    ) ||
    !["aal1", "aal2"].includes(
      data.nextLevel
    )
  ) {
    return {
      success: false,
    };
  }

  return {
    success: true,

    requiresMfa:
      data.nextLevel === "aal2" &&
      data.currentLevel !== "aal2",

    currentLevel:
      data.currentLevel,
  };
}

// ==========================================
// 16. MAIN CALLBACK ROUTE
// ==========================================

export async function GET(request) {
  let origin;

  try {
    origin =
      getApplicationOrigin(request);
  } catch {
    return createUnavailableResponse();
  }

  let recoveryRequested = false;

  try {
    if (
      request.url.length >
      CALLBACK_CONFIG.maxUrlLength
    ) {
      return createErrorRedirect(
        origin,

        CALLBACK_ERRORS.INVALID_REQUEST
      );
    }

    const requestUrl =
      new URL(request.url);

    const params =
      requestUrl.searchParams;

    // Reject ambiguous callback parameters.

    if (hasDuplicateParameters(params)) {
      return createErrorRedirect(
        origin,

        CALLBACK_ERRORS.INVALID_REQUEST
      );
    }

    const code =
      params.get("code");

    const tokenHash =
      params.get("token_hash");

    const type =
      params.get("type");

    const next =
      normalizeRedirect(
        params.get("next")
      );

    recoveryRequested =
      type === "recovery" ||
      next === CALLBACK_CONFIG.recoveryPath;

    // Handle errors returned by Supabase.

    if (
      params.has("error") ||
      params.has("error_code") ||
      params.has("error_description")
    ) {
      const errorCode =
        classifyCallbackError({
          code: params.get("error_code"),
        });

      return createErrorRedirect(
        origin,

        errorCode,

        recoveryRequested
      );
    }

    // Exactly one credential flow is allowed.

    if (
      Boolean(code) === Boolean(tokenHash)
    ) {
      return createErrorRedirect(
        origin,

        CALLBACK_ERRORS.INVALID_LINK,

        recoveryRequested
      );
    }

    if (
      code &&
      !isValidCredential(
        code,
        CALLBACK_CONFIG.maxCodeLength
      )
    ) {
      return createErrorRedirect(
        origin,

        CALLBACK_ERRORS.INVALID_LINK,

        recoveryRequested
      );
    }

    if (
      tokenHash &&
      (
        !isValidCredential(
          tokenHash,
          CALLBACK_CONFIG.maxTokenLength
        ) ||
        !ALLOWED_OTP_TYPES.has(type)
      )
    ) {
      return createErrorRedirect(
        origin,

        CALLBACK_ERRORS.INVALID_LINK,

        recoveryRequested
      );
    }

    // Initialize the cookie-enabled
    // server authentication client.

    const client =
      await getSupabaseActionClient();

    // Exchange the PKCE authorization code
    // or verify the email token hash.

    const result =
      code
        ? await exchangeAuthorizationCode(
            client,
            code
          )
        : await verifyEmailToken(
            client,
            tokenHash,
            type
          );

    if (!result.success) {
      return createErrorRedirect(
        origin,

        result.error,

        recoveryRequested
      );
    }

    // Verify identity with Supabase Auth.

    const identity =
      await verifyAuthenticatedUser(
        client,

        result.userId
      );

    if (!identity.success) {
      return createErrorRedirect(
        origin,

        CALLBACK_ERRORS.SESSION_FAILED,

        recoveryRequested
      );
    }

    // Check current authentication assurance.

    const assurance =
      await getAssuranceStatus(client);

    if (!assurance.success) {
      return createErrorRedirect(
        origin,

        CALLBACK_ERRORS.SECURITY_CHECK_FAILED,

        recoveryRequested
      );
    }

    // Require additional authentication
    // when a verified MFA factor exists.

    if (assurance.requiresMfa) {
      return createRedirect(
        origin,

        CALLBACK_CONFIG.mfaPath,

        {
          flow:
            recoveryRequested
              ? "recovery"
              : "authentication",
        }
      );
    }

    // Require confirmed email ownership.

    if (!identity.emailVerified) {
      return createRedirect(
        origin,

        CALLBACK_CONFIG.verificationPath
      );
    }

    // Recovery continuation is a routing hint.
    // It is NOT independent proof that a
    // password recovery session was established.
    //
    // Password update must enforce its own
    // authentication and recovery requirements.

    if (recoveryRequested) {
      return createRedirect(
        origin,

        CALLBACK_CONFIG.recoveryPath,

        {
          flow: "recovery",
        }
      );
    }

    // Avoid unnecessary authentication loops.

    const destination =
      [
        "/login",
        "/verify-email",
        "/auth/mfa",
      ].includes(next)
        ? CALLBACK_CONFIG.defaultRedirect
        : next;

    return createRedirect(
      origin,

      destination
    );

  } catch {
    // Never log raw request URLs,
    // authorization codes or token hashes.

    return createErrorRedirect(
      origin,

      CALLBACK_ERRORS.AUTH_UNAVAILABLE,

      recoveryRequested
    );
  }
}

// ==========================================
// 17. UNSUPPORTED REQUEST METHODS
// ==========================================

function methodNotAllowed() {
  return applySecurityHeaders(
    NextResponse.json(
      {
        success: false,

        error: {
          code: "METHOD_NOT_ALLOWED",

          message:
            "This authentication method is not supported.",
        },
      },

      {
        status: 405,

        headers: {
          Allow: "GET",
        },
      }
    )
  );
}

export function POST() {
  return methodNotAllowed();
}

export function PUT() {
  return methodNotAllowed();
}

export function PATCH() {
  return methodNotAllowed();
}

export function DELETE() {
  return methodNotAllowed();
}

export function HEAD() {
  return applySecurityHeaders(
    new NextResponse(null, {
      status: 405,

      headers: {
        Allow: "GET",
      },
    })
  );
}

// ==========================================
// END — SPL TRADEX PRO
// SECURE AUTHENTICATION CALLBACK V1
// ==========================================

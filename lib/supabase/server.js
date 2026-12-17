
import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// ==========================================
// SPL TRADEX PRO
// ADVANCED SUPABASE SERVER AUTHORIZATION
// VERSION 2.0
// MANDATORY TOTP & AAL2 SECURITY
// ==========================================

// 01. SERVER CONFIGURATION

export const SUPABASE_SERVER_CONFIG =
  Object.freeze({
    version: 2,

    applicationName: "SPL Tradex Pro",

    environment:
      process.env.NODE_ENV ?? "development",

    schema: "public",

    authFlow: "pkce",

    secureCookies:
      process.env.NODE_ENV === "production",

    sameSite: "lax",

    cookiePath: "/",

    mandatoryMfa: true,

    requiredFactorType: "totp",

    requiredAssuranceLevel: "aal2",

    requireVerifiedEmail: true,

    allowAnonymousAccounts: false,

    sessionMfaExpirationImplemented: false,

    financialAuthorizationImplemented: false,

    adminAuthorizationImplemented: false,
  });

// 02. STANDARD SERVER ERROR

export class SupabaseServerError extends Error {
  constructor(code, message, status = 500) {
    super(message);

    this.name = "SupabaseServerError";

    this.code = code;

    this.status = status;
  }
}

// 03. ENVIRONMENT VALIDATION

function validateProjectUrl(value) {
  try {
    const url = new URL(value);

    const localDevelopment =
      SUPABASE_SERVER_CONFIG.environment !==
        "production" &&
      [
        "localhost",
        "127.0.0.1",
        "[::1]",
      ].includes(url.hostname) &&
      url.protocol === "http:";

    return (
      (
        url.protocol === "https:" ||
        localDevelopment
      ) &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      url.pathname === "/"
    );
  } catch {
    return false;
  }
}

function validatePublishableKey(value) {
  return (
    typeof value === "string" &&
    value.length <= 4096 &&
    /^sb_publishable_[A-Za-z0-9_-]+$/.test(
      value
    )
  );
}

// 04. SERVER ENVIRONMENT STATUS

export function getSupabaseServerConfigStatus() {
  const url = (
    process.env.NEXT_PUBLIC_SUPABASE_URL ??
    ""
  ).trim();

  const key = (
    process.env
      .NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    ""
  ).trim();

  const urlConfigured = url.length > 0;

  const keyConfigured = key.length > 0;

  const urlValid = validateProjectUrl(url);

  const keyValid = validatePublishableKey(key);

  const errors = [];

  if (!urlConfigured) {
    errors.push(
      "Supabase project URL is missing."
    );
  } else if (!urlValid) {
    errors.push(
      "Supabase project URL is invalid."
    );
  }

  if (!keyConfigured) {
    errors.push(
      "Supabase publishable key is missing."
    );
  } else if (!keyValid) {
    errors.push(
      "Supabase publishable key is invalid."
    );
  }

  return {
    configured: urlValid && keyValid,

    urlConfigured,

    keyConfigured,

    urlValid,

    keyValid,

    environment:
      SUPABASE_SERVER_CONFIG.environment,

    errors,
  };
}

// 05. CONFIGURATION AVAILABILITY

export function isSupabaseServerConfigured() {
  return getSupabaseServerConfigStatus()
    .configured;
}

// 06. INTERNAL ENVIRONMENT ACCESS

function getServerEnvironment() {
  const status =
    getSupabaseServerConfigStatus();

  if (!status.configured) {
    throw new SupabaseServerError(
      "SUPABASE_NOT_CONFIGURED",

      "Server authentication is not configured.",

      503
    );
  }

  return {
    url:
      process.env
        .NEXT_PUBLIC_SUPABASE_URL
        .trim(),

    key:
      process.env
        .NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
        .trim(),
  };
}

// 07. REQUEST-SCOPED SERVER CLIENT
//
// Uses publishable keys.
// Database RLS remains applicable.
// Never share this client globally.

export async function getSupabaseServerClient({
  writableCookies = false,
} = {}) {
  const { url, key } =
    getServerEnvironment();

  const cookieStore =
    await cookies();

  return createServerClient(
    url,
    key,
    {
      db: {
        schema:
          SUPABASE_SERVER_CONFIG.schema,
      },

      cookieOptions: {
        path:
          SUPABASE_SERVER_CONFIG.cookiePath,

        sameSite:
          SUPABASE_SERVER_CONFIG.sameSite,

        secure:
          SUPABASE_SERVER_CONFIG.secureCookies,
      },

      cookies: {
        getAll() {
          return cookieStore.getAll();
        },

        setAll(cookiesToSet) {
          if (!writableCookies) {
            return;
          }

          for (
            const {
              name,
              value,
              options,
            } of cookiesToSet
          ) {
            cookieStore.set(
              name,
              value,
              options
            );
          }
        },
      },
    }
  );
}

// 08. MUTABLE SERVER CLIENT

export async function getSupabaseActionClient() {
  return getSupabaseServerClient({
    writableCookies: true,
  });
}

// 09. SAFE ERROR NORMALIZATION

function normalizeServerError(
  error,

  fallbackCode =
    "AUTH_SERVICE_UNAVAILABLE",

  fallbackMessage =
    "Server authentication is unavailable."
) {
  if (
    error instanceof SupabaseServerError
  ) {
    return {
      code: error.code,

      message: error.message,

      status: error.status,
    };
  }

  return {
    code: fallbackCode,

    message: fallbackMessage,

    status: 503,
  };
}

// 10. SAFE SERVER INITIALIZATION

export async function tryGetSupabaseServerClient(
  options = {}
) {
  try {
    return {
      success: true,

      client:
        await getSupabaseServerClient(
          options
        ),

      error: null,
    };
  } catch (error) {
    return {
      success: false,

      client: null,

      error: normalizeServerError(
        error,

        "SERVER_CLIENT_ERROR",

        "Server authentication client is unavailable."
      ),
    };
  }
}

// 11. AUTHENTICATION ERROR CLASSIFICATION

function classifyAuthError(error) {
  const code = error?.code ?? "";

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
      code: "UNAUTHENTICATED",

      message:
        "A valid authenticated session is required.",

      status: 401,
    };
  }

  return {
    code: "AUTH_VERIFICATION_FAILED",

    message:
      "Unable to verify the authenticated session.",

    status: 503,
  };
}

// 12. VERIFIED SERVER USER

export async function getVerifiedServerUser(
  suppliedClient = null
) {
  try {
    const client =
      suppliedClient ??
      await getSupabaseServerClient();

    const {
      data,
      error,
    } = await client.auth.getUser();

    if (error) {
      return {
        success: false,

        authenticated: false,

        user: null,

        error: classifyAuthError(error),
      };
    }

    const user = data?.user;

    if (
      !user?.id ||
      user.is_anonymous === true
    ) {
      return {
        success: false,

        authenticated: false,

        user: null,

        error: {
          code: "UNAUTHENTICATED",

          message:
            "A verified account session is required.",

          status: 401,
        },
      };
    }

    return {
      success: true,

      authenticated: true,

      user,

      error: null,
    };
  } catch (error) {
    return {
      success: false,

      authenticated: false,

      user: null,

      error: normalizeServerError(error),
    };
  }
}

// 13. REQUIRED AUTHENTICATED USER

export async function requireAuthenticatedUser(
  suppliedClient = null
) {
  const result =
    await getVerifiedServerUser(
      suppliedClient
    );

  if (
    !result.success ||
    !result.authenticated
  ) {
    throw new SupabaseServerError(
      result.error.code,

      result.error.message,

      result.error.status
    );
  }

  return result.user;
}

// 14. VERIFIED EMAIL GUARD

export async function requireVerifiedEmail(
  suppliedClient = null
) {
  const user =
    await requireAuthenticatedUser(
      suppliedClient
    );

  if (
    !user.email ||
    !user.email_confirmed_at
  ) {
    throw new SupabaseServerError(
      "EMAIL_VERIFICATION_REQUIRED",

      "Verify your email address before continuing.",

      403
    );
  }

  return user;
}

// 15. INTERNAL SECURITY VALIDATION

function isValidUuid(value) {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value
    )
  );
}

function isValidAssuranceLevel(value) {
  return (
    value === "aal1" ||
    value === "aal2"
  );
}

function securityUnavailable() {
  return new SupabaseServerError(
    "MFA_STATUS_UNAVAILABLE",

    "Authenticator security could not be confirmed.",

    503
  );
}

// 16. VERIFIED JWT CLAIMS
//
// Never authorize using a manually
// decoded or unverified access token.

async function readVerifiedClaims(
  client,
  expectedUserId
) {
  const result =
    await client.auth.getClaims();

  if (result.error) {
    const error =
      classifyAuthError(result.error);

    throw new SupabaseServerError(
      error.code,
      error.message,
      error.status
    );
  }

  const claims =
    result.data?.claims;

  if (
    !claims ||

    claims.sub !== expectedUserId ||

    claims.role !== "authenticated" ||

    claims.is_anonymous === true ||

    !isValidUuid(claims.session_id) ||

    !isValidAssuranceLevel(claims.aal) ||

    !Number.isFinite(claims.exp) ||

    claims.exp <=
      Math.floor(Date.now() / 1000)
  ) {
    throw securityUnavailable();
  }

  return {
    userId: claims.sub,

    sessionId: claims.session_id,

    assuranceLevel: claims.aal,

    expiresAt: claims.exp,
  };
}

// 17. VERIFIED TOTP FACTORS

async function readVerifiedTotpFactors(
  client
) {
  const result =
    await client.auth.mfa.listFactors();

  if (
    result.error ||

    !Array.isArray(
      result.data?.all
    )
  ) {
    throw securityUnavailable();
  }

  const factorIds = new Set();

  for (const factor of result.data.all) {
    if (
      factor?.factor_type === "totp" &&

      factor.status === "verified" &&

      isValidUuid(factor.id)
    ) {
      factorIds.add(factor.id);
    }
  }

  return {
    verifiedFactorCount:
      factorIds.size,

    authenticatorEnabled:
      factorIds.size > 0,
  };
}

// 18. SESSION CONSISTENCY GUARD

function confirmSessionConsistency(
  initialClaims,
  finalClaims
) {
  if (
    initialClaims.userId !==
      finalClaims.userId ||

    initialClaims.sessionId !==
      finalClaims.sessionId ||

    initialClaims.assuranceLevel !==
      finalClaims.assuranceLevel
  ) {
    throw new SupabaseServerError(
      "SECURITY_SESSION_CHANGED",

      "Your security session changed. Please retry.",

      409
    );
  }
}

// 19. INDEPENDENT MFA ASSURANCE ENGINE

async function readServerAssurance(
  client,
  user
) {
  const initialClaims =
    await readVerifiedClaims(
      client,
      user.id
    );

  const factors =
    await readVerifiedTotpFactors(
      client
    );

  const assuranceResult =
    await client.auth.mfa
      .getAuthenticatorAssuranceLevel();

  if (
    assuranceResult.error ||
    !assuranceResult.data
  ) {
    throw securityUnavailable();
  }

  const currentLevel =
    assuranceResult.data.currentLevel;

  const nextLevel =
    assuranceResult.data.nextLevel;

  if (
    !isValidAssuranceLevel(
      currentLevel
    ) ||

    !isValidAssuranceLevel(
      nextLevel
    ) ||

    currentLevel !==
      initialClaims.assuranceLevel
  ) {
    throw securityUnavailable();
  }

  if (
    factors.authenticatorEnabled &&
    nextLevel !== "aal2"
  ) {
    throw securityUnavailable();
  }

  const finalClaims =
    await readVerifiedClaims(
      client,
      user.id
    );

  confirmSessionConsistency(
    initialClaims,
    finalClaims
  );

  const emailVerified = Boolean(
    user.email &&
    user.email_confirmed_at
  );

  const authenticatorEnabled =
    factors.authenticatorEnabled;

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
    "enrollment_required";

  if (mfaVerified) {
    status = "verified";
  } else if (requiresMfaChallenge) {
    status = "challenge_required";
  }

  return {
    success: true,

    available: true,

    status,

    mandatoryMfa: true,

    emailVerified,

    currentLevel,

    nextLevel,

    authenticatorEnabled,

    verifiedFactorCount:
      factors.verifiedFactorCount,

    requiresMfaEnrollment,

    requiresMfaChallenge,

    requiresMfa:
      !mfaVerified,

    // Compatibility with existing API
    // and authentication callback code.

    mfaRequired:
      !mfaVerified,

    mfaVerified,

    canAccessAccount:
      emailVerified &&
      mfaVerified,

    checkedAt:
      new Date().toISOString(),

    error: null,
  };
}

// 20. PUBLIC SERVER ASSURANCE STATUS

export async function getServerAssuranceLevel(
  suppliedClient = null
) {
  try {
    const client =
      suppliedClient ??
      await getSupabaseServerClient();

    const user =
      await requireAuthenticatedUser(
        client
      );

    return await readServerAssurance(
      client,
      user
    );
  } catch (error) {
    return {
      success: false,

      available: false,

      status: "unavailable",

      mandatoryMfa: true,

      emailVerified: false,

      currentLevel: null,

      nextLevel: null,

      authenticatorEnabled: false,

      verifiedFactorCount: 0,

      requiresMfaEnrollment: false,

      requiresMfaChallenge: false,

      requiresMfa: true,

      mfaRequired: true,

      mfaVerified: false,

      canAccessAccount: false,

      checkedAt: null,

      error: normalizeServerError(
        error,

        "MFA_VERIFICATION_FAILED",

        "Authentication assurance could not be verified."
      ),
    };
  }
}

// 21. STRICT MFA REQUIREMENT

function assertVerifiedMfa(assurance) {
  if (
    !assurance?.success ||
    assurance.available !== true
  ) {
    throw new SupabaseServerError(
      assurance?.error?.code ??
        "MFA_STATUS_UNAVAILABLE",

      assurance?.error?.message ??
        "Authenticator security could not be confirmed.",

      assurance?.error?.status ??
        503
    );
  }

  if (
    assurance.emailVerified !== true
  ) {
    throw new SupabaseServerError(
      "EMAIL_VERIFICATION_REQUIRED",

      "Verify your email address before continuing.",

      403
    );
  }

  if (
    assurance.requiresMfaEnrollment ||

    assurance.authenticatorEnabled !== true ||

    assurance.verifiedFactorCount <= 0
  ) {
    throw new SupabaseServerError(
      "MFA_ENROLLMENT_REQUIRED",

      "Set up your authenticator before continuing.",

      403
    );
  }

  if (
    assurance.status !== "verified" ||

    assurance.currentLevel !== "aal2" ||

    assurance.nextLevel !== "aal2" ||

    assurance.requiresMfaChallenge ||

    assurance.requiresMfa !== false ||

    assurance.mfaVerified !== true ||

    assurance.canAccessAccount !== true
  ) {
    throw new SupabaseServerError(
      "MFA_VERIFICATION_REQUIRED",

      "Verify your authenticator before continuing.",

      403
    );
  }

  return assurance;
}

// 22. REQUIRED MFA SESSION
//
// Preserves existing assurance return
// interface while strengthening security.

export async function requireMfaSession(
  suppliedClient = null
) {
  const client =
    suppliedClient ??
    await getSupabaseServerClient();

  const user =
    await requireVerifiedEmail(client);

  const assurance =
    await readServerAssurance(
      client,
      user
    );

  return assertVerifiedMfa(
    assurance
  );
}

// 23. SECURE USER SUMMARY

export function createServerUserSummary(
  user
) {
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

    emailVerified: Boolean(
      user.email &&
      user.email_confirmed_at
    ),

    createdAt:
      user.created_at ?? null,

    lastSignInAt:
      user.last_sign_in_at ?? null,
  };
}

// 24. INDEPENDENT ACCOUNT AUTHORIZATION
//
// Protected route handlers should call
// this function before accessing data.
//
// Authentication is not a replacement
// for resource ownership checks or RLS.

export async function requireSecureAccount(
  suppliedClient = null
) {
  const client =
    suppliedClient ??
    await getSupabaseServerClient();

  const user =
    await requireVerifiedEmail(
      client
    );

  const assurance =
    await readServerAssurance(
      client,
      user
    );

  assertVerifiedMfa(
    assurance
  );

  return {
    authenticated: true,

    identity:
      createServerUserSummary(user),

    userId: user.id,

    emailVerified: true,

    authenticatorEnabled: true,

    assuranceLevel: "aal2",

    mfaVerified: true,

    canAccessAccount: true,

    assurance,

    checkedAt:
      new Date().toISOString(),
  };
}

// 25. SAFE ACCOUNT ACCESS DECISION

export async function getSecureAccountAccess(
  suppliedClient = null
) {
  try {
    const account =
      await requireSecureAccount(
        suppliedClient
      );

    return {
      success: true,

      allowed: true,

      account,

      requiredAction: "none",

      requiredPath: null,

      error: null,
    };
  } catch (error) {
    const normalized =
      normalizeServerError(error);

    let requiredAction = "retry";

    let requiredPath = null;

    if (normalized.status === 401) {
      requiredAction = "login";

      requiredPath = "/login";
    } else if (
      normalized.code ===
      "EMAIL_VERIFICATION_REQUIRED"
    ) {
      requiredAction = "verify_email";

      requiredPath = "/verify-email";
    } else if (
      normalized.code ===
      "MFA_ENROLLMENT_REQUIRED"
    ) {
      requiredAction =
        "enroll_authenticator";

      requiredPath = "/auth/mfa";
    } else if (
      normalized.code ===
      "MFA_VERIFICATION_REQUIRED"
    ) {
      requiredAction =
        "verify_authenticator";

      requiredPath = "/auth/mfa";
    }

    return {
      success: false,

      allowed: false,

      account: null,

      requiredAction,

      requiredPath,

      error: normalized,
    };
  }
}

// 26. VERIFIED IDENTITY SUMMARY
//
// This function supports authentication
// flows before MFA is completed.
//
// Protected account APIs must instead
// use requireSecureAccount().

export async function getServerIdentitySummary() {
  const result =
    await getVerifiedServerUser();

  if (!result.success) {
    return {
      success: false,

      authenticated: false,

      identity: null,

      error: result.error,
    };
  }

  return {
    success: true,

    authenticated: true,

    identity:
      createServerUserSummary(
        result.user
      ),

    error: null,
  };
}

// 27. RESOURCE OWNERSHIP GUARD
//
// The resource owner ID must originate
// from trusted database records.
//
// Never accept a client-supplied owner
// ID as proof of resource ownership.

export function requireResourceOwnership(
  account,
  resourceOwnerId
) {
  if (
    account?.authenticated !== true ||

    account?.canAccessAccount !== true ||

    account?.mfaVerified !== true ||

    account?.assuranceLevel !== "aal2" ||

    !isValidUuid(account?.userId)
  ) {
    throw new SupabaseServerError(
      "SECURE_ACCOUNT_REQUIRED",

      "A secure account session is required.",

      403
    );
  }

  if (
    !isValidUuid(resourceOwnerId) ||

    account.userId !== resourceOwnerId
  ) {
    throw new SupabaseServerError(
      "RESOURCE_ACCESS_DENIED",

      "You do not have access to this resource.",

      403
    );
  }

  return true;
}

// 28. SERVER STATUS

export function getSupabaseServerStatus() {
  const config =
    getSupabaseServerConfigStatus();

  return {
    version:
      SUPABASE_SERVER_CONFIG.version,

    configured:
      config.configured,

    environment:
      config.environment,

    requestScopedClient: true,

    serverOnly: true,

    privilegedKeyUsed: false,

    authFlow: "pkce",

    secureCookies:
      SUPABASE_SERVER_CONFIG.secureCookies,

    anonymousAccountsAllowed: false,

    verifiedIdentityRequired: true,

    verifiedEmailRequired: true,

    verifiedClaimsSupported: true,

    verifiedTotpFactorRequired: true,

    mandatoryMfaSupported: true,

    requiredAssuranceLevel: "aal2",

    independentAuthorizationSupported: true,

    sessionConsistencyCheck: true,

    resourceOwnershipGuardSupported: true,

    failClosedAuthorization: true,

    apiIntegrationVerified: false,

    backendVerified: false,

    databaseVerified: false,

    databaseMfaEnforcementVerified: false,

    accountStatusEnforcementImplemented: false,

    sessionMfaExpirationImplemented: false,

    financialAuthorizationImplemented: false,

    adminAuthorizationImplemented: false,

    errors: config.errors,
  };
}

// 29. PUBLIC SERVER INTERFACE

export const supabaseServer =
  Object.freeze({
    config:
      SUPABASE_SERVER_CONFIG,

    getClient:
      getSupabaseServerClient,

    getActionClient:
      getSupabaseActionClient,

    tryGetClient:
      tryGetSupabaseServerClient,

    isConfigured:
      isSupabaseServerConfigured,

    getConfigStatus:
      getSupabaseServerConfigStatus,

    getVerifiedUser:
      getVerifiedServerUser,

    requireUser:
      requireAuthenticatedUser,

    requireVerifiedEmail,

    getAssuranceLevel:
      getServerAssuranceLevel,

    requireMfa:
      requireMfaSession,

    requireSecureAccount,

    getSecureAccountAccess,

    requireResourceOwnership,

    getIdentity:
      getServerIdentitySummary,

    getStatus:
      getSupabaseServerStatus,
  });

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED SUPABASE SERVER AUTHORIZATION
// VERSION 2.0
// ==========================================

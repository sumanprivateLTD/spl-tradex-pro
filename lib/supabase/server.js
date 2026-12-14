
import "server-only";

// ==========================================
// SPL TRADEX PRO
// ADVANCED SUPABASE SERVER CLIENT
// VERSION 1.0
// ==========================================

import {
  createServerClient,
} from "@supabase/ssr";

import {
  cookies,
} from "next/headers";

// ==========================================
// 01. SERVER CONFIGURATION
// ==========================================

export const SUPABASE_SERVER_CONFIG =
  Object.freeze({
    version: 1,

    applicationName: "SPL Tradex Pro",

    environment:
      process.env.NODE_ENV ?? "development",

    schema: "public",

    authFlow: "pkce",

    secureCookies:
      process.env.NODE_ENV === "production",

    sameSite: "lax",

    cookiePath: "/",
  });

// ==========================================
// 02. STANDARD SERVER ERROR
// ==========================================

export class SupabaseServerError extends Error {
  constructor(code, message, status = 500) {
    super(message);

    this.name = "SupabaseServerError";

    this.code = code;

    this.status = status;
  }
}

// ==========================================
// 03. ENVIRONMENT VALIDATION
// ==========================================

function validateProjectUrl(value) {
  try {
    const url = new URL(value);

    const localHosts = [
      "localhost",
      "127.0.0.1",
      "[::1]",
    ];

    const localDevelopment =
      SUPABASE_SERVER_CONFIG.environment !==
        "production" &&
      localHosts.includes(url.hostname) &&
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
    /^sb_publishable_[A-Za-z0-9_-]+$/
      .test(value)
  );
}

// ==========================================
// 04. SERVER ENVIRONMENT STATUS
//
// Never expose environment credentials
// through status responses.
// ==========================================

export function getSupabaseServerConfigStatus() {
  const url =
    (
      process.env.NEXT_PUBLIC_SUPABASE_URL ??
      ""
    ).trim();

  const key =
    (
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
      ""
    ).trim();

  const urlConfigured =
    url.length > 0;

  const keyConfigured =
    key.length > 0;

  const urlValid =
    validateProjectUrl(url);

  const keyValid =
    validatePublishableKey(key);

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
    configured:
      urlValid && keyValid,

    urlConfigured,

    keyConfigured,

    urlValid,

    keyValid,

    environment:
      SUPABASE_SERVER_CONFIG.environment,

    errors,
  };
}

// ==========================================
// 05. CONFIGURATION AVAILABILITY
// ==========================================

export function isSupabaseServerConfigured() {
  return getSupabaseServerConfigStatus()
    .configured;
}

// ==========================================
// 06. INTERNAL ENVIRONMENT ACCESS
//
// Use publishable keys so that database
// row-level security remains enforced.
// ==========================================

function getServerEnvironment() {
  const status =
    getSupabaseServerConfigStatus();

  if (!status.configured) {
    throw new SupabaseServerError(
      "SUPABASE_NOT_CONFIGURED",

      status.errors.join(" "),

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

// ==========================================
// 07. REQUEST-SCOPED SERVER CLIENT
//
// Never share a server client globally
// between different user requests.
//
// Cookie writes are permitted in Server
// Actions and Route Handlers.
//
// Server Components use read-only cookies.
// The upcoming proxy handles session refresh.
// ==========================================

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

// ==========================================
// 08. MUTABLE SERVER CLIENT
//
// Use only inside Server Actions or
// Route Handlers where cookie writes
// are supported by Next.js.
// ==========================================

export async function getSupabaseActionClient() {
  return getSupabaseServerClient({
    writableCookies: true,
  });
}

// ==========================================
// 09. SAFE SERVER INITIALIZATION
// ==========================================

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

      error: {
        code:
          error instanceof SupabaseServerError
            ? error.code
            : "SERVER_CLIENT_ERROR",

        message:
          error instanceof SupabaseServerError
            ? error.message
            : "Server authentication client is unavailable.",

        status:
          error instanceof SupabaseServerError
            ? error.status
            : 500,
      },
    };
  }
}

// ==========================================
// 10. AUTHENTICATION ERROR CLASSIFICATION
// ==========================================

function classifyAuthError(error) {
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
    error?.name === "AuthSessionMissingError" ||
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

// ==========================================
// 11. VERIFIED SERVER USER
//
// getUser() validates identity with
// Supabase Auth.
//
// Never authorize financial operations
// using unverified client session data.
// ==========================================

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

        error:
          classifyAuthError(error),
      };
    }

    if (!data?.user?.id) {
      return {
        success: false,

        authenticated: false,

        user: null,

        error: {
          code: "UNAUTHENTICATED",

          message:
            "Authentication is required.",

          status: 401,
        },
      };
    }

    return {
      success: true,

      authenticated: true,

      user: data.user,

      error: null,
    };
  } catch (error) {
    return {
      success: false,

      authenticated: false,

      user: null,

      error: {
        code:
          error instanceof SupabaseServerError
            ? error.code
            : "AUTH_SERVICE_UNAVAILABLE",

        message:
          "Server authentication is unavailable.",

        status:
          error instanceof SupabaseServerError
            ? error.status
            : 503,
      },
    };
  }
}

// ==========================================
// 12. REQUIRED AUTHENTICATED USER
//
// Fail closed when authentication
// cannot be verified.
// ==========================================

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

// ==========================================
// 13. EMAIL VERIFICATION REQUIREMENT
// ==========================================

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

// ==========================================
// 14. AUTHENTICATION ASSURANCE LEVEL
//
// AAL1 = standard authenticated session.
// AAL2 = session with additional MFA
// assurance verified by Supabase.
// ==========================================

export async function getServerAssuranceLevel(
  suppliedClient = null
) {
  try {
    const client =
      suppliedClient ??
      await getSupabaseServerClient();

    await requireAuthenticatedUser(client);

    const {
      data,
      error,
    } =
      await client.auth.mfa
        .getAuthenticatorAssuranceLevel();

    if (error || !data) {
      throw new SupabaseServerError(
        "MFA_VERIFICATION_FAILED",

        "Unable to verify authentication assurance.",

        503
      );
    }

    return {
      success: true,

      currentLevel:
        data.currentLevel ?? null,

      nextLevel:
        data.nextLevel ?? null,

      mfaRequired:
        data.currentLevel !== "aal2" &&
        data.nextLevel === "aal2",

      mfaVerified:
        data.currentLevel === "aal2",

      error: null,
    };
  } catch (error) {
    return {
      success: false,

      currentLevel: null,

      nextLevel: null,

      mfaRequired: null,

      mfaVerified: false,

      error: {
        code:
          error instanceof SupabaseServerError
            ? error.code
            : "MFA_VERIFICATION_FAILED",

        message:
          "Authentication assurance could not be verified.",

        status:
          error instanceof SupabaseServerError
            ? error.status
            : 503,
      },
    };
  }
}

// ==========================================
// 15. REQUIRED MFA SESSION
//
// Intended for future sensitive actions.
// Database authorization is also required.
// ==========================================

export async function requireMfaSession(
  suppliedClient = null
) {
  const client =
    suppliedClient ??
    await getSupabaseServerClient();

  const assurance =
    await getServerAssuranceLevel(client);

  if (!assurance.success) {
    throw new SupabaseServerError(
      assurance.error.code,

      assurance.error.message,

      assurance.error.status
    );
  }

  if (!assurance.mfaVerified) {
    throw new SupabaseServerError(
      "MFA_REQUIRED",

      "Additional authentication is required.",

      403
    );
  }

  return assurance;
}

// ==========================================
// 16. SECURE USER SUMMARY
//
// Do not expose tokens, complete metadata,
// recovery information or session secrets.
// ==========================================

export function createServerUserSummary(user) {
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

    createdAt:
      user.created_at ?? null,

    lastSignInAt:
      user.last_sign_in_at ?? null,
  };
}

// ==========================================
// 17. VERIFIED IDENTITY SUMMARY
//
// Return only to the authenticated user.
// ==========================================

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

// ==========================================
// 18. SERVER STATUS
//
// Configuration is not proof of a
// successful database connection.
// ==========================================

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

    backendVerified: false,

    databaseVerified: false,

    errors:
      config.errors,
  };
}

// ==========================================
// 19. PUBLIC SERVER INTERFACE
// ==========================================

export const supabaseServer =
  Object.freeze({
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

    getIdentity:
      getServerIdentitySummary,

    getStatus:
      getSupabaseServerStatus,
  });

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED SUPABASE SERVER CLIENT V1
// ==========================================

import "server-only";

import {
  getSupabaseServerClient,
  requireSecureAccount,
  requireResourceOwnership,
  SupabaseServerError,
} from "@/lib/supabase/server";

// ============================================
// SPL TRADEX PRO
// SECURE PUBLIC ACCOUNT IDENTITY ENGINE
// VERSION 1.0
// ============================================

export const ACCOUNT_IDENTITY_CONFIG =
  Object.freeze({
    version: "1.0",

    table: "user_profiles",

    requiredAccountStatus: "active",

    requiredAssuranceLevel: "aal2",

    mandatoryMfa: true,

    requireVerifiedEmail: true,

    readOnly: true,

    serviceRoleRequired: false,

    publicIdPattern: /^SPL-UID-[0-9]{10}$/,
  });

// ============================================
// 01. PUBLIC ID VALIDATION
// ============================================

export function isValidPublicAccountId(value) {
  return (
    typeof value === "string" &&
    ACCOUNT_IDENTITY_CONFIG
      .publicIdPattern.test(value)
  );
}

// ============================================
// 02. SAFE ERROR HELPERS
// ============================================

function identityUnavailable() {
  return new SupabaseServerError(
    "ACCOUNT_IDENTITY_UNAVAILABLE",

    "Account identity could not be retrieved.",

    503
  );
}

function identityAccessDenied() {
  return new SupabaseServerError(
    "ACCOUNT_IDENTITY_ACCESS_DENIED",

    "A secure active account is required.",

    403
  );
}

// ============================================
// 03. SECURE ACCOUNT VALIDATION
// ============================================

function validateSecureAccount(account) {
  if (
    !account ||

    account.authenticated !== true ||

    account.canAccessAccount !== true ||

    account.emailVerified !== true ||

    account.authenticatorEnabled !== true ||

    account.mfaVerified !== true ||

    account.assuranceLevel !==
      ACCOUNT_IDENTITY_CONFIG
        .requiredAssuranceLevel ||

    typeof account.userId !== "string"
  ) {
    throw identityAccessDenied();
  }

  return account;
}

// ============================================
// 04. DATABASE IDENTITY VALIDATION
// ============================================

function validateIdentityRecord(
  record,
  account
) {
  if (!record) {
    throw identityAccessDenied();
  }

  requireResourceOwnership(
    account,
    record.user_id
  );

  if (
    record.account_status !==
    ACCOUNT_IDENTITY_CONFIG
      .requiredAccountStatus
  ) {
    throw identityAccessDenied();
  }

  if (
    !isValidPublicAccountId(
      record.public_id
    )
  ) {
    throw identityUnavailable();
  }

  return record;
}

// ============================================
// 05. SECURE PUBLIC IDENTITY RETRIEVAL
// ============================================

export async function requireAccountIdentity(
  suppliedClient = null
) {
  const client =
    suppliedClient ??
    await getSupabaseServerClient();

  // Independently verify the authenticated
  // user, email, TOTP and AAL2 session.

  const account = validateSecureAccount(
    await requireSecureAccount(client)
  );

  // The user ID originates exclusively
  // from the verified server session.
  //
  // Existing database RLS remains active.
  // No privileged service-role key is used.

  const {
    data,
    error,
  } = await client
    .from(
      ACCOUNT_IDENTITY_CONFIG.table
    )
    .select(
      "user_id, public_id, account_status"
    )
    .eq(
      "user_id",
      account.userId
    )
    .maybeSingle();

  if (error) {
    throw identityUnavailable();
  }

  const identity =
    validateIdentityRecord(
      data,
      account
    );

  // Return only the public identity.
  // Internal UUID is not returned.

  return Object.freeze({
    publicId:
      identity.public_id,
  });
}

// ============================================
// 06. SAFE IDENTITY ACCESS DECISION
// ============================================

export async function getAccountIdentity(
  suppliedClient = null
) {
  try {
    const identity =
      await requireAccountIdentity(
        suppliedClient
      );

    return {
      success: true,

      allowed: true,

      identity,

      error: null,
    };
  } catch (error) {
    if (
      error instanceof SupabaseServerError
    ) {
      return {
        success: false,

        allowed: false,

        identity: null,

        error: {
          code: error.code,

          message: error.message,

          status: error.status,
        },
      };
    }

    return {
      success: false,

      allowed: false,

      identity: null,

      error: {
        code:
          "ACCOUNT_IDENTITY_UNAVAILABLE",

        message:
          "Account identity is unavailable.",

        status: 503,
      },
    };
  }
}

// ============================================
// 07. PUBLIC SERVER INTERFACE
// ============================================

export const accountIdentity =
  Object.freeze({
    config:
      ACCOUNT_IDENTITY_CONFIG,

    isValidPublicId:
      isValidPublicAccountId,

    requireIdentity:
      requireAccountIdentity,

    getIdentity:
      getAccountIdentity,
  });

// ============================================
// END — SPL TRADEX PRO
// SECURE PUBLIC ACCOUNT IDENTITY ENGINE
// VERSION 1.0
// ============================================

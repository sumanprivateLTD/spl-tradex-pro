
import "server-only";

import {
  getSupabaseServerClient,
  getSecureAccountAccess,
} from "../supabase/server";

// SPL TRADEX PRO
// PARTNER AUTHORIZATION ENGINE V1.0

export const PARTNER_SERVER_CONFIG = Object.freeze({
  version: "1.0",
  rpcName: "get_partner_access",
  loginPath: "/partner/login",
  dashboardPath: "/partner/dashboard",
  mandatoryMfa: true,
  requiredAssuranceLevel: "aal2",
  databaseAuthorization: true,
  failClosed: true,
  financialOperationsEnabled: false,
  realTradingEnabled: false,
  mfaExpiryEnforced: false,
});

export const PARTNER_ROLES = Object.freeze([
  "super_admin",
  "admin",
  "security",
  "compliance",
  "finance",
  "support",
  "auditor",
]);

export const PARTNER_ROLE_LABELS = Object.freeze({
  super_admin: "Super Admin",
  admin: "Administrator",
  security: "Security Officer",
  compliance: "Compliance Officer",
  finance: "Finance Officer",
  support: "Support Officer",
  auditor: "Auditor",
});

export class PartnerAccessError extends Error {
  constructor(code, message, status = 403) {
    super(message);
    this.name = "PartnerAccessError";
    this.code = code;
    this.status = status;
  }
}

function isUuid(value) {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}

function unavailable() {
  return new PartnerAccessError(
    "PARTNER_AUTHORIZATION_UNAVAILABLE",
    "Partner authorization could not be verified.",
    503
  );
}

function denied() {
  return new PartnerAccessError(
    "PARTNER_ACCESS_DENIED",
    "This account is not authorized to access the Partner Portal.",
    403
  );
}

function normalizeAccountError(decision) {
  const code = decision?.error?.code;

  switch (code) {
    case "UNAUTHENTICATED":
      return new PartnerAccessError(
        code,
        "Sign in to your Partner account.",
        401
      );

    case "EMAIL_VERIFICATION_REQUIRED":
      return new PartnerAccessError(
        code,
        "Verify your registered email address.",
        403
      );

    case "MFA_ENROLLMENT_REQUIRED":
      return new PartnerAccessError(
        code,
        "Set up your Google Authenticator.",
        403
      );

    case "MFA_VERIFICATION_REQUIRED":
      return new PartnerAccessError(
        code,
        "Authenticator verification is required.",
        403
      );

    default:
      return unavailable();
  }
}

function validateSecureAccount(account) {
  if (
    account?.authenticated !== true ||
    account?.canAccessAccount !== true ||
    account?.emailVerified !== true ||
    account?.authenticatorEnabled !== true ||
    account?.mfaVerified !== true ||
    account?.assuranceLevel !== "aal2" ||
    !isUuid(account?.userId) ||
    account?.identity?.id !== account.userId ||
    typeof account?.identity?.email !== "string"
  ) {
    throw unavailable();
  }

  return account;
}

function validatePartnerResponse(data, account) {
  if (!data || typeof data !== "object") {
    throw unavailable();
  }

  if (data.allowed !== true || data.success !== true) {
    if (data.code === "PARTNER_ACCESS_DENIED") {
      throw denied();
    }

    if (data.code === "SECURE_SESSION_REQUIRED") {
      throw new PartnerAccessError(
        "SECURE_SESSION_REQUIRED",
        "A secure account session is required.",
        403
      );
    }

    throw unavailable();
  }

  const identity = data.account;
  const authorization = data.authorization;
  const security = data.security;
  const capabilities = data.capabilities;

  if (
    data.version !== "1.0" ||
    data.code !== "PARTNER_ACCESS_GRANTED" ||
    !identity ||
    !authorization ||
    !security ||
    !capabilities
  ) {
    throw unavailable();
  }

  if (
    identity.userId !== account.userId ||
    identity.email !== account.identity.email ||
    identity.accountStatus !== "active" ||
    typeof identity.publicId !== "string" ||
    !/^SPL-UID-[0-9]{10}$/.test(identity.publicId)
  ) {
    throw unavailable();
  }

  if (
    security.emailVerified !== true ||
    security.authenticatorEnabled !== true ||
    security.mfaVerified !== true ||
    security.assuranceLevel !== "aal2" ||
    security.secureSession !== true ||
    typeof security.mfaExpiryEnforced !== "boolean"
  ) {
    throw unavailable();
  }

  const roles = authorization.roles;

  if (
    !Array.isArray(roles) ||
    roles.length === 0 ||
    roles.length > PARTNER_ROLES.length ||
    roles.some((role) => !PARTNER_ROLES.includes(role)) ||
    new Set(roles).size !== roles.length
  ) {
    throw unavailable();
  }

  const primaryRole = authorization.primaryRole;

  if (
    !PARTNER_ROLES.includes(primaryRole) ||
    !roles.includes(primaryRole) ||
    primaryRole !== PARTNER_ROLES.find((role) =>
      roles.includes(role)
    )
  ) {
    throw unavailable();
  }

  const isSuperAdmin = roles.includes("super_admin");

  if (authorization.isSuperAdmin !== isSuperAdmin) {
    throw unavailable();
  }

  const permissions = authorization.permissions;

  if (
    !Array.isArray(permissions) ||
    permissions.length > 1000 ||
    permissions.some(
      (permission) =>
        typeof permission !== "string" ||
        permission.length === 0 ||
        permission.length > 200 ||
        permission.trim() !== permission
    ) ||
    new Set(permissions).size !== permissions.length ||
    authorization.permissionCount !== permissions.length
  ) {
    throw unavailable();
  }

  if (
    capabilities.financialOperationsEnabled !== false ||
    capabilities.realTradingEnabled !== false
  ) {
    throw unavailable();
  }

  if (
    typeof data.checkedAt !== "string" ||
    !Number.isFinite(Date.parse(data.checkedAt))
  ) {
    throw unavailable();
  }

  return Object.freeze({
    authenticated: true,
    authorized: true,
    userId: identity.userId,
    publicId: identity.publicId,
    email: identity.email,
    fullName:
      typeof identity.fullName === "string"
        ? identity.fullName.slice(0, 120)
        : "",
    accountStatus: "active",

    primaryRole,
    roleLabel: PARTNER_ROLE_LABELS[primaryRole],
    roles: Object.freeze([...roles]),
    permissions: Object.freeze([...permissions]),
    permissionCount: permissions.length,
    isSuperAdmin,

    emailVerified: true,
    authenticatorEnabled: true,
    mfaVerified: true,
    assuranceLevel: "aal2",
    secureSession: true,
    mfaExpiryEnforced: security.mfaExpiryEnforced,

    financialOperationsEnabled: false,
    realTradingEnabled: false,

    checkedAt: data.checkedAt,
    authorizationSource: "database",
  });
}

// VERIFY CURRENT PARTNER ACCOUNT

export async function requirePartnerAccess() {
  try {
    const client = await getSupabaseServerClient();

    const decision = await getSecureAccountAccess(client);

    if (
      decision?.success !== true ||
      decision?.allowed !== true
    ) {
      throw normalizeAccountError(decision);
    }

    const account = validateSecureAccount(
      decision.account
    );

    const { data, error } = await client.rpc(
      PARTNER_SERVER_CONFIG.rpcName
    );

    if (error) {
      throw unavailable();
    }

    return validatePartnerResponse(data, account);
  } catch (error) {
    if (error instanceof PartnerAccessError) {
      throw error;
    }

    throw unavailable();
  }
}

// SAFE PARTNER ACCESS DECISION

export async function getPartnerAccess() {
  try {
    const partner = await requirePartnerAccess();

    return {
      success: true,
      allowed: true,
      partner,
      requiredAction: "none",
      requiredPath: null,
      error: null,
    };
  } catch (error) {
    const failure =
      error instanceof PartnerAccessError
        ? error
        : unavailable();

    let requiredAction = "retry";
    let requiredPath = null;

    switch (failure.code) {
      case "UNAUTHENTICATED":
        requiredAction = "login";
        requiredPath = "/partner/login";
        break;

      case "EMAIL_VERIFICATION_REQUIRED":
        requiredAction = "verify_email";
        requiredPath = "/verify-email";
        break;

      case "MFA_ENROLLMENT_REQUIRED":
        requiredAction = "enroll_authenticator";
        requiredPath = "/auth/mfa";
        break;

      case "MFA_VERIFICATION_REQUIRED":
        requiredAction = "verify_authenticator";
        requiredPath = "/auth/mfa";
        break;

      case "SECURE_SESSION_REQUIRED":
        requiredAction = "reauthenticate";
        requiredPath = "/partner/login";
        break;

      case "PARTNER_ACCESS_DENIED":
        requiredAction = "access_denied";
        break;
    }

    return {
      success: false,
      allowed: false,
      partner: null,
      requiredAction,
      requiredPath,
      error: {
        code: failure.code,
        message: failure.message,
        status: failure.status,
      },
    };
  }
}

// REQUIRE SUPER ADMIN

export async function requireSuperAdmin() {
  const partner = await requirePartnerAccess();

  if (partner.isSuperAdmin !== true) {
    throw new PartnerAccessError(
      "SUPER_ADMIN_REQUIRED",
      "Super Admin authorization is required.",
      403
    );
  }

  return partner;
}

// REQUIRE SPECIFIC PARTNER ROLE

export async function requirePartnerRole(role) {
  if (!PARTNER_ROLES.includes(role)) {
    throw new PartnerAccessError(
      "INVALID_ROLE_REQUIREMENT",
      "Invalid administrative role requirement.",
      500
    );
  }

  const partner = await requirePartnerAccess();

  if (!partner.roles.includes(role)) {
    throw new PartnerAccessError(
      "PARTNER_ROLE_REQUIRED",
      "The required administrative role is not assigned.",
      403
    );
  }

  return partner;
}

// REQUIRE SPECIFIC DATABASE PERMISSION

export async function requirePartnerPermission(
  permission
) {
  if (
    typeof permission !== "string" ||
    permission.length === 0 ||
    permission.length > 200 ||
    permission.trim() !== permission
  ) {
    throw new PartnerAccessError(
      "INVALID_PERMISSION_REQUIREMENT",
      "Invalid administrative permission requirement.",
      500
    );
  }

  const partner = await requirePartnerAccess();

  if (!partner.permissions.includes(permission)) {
    throw new PartnerAccessError(
      "PARTNER_PERMISSION_DENIED",
      "The required permission is not granted.",
      403
    );
  }

  return partner;
}

// REQUIRE MULTIPLE PERMISSIONS

export async function requirePartnerPermissions(
  permissions
) {
  if (
    !Array.isArray(permissions) ||
    permissions.length === 0 ||
    permissions.length > 100 ||
    permissions.some(
      (permission) =>
        typeof permission !== "string" ||
        permission.length === 0 ||
        permission.length > 200 ||
        permission.trim() !== permission
    )
  ) {
    throw new PartnerAccessError(
      "INVALID_PERMISSION_REQUIREMENT",
      "Invalid administrative permission requirements.",
      500
    );
  }

  const partner = await requirePartnerAccess();

  if (
    !permissions.every((permission) =>
      partner.permissions.includes(permission)
    )
  ) {
    throw new PartnerAccessError(
      "PARTNER_PERMISSION_DENIED",
      "One or more required permissions are not granted.",
      403
    );
  }

  return partner;
}

// SERVER ENGINE STATUS

export function getPartnerServerStatus() {
  return {
    version: PARTNER_SERVER_CONFIG.version,
    serverOnly: true,
    requestScoped: true,
    databaseAuthorization: true,
    verifiedIdentityRequired: true,
    verifiedEmailRequired: true,
    mandatoryMfa: true,
    requiredAssuranceLevel: "aal2",
    roleBasedAccessControl: true,
    permissionBasedAccessControl: true,
    superAdminGuard: true,
    failClosedAuthorization: true,
    privilegedKeyUsed: false,
    clientRoleTrusted: false,
    emailBasedRoleAssignment: false,
    authorizationCached: false,
    financialOperationsEnabled: false,
    realTradingEnabled: false,
    mfaExpiryEnforced: false,
    authenticatedRuntimeTested: false,
  };
}

export const partnerServer = Object.freeze({
  config: PARTNER_SERVER_CONFIG,
  roles: PARTNER_ROLES,
  roleLabels: PARTNER_ROLE_LABELS,
  getAccess: getPartnerAccess,
  requireAccess: requirePartnerAccess,
  requireSuperAdmin,
  requireRole: requirePartnerRole,
  requirePermission: requirePartnerPermission,
  requirePermissions: requirePartnerPermissions,
  getStatus: getPartnerServerStatus,
});

// END — PARTNER AUTHORIZATION ENGINE V1.0

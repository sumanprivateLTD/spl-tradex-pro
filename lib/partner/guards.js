
import "server-only";

import { redirect } from "next/navigation";

import {
  getPartnerAccess,
  PARTNER_ROLES,
  PartnerAccessError,
} from "./server";

// SPL TRADEX PRO
// PARTNER PAGE & API SECURITY GUARDS
// VERSION 1.0

export const PARTNER_GUARD_CONFIG = Object.freeze({
  version: "1.0",
  loginPath: "/partner/login",
  dashboardPath: "/partner/dashboard",
  deniedPath: "/partner/access-denied",
  unavailablePath: "/partner/unavailable",
  mandatoryMfa: true,
  serverOnly: true,
  failClosed: true,
  financialOperationsEnabled: false,
});

export function normalizePartnerReturnPath(value) {
  const fallback =
    PARTNER_GUARD_CONFIG.dashboardPath;

  if (
    typeof value !== "string" ||
    value.length > 512 ||
    !value.startsWith("/partner/") ||
    /[\u0000-\u001f\u007f\\%?#]/.test(value) ||
    value.includes("//")
  ) {
    return fallback;
  }

  const segments = value.split("/");

  if (
    segments.some(
      (segment) =>
        segment === "." || segment === ".."
    )
  ) {
    return fallback;
  }

  const pathname = value.replace(/\/+$/, "");

  const excluded = [
    "/partner/login",
    "/partner/access-denied",
    "/partner/unavailable",
  ];

  if (
    excluded.some(
      (route) =>
        pathname === route ||
        pathname.startsWith(`${route}/`)
    )
  ) {
    return fallback;
  }

  if (!/^\/partner\/[a-zA-Z0-9/_-]+$/.test(pathname)) {
    return fallback;
  }

  return pathname;
}

function createInternalRedirect(path, next) {
  const query = new URLSearchParams();

  query.set(
    "next",
    normalizePartnerReturnPath(next)
  );

  return `${path}?${query.toString()}`;
}

function redirectPartnerFailure(decision, next) {
  switch (decision.requiredAction) {
    case "login":
    case "reauthenticate":
      redirect(
        createInternalRedirect(
          "/partner/login",
          next
        )
      );
      break;

    case "verify_email":
      redirect(
        createInternalRedirect(
          "/verify-email",
          next
        )
      );
      break;

    case "enroll_authenticator":
    case "verify_authenticator":
      redirect(
        createInternalRedirect(
          "/auth/mfa",
          next
        )
      );
      break;

    case "access_denied":
      redirect("/partner/access-denied");
      break;

    default:
      redirect("/partner/unavailable");
  }
}

// PROTECTED PARTNER PAGE

export async function requirePartnerPage(
  options = {}
) {
  const next = normalizePartnerReturnPath(
    options.returnTo
  );

  const decision = await getPartnerAccess();

  if (
    decision.success !== true ||
    decision.allowed !== true ||
    !decision.partner
  ) {
    redirectPartnerFailure(decision, next);
  }

  return decision.partner;
}

// SUPER ADMIN PAGE

export async function requireSuperAdminPage(
  options = {}
) {
  const partner = await requirePartnerPage(options);

  if (partner.isSuperAdmin !== true) {
    redirect("/partner/access-denied");
  }

  return partner;
}

// ROLE PROTECTED PAGE

export async function requirePartnerRolePage(
  role,
  options = {}
) {
  if (!PARTNER_ROLES.includes(role)) {
    redirect("/partner/unavailable");
  }

  const partner = await requirePartnerPage(options);

  if (!partner.roles.includes(role)) {
    redirect("/partner/access-denied");
  }

  return partner;
}

function validPermission(permission) {
  return (
    typeof permission === "string" &&
    permission.length > 0 &&
    permission.length <= 200 &&
    permission.trim() === permission
  );
}

// PERMISSION PROTECTED PAGE

export async function requirePartnerPermissionPage(
  permission,
  options = {}
) {
  if (!validPermission(permission)) {
    redirect("/partner/unavailable");
  }

  const partner = await requirePartnerPage(options);

  if (!partner.permissions.includes(permission)) {
    redirect("/partner/access-denied");
  }

  return partner;
}

// MULTIPLE PERMISSION PAGE

export async function requirePartnerPermissionsPage(
  permissions,
  options = {}
) {
  if (
    !Array.isArray(permissions) ||
    permissions.length === 0 ||
    permissions.length > 100 ||
    !permissions.every(validPermission)
  ) {
    redirect("/partner/unavailable");
  }

  const partner = await requirePartnerPage(options);

  if (
    !permissions.every((permission) =>
      partner.permissions.includes(permission)
    )
  ) {
    redirect("/partner/access-denied");
  }

  return partner;
}

// PRIVATE RESPONSE HEADERS

export function getPartnerSecurityHeaders() {
  return {
    "Cache-Control": "private, no-store, max-age=0",
    Pragma: "no-cache",
    Expires: "0",
    Vary: "Cookie",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
}

// SECURE JSON RESPONSE

export function createPartnerJsonResponse(
  data,
  status = 200
) {
  return Response.json(data, {
    status,
    headers: getPartnerSecurityHeaders(),
  });
}

// STANDARD API DENIAL

function apiDenied(
  code,
  message,
  status = 403
) {
  return createPartnerJsonResponse(
    {
      success: false,
      allowed: false,
      error: { code, message },
    },
    status
  );
}

// READ-ONLY PARTNER API GUARD

export async function authorizePartnerApi(
  request,
  options = {}
) {
  try {
    if (
      !request ||
      typeof request.method !== "string"
    ) {
      return {
        allowed: false,
        partner: null,
        response: apiDenied(
          "INVALID_REQUEST",
          "Invalid request.",
          400
        ),
      };
    }

    if (request.method !== "GET") {
      const response = apiDenied(
        "METHOD_NOT_ALLOWED",
        "Only read-only GET requests are supported.",
        405
      );

      response.headers.set("Allow", "GET");

      return {
        allowed: false,
        partner: null,
        response,
      };
    }

    if (
      request.headers.get("sec-fetch-site") ===
      "cross-site"
    ) {
      return {
        allowed: false,
        partner: null,
        response: apiDenied(
          "CROSS_SITE_REQUEST_DENIED",
          "Cross-site requests are not allowed."
        ),
      };
    }

    const permissions = options.permissions ?? [];

    if (
      !Array.isArray(permissions) ||
      permissions.length > 100 ||
      !permissions.every(validPermission)
    ) {
      throw new PartnerAccessError(
        "INVALID_PERMISSION_REQUIREMENT",
        "Invalid API security configuration.",
        500
      );
    }

    if (
      options.role !== undefined &&
      !PARTNER_ROLES.includes(options.role)
    ) {
      throw new PartnerAccessError(
        "INVALID_ROLE_REQUIREMENT",
        "Invalid API security configuration.",
        500
      );
    }

    const decision = await getPartnerAccess();

    if (
      decision.success !== true ||
      decision.allowed !== true ||
      !decision.partner
    ) {
      return {
        allowed: false,
        partner: null,
        response: apiDenied(
          decision.error?.code ||
            "PARTNER_ACCESS_DENIED",
          decision.error?.message ||
            "Partner access denied.",
          decision.error?.status || 403
        ),
      };
    }

    const partner = decision.partner;

    if (
      options.superAdmin === true &&
      partner.isSuperAdmin !== true
    ) {
      return {
        allowed: false,
        partner: null,
        response: apiDenied(
          "SUPER_ADMIN_REQUIRED",
          "Super Admin authorization is required."
        ),
      };
    }

    if (
      options.role &&
      !partner.roles.includes(options.role)
    ) {
      return {
        allowed: false,
        partner: null,
        response: apiDenied(
          "PARTNER_ROLE_REQUIRED",
          "The required role is not assigned."
        ),
      };
    }

    if (
      !permissions.every((permission) =>
        partner.permissions.includes(permission)
      )
    ) {
      return {
        allowed: false,
        partner: null,
        response: apiDenied(
          "PARTNER_PERMISSION_DENIED",
          "The required permissions are not granted."
        ),
      };
    }

    return {
      allowed: true,
      partner,
      response: null,
    };
  } catch (error) {
    return {
      allowed: false,
      partner: null,
      response: apiDenied(
        error instanceof PartnerAccessError
          ? error.code
          : "PARTNER_SECURITY_UNAVAILABLE",
        "Partner security verification failed.",
        error instanceof PartnerAccessError
          ? error.status
          : 503
      ),
    };
  }
}

// SAFE UI ACCOUNT SUMMARY

export function createPartnerUiSummary(partner) {
  if (
    partner?.authorized !== true ||
    partner?.authenticated !== true ||
    partner?.secureSession !== true ||
    partner?.mfaVerified !== true ||
    partner?.assuranceLevel !== "aal2"
  ) {
    return null;
  }

  return {
    publicId: partner.publicId,
    fullName: partner.fullName,
    email: partner.email,
    primaryRole: partner.primaryRole,
    roleLabel: partner.roleLabel,
    roles: [...partner.roles],
    permissions: [...partner.permissions],
    permissionCount: partner.permissionCount,
    isSuperAdmin: partner.isSuperAdmin,
    accountStatus: partner.accountStatus,
    assuranceLevel: "aal2",
    mfaVerified: true,
    financialOperationsEnabled: false,
    realTradingEnabled: false,
  };
}

// END — PARTNER SECURITY GUARDS V1.0

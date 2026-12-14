
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED ACCOUNT SECURITY ENGINE
// VERSION 1.0
// ==========================================

import {
  getSupabaseBrowserClient,
  getSupabaseConfigStatus,
} from "@/lib/supabase/client";

import {
  authEngine,
  normalizeAuthError,
} from "@/lib/auth-engine";

// ==========================================
// 01. SECURITY CONFIGURATION
// ==========================================

export const SECURITY_CONFIG = Object.freeze({
  version: 1,
  applicationName: "SPL Tradex Pro",

  provider: "supabase",

  mfa: Object.freeze({
    supported: true,
    factorType: "totp",
    issuer: "SPL Tradex Pro",
    codeLength: 6,
    maximumFriendlyNameLength: 64,
  }),

  session: Object.freeze({
    recommendedIdleTimeoutMs: 900000,
    recommendedReauthenticationMs: 300000,
    verificationCooldownMs: 15000,
  }),

  realFinancialOperationsEnabled: false,
  adminAccessEnabled: false,
  serverAuditEnabled: false,
  deviceTrackingEnabled: false,
  persistentSecurityLogs: false,
});

// ==========================================
// 02. SECURITY STATUS
// ==========================================

export const SECURITY_STATUS = Object.freeze({
  INITIALIZING: "initializing",
  PROTECTED: "protected",
  ACTION_REQUIRED: "action_required",
  UNAUTHENTICATED: "unauthenticated",
  UNAVAILABLE: "unavailable",
});

// ==========================================
// 03. SECURITY LEVELS
// ==========================================

export const SECURITY_LEVELS = Object.freeze([
  "unknown",
  "basic",
  "enhanced",
  "strong",
]);

export const SECURITY_SEVERITIES = Object.freeze([
  "info",
  "low",
  "medium",
  "high",
  "critical",
]);

// ==========================================
// 04. SECURITY EVENT TYPES
// ==========================================

export const SECURITY_EVENT_TYPES =
  Object.freeze({
    LOGIN: "login",
    LOGOUT: "logout",
    PASSWORD_CHANGED: "password_changed",
    EMAIL_CHANGE_REQUESTED: "email_change_requested",
    MFA_ENROLLMENT_STARTED: "mfa_enrollment_started",
    MFA_ENABLED: "mfa_enabled",
    MFA_DISABLED: "mfa_disabled",
    MFA_VERIFIED: "mfa_verified",
    MFA_FAILED: "mfa_failed",
    SESSION_REFRESHED: "session_refreshed",
    SESSIONS_REVOKED: "sessions_revoked",
    REAUTHENTICATION_REQUIRED:
      "reauthentication_required",
    SECURITY_WARNING: "security_warning",
  });

// ==========================================
// 05. SENSITIVE OPERATION POLICIES
//
// These are client-side UI policies.
// Backend enforcement remains mandatory.
// ==========================================

export const SECURITY_POLICIES =
  Object.freeze({
    view_profile: Object.freeze({
      authentication: true,
      emailVerification: false,
      mfa: false,
      recentAuthentication: false,
      enabled: true,
    }),

    update_profile: Object.freeze({
      authentication: true,
      emailVerification: true,
      mfa: false,
      recentAuthentication: false,
      enabled: true,
    }),

    change_password: Object.freeze({
      authentication: true,
      emailVerification: true,
      mfa: false,
      recentAuthentication: true,
      enabled: true,
    }),

    change_email: Object.freeze({
      authentication: true,
      emailVerification: true,
      mfa: false,
      recentAuthentication: true,
      enabled: true,
    }),

    enroll_mfa: Object.freeze({
      authentication: true,
      emailVerification: true,
      mfa: false,
      recentAuthentication: false,
      enabled: true,
    }),

    remove_mfa: Object.freeze({
      authentication: true,
      emailVerification: true,
      mfa: true,
      recentAuthentication: true,
      enabled: true,
    }),

    revoke_sessions: Object.freeze({
      authentication: true,
      emailVerification: true,
      mfa: false,
      recentAuthentication: false,
      enabled: true,
    }),

    deposit: Object.freeze({
      authentication: true,
      emailVerification: true,
      mfa: true,
      recentAuthentication: true,
      enabled: false,
    }),

    withdrawal: Object.freeze({
      authentication: true,
      emailVerification: true,
      mfa: true,
      recentAuthentication: true,
      enabled: false,
    }),

    bank_account_change: Object.freeze({
      authentication: true,
      emailVerification: true,
      mfa: true,
      recentAuthentication: true,
      enabled: false,
    }),

    real_trade: Object.freeze({
      authentication: true,
      emailVerification: true,
      mfa: true,
      recentAuthentication: false,
      enabled: false,
    }),

    delete_account: Object.freeze({
      authentication: true,
      emailVerification: true,
      mfa: true,
      recentAuthentication: true,
      enabled: false,
    }),

    admin_access: Object.freeze({
      authentication: true,
      emailVerification: true,
      mfa: true,
      recentAuthentication: true,
      enabled: false,
    }),
  });

// ==========================================
// 06. STANDARD SECURITY ERROR
// ==========================================

export class SecurityError extends Error {
  constructor(code, message, status = 400) {
    super(message);

    this.name = "SecurityError";
    this.code = code;
    this.status = status;
  }
}

export function normalizeSecurityError(error) {
  if (error instanceof SecurityError) {
    return {
      code: error.code,
      message: error.message,
      status: error.status,
    };
  }

  return normalizeAuthError(error);
}

// ==========================================
// 07. STANDARD OPERATION RESULTS
// ==========================================

function success(data = null) {
  return {
    success: true,
    data,
    error: null,
  };
}

function failure(error) {
  return {
    success: false,
    data: null,
    error: normalizeSecurityError(error),
  };
}

function throwIfError(error) {
  if (error) {
    throw error;
  }
}

// ==========================================
// 08. VERIFIED SECURITY CLIENT
// ==========================================

async function getVerifiedSecurityClient({
  requireEmail = true,
  requireMfa = false,
} = {}) {
  const client = getSupabaseBrowserClient();

  const {
    data,
    error,
  } = await client.auth.getUser();

  throwIfError(error);

  const user = data?.user;

  if (!user?.id || user.is_anonymous) {
    throw new SecurityError(
      "AUTHENTICATION_REQUIRED",
      "A verified account is required.",
      401
    );
  }

  if (
    requireEmail &&
    (!user.email || !user.email_confirmed_at)
  ) {
    throw new SecurityError(
      "EMAIL_VERIFICATION_REQUIRED",
      "Verify your email before continuing.",
      403
    );
  }

  const assurance =
    await client.auth.mfa
      .getAuthenticatorAssuranceLevel();

  throwIfError(assurance.error);

  if (!assurance.data?.currentLevel) {
    throw new SecurityError(
      "ASSURANCE_UNAVAILABLE",
      "Unable to verify authentication assurance.",
      503
    );
  }

  if (
    assurance.data.nextLevel === "aal2" &&
    assurance.data.currentLevel !== "aal2"
  ) {
    throw new SecurityError(
      "MFA_REQUIRED",
      "Complete two-factor authentication.",
      403
    );
  }

  if (
    requireMfa &&
    assurance.data.currentLevel !== "aal2"
  ) {
    throw new SecurityError(
      "MFA_REQUIRED",
      "Additional authentication is required.",
      403
    );
  }

  return {
    client,
    user,
    assurance: assurance.data,
  };
}

// ==========================================
// 09. SECURITY OPERATION EXECUTOR
// ==========================================

async function executeSecurity(
  operation,
  options = {}
) {
  try {
    const context =
      await getVerifiedSecurityClient(
        options
      );

    const result =
      await operation(context);

    return success(result);

  } catch (error) {
    return failure(error);
  }
}

// ==========================================
// 10. MFA NAME VALIDATION
// ==========================================

export function validateMfaFriendlyName(
  value
) {
  const name =
    typeof value === "string"
      ? value.trim()
      : "";

  const valid =
    name.length >= 1 &&
    name.length <=
      SECURITY_CONFIG.mfa
        .maximumFriendlyNameLength &&
    !/[\u0000-\u001f\u007f]/.test(name);

  return {
    valid,
    value: name,
    error: valid
      ? null
      : "Enter a valid authenticator name.",
  };
}

// ==========================================
// 11. TOTP CODE VALIDATION
// ==========================================

export function validateTotpCode(value) {
  const code =
    typeof value === "string"
      ? value.trim()
      : "";

  const valid =
    /^\d{6}$/.test(code);

  return {
    valid,
    value: code,
    error: valid
      ? null
      : "Enter a six-digit authentication code.",
  };
}

// ==========================================
// 12. MFA FACTOR IDENTIFIER VALIDATION
// ==========================================

function isValidFactorId(value) {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      .test(value)
  );
}

// ==========================================
// 13. SAFE MFA FACTOR SUMMARY
// ==========================================

export function normalizeMfaFactor(factor) {
  if (!factor?.id) {
    return null;
  }

  return {
    id: factor.id,

    friendlyName:
      factor.friendly_name ??
      factor.friendlyName ??
      "Authenticator",

    factorType:
      factor.factor_type ??
      factor.factorType ??
      "unknown",

    status:
      factor.status ?? "unknown",

    verified:
      factor.status === "verified",

    createdAt:
      factor.created_at ??
      factor.createdAt ??
      null,

    updatedAt:
      factor.updated_at ??
      factor.updatedAt ??
      null,
  };
}

// ==========================================
// 14. LIST SECURITY FACTORS
//
// Supports the AAL1 challenge screen.
// Does not expose enrollment secrets.
// ==========================================

export async function getSecurityFactors() {
  const result =
    await authEngine.listMfaFactors();

  if (!result.success) {
    return result;
  }

  const factors =
    Array.isArray(result.data)
      ? result.data
          .map(normalizeMfaFactor)
          .filter(Boolean)
      : [];

  const verifiedFactors =
    factors.filter(
      (factor) => factor.verified
    );

  return success({
    factors,

    verifiedFactors,

    pendingFactors:
      factors.filter(
        (factor) =>
          factor.status === "unverified"
      ),

    totalFactors: factors.length,

    verifiedCount:
      verifiedFactors.length,

    mfaEnabled:
      verifiedFactors.length > 0,
  });
}

// ==========================================
// 15. START TOTP ENROLLMENT
//
// IMPORTANT:
// The returned secret and QR code must
// remain temporary in component memory.
//
// Never persist them in localStorage,
// notifications, analytics or logs.
// ==========================================

export async function enrollTotpFactor({
  friendlyName = "SPL Tradex Pro Authenticator",
} = {}) {
  const validation =
    validateMfaFriendlyName(friendlyName);

  if (!validation.valid) {
    return failure(
      new SecurityError(
        "INVALID_FACTOR_NAME",
        validation.error
      )
    );
  }

  return executeSecurity(
    async ({ client }) => {
      const {
        data,
        error,
      } = await client.auth.mfa.enroll({
        factorType: "totp",

        friendlyName:
          validation.value,

        issuer:
          SECURITY_CONFIG.mfa.issuer,
      });

      throwIfError(error);

      if (
        !data?.id ||
        !data?.totp?.secret ||
        !data?.totp?.uri
      ) {
        throw new SecurityError(
          "MFA_ENROLLMENT_UNAVAILABLE",
          "Unable to initialize authenticator setup.",
          503
        );
      }

      return {
        factorId: data.id,

        factorType: "totp",

        friendlyName:
          validation.value,

        status: "unverified",

        qrCode:
          data.totp.qr_code ?? null,

        secret:
          data.totp.secret,

        uri:
          data.totp.uri,

        sensitive: true,

        persist: false,
      };
    }
  );
}

// ==========================================
// 16. VERIFY TOTP ENROLLMENT
// ==========================================

export async function verifyTotpEnrollment({
  factorId,
  code,
} = {}) {
  const validation =
    validateTotpCode(code);

  if (
    !isValidFactorId(factorId) ||
    !validation.valid
  ) {
    return failure(
      new SecurityError(
        "INVALID_MFA_ENROLLMENT",
        "Enter a valid authenticator code."
      )
    );
  }

  return executeSecurity(
    async ({ client }) => {
      const factorsResult =
        await client.auth.mfa.listFactors();

      throwIfError(factorsResult.error);

      const factor =
        factorsResult.data?.all?.find(
          (item) =>
            item.id === factorId &&
            item.factor_type === "totp" &&
            item.status === "unverified"
        );

      if (!factor) {
        throw new SecurityError(
          "FACTOR_NOT_AVAILABLE",
          "Authenticator setup is unavailable.",
          404
        );
      }

      const { error } =
        await client.auth.mfa
          .challengeAndVerify({
            factorId,
            code: validation.value,
          });

      throwIfError(error);

      const assurance =
        await client.auth.mfa
          .getAuthenticatorAssuranceLevel();

      throwIfError(assurance.error);

      if (
        assurance.data?.currentLevel !==
        "aal2"
      ) {
        throw new SecurityError(
          "MFA_ASSURANCE_UNAVAILABLE",
          "Unable to confirm additional authentication.",
          503
        );
      }

      return {
        factorId,

        verified: true,

        mfaEnabled: true,

        currentLevel: "aal2",

        message:
          "Two-factor authentication enabled.",
      };
    }
  );
}

// ==========================================
// 17. CANCEL PENDING ENROLLMENT
//
// Only unverified factors can be removed
// through this operation.
// ==========================================

export async function cancelTotpEnrollment(
  factorId
) {
  if (!isValidFactorId(factorId)) {
    return failure(
      new SecurityError(
        "INVALID_FACTOR_ID",
        "Invalid authenticator identifier."
      )
    );
  }

  return executeSecurity(
    async ({ client }) => {
      const factorsResult =
        await client.auth.mfa.listFactors();

      throwIfError(factorsResult.error);

      const factor =
        factorsResult.data?.all?.find(
          (item) =>
            item.id === factorId &&
            item.status === "unverified"
        );

      if (!factor) {
        throw new SecurityError(
          "PENDING_FACTOR_NOT_FOUND",
          "Pending authenticator setup was not found.",
          404
        );
      }

      const { error } =
        await client.auth.mfa.unenroll({
          factorId,
        });

      throwIfError(error);

      return {
        factorId,
        cancelled: true,
      };
    }
  );
}

// ==========================================
// 18. REMOVE VERIFIED MFA FACTOR
//
// Requires an AAL2 session and a fresh
// authenticator challenge.
//
// Supabase remains responsible for
// enforcing backend MFA requirements.
// ==========================================

export async function removeMfaFactor({
  factorId,
  verificationFactorId,
  code,
  confirmation,
} = {}) {
  const validation =
    validateTotpCode(code);

  if (
    confirmation !== "REMOVE_MFA" ||
    !isValidFactorId(factorId) ||
    !isValidFactorId(verificationFactorId) ||
    !validation.valid
  ) {
    return failure(
      new SecurityError(
        "MFA_REMOVAL_CONFIRMATION_REQUIRED",
        "Confirm removal using a valid authenticator code."
      )
    );
  }

  return executeSecurity(
    async ({ client }) => {
      const factorsResult =
        await client.auth.mfa.listFactors();

      throwIfError(factorsResult.error);

      const factors =
        factorsResult.data?.all ?? [];

      const targetFactor =
        factors.find(
          (item) =>
            item.id === factorId &&
            item.status === "verified"
        );

      const verificationFactor =
        factors.find(
          (item) =>
            item.id === verificationFactorId &&
            item.status === "verified" &&
            item.factor_type === "totp"
        );

      if (
        !targetFactor ||
        !verificationFactor
      ) {
        throw new SecurityError(
          "VERIFIED_FACTOR_REQUIRED",
          "A verified authenticator is required.",
          403
        );
      }

      const challenge =
        await client.auth.mfa
          .challengeAndVerify({
            factorId: verificationFactorId,
            code: validation.value,
          });

      throwIfError(challenge.error);

      const { error } =
        await client.auth.mfa.unenroll({
          factorId,
        });

      throwIfError(error);

      return {
        factorId,

        removed: true,

        refreshRequired: true,

        message:
          "Authenticator removed. Refresh your security status.",
      };
    },
    {
      requireMfa: true,
    }
  );
}

// ==========================================
// 19. MFA CHALLENGE MANAGEMENT
// ==========================================

export function createSecurityChallenge(
  factorId
) {
  if (!isValidFactorId(factorId)) {
    return Promise.resolve(
      failure(
        new SecurityError(
          "INVALID_FACTOR_ID",
          "Select a valid authenticator."
        )
      )
    );
  }

  return authEngine.createMfaChallenge(
    factorId
  );
}

export function verifySecurityChallenge(
  input
) {
  return authEngine.verifyMfaChallenge(
    input
  );
}

// ==========================================
// 20. AUTHENTICATION ASSURANCE
// ==========================================

export async function getSecurityAssurance() {
  return authEngine.getAssuranceLevel();
}

// ==========================================
// 21. CURRENT DEVICE INFORMATION
//
// Informational only.
// No fingerprinting, tracking identifier,
// IP lookup or location collection.
// ==========================================

export function getCurrentDeviceInfo() {
  if (
    typeof window === "undefined" ||
    typeof navigator === "undefined"
  ) {
    return {
      available: false,
      browser: "Unknown",
      operatingSystem: "Unknown",
      deviceType: "Unknown",
      secureContext: false,
    };
  }

  const ua =
    navigator.userAgent ?? "";

  let browser = "Unknown";

  if (/Edg\//i.test(ua)) {
    browser = "Microsoft Edge";
  } else if (/OPR\//i.test(ua)) {
    browser = "Opera";
  } else if (/SamsungBrowser/i.test(ua)) {
    browser = "Samsung Internet";
  } else if (/Chrome|CriOS/i.test(ua)) {
    browser = "Chrome";
  } else if (/Firefox|FxiOS/i.test(ua)) {
    browser = "Firefox";
  } else if (/Safari/i.test(ua)) {
    browser = "Safari";
  }

  let operatingSystem = "Unknown";

  if (/Android/i.test(ua)) {
    operatingSystem = "Android";
  } else if (/iPhone|iPad|iPod/i.test(ua)) {
    operatingSystem = "iOS";
  } else if (/Windows/i.test(ua)) {
    operatingSystem = "Windows";
  } else if (/Macintosh|Mac OS/i.test(ua)) {
    operatingSystem = "macOS";
  } else if (/Linux/i.test(ua)) {
    operatingSystem = "Linux";
  }

  let deviceType = "Desktop";

  if (
    /iPad|Tablet/i.test(ua) ||
    (
      /Android/i.test(ua) &&
      !/Mobile/i.test(ua)
    )
  ) {
    deviceType = "Tablet";
  } else if (
    /Mobile|iPhone|iPod/i.test(ua)
  ) {
    deviceType = "Mobile";
  }

  return {
    available: true,

    browser,

    operatingSystem,

    deviceType,

    language:
      navigator.language ?? null,

    online:
      navigator.onLine,

    secureContext:
      window.isSecureContext === true,

    https:
      window.location.protocol === "https:",

    currentDevice: true,

    verifiedDevice: false,

    identificationMethod:
      "browser-reported",

    observedAt: Date.now(),
  };
}

// ==========================================
// 22. SESSION EXPIRATION ANALYSIS
//
// Supabase expires_at uses Unix seconds.
// This does not verify token validity.
// ==========================================

export function analyzeSessionExpiration(
  session,
  now = Date.now()
) {
  const expiresAt =
    Number(session?.expiresAt);

  if (
    !Number.isFinite(expiresAt) ||
    expiresAt <= 0
  ) {
    return {
      known: false,
      expired: null,
      expiresSoon: null,
      remainingMs: null,
    };
  }

  const expirationMs =
    expiresAt * 1000;

  const remainingMs =
    Math.max(0, expirationMs - now);

  return {
    known: true,

    expiresAt: expirationMs,

    expired: expirationMs <= now,

    expiresSoon:
      remainingMs > 0 &&
      remainingMs <= 120000,

    remainingMs,

    remainingSeconds:
      Math.floor(remainingMs / 1000),

    tokenValidityVerified: false,
  };
}

// ==========================================
// 23. LOCAL IDLE TIME ANALYSIS
//
// Informational until server-enforced
// inactivity controls are configured.
// ==========================================

export function analyzeIdleTime(
  lastActivityAt,
  now = Date.now()
) {
  if (
    typeof lastActivityAt !== "number" ||
    !Number.isFinite(lastActivityAt) ||
    lastActivityAt <= 0 ||
    lastActivityAt > now
  ) {
    return {
      known: false,
      idle: null,
      idleMs: null,
    };
  }

  const idleMs =
    now - lastActivityAt;

  return {
    known: true,

    idle:
      idleMs >=
      SECURITY_CONFIG.session
        .recommendedIdleTimeoutMs,

    idleMs,

    timeoutMs:
      SECURITY_CONFIG.session
        .recommendedIdleTimeoutMs,

    serverEnforced: false,
  };
}

// ==========================================
// 24. SECURITY POLICY LOOKUP
// ==========================================

export function getSecurityPolicy(
  operation
) {
  return Object.hasOwn(
    SECURITY_POLICIES,
    operation
  )
    ? SECURITY_POLICIES[operation]
    : null;
}

// ==========================================
// 25. SENSITIVE OPERATION EVALUATION
//
// Never treat this result as permission
// to execute a financial operation.
//
// Recent authentication must eventually
// be verified by the backend.
// ==========================================

export function evaluateSecurityPolicy(
  operation,
  context = {}
) {
  const policy =
    getSecurityPolicy(operation);

  if (!policy) {
    return {
      allowed: false,
      code: "UNKNOWN_OPERATION",
      requirements: [],
      serverAuthorizationRequired: true,
    };
  }

  if (!policy.enabled) {
    return {
      allowed: false,
      code: "OPERATION_DISABLED",
      requirements: [],
      policy,
      serverAuthorizationRequired: true,
    };
  }

  const requirements = [];

  if (
    policy.authentication &&
    context.identityVerified !== true
  ) {
    requirements.push("authentication");
  }

  if (
    policy.emailVerification &&
    context.emailVerified !== true
  ) {
    requirements.push("email_verification");
  }

  if (
    context.requiresMfa === true ||
    (
      policy.mfa &&
      context.assuranceLevel !== "aal2"
    )
  ) {
    requirements.push("mfa");
  }

  if (
    policy.recentAuthentication
  ) {
    requirements.push(
      "server_verified_reauthentication"
    );
  }

  return {
    allowed: requirements.length === 0,

    code:
      requirements.length === 0
        ? "UI_REQUIREMENTS_SATISFIED"
        : "SECURITY_REQUIREMENTS_PENDING",

    requirements,

    policy,

    uiOnly: true,

    serverAuthorizationRequired: true,
  };
}

// ==========================================
// 26. SECURITY RECOMMENDATIONS
// ==========================================

export function getSecurityRecommendations({
  identityVerified = false,
  emailVerified = false,
  mfaEnabled = null,
  mfaVerified = false,
  requiresMfa = false,
  secureContext = null,
  sessionExpired = null,
} = {}) {
  const recommendations = [];

  if (!identityVerified) {
    recommendations.push({
      id: "verify_identity",
      severity: "high",
      title: "Sign in securely",
      message:
        "A verified account session is required.",
      action: "login",
    });

    return recommendations;
  }

  if (!emailVerified) {
    recommendations.push({
      id: "verify_email",
      severity: "high",
      title: "Verify email address",
      message:
        "Complete your email verification.",
      action: "verify_email",
    });
  }

  if (mfaEnabled === false) {
    recommendations.push({
      id: "enable_mfa",
      severity: "high",
      title: "Enable two-factor authentication",
      message:
        "Protect your account with an authenticator.",
      action: "enroll_mfa",
    });
  }

  if (mfaEnabled === null) {
    recommendations.push({
      id: "check_mfa_status",
      severity: "medium",
      title: "Check authentication status",
      message:
        "Authenticator status is unavailable.",
      action: "refresh_security",
    });
  }

  if (
    requiresMfa ||
    (
      mfaEnabled === true &&
      !mfaVerified
    )
  ) {
    recommendations.push({
      id: "complete_mfa",
      severity: "high",
      title: "Complete additional authentication",
      message:
        "Verify your authenticator code.",
      action: "verify_mfa",
    });
  }

  if (secureContext === false) {
    recommendations.push({
      id: "secure_connection",
      severity: "critical",
      title: "Insecure connection",
      message:
        "Use a secure HTTPS connection.",
      action: "secure_connection",
    });
  }

  if (sessionExpired === true) {
    recommendations.push({
      id: "refresh_session",
      severity: "high",
      title: "Session expired",
      message:
        "Refresh your session or sign in again.",
      action: "refresh_session",
    });
  }

  return recommendations;
}

// ==========================================
// 27. ACCOUNT PROTECTION ASSESSMENT
//
// A configuration checklist, not a
// guarantee of account security.
// ==========================================

export function calculateSecurityAssessment(
  input = {}
) {
  const checks = [
    {
      id: "identity",
      label: "Verified identity",
      weight: 25,
      completed:
        input.identityVerified === true,
    },
    {
      id: "email",
      label: "Verified email",
      weight: 20,
      completed:
        input.emailVerified === true,
    },
    {
      id: "mfa",
      label: "Two-factor authentication",
      weight: 30,
      completed:
        input.mfaEnabled === true,
    },
    {
      id: "assurance",
      label: "Verified MFA session",
      weight: 15,
      completed:
        input.mfaVerified === true,
    },
    {
      id: "connection",
      label: "Secure HTTPS connection",
      weight: 10,
      completed:
        input.secureContext === true,
    },
  ];

  const score =
    input.identityVerified === true
      ? checks.reduce(
          (total, check) =>
            total +
            (
              check.completed
                ? check.weight
                : 0
            ),
          0
        )
      : 0;

  let level = "unknown";

  if (input.identityVerified === true) {
    level =
      score >= 90
        ? "strong"
        : score >= 60
          ? "enhanced"
          : "basic";
  }

  const recommendations =
    getSecurityRecommendations(input);

  const actionRequired =
    recommendations.some(
      (item) =>
        item.severity === "high" ||
        item.severity === "critical"
    );

  return {
    score,

    maximumScore: 100,

    level,

    checks,

    completedChecks:
      checks.filter(
        (check) => check.completed
      ).length,

    totalChecks: checks.length,

    recommendations,

    actionRequired,

    status:
      input.identityVerified !== true
        ? SECURITY_STATUS.UNAUTHENTICATED
        : actionRequired
          ? SECURITY_STATUS.ACTION_REQUIRED
          : SECURITY_STATUS.PROTECTED,

    assessmentType:
      "configuration_checklist",

    backendSecurityVerified: false,

    fraudDetectionVerified: false,

    securityGuarantee: false,
  };
}

// ==========================================
// 28. SECURITY EVENT CLASSIFICATION
// ==========================================

const SECURITY_EVENT_METADATA =
  Object.freeze({
    login: {
      title: "Account sign-in",
      severity: "info",
    },
    logout: {
      title: "Account sign-out",
      severity: "info",
    },
    password_changed: {
      title: "Password changed",
      severity: "high",
    },
    email_change_requested: {
      title: "Email change requested",
      severity: "high",
    },
    mfa_enrollment_started: {
      title: "Authenticator setup started",
      severity: "info",
    },
    mfa_enabled: {
      title: "Two-factor authentication enabled",
      severity: "info",
    },
    mfa_disabled: {
      title: "Authenticator removed",
      severity: "high",
    },
    mfa_verified: {
      title: "Additional authentication verified",
      severity: "info",
    },
    mfa_failed: {
      title: "Authentication verification failed",
      severity: "medium",
    },
    session_refreshed: {
      title: "Session refreshed",
      severity: "info",
    },
    sessions_revoked: {
      title: "Session revocation requested",
      severity: "medium",
    },
    reauthentication_required: {
      title: "Reauthentication required",
      severity: "medium",
    },
    security_warning: {
      title: "Security warning",
      severity: "high",
    },
  });

// ==========================================
// 29. CREATE LOCAL SECURITY EVENT
//
// Never accept arbitrary sensitive
// metadata, passwords or session tokens.
// These are not verified audit records.
// ==========================================

export function createSecurityEvent(type) {
  if (
    !Object.hasOwn(
      SECURITY_EVENT_METADATA,
      type
    )
  ) {
    throw new SecurityError(
      "INVALID_SECURITY_EVENT",
      "Unsupported security event."
    );
  }

  const metadata =
    SECURITY_EVENT_METADATA[type];

  if (
    typeof globalThis.crypto?.randomUUID !==
    "function"
  ) {
    throw new SecurityError(
      "SECURE_RANDOM_UNAVAILABLE",
      "Secure event identification is unavailable.",
      503
    );
  }

  return {
    id: globalThis.crypto.randomUUID(),

    type,

    title: metadata.title,

    severity: metadata.severity,

    createdAt: Date.now(),

    source: "local_client",

    verified: false,

    sensitive: true,

    persist: false,
  };
}

// ==========================================
// 30. SECURITY EVENT FILTERING
// ==========================================

export function filterSecurityEvents(
  events = [],
  {
    type = "all",
    severity = "all",
    limit = 100,
  } = {}
) {
  if (!Array.isArray(events)) {
    return [];
  }

  const safeLimit =
    Number.isFinite(Number(limit))
      ? Math.max(
          1,
          Math.min(
            500,
            Math.trunc(Number(limit))
          )
        )
      : 100;

  return events
    .filter(
      (event) =>
        event?.source === "local_client" &&
        Number.isFinite(event.createdAt) &&
        Object.hasOwn(
          SECURITY_EVENT_METADATA,
          event.type
        )
    )
    .filter(
      (event) =>
        type === "all" ||
        event.type === type
    )
    .filter(
      (event) =>
        severity === "all" ||
        event.severity === severity
    )
    .sort(
      (a, b) =>
        b.createdAt - a.createdAt
    )
    .slice(0, safeLimit);
}

// ==========================================
// 31. REVOKE OTHER SESSIONS
// ==========================================

export async function revokeOtherSessions({
  confirmation,
} = {}) {
  if (
    confirmation !==
    "REVOKE_OTHER_SESSIONS"
  ) {
    return failure(
      new SecurityError(
        "CONFIRMATION_REQUIRED",
        "Confirm other session revocation."
      )
    );
  }

  return executeSecurity(
    async ({ client }) => {
      const { error } =
        await client.auth.signOut({
          scope: "others",
        });

      throwIfError(error);

      return {
        revoked: true,

        currentSessionPreserved: true,

        immediateAccessTokenRevocation:
          false,

        message:
          "Other refresh sessions have been revoked.",
      };
    }
  );
}

// ==========================================
// 32. REVOKE ALL SESSIONS
// ==========================================

export async function revokeAllSessions({
  confirmation,
} = {}) {
  if (
    confirmation !==
    "REVOKE_ALL_SESSIONS"
  ) {
    return failure(
      new SecurityError(
        "CONFIRMATION_REQUIRED",
        "Confirm all session revocation."
      )
    );
  }

  return authEngine.logout({
    scope: "global",
  });
}

// ==========================================
// 33. REAUTHENTICATION REQUEST
// ==========================================

export function requestSecurityReauthentication() {
  return authEngine.requestReauthentication();
}

// ==========================================
// 34. COMPLETE SECURITY SNAPSHOT
//
// No secret, QR code, password or token
// is included in this snapshot.
// ==========================================

export async function getAccountSecuritySnapshot() {
  const config =
    getSupabaseConfigStatus();

  if (!config.configured) {
    return failure(
      new SecurityError(
        "SUPABASE_NOT_CONFIGURED",
        "Authentication service is not configured.",
        503
      )
    );
  }

  const userResult =
    await authEngine.getUser();

  if (!userResult.success) {
    return userResult;
  }

  const [
    factorResult,
    assuranceResult,
    sessionResult,
  ] = await Promise.all([
    getSecurityFactors(),
    getSecurityAssurance(),
    authEngine.getSession(),
  ]);

  // Confirm the account did not change
  // while security information was loaded.

  const confirmedUser =
    await authEngine.getUser();

  if (
    !confirmedUser.success ||
    confirmedUser.data?.id !==
      userResult.data?.id
  ) {
    return failure(
      new SecurityError(
        "SECURITY_IDENTITY_CHANGED",
        "Account identity changed. Refresh security information.",
        409
      )
    );
  }

  if (
    !sessionResult.success ||
    sessionResult.data?.user?.id !==
      userResult.data.id
  ) {
    return failure(
      new SecurityError(
        "SESSION_UNAVAILABLE",
        "Unable to confirm the current session.",
        401
      )
    );
  }

  const device =
    getCurrentDeviceInfo();

  const session =
    analyzeSessionExpiration(
      sessionResult.data
    );

  const assurance =
    assuranceResult.success
      ? assuranceResult.data
      : null;

  const factors =
    factorResult.success
      ? factorResult.data
      : null;

  const assessment =
    calculateSecurityAssessment({
      identityVerified: true,

      emailVerified:
        userResult.data.emailVerified,

      mfaEnabled:
        factors?.mfaEnabled ?? null,

      mfaVerified:
        assurance?.mfaVerified === true,

      requiresMfa:
        assurance?.requiresMfa === true,

      secureContext:
        device.available
          ? device.secureContext &&
            device.https
          : null,

      sessionExpired:
        session.expired,
    });

  return success({
    userId:
      userResult.data.id,

    emailVerified:
      userResult.data.emailVerified,

    factors,

    assurance,

    session,

    device,

    assessment,

    complete:
      factorResult.success &&
      assuranceResult.success &&
      sessionResult.success,

    errors: [
      factorResult.error,
      assuranceResult.error,
      sessionResult.error,
    ].filter(Boolean),

    generatedAt: Date.now(),

    backendAuditVerified: false,
  });
}

// ==========================================
// 35. SECURITY ENGINE STATUS
// ==========================================

export function getSecurityEngineStatus() {
  const config =
    getSupabaseConfigStatus();

  return {
    version:
      SECURITY_CONFIG.version,

    configured:
      config.configured,

    provider: "supabase",

    totpEnrollmentSupported: true,

    mfaChallengeSupported: true,

    mfaRemovalSupported: true,

    sessionRevocationSupported: true,

    deviceInformationSupported: true,

    securityAssessmentSupported: true,

    localSecurityEventsSupported: true,

    sensitiveOperationPolicies: true,

    deviceTrackingEnabled: false,

    verifiedDeviceManagementEnabled: false,

    serverAuditEnabled: false,

    serverRateLimitingVerified: false,

    databaseAuthorizationVerified: false,

    serverReauthenticationVerified: false,

    realFinancialOperationsEnabled: false,

    adminAccessEnabled: false,

    errors:
      config.errors,
  };
}

// ==========================================
// 36. GLOBAL SECURITY ENGINE INTERFACE
// ==========================================

export const securityEngine =
  Object.freeze({
    getFactors:
      getSecurityFactors,

    enrollTotp:
      enrollTotpFactor,

    verifyEnrollment:
      verifyTotpEnrollment,

    cancelEnrollment:
      cancelTotpEnrollment,

    removeFactor:
      removeMfaFactor,

    createChallenge:
      createSecurityChallenge,

    verifyChallenge:
      verifySecurityChallenge,

    getAssurance:
      getSecurityAssurance,

    getDeviceInfo:
      getCurrentDeviceInfo,

    analyzeSession:
      analyzeSessionExpiration,

    analyzeIdleTime,

    getPolicy:
      getSecurityPolicy,

    evaluatePolicy:
      evaluateSecurityPolicy,

    getRecommendations:
      getSecurityRecommendations,

    calculateAssessment:
      calculateSecurityAssessment,

    createEvent:
      createSecurityEvent,

    filterEvents:
      filterSecurityEvents,

    revokeOtherSessions,

    revokeAllSessions,

    requestReauthentication:
      requestSecurityReauthentication,

    getSnapshot:
      getAccountSecuritySnapshot,

    validateTotpCode,

    validateMfaFriendlyName,

    getStatus:
      getSecurityEngineStatus,
  });

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED ACCOUNT SECURITY ENGINE V1
// ==========================================

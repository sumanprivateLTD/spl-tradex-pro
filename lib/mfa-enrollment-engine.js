
"use client";

// ==========================================
// SPL TRADEX PRO
// MANDATORY MFA ENROLLMENT ENGINE
// VERSION 1.0
// SUPABASE TOTP AUTHENTICATION
// ==========================================

import {
  getSupabaseBrowserClient,
} from "@/lib/supabase/client";

// ==========================================
// 01. ENGINE CONFIGURATION
// ==========================================

export const MFA_ENROLLMENT_CONFIG =
  Object.freeze({
    version: 1,

    provider: "supabase",

    issuer: "SPL Tradex Pro",

    factorType: "totp",

    mandatory: true,

    otpLength: 6,

    enrollmentLifetimeMs: 600000,

    persistSecrets: false,

    allowEnrollmentSkip: false,

    allowVerifiedFactorRemoval: false,

    requireVerifiedEmail: true,

    requiredAssuranceLevel: "aal2",

    serverEnforcementImplemented: false,

    sessionExpirationImplemented: false,
  });

// ==========================================
// 02. ENROLLMENT STATUS
// ==========================================

export const MFA_ENROLLMENT_STATUS =
  Object.freeze({
    IDLE: "idle",

    CHECKING: "checking",

    REQUIRED: "enrollment_required",

    PENDING: "enrollment_pending",

    CHALLENGE_REQUIRED: "challenge_required",

    VERIFIED: "verified",

    EXPIRED: "expired",

    UNAVAILABLE: "unavailable",
  });

// ==========================================
// 03. STANDARD RESULT ENGINE
// ==========================================

function success(data = null) {
  return {
    success: true,
    data,
    error: null,
  };
}

function failure(
  code,
  message,
  status = 400
) {
  return {
    success: false,
    data: null,

    error: {
      code,
      message,
      status,
    },
  };
}

class EnrollmentError extends Error {
  constructor(
    code,
    message,
    status = 400
  ) {
    super(message);

    this.name = "EnrollmentError";

    this.code = code;

    this.status = status;
  }
}

// ==========================================
// 04. SAFE ERROR NORMALIZATION
// ==========================================

function normalizeError(error) {
  if (error instanceof EnrollmentError) {
    return failure(
      error.code,
      error.message,
      error.status
    );
  }

  const status = Number(
    error?.status || 503
  );

  const code = String(
    error?.code || ""
  ).toLowerCase();

  if (status === 429) {
    return failure(
      "MFA_RATE_LIMITED",
      "Too many requests. Please wait before trying again.",
      429
    );
  }

  if (
    code === "mfa_verification_failed" ||
    code === "mfa_challenge_expired" ||
    code === "mfa_challenge_not_found"
  ) {
    return failure(
      "MFA_CODE_INVALID",
      "The authenticator code is invalid or expired. Please try a new code.",
      400
    );
  }

  if (status === 401) {
    return failure(
      "SESSION_REQUIRED",
      "Your account session has expired. Please sign in again.",
      401
    );
  }

  if (status === 403) {
    return failure(
      "MFA_ACCESS_DENIED",
      "This security operation is not permitted.",
      403
    );
  }

  if (
    code === "mfa_factor_name_conflict" ||
    code === "mfa_factor_already_exists"
  ) {
    return failure(
      "MFA_FACTOR_CONFLICT",
      "An authenticator setup already exists. Refresh your security status.",
      409
    );
  }

  if (
    code === "mfa_factor_not_found"
  ) {
    return failure(
      "MFA_FACTOR_NOT_FOUND",
      "The authenticator could not be found.",
      404
    );
  }

  return failure(
    "MFA_REQUEST_FAILED",
    "Unable to complete authenticator verification. Please try again.",
    status >= 400 && status <= 599
      ? status
      : 503
  );
}

function throwIfError(error) {
  if (error) {
    throw error;
  }
}

// ==========================================
// 05. VALIDATION ENGINE
// ==========================================

export function validateAuthenticatorCode(
  value
) {
  const code = String(value ?? "").trim();

  if (!/^[0-9]{6}$/.test(code)) {
    return {
      valid: false,
      value: "",
      error: "Enter a valid six-digit code.",
    };
  }

  return {
    valid: true,
    value: code,
    error: null,
  };
}

export function validateEnrollmentFactorId(
  value
) {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value
    )
  );
}

export function validateAuthenticatorName(
  value
) {
  const name = String(
    value ?? ""
  ).trim();

  if (
    name.length < 3 ||
    name.length > 64 ||
    /[\u0000-\u001f\u007f]/.test(name)
  ) {
    return {
      valid: false,
      value: "",
      error:
        "Authenticator name must contain 3 to 64 valid characters.",
    };
  }

  return {
    valid: true,
    value: name,
    error: null,
  };
}

// ==========================================
// 06. VERIFIED ACCOUNT GUARD
// ==========================================

async function getVerifiedAccount() {
  if (
    typeof window === "undefined"
  ) {
    throw new EnrollmentError(
      "BROWSER_REQUIRED",
      "Authenticator setup requires a browser.",
      403
    );
  }

  if (!navigator.onLine) {
    throw new EnrollmentError(
      "NETWORK_UNAVAILABLE",
      "Please reconnect to the internet.",
      503
    );
  }

  const client =
    getSupabaseBrowserClient();

  if (!client) {
    throw new EnrollmentError(
      "AUTH_NOT_CONFIGURED",
      "Authentication service is unavailable.",
      503
    );
  }

  const userResult =
    await client.auth.getUser();

  throwIfError(userResult.error);

  const user = userResult.data?.user;

  if (
    !user?.id ||
    user.is_anonymous === true
  ) {
    throw new EnrollmentError(
      "VERIFIED_ACCOUNT_REQUIRED",
      "A verified account is required.",
      401
    );
  }

  if (
    !user.email ||
    !user.email_confirmed_at
  ) {
    throw new EnrollmentError(
      "EMAIL_VERIFICATION_REQUIRED",
      "Verify your email before setting up an authenticator.",
      403
    );
  }

  return {
    client,

    userId: user.id,
  };
}

// ==========================================
// 07. ACCOUNT CONSISTENCY GUARD
// ==========================================

async function confirmAccount(
  client,
  expectedUserId
) {
  const result =
    await client.auth.getUser();

  throwIfError(result.error);

  if (
    result.data?.user?.id !==
      expectedUserId ||
    !result.data?.user?.email_confirmed_at
  ) {
    throw new EnrollmentError(
      "ACCOUNT_CHANGED",
      "Your account session changed. Please restart verification.",
      401
    );
  }
}

// ==========================================
// 08. FACTOR NORMALIZATION
// ==========================================

function normalizeFactor(factor) {
  if (
    !validateEnrollmentFactorId(
      factor?.id
    ) ||
    factor.factor_type !== "totp"
  ) {
    return null;
  }

  if (
    !["verified", "unverified"].includes(
      factor.status
    )
  ) {
    return null;
  }

  return {
    id: factor.id,

    factorId: factor.id,

    factorType: "totp",

    friendlyName:
      factor.friendly_name ||
      "SPL Tradex Pro Authenticator",

    status: factor.status,

    verified:
      factor.status === "verified",

    createdAt:
      factor.created_at ?? null,

    updatedAt:
      factor.updated_at ?? null,
  };
}

// ==========================================
// 09. READ AUTHENTICATOR FACTORS
// ==========================================

async function readFactors(client) {
  const result =
    await client.auth.mfa.listFactors();

  throwIfError(result.error);

  if (
    !Array.isArray(result.data?.all)
  ) {
    throw new EnrollmentError(
      "MFA_FACTORS_UNAVAILABLE",
      "Unable to confirm authenticator status.",
      503
    );
  }

  const factors =
    result.data.all
      .map(normalizeFactor)
      .filter(Boolean);

  return {
    factors,

    verifiedFactors:
      factors.filter(
        (factor) => factor.verified
      ),

    pendingFactors:
      factors.filter(
        (factor) => !factor.verified
      ),
  };
}

// ==========================================
// 10. READ VERIFIED ASSURANCE
// ==========================================

async function readAssurance(client) {
  const result =
    await client.auth.mfa
      .getAuthenticatorAssuranceLevel();

  throwIfError(result.error);

  const currentLevel =
    result.data?.currentLevel;

  const nextLevel =
    result.data?.nextLevel;

  if (
    !["aal1", "aal2"].includes(
      currentLevel
    ) ||
    !["aal1", "aal2"].includes(
      nextLevel
    )
  ) {
    throw new EnrollmentError(
      "MFA_ASSURANCE_UNAVAILABLE",
      "Unable to confirm account security.",
      503
    );
  }

  return {
    currentLevel,

    nextLevel,
  };
}

// ==========================================
// 11. TEMPORARY ENROLLMENT MEMORY
//
// Secrets are never stored in browser
// storage, cookies, logs or analytics.
// ==========================================

let activeEnrollment = null;

let expirationTimer = null;

let operationInProgress = false;

function clearTemporaryEnrollment() {
  activeEnrollment = null;

  if (expirationTimer !== null) {
    clearTimeout(expirationTimer);

    expirationTimer = null;
  }
}

function rememberEnrollment(enrollment) {
  clearTemporaryEnrollment();

  activeEnrollment = enrollment;

  expirationTimer = setTimeout(
    clearTemporaryEnrollment,

    MFA_ENROLLMENT_CONFIG
      .enrollmentLifetimeMs
  );
}

export function clearEnrollmentMemory() {
  clearTemporaryEnrollment();
}

export function getEnrollmentRemainingMs() {
  if (!activeEnrollment) {
    return 0;
  }

  return Math.max(
    0,

    activeEnrollment.expiresAt -
      Date.now()
  );
}

// ==========================================
// 12. CENTRALIZED OPERATION LOCK
// ==========================================

async function executeOperation(action) {
  if (operationInProgress) {
    return failure(
      "MFA_OPERATION_BUSY",
      "Another security request is in progress.",
      409
    );
  }

  operationInProgress = true;

  try {
    return await action();
  } catch (error) {
    return normalizeError(error);
  } finally {
    operationInProgress = false;
  }
}

// ==========================================
// 13. BUILD ENROLLMENT STATUS
// ==========================================

async function buildEnrollmentStatus(
  client,
  userId
) {
  const factors =
    await readFactors(client);

  const assurance =
    await readAssurance(client);

  await confirmAccount(
    client,
    userId
  );

  if (
    activeEnrollment &&
    activeEnrollment.userId !== userId
  ) {
    clearTemporaryEnrollment();
  }

  const verifiedFactorCount =
    factors.verifiedFactors.length;

  const pendingFactorCount =
    factors.pendingFactors.length;

  const authenticatorEnabled =
    verifiedFactorCount > 0;

  const mfaVerified =
    authenticatorEnabled &&
    assurance.currentLevel === "aal2";

  const requiresMfaEnrollment =
    !authenticatorEnabled;

  const requiresMfaChallenge =
    authenticatorEnabled &&
    !mfaVerified;

  let status =
    MFA_ENROLLMENT_STATUS.REQUIRED;

  if (mfaVerified) {
    status =
      MFA_ENROLLMENT_STATUS.VERIFIED;

    clearTemporaryEnrollment();
  } else if (requiresMfaChallenge) {
    status =
      MFA_ENROLLMENT_STATUS
        .CHALLENGE_REQUIRED;
  } else if (pendingFactorCount > 0) {
    status =
      MFA_ENROLLMENT_STATUS.PENDING;
  }

  return {
    status,

    mandatoryMfa: true,

    authenticatorEnabled,

    mfaVerified,

    requiresMfa:
      !mfaVerified,

    requiresMfaEnrollment,

    requiresMfaChallenge,

    currentLevel:
      assurance.currentLevel,

    nextLevel:
      assurance.nextLevel,

    verifiedFactorCount,

    pendingFactorCount,

    verifiedFactors:
      factors.verifiedFactors,

    pendingFactors:
      factors.pendingFactors,

    enrollmentActive:
      Boolean(
        activeEnrollment &&
        getEnrollmentRemainingMs() > 0
      ),

    enrollmentRemainingMs:
      getEnrollmentRemainingMs(),

    checkedAt:
      new Date().toISOString(),

    requiredPath:
      mfaVerified
        ? "/"
        : "/auth/mfa",

    serverAuthorizationVerified: false,
  };
}

// ==========================================
// 14. GET CURRENT ENROLLMENT STATUS
// ==========================================

export async function getMfaEnrollmentStatus() {
  return executeOperation(async () => {
    const {
      client,
      userId,
    } = await getVerifiedAccount();

    const status =
      await buildEnrollmentStatus(
        client,
        userId
      );

    return success(status);
  });
}

// ==========================================
// 15. SAFE QR CODE VALIDATION
// ==========================================

function normalizeQrCode(value) {
  if (
    typeof value !== "string" ||
    value.length > 200000
  ) {
    return null;
  }

  if (
    /^data:image\/(?:svg\+xml|png)[;,]/i.test(
      value
    )
  ) {
    return value;
  }

  return null;
}

// ==========================================
// 16. START AUTHENTICATOR ENROLLMENT
// ==========================================

export async function startMfaEnrollment({
  friendlyName =
    "SPL Tradex Pro Authenticator",
} = {}) {
  const validation =
    validateAuthenticatorName(
      friendlyName
    );

  if (!validation.valid) {
    return failure(
      "INVALID_AUTHENTICATOR_NAME",
      validation.error
    );
  }

  return executeOperation(async () => {
    const {
      client,
      userId,
    } = await getVerifiedAccount();

    const factors =
      await readFactors(client);

    if (
      factors.verifiedFactors.length > 0
    ) {
      return failure(
        "AUTHENTICATOR_ALREADY_ENABLED",
        "An authenticator is already configured. Verify your existing authenticator.",
        409
      );
    }

    if (
      factors.pendingFactors.length > 0
    ) {
      return failure(
        "PENDING_ENROLLMENT_EXISTS",
        "An incomplete setup already exists. Resume or cancel it before starting again.",
        409
      );
    }

    clearTemporaryEnrollment();

    const result =
      await client.auth.mfa.enroll({
        factorType: "totp",

        friendlyName:
          validation.value,

        issuer:
          MFA_ENROLLMENT_CONFIG.issuer,
      });

    throwIfError(result.error);

    const data = result.data;

    if (
      !validateEnrollmentFactorId(
        data?.id
      ) ||
      typeof data?.totp?.secret !==
        "string" ||
      !/^[A-Z2-7]+=*$/i.test(
        data.totp.secret
      ) ||
      typeof data?.totp?.uri !==
        "string" ||
      !data.totp.uri.startsWith(
        "otpauth://totp/"
      )
    ) {
      throw new EnrollmentError(
        "ENROLLMENT_DATA_UNAVAILABLE",
        "Authenticator setup information is unavailable.",
        503
      );
    }

    await confirmAccount(
      client,
      userId
    );

    const createdAt = Date.now();

    const expiresAt =
      createdAt +
      MFA_ENROLLMENT_CONFIG
        .enrollmentLifetimeMs;

    const enrollment = {
      userId,

      factorId: data.id,

      factorType: "totp",

      friendlyName:
        validation.value,

      issuer:
        MFA_ENROLLMENT_CONFIG.issuer,

      status: "unverified",

      qrCode:
        normalizeQrCode(
          data.totp.qr_code
        ),

      secret:
        data.totp.secret,

      uri:
        data.totp.uri,

      createdAt,

      expiresAt,

      sensitive: true,

      persist: false,
    };

    rememberEnrollment(enrollment);

    const {
      userId: internalUserId,
      ...publicEnrollment
    } = enrollment;

    return success({
      ...publicEnrollment,

      remainingMs:
        getEnrollmentRemainingMs(),
    });
  });
}

// ==========================================
// 17. RESUME TEMPORARY ENROLLMENT
// ==========================================

export async function resumeMfaEnrollment() {
  return executeOperation(async () => {
    const {
      client,
      userId,
    } = await getVerifiedAccount();

    if (
      !activeEnrollment ||
      activeEnrollment.userId !== userId ||
      getEnrollmentRemainingMs() <= 0
    ) {
      clearTemporaryEnrollment();

      return failure(
        "ENROLLMENT_EXPIRED",
        "Setup information has expired. Cancel the incomplete setup and start again.",
        410
      );
    }

    const factors =
      await readFactors(client);

    const pending =
      factors.pendingFactors.find(
        (factor) =>
          factor.id ===
          activeEnrollment.factorId
      );

    if (!pending) {
      clearTemporaryEnrollment();

      return failure(
        "ENROLLMENT_NOT_FOUND",
        "The pending authenticator is no longer available.",
        404
      );
    }

    await confirmAccount(
      client,
      userId
    );

    if (
      !activeEnrollment ||
      getEnrollmentRemainingMs() <= 0
    ) {
      return failure(
        "ENROLLMENT_EXPIRED",
        "Authenticator setup has expired.",
        410
      );
    }

    const {
      userId: internalUserId,
      ...enrollment
    } = activeEnrollment;

    return success({
      ...enrollment,

      remainingMs:
        getEnrollmentRemainingMs(),
    });
  });
}

// ==========================================
// 18. VERIFY NEW AUTHENTICATOR
// ==========================================

export async function verifyMfaEnrollment({
  factorId,
  code,
} = {}) {
  const validation =
    validateAuthenticatorCode(code);

  if (
    !validateEnrollmentFactorId(
      factorId
    ) ||
    !validation.valid
  ) {
    return failure(
      "INVALID_ENROLLMENT_CODE",
      "Enter a valid six-digit authenticator code."
    );
  }

  return executeOperation(async () => {
    const {
      client,
      userId,
    } = await getVerifiedAccount();

    if (
      !activeEnrollment ||
      activeEnrollment.userId !== userId ||
      activeEnrollment.factorId !== factorId ||
      getEnrollmentRemainingMs() <= 0
    ) {
      clearTemporaryEnrollment();

      return failure(
        "ENROLLMENT_EXPIRED",
        "Restart authenticator setup before continuing.",
        410
      );
    }

    const factors =
      await readFactors(client);

    if (
      factors.verifiedFactors.length > 0
    ) {
      clearTemporaryEnrollment();

      return failure(
        "AUTHENTICATOR_ALREADY_ENABLED",
        "An authenticator is already enabled. Refresh your security status.",
        409
      );
    }

    const pending =
      factors.pendingFactors.find(
        (factor) =>
          factor.id === factorId
      );

    if (!pending) {
      clearTemporaryEnrollment();

      return failure(
        "PENDING_FACTOR_NOT_FOUND",
        "Authenticator setup is unavailable.",
        404
      );
    }

    await confirmAccount(
      client,
      userId
    );

    const result =
      await client.auth.mfa
        .challengeAndVerify({
          factorId,

          code: validation.value,
        });

    throwIfError(result.error);

    // Supabase accepted the code.
    // Immediately discard temporary secrets.

    clearTemporaryEnrollment();

    try {
      const status =
        await buildEnrollmentStatus(
          client,
          userId
        );

      const verifiedFactor =
        status.verifiedFactors.find(
          (factor) =>
            factor.id === factorId
        );

      if (
        !verifiedFactor ||
        !status.mfaVerified
      ) {
        return success({
          factorId,

          verificationAccepted: true,

          verified: false,

          refreshRequired: true,

          canAccessAccount: false,

          requiredPath: "/auth/mfa",
        });
      }

      return success({
        factorId,

        verificationAccepted: true,

        verified: true,

        authenticatorEnabled: true,

        mfaVerified: true,

        currentLevel: "aal2",

        refreshRequired: true,

        requiredPath: "/",

        message:
          "Authenticator verified successfully.",
      });
    } catch {
      return success({
        factorId,

        verificationAccepted: true,

        verified: false,

        refreshRequired: true,

        canAccessAccount: false,

        requiredPath: "/auth/mfa",
      });
    }
  });
}

// ==========================================
// 19. VERIFY EXISTING AUTHENTICATOR
// ==========================================

export async function verifyExistingAuthenticator({
  factorId,
  code,
} = {}) {
  const validation =
    validateAuthenticatorCode(code);

  if (
    !validateEnrollmentFactorId(
      factorId
    ) ||
    !validation.valid
  ) {
    return failure(
      "INVALID_AUTHENTICATOR_CODE",
      "Enter a valid six-digit authenticator code."
    );
  }

  return executeOperation(async () => {
    const {
      client,
      userId,
    } = await getVerifiedAccount();

    const factors =
      await readFactors(client);

    const factor =
      factors.verifiedFactors.find(
        (item) =>
          item.id === factorId
      );

    if (!factor) {
      return failure(
        "VERIFIED_FACTOR_REQUIRED",
        "Select a verified authenticator.",
        403
      );
    }

    await confirmAccount(
      client,
      userId
    );

    const result =
      await client.auth.mfa
        .challengeAndVerify({
          factorId,

          code: validation.value,
        });

    throwIfError(result.error);

    try {
      const status =
        await buildEnrollmentStatus(
          client,
          userId
        );

      return success({
        factorId,

        verificationAccepted: true,

        verified:
          status.mfaVerified,

        currentLevel:
          status.currentLevel,

        refreshRequired: true,

        requiredPath:
          status.mfaVerified
            ? "/"
            : "/auth/mfa",
      });
    } catch {
      return success({
        factorId,

        verificationAccepted: true,

        verified: false,

        refreshRequired: true,

        canAccessAccount: false,

        requiredPath: "/auth/mfa",
      });
    }
  });
}

// ==========================================
// 20. CANCEL INCOMPLETE ENROLLMENT
//
// Never removes a verified authenticator.
// ==========================================

export async function cancelMfaEnrollment(
  factorId
) {
  if (
    !validateEnrollmentFactorId(
      factorId
    )
  ) {
    return failure(
      "INVALID_FACTOR_ID",
      "Invalid authenticator identifier."
    );
  }

  return executeOperation(async () => {
    const {
      client,
      userId,
    } = await getVerifiedAccount();

    const factors =
      await readFactors(client);

    if (
      factors.verifiedFactors.some(
        (factor) =>
          factor.id === factorId
      )
    ) {
      return failure(
        "VERIFIED_FACTOR_PROTECTED",
        "A verified authenticator cannot be removed through enrollment cancellation.",
        403
      );
    }

    const pending =
      factors.pendingFactors.find(
        (factor) =>
          factor.id === factorId
      );

    if (!pending) {
      return failure(
        "PENDING_FACTOR_NOT_FOUND",
        "Incomplete authenticator setup was not found.",
        404
      );
    }

    await confirmAccount(
      client,
      userId
    );

    const result =
      await client.auth.mfa.unenroll({
        factorId,
      });

    throwIfError(result.error);

    if (
      activeEnrollment?.factorId ===
      factorId
    ) {
      clearTemporaryEnrollment();
    }

    return success({
      factorId,

      cancelled: true,

      refreshRequired: true,
    });
  });
}

// ==========================================
// 21. ENGINE DIAGNOSTICS
// ==========================================

export function getMfaEnrollmentEngineStatus() {
  return {
    version:
      MFA_ENROLLMENT_CONFIG.version,

    provider: "supabase",

    authenticatorType: "totp",

    mandatoryMfa: true,

    qrCodeSupported: true,

    manualKeySupported: true,

    enrollmentSupported: true,

    challengeSupported: true,

    pendingCancellationSupported: true,

    temporaryMemoryOnly: true,

    persistSecrets: false,

    allowSkip: false,

    enrollmentLifetimeSeconds:
      MFA_ENROLLMENT_CONFIG
        .enrollmentLifetimeMs / 1000,

    operationInProgress,

    enrollmentActive:
      getEnrollmentRemainingMs() > 0,

    serverEnforcementImplemented: false,

    sessionExpirationImplemented: false,

    withdrawalVerificationImplemented: false,
  };
}

// ==========================================
// 22. PUBLIC ENGINE INTERFACE
// ==========================================

export const mfaEnrollmentEngine =
  Object.freeze({
    config:
      MFA_ENROLLMENT_CONFIG,

    getStatus:
      getMfaEnrollmentEngineStatus,

    getEnrollmentStatus:
      getMfaEnrollmentStatus,

    startEnrollment:
      startMfaEnrollment,

    resumeEnrollment:
      resumeMfaEnrollment,

    verifyEnrollment:
      verifyMfaEnrollment,

    verifyAuthenticator:
      verifyExistingAuthenticator,

    cancelEnrollment:
      cancelMfaEnrollment,

    clearMemory:
      clearEnrollmentMemory,

    getRemainingMs:
      getEnrollmentRemainingMs,

    validateCode:
      validateAuthenticatorCode,

    validateFactorId:
      validateEnrollmentFactorId,

    validateName:
      validateAuthenticatorName,
  });

export default mfaEnrollmentEngine;

// ==========================================
// END — SPL TRADEX PRO
// MFA ENROLLMENT ENGINE V1.0
// ==========================================

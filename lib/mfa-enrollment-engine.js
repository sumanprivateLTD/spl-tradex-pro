
"use client";

// ==========================================
// SPL TRADEX PRO
// MANDATORY MFA ENROLLMENT ENGINE
// VERSION 1.1
// SECURE LOCAL QR CODE NORMALIZATION
// SUPABASE TOTP AUTHENTICATION
// ==========================================

import {
  getSupabaseBrowserClient,
} from "@/lib/supabase/client";

// ==========================================
// 01. ENGINE CONFIGURATION
// ==========================================

export const MFA_ENROLLMENT_CONFIG = Object.freeze({
  version: 1.1,
  provider: "supabase",
  issuer: "SPL Tradex Pro",
  factorType: "totp",
  mandatory: true,
  otpLength: 6,
  enrollmentLifetimeMs: 600000,
  maxQrCodeLength: 200000,
  persistSecrets: false,
  allowEnrollmentSkip: false,
  allowVerifiedFactorRemoval: false,
  requireVerifiedEmail: true,
  requiredAssuranceLevel: "aal2",
  localQrNormalization: true,
  externalQrServicesAllowed: false,
  serverEnforcementImplemented: false,
  sessionExpirationImplemented: false,
});

// ==========================================
// 02. ENROLLMENT STATUS
// ==========================================

export const MFA_ENROLLMENT_STATUS = Object.freeze({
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

function failure(code, message, status = 400) {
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
  constructor(code, message, status = 400) {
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

  const status = Number(error?.status || 503);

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

  if (code === "mfa_factor_not_found") {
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
  if (error) throw error;
}

// ==========================================
// 05. VALIDATION ENGINE
// ==========================================

export function validateAuthenticatorCode(value) {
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

export function validateEnrollmentFactorId(value) {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value
    )
  );
}

export function validateAuthenticatorName(value) {
  const name = String(value ?? "").trim();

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
  if (typeof window === "undefined") {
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

  const client = getSupabaseBrowserClient();

  if (!client) {
    throw new EnrollmentError(
      "AUTH_NOT_CONFIGURED",
      "Authentication service is unavailable.",
      503
    );
  }

  const userResult = await client.auth.getUser();

  throwIfError(userResult.error);

  const user = userResult.data?.user;

  if (!user?.id || user.is_anonymous === true) {
    throw new EnrollmentError(
      "VERIFIED_ACCOUNT_REQUIRED",
      "A verified account is required.",
      401
    );
  }

  if (!user.email || !user.email_confirmed_at) {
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

async function confirmAccount(client, expectedUserId) {
  const result = await client.auth.getUser();

  throwIfError(result.error);

  const user = result.data?.user;

  if (
    user?.id !== expectedUserId ||
    !user?.email ||
    !user?.email_confirmed_at ||
    user.is_anonymous === true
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
    !validateEnrollmentFactorId(factor?.id) ||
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
    verified: factor.status === "verified",
    createdAt: factor.created_at ?? null,
    updatedAt: factor.updated_at ?? null,
  };
}

// ==========================================
// 09. READ AUTHENTICATOR FACTORS
// ==========================================

async function readFactors(client) {
  const result = await client.auth.mfa.listFactors();

  throwIfError(result.error);

  if (!Array.isArray(result.data?.all)) {
    throw new EnrollmentError(
      "MFA_FACTORS_UNAVAILABLE",
      "Unable to confirm authenticator status.",
      503
    );
  }

  const factors = result.data.all
    .map(normalizeFactor)
    .filter(Boolean);

  return {
    factors,

    verifiedFactors: factors.filter(
      (factor) => factor.verified
    ),

    pendingFactors: factors.filter(
      (factor) => !factor.verified
    ),
  };
}

// ==========================================
// 10. READ ASSURANCE LEVEL
// ==========================================

async function readAssurance(client) {
  const result = await client.auth.mfa
    .getAuthenticatorAssuranceLevel();

  throwIfError(result.error);

  const currentLevel = result.data?.currentLevel;
  const nextLevel = result.data?.nextLevel;

  if (
    !["aal1", "aal2"].includes(currentLevel) ||
    !["aal1", "aal2"].includes(nextLevel)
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
// ==========================================

let activeEnrollment = null;
let expirationTimer = null;
let operationInProgress = false;
let memoryGeneration = 0;

function clearTemporaryEnrollment() {
  memoryGeneration += 1;

  activeEnrollment = null;

  if (expirationTimer !== null) {
    clearTimeout(expirationTimer);
    expirationTimer = null;
  }
}

function rememberEnrollment(enrollment) {
  clearTemporaryEnrollment();

  activeEnrollment = enrollment;

  const remaining = Math.max(
    0,
    enrollment.expiresAt - Date.now()
  );

  expirationTimer = setTimeout(
    clearTemporaryEnrollment,
    remaining
  );
}

export function clearEnrollmentMemory() {
  clearTemporaryEnrollment();
}

export function getEnrollmentRemainingMs() {
  if (!activeEnrollment) return 0;

  return Math.max(
    0,
    activeEnrollment.expiresAt - Date.now()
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

async function buildEnrollmentStatus(client, userId) {
  const factors = await readFactors(client);
  const assurance = await readAssurance(client);

  await confirmAccount(client, userId);

  if (
    activeEnrollment &&
    (
      activeEnrollment.userId !== userId ||
      getEnrollmentRemainingMs() <= 0 ||
      !factors.pendingFactors.some(
        (factor) =>
          factor.id === activeEnrollment.factorId
      )
    )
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
    authenticatorEnabled && !mfaVerified;

  let status = MFA_ENROLLMENT_STATUS.REQUIRED;

  if (mfaVerified) {
    status = MFA_ENROLLMENT_STATUS.VERIFIED;

    clearTemporaryEnrollment();
  } else if (requiresMfaChallenge) {
    status =
      MFA_ENROLLMENT_STATUS.CHALLENGE_REQUIRED;

    clearTemporaryEnrollment();
  } else if (pendingFactorCount > 0) {
    status = MFA_ENROLLMENT_STATUS.PENDING;
  }

  return {
    status,
    mandatoryMfa: true,
    authenticatorEnabled,
    mfaVerified,
    requiresMfa: !mfaVerified,
    requiresMfaEnrollment,
    requiresMfaChallenge,

    currentLevel: assurance.currentLevel,
    nextLevel: assurance.nextLevel,

    verifiedFactorCount,
    pendingFactorCount,

    verifiedFactors: factors.verifiedFactors,
    pendingFactors: factors.pendingFactors,

    enrollmentActive: Boolean(
      activeEnrollment &&
      getEnrollmentRemainingMs() > 0
    ),

    enrollmentRemainingMs:
      getEnrollmentRemainingMs(),

    checkedAt: new Date().toISOString(),

    requiredPath:
      mfaVerified ? "/" : "/auth/mfa",

    serverAuthorizationVerified: false,
  };
}

// ==========================================
// 14. GET CURRENT ENROLLMENT STATUS
// ==========================================

export async function getMfaEnrollmentStatus() {
  return executeOperation(async () => {
    const { client, userId } =
      await getVerifiedAccount();

    const status = await buildEnrollmentStatus(
      client,
      userId
    );

    return success(status);
  });
}

// ==========================================
// 15. SECURE LOCAL SVG NORMALIZATION
// NEW VERSION 1.1
// ==========================================

const SVG_NAMESPACE =
  "http://www.w3.org/2000/svg";

const ALLOWED_SVG_ELEMENTS = new Set([
  "svg",
  "g",
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polygon",
  "polyline",
]);

const ALLOWED_SVG_ATTRIBUTES = new Set([
  "xmlns",
  "version",
  "width",
  "height",
  "viewBox",
  "preserveAspectRatio",
  "shape-rendering",
  "fill",
  "fill-rule",
  "fill-opacity",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-opacity",
  "opacity",
  "d",
  "x",
  "y",
  "x1",
  "x2",
  "y1",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "points",
  "transform",
]);

function normalizeSvgMarkup(value) {
  if (
    typeof value !== "string" ||
    typeof DOMParser === "undefined" ||
    typeof XMLSerializer === "undefined" ||
    value.length >
      MFA_ENROLLMENT_CONFIG.maxQrCodeLength
  ) {
    return null;
  }

  const source = value.trim();

  if (
    !source ||
    /<!DOCTYPE|<!ENTITY/i.test(source)
  ) {
    return null;
  }

  try {
    const parser = new DOMParser();

    const document = parser.parseFromString(
      source,
      "image/svg+xml"
    );

    if (
      document.querySelector("parsererror")
    ) {
      return null;
    }

    const root = document.documentElement;

    if (
      root.localName !== "svg" ||
      root.namespaceURI !== SVG_NAMESPACE
    ) {
      return null;
    }

    const cleanDocument =
      document.implementation.createDocument(
        SVG_NAMESPACE,
        "svg",
        null
      );

    const cleanRoot =
      cleanDocument.documentElement;

    let elementCount = 0;

    function copySafeElement(
      original,
      target,
      depth = 0
    ) {
      elementCount += 1;

      if (
        depth > 32 ||
        elementCount > 10000 ||
        original.namespaceURI !== SVG_NAMESPACE ||
        !ALLOWED_SVG_ELEMENTS.has(
          original.localName
        )
      ) {
        throw new Error("Invalid SVG structure");
      }

      for (const attribute of original.attributes) {
        const name = attribute.name;
        const content = attribute.value;

        if (name === "xmlns") {
          if (content !== SVG_NAMESPACE) {
            throw new Error("Invalid namespace");
          }

          continue;
        }

        if (
          attribute.namespaceURI !== null ||
          !ALLOWED_SVG_ATTRIBUTES.has(name) ||
          /^on/i.test(name) ||
          /url\s*\(|javascript:|https?:|data:|\\/i.test(
            content
          )
        ) {
          throw new Error("Unsupported SVG attribute");
        }

        target.setAttribute(name, content);
      }

      for (const child of original.childNodes) {
        if (child.nodeType === 1) {
          const cleanChild =
            cleanDocument.createElementNS(
              SVG_NAMESPACE,
              child.localName
            );

          copySafeElement(
            child,
            cleanChild,
            depth + 1
          );

          target.appendChild(cleanChild);
        } else if (
          child.nodeType === 3 &&
          child.textContent.trim()
        ) {
          throw new Error("Unexpected SVG text");
        }
      }
    }

    copySafeElement(root, cleanRoot);

    const serialized =
      new XMLSerializer().serializeToString(
        cleanRoot
      );

    const encoded =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(serialized);

    if (
      encoded.length >
        MFA_ENROLLMENT_CONFIG.maxQrCodeLength * 4
    ) {
      return null;
    }

    return encoded;
  } catch {
    return null;
  }
}

// ==========================================
// 16. SAFE PNG DATA URL VALIDATION
// ==========================================

function normalizePngDataUrl(value) {
  const match = value.match(
    /^data:image\/png;base64,([A-Za-z0-9+/=\r\n]+)$/i
  );

  if (!match) return null;

  try {
    const payload = match[1].replace(
      /[\r\n]/g,
      ""
    );

    const binary = atob(payload);

    if (binary.length < 24) {
      return null;
    }

    const signature = [
      137, 80, 78, 71, 13, 10, 26, 10,
    ];

    if (
      !signature.every(
        (byte, index) =>
          binary.charCodeAt(index) === byte
      )
    ) {
      return null;
    }

    if (binary.slice(12, 16) !== "IHDR") {
      return null;
    }

    function readUint32(offset) {
      return (
        binary.charCodeAt(offset) * 16777216 +
        binary.charCodeAt(offset + 1) * 65536 +
        binary.charCodeAt(offset + 2) * 256 +
        binary.charCodeAt(offset + 3)
      );
    }

    const width = readUint32(16);
    const height = readUint32(20);

    if (
      width < 1 ||
      height < 1 ||
      width > 2048 ||
      height > 2048
    ) {
      return null;
    }

    return "data:image/png;base64," + payload;
  } catch {
    return null;
  }
}

// ==========================================
// 17. UNIVERSAL LOCAL QR NORMALIZATION
// ==========================================

export function normalizeAuthenticatorQrCode(value) {
  if (
    typeof value !== "string" ||
    value.length >
      MFA_ENROLLMENT_CONFIG.maxQrCodeLength
  ) {
    return null;
  }

  const source = value.trim();

  if (!source) return null;

  // Format 1: Raw SVG markup.

  if (
    /^(?:<\?xml[\s\S]*?\?>\s*)?<svg[\s>]/i.test(
      source
    )
  ) {
    return normalizeSvgMarkup(source);
  }

  // Format 2: SVG image data URL.

  if (/^data:image\/svg\+xml[;,]/i.test(source)) {
    const separator = source.indexOf(",");

    if (separator < 0) return null;

    const metadata = source
      .slice(0, separator)
      .toLowerCase();

    const payload = source.slice(separator + 1);

    try {
      let markup;

      if (metadata.endsWith(";base64")) {
        const binary = atob(payload);

        const bytes = Uint8Array.from(
          binary,
          (character) => character.charCodeAt(0)
        );

        markup = new TextDecoder(
          "utf-8",
          { fatal: true }
        ).decode(bytes);
      } else {
        markup = payload.trim().startsWith("<")
          ? payload
          : decodeURIComponent(payload);
      }

      return normalizeSvgMarkup(markup);
    } catch {
      return null;
    }
  }

  // Format 3: PNG image data URL.

  if (/^data:image\/png;base64,/i.test(source)) {
    return normalizePngDataUrl(source);
  }

  // Format 4: URL-encoded raw SVG.

  if (/^%3c/i.test(source)) {
    try {
      return normalizeSvgMarkup(
        decodeURIComponent(source)
      );
    } catch {
      return null;
    }
  }

  // External image URLs are not accepted.

  return null;
}

// ==========================================
// 18. TOTP SETUP DATA VALIDATION
// ==========================================

function validateTotpSetupData(data) {
  if (
    !validateEnrollmentFactorId(data?.id) ||
    typeof data?.totp?.secret !== "string" ||
    data.totp.secret.length < 16 ||
    data.totp.secret.length > 256 ||
    !/^[A-Z2-7]+=*$/i.test(data.totp.secret) ||
    typeof data?.totp?.uri !== "string" ||
    data.totp.uri.length > 4096
  ) {
    return false;
  }

  try {
    const uri = new URL(data.totp.uri);

    if (
      uri.protocol !== "otpauth:" ||
      uri.hostname !== "totp" ||
      !uri.pathname ||
      uri.username ||
      uri.password ||
      uri.port ||
      uri.hash
    ) {
      return false;
    }

    const secrets =
      uri.searchParams.getAll("secret");

    if (secrets.length !== 1) {
      return false;
    }

    const normalizeSecret = (secret) =>
      secret.toUpperCase().replace(/=+$/, "");

    if (
      normalizeSecret(secrets[0]) !==
      normalizeSecret(data.totp.secret)
    ) {
      return false;
    }

    const digits =
      uri.searchParams.get("digits");

    if (digits !== null && digits !== "6") {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

// ==========================================
// 19. START AUTHENTICATOR ENROLLMENT
// ==========================================

export async function startMfaEnrollment({
  friendlyName =
    "SPL Tradex Pro Authenticator",
} = {}) {
  const validation =
    validateAuthenticatorName(friendlyName);

  if (!validation.valid) {
    return failure(
      "INVALID_AUTHENTICATOR_NAME",
      validation.error
    );
  }

  return executeOperation(async () => {
    const { client, userId } =
      await getVerifiedAccount();

    const factors = await readFactors(client);

    if (factors.verifiedFactors.length > 0) {
      return failure(
        "AUTHENTICATOR_ALREADY_ENABLED",
        "An authenticator is already configured. Verify your existing authenticator.",
        409
      );
    }

    if (factors.pendingFactors.length > 0) {
      return failure(
        "PENDING_ENROLLMENT_EXISTS",
        "An incomplete setup already exists. Resume or cancel it before starting again.",
        409
      );
    }

    clearTemporaryEnrollment();

    const generation = memoryGeneration;

    const result = await client.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: validation.value,
      issuer: MFA_ENROLLMENT_CONFIG.issuer,
    });

    throwIfError(result.error);

    const data = result.data;

    if (!validateTotpSetupData(data)) {
      throw new EnrollmentError(
        "ENROLLMENT_DATA_UNAVAILABLE",
        "Authenticator setup information is unavailable. Refresh security status.",
        503
      );
    }

    await confirmAccount(client, userId);

    if (generation !== memoryGeneration) {
      return failure(
        "ENROLLMENT_INTERRUPTED",
        "Setup was interrupted. Refresh security status before continuing.",
        409
      );
    }

    // Normalize the provider QR locally.
    // Never send the secret or URI to another service.

    const qrCode =
      normalizeAuthenticatorQrCode(
        data.totp.qr_code
      );

    const createdAt = Date.now();

    const expiresAt =
      createdAt +
      MFA_ENROLLMENT_CONFIG.enrollmentLifetimeMs;

    const enrollment = {
      userId,
      factorId: data.id,
      factorType: "totp",
      friendlyName: validation.value,
      issuer: MFA_ENROLLMENT_CONFIG.issuer,
      status: "unverified",

      qrCode,

      qrAvailable: Boolean(qrCode),

      qrStatus: qrCode
        ? "normalized"
        : "manual_key_required",

      qrSource: qrCode
        ? "supabase"
        : null,

      secret: data.totp.secret,
      uri: data.totp.uri,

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
      remainingMs: getEnrollmentRemainingMs(),
    });
  });
}

// ==========================================
// 20. RESUME TEMPORARY ENROLLMENT
// ==========================================

export async function resumeMfaEnrollment() {
  return executeOperation(async () => {
    const { client, userId } =
      await getVerifiedAccount();

    const enrollment = activeEnrollment;

    if (
      !enrollment ||
      enrollment.userId !== userId ||
      getEnrollmentRemainingMs() <= 0
    ) {
      clearTemporaryEnrollment();

      return failure(
        "ENROLLMENT_EXPIRED",
        "Setup information has expired. Cancel the incomplete setup and start again.",
        410
      );
    }

    const factors = await readFactors(client);

    const pending = factors.pendingFactors.find(
      (factor) =>
        factor.id === enrollment.factorId
    );

    if (!pending) {
      clearTemporaryEnrollment();

      return failure(
        "ENROLLMENT_NOT_FOUND",
        "The pending authenticator is no longer available.",
        404
      );
    }

    await confirmAccount(client, userId);

    if (
      activeEnrollment !== enrollment ||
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
      ...publicEnrollment
    } = enrollment;

    return success({
      ...publicEnrollment,
      remainingMs: getEnrollmentRemainingMs(),
    });
  });
}

// ==========================================
// 21. VERIFY NEW AUTHENTICATOR
// ==========================================

export async function verifyMfaEnrollment({
  factorId,
  code,
} = {}) {
  const validation =
    validateAuthenticatorCode(code);

  if (
    !validateEnrollmentFactorId(factorId) ||
    !validation.valid
  ) {
    return failure(
      "INVALID_ENROLLMENT_CODE",
      "Enter a valid six-digit authenticator code."
    );
  }

  return executeOperation(async () => {
    const { client, userId } =
      await getVerifiedAccount();

    const enrollment = activeEnrollment;

    if (
      !enrollment ||
      enrollment.userId !== userId ||
      enrollment.factorId !== factorId ||
      getEnrollmentRemainingMs() <= 0
    ) {
      clearTemporaryEnrollment();

      return failure(
        "ENROLLMENT_EXPIRED",
        "Restart authenticator setup before continuing.",
        410
      );
    }

    const factors = await readFactors(client);

    if (factors.verifiedFactors.length > 0) {
      clearTemporaryEnrollment();

      return failure(
        "AUTHENTICATOR_ALREADY_ENABLED",
        "An authenticator is already enabled. Refresh your security status.",
        409
      );
    }

    const pending = factors.pendingFactors.find(
      (factor) => factor.id === factorId
    );

    if (!pending) {
      clearTemporaryEnrollment();

      return failure(
        "PENDING_FACTOR_NOT_FOUND",
        "Authenticator setup is unavailable.",
        404
      );
    }

    await confirmAccount(client, userId);

    if (
      activeEnrollment !== enrollment ||
      getEnrollmentRemainingMs() <= 0
    ) {
      return failure(
        "ENROLLMENT_EXPIRED",
        "Restart authenticator setup before continuing.",
        410
      );
    }

    const result = await client.auth.mfa
      .challengeAndVerify({
        factorId,
        code: validation.value,
      });

    throwIfError(result.error);

    clearTemporaryEnrollment();

    try {
      const status = await buildEnrollmentStatus(
        client,
        userId
      );

      const verifiedFactor =
        status.verifiedFactors.find(
          (factor) => factor.id === factorId
        );

      if (!verifiedFactor || !status.mfaVerified) {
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
// 22. VERIFY EXISTING AUTHENTICATOR
// ==========================================

export async function verifyExistingAuthenticator({
  factorId,
  code,
} = {}) {
  const validation =
    validateAuthenticatorCode(code);

  if (
    !validateEnrollmentFactorId(factorId) ||
    !validation.valid
  ) {
    return failure(
      "INVALID_AUTHENTICATOR_CODE",
      "Enter a valid six-digit authenticator code."
    );
  }

  return executeOperation(async () => {
    const { client, userId } =
      await getVerifiedAccount();

    const factors = await readFactors(client);

    const factor = factors.verifiedFactors.find(
      (item) => item.id === factorId
    );

    if (!factor) {
      return failure(
        "VERIFIED_FACTOR_REQUIRED",
        "Select a verified authenticator.",
        403
      );
    }

    await confirmAccount(client, userId);

    const result = await client.auth.mfa
      .challengeAndVerify({
        factorId,
        code: validation.value,
      });

    throwIfError(result.error);

    try {
      const status = await buildEnrollmentStatus(
        client,
        userId
      );

      return success({
        factorId,
        verificationAccepted: true,
        verified: status.mfaVerified,
        currentLevel: status.currentLevel,
        refreshRequired: true,

        requiredPath:
          status.mfaVerified ? "/" : "/auth/mfa",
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
// 23. CANCEL INCOMPLETE ENROLLMENT
// ==========================================

export async function cancelMfaEnrollment(factorId) {
  if (!validateEnrollmentFactorId(factorId)) {
    return failure(
      "INVALID_FACTOR_ID",
      "Invalid authenticator identifier."
    );
  }

  return executeOperation(async () => {
    const { client, userId } =
      await getVerifiedAccount();

    const factors = await readFactors(client);

    if (
      factors.verifiedFactors.some(
        (factor) => factor.id === factorId
      )
    ) {
      return failure(
        "VERIFIED_FACTOR_PROTECTED",
        "A verified authenticator cannot be removed through enrollment cancellation.",
        403
      );
    }

    const pending = factors.pendingFactors.find(
      (factor) => factor.id === factorId
    );

    if (!pending) {
      return failure(
        "PENDING_FACTOR_NOT_FOUND",
        "Incomplete authenticator setup was not found.",
        404
      );
    }

    await confirmAccount(client, userId);

    const result = await client.auth.mfa.unenroll({
      factorId,
    });

    throwIfError(result.error);

    if (activeEnrollment?.factorId === factorId) {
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
// 24. ENGINE DIAGNOSTICS
// ==========================================

export function getMfaEnrollmentEngineStatus() {
  return {
    version: MFA_ENROLLMENT_CONFIG.version,
    provider: "supabase",
    authenticatorType: "totp",

    mandatoryMfa: true,
    qrCodeSupported: true,
    manualKeySupported: true,

    qrNormalizationImplemented: true,

    supportedQrFormats: [
      "raw_svg",
      "encoded_svg",
      "svg_data_url",
      "base64_svg_data_url",
      "base64_png_data_url",
    ],

    externalQrServicesAllowed: false,
    localQrNormalization: true,

    enrollmentSupported: true,
    challengeSupported: true,
    pendingCancellationSupported: true,

    temporaryMemoryOnly: true,
    persistSecrets: false,
    allowSkip: false,

    enrollmentLifetimeSeconds:
      MFA_ENROLLMENT_CONFIG.enrollmentLifetimeMs /
      1000,

    operationInProgress,

    enrollmentActive:
      getEnrollmentRemainingMs() > 0,

    serverEnforcementImplemented: false,
    sessionExpirationImplemented: false,
    withdrawalVerificationImplemented: false,
  };
}

// ==========================================
// 25. PUBLIC ENGINE INTERFACE
// ==========================================

export const mfaEnrollmentEngine = Object.freeze({
  config: MFA_ENROLLMENT_CONFIG,

  getStatus: getMfaEnrollmentEngineStatus,

  getEnrollmentStatus: getMfaEnrollmentStatus,

  startEnrollment: startMfaEnrollment,

  resumeEnrollment: resumeMfaEnrollment,

  verifyEnrollment: verifyMfaEnrollment,

  verifyAuthenticator: verifyExistingAuthenticator,

  cancelEnrollment: cancelMfaEnrollment,

  clearMemory: clearEnrollmentMemory,

  getRemainingMs: getEnrollmentRemainingMs,

  validateCode: validateAuthenticatorCode,

  validateFactorId: validateEnrollmentFactorId,

  validateName: validateAuthenticatorName,

  normalizeQrCode: normalizeAuthenticatorQrCode,
});

export default mfaEnrollmentEngine;

// ==========================================
// END — SPL TRADEX PRO
// MFA ENROLLMENT ENGINE V1.1
// ==========================================

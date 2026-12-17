
// ==========================================
// SPL TRADEX PRO
// SECURE REGISTRATION FLOW
// VERSION 1.0
// ==========================================

const STORAGE_KEY =
  "spl.registration.pending.v1";

export const REGISTRATION_FLOW_CONFIG =
  Object.freeze({
    version: 1,

    pendingEmailLifetimeMs:
      10 * 60 * 1000,

    verificationPath: "/verify-email",

    authenticatorPath: "/auth/mfa",

    dashboardPath: "/",
  });

// ==========================================
// 01. EMAIL NORMALIZATION
// ==========================================

export function normalizeRegistrationEmail(
  value
) {
  if (typeof value !== "string") {
    return "";
  }

  const email = value.trim().toLowerCase();

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return "";
  }

  return email;
}

// ==========================================
// 02. SAFE SESSION STORAGE
// ==========================================

function getStorage() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

// ==========================================
// 03. SAVE PENDING REGISTRATION EMAIL
// ==========================================

export function savePendingRegistration(
  email
) {
  const normalizedEmail =
    normalizeRegistrationEmail(email);

  const storage = getStorage();

  if (!normalizedEmail || !storage) {
    return false;
  }

  const createdAt = Date.now();

  const record = {
    version: 1,

    email: normalizedEmail,

    createdAt,

    expiresAt:
      createdAt +
      REGISTRATION_FLOW_CONFIG
        .pendingEmailLifetimeMs,
  };

  try {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify(record)
    );

    return true;
  } catch {
    return false;
  }
}

// ==========================================
// 04. CLEAR REGISTRATION DATA
// ==========================================

export function clearPendingRegistration() {
  try {
    getStorage()?.removeItem(STORAGE_KEY);

    return true;
  } catch {
    return false;
  }
}

// ==========================================
// 05. READ PENDING REGISTRATION
// ==========================================

export function getPendingRegistration() {
  const storage = getStorage();

  if (!storage) {
    return null;
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const record = JSON.parse(raw);

    const now = Date.now();

    const email =
      normalizeRegistrationEmail(
        record?.email
      );

    const valid =
      record?.version === 1 &&
      Boolean(email) &&
      Number.isSafeInteger(
        record.createdAt
      ) &&
      Number.isSafeInteger(
        record.expiresAt
      ) &&
      record.createdAt <= now &&
      record.expiresAt > now &&
      record.expiresAt -
        record.createdAt ===
        REGISTRATION_FLOW_CONFIG
          .pendingEmailLifetimeMs;

    if (!valid) {
      clearPendingRegistration();

      return null;
    }

    return {
      email,

      createdAt: record.createdAt,

      expiresAt: record.expiresAt,

      remainingMs:
        record.expiresAt - now,
    };
  } catch {
    clearPendingRegistration();

    return null;
  }
}

// ==========================================
// 06. GET PENDING EMAIL
// ==========================================

export function getPendingRegistrationEmail() {
  return (
    getPendingRegistration()?.email || ""
  );
}

// ==========================================
// 07. REFRESH REGISTRATION HANDOFF
// ==========================================

export function refreshPendingRegistration(
  email
) {
  return savePendingRegistration(email);
}

// ==========================================
// END OF REGISTRATION FLOW V1.0
// ==========================================

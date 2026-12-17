
"use client";

// ==========================================
// SPL TRADEX PRO
// AUTHENTICATION DIAGNOSTICS ENGINE V1.0
// ==========================================

// ==========================================
// 01. CONFIGURATION
// ==========================================

export const AUTH_DIAGNOSTICS_CONFIG =
  Object.freeze({
    version: "1.0",
    maximumRecords: 20,
    recordLifetimeMs: 600000,
    memoryOnly: true,
    persistCredentials: false,
    exposeTokens: false,
    serverAuditImplemented: false,
    authorizationImplemented: false,
  });

// ==========================================
// 02. PRIVATE MEMORY
// ==========================================

const records = new Map();

const listeners = new Set();

let sequence = 0;

let snapshot = null;

const ALLOWED_OPERATIONS = new Set([
  "refresh_session",
]);

const ALLOWED_ERROR_CODES = new Set([
  "AUTH_NOT_READY",
  "AUTH_OPERATION_BUSY",
  "SUPABASE_NOT_CONFIGURED",
  "NETWORK_UNAVAILABLE",
  "AUTH_OPERATION_FAILED",
  "AUTH_OPERATION_CANCELLED",
  "SESSION_NOT_FOUND",
  "SESSION_EXPIRED",
  "REFRESH_TOKEN_NOT_FOUND",
  "REFRESH_TOKEN_ALREADY_USED",
  "INVALID_REFRESH_TOKEN",
  "AUTH_REFRESH_FAILED",
  "AUTH_VERIFICATION_FAILED",
  "UNEXPECTED_ERROR",
  "UNKNOWN_ERROR",
]);

// ==========================================
// 03. SAFE UTILITIES
// ==========================================

function normalizeErrorCode(value) {
  if (typeof value !== "string") {
    return "UNKNOWN_ERROR";
  }

  const code = value
    .trim()
    .toUpperCase();

  return ALLOWED_ERROR_CODES.has(code)
    ? code
    : "UNKNOWN_ERROR";
}

function normalizeHttpStatus(value) {
  return (
    Number.isInteger(value) &&
    value >= 100 &&
    value <= 599
  )
    ? value
    : null;
}

function notifyListeners() {
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      // Diagnostics must not interrupt auth.
    }
  }
}

function updateSnapshot() {
  const latest =
    Array.from(records.values()).at(-1) ??
    null;

  snapshot = latest
    ? Object.freeze({ ...latest })
    : null;

  notifyListeners();
}

function pruneRecords() {
  const now = Date.now();

  for (const [id, record] of records) {
    if (
      now - record.startedAtMs >=
      AUTH_DIAGNOSTICS_CONFIG.recordLifetimeMs
    ) {
      records.delete(id);
    }
  }

  while (
    records.size >
    AUTH_DIAGNOSTICS_CONFIG.maximumRecords
  ) {
    const first = records.keys().next().value;

    records.delete(first);
  }
}

// ==========================================
// 04. START AUTH DIAGNOSTIC
// ==========================================

export function startAuthDiagnostic(operation) {
  if (
    typeof window === "undefined" ||
    !ALLOWED_OPERATIONS.has(operation)
  ) {
    return null;
  }

  pruneRecords();

  const startedAtMs = Date.now();

  const id = `auth-diagnostic-${++sequence}`;

  records.set(
    id,
    Object.freeze({
      id,
      operation,
      status: "running",

      startedAtMs,

      startedAt:
        new Date(startedAtMs).toISOString(),

      completedAt: null,
      durationMs: null,

      requestCompleted: false,
      operationSucceeded: null,

      tokenRefreshSucceeded: null,

      identityVerified: null,

      accountAccessConfirmed: null,

      verificationSucceeded: null,

      requiresSecurityRefresh: null,

      errorCode: null,
      httpStatus: null,

      localDiagnostic: true,
      serverVerified: false,
    })
  );

  pruneRecords();
  updateSnapshot();

  return id;
}

// ==========================================
// 05. COMPLETE AUTH DIAGNOSTIC
// ==========================================

export function completeAuthDiagnostic(
  id,
  result
) {
  pruneRecords();

  const existing = records.get(id);

  if (
    !existing ||
    existing.status !== "running"
  ) {
    updateSnapshot();
    return null;
  }

  const completedAtMs = Date.now();

  const success =
    result?.success === true;

  const identityVerified =
    result?.identityVerified === true;

  const accountAccessConfirmed =
    result?.accountAccessConfirmed === true;

  const verificationSucceeded =
    result?.verification?.success === true;

  const requiresSecurityRefresh =
    result?.requiresSecurityRefresh === true;

  const fullyConfirmed =
    success &&
    identityVerified &&
    accountAccessConfirmed &&
    verificationSucceeded &&
    !requiresSecurityRefresh;

  const error =
    result?.error ??
    result?.verification?.error ??
    null;

  const status =
    !success
      ? "failed"
      : fullyConfirmed
        ? "completed"
        : "verification_required";

  const record = Object.freeze({
    ...existing,

    status,

    completedAt:
      new Date(completedAtMs).toISOString(),

    durationMs: Math.max(
      0,
      completedAtMs - existing.startedAtMs
    ),

    requestCompleted: true,

    operationSucceeded: success,

    tokenRefreshSucceeded:
      existing.operation === "refresh_session"
        ? success
        : null,

    identityVerified,

    accountAccessConfirmed,

    verificationSucceeded,

    requiresSecurityRefresh,

    errorCode:
      fullyConfirmed
        ? null
        : error
          ? normalizeErrorCode(error.code)
          : success
            ? "AUTH_VERIFICATION_FAILED"
            : "AUTH_REFRESH_FAILED",

    httpStatus:
      normalizeHttpStatus(error?.status),
  });

  records.set(id, record);

  updateSnapshot();

  return { ...record };
}

// ==========================================
// 06. FAILED AUTH DIAGNOSTIC
// ==========================================

export function failAuthDiagnostic(
  id,
  error
) {
  return completeAuthDiagnostic(id, {
    success: false,

    error: {
      code: normalizeErrorCode(error?.code),

      status:
        normalizeHttpStatus(error?.status),
    },
  });
}

// ==========================================
// 07. LATEST DIAGNOSTIC
// ==========================================

export function getLatestAuthDiagnostic() {
  pruneRecords();

  const latest =
    Array.from(records.values()).at(-1) ??
    null;

  return latest
    ? { ...latest }
    : null;
}

// ==========================================
// 08. DIAGNOSTIC HISTORY
// ==========================================

export function getAuthDiagnosticHistory() {
  pruneRecords();

  return Array.from(records.values())
    .reverse()
    .map((record) => ({
      ...record,
    }));
}

// ==========================================
// 09. REACTIVE DIAGNOSTIC SUBSCRIPTION
// ==========================================

export function subscribeAuthDiagnostics(
  listener
) {
  if (typeof listener !== "function") {
    return () => {};
  }

  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function getAuthDiagnosticSnapshot() {
  if (!snapshot) return null;

  if (
    Date.now() - snapshot.startedAtMs >=
    AUTH_DIAGNOSTICS_CONFIG.recordLifetimeMs
  ) {
    return null;
  }

  return snapshot;
}

export function getAuthDiagnosticServerSnapshot() {
  return null;
}

// ==========================================
// 10. CLEAR PRIVATE DIAGNOSTICS
// ==========================================

export function clearAuthDiagnostics() {
  records.clear();

  snapshot = null;

  notifyListeners();
}

// ==========================================
// 11. ENGINE STATUS
// ==========================================

export function getAuthDiagnosticsStatus() {
  pruneRecords();

  return {
    version:
      AUTH_DIAGNOSTICS_CONFIG.version,

    available:
      typeof window !== "undefined",

    recordCount: records.size,

    maximumRecords:
      AUTH_DIAGNOSTICS_CONFIG.maximumRecords,

    recordLifetimeMs:
      AUTH_DIAGNOSTICS_CONFIG.recordLifetimeMs,

    memoryOnly: true,

    credentialsStored: false,

    tokensStored: false,

    serverAuditImplemented: false,

    authorizationImplemented: false,
  };
}

// ==========================================
// 12. PUBLIC ENGINE INTERFACE
// ==========================================

export const authDiagnostics =
  Object.freeze({
    config: AUTH_DIAGNOSTICS_CONFIG,

    start: startAuthDiagnostic,

    complete: completeAuthDiagnostic,

    fail: failAuthDiagnostic,

    getLatest: getLatestAuthDiagnostic,

    getHistory: getAuthDiagnosticHistory,

    subscribe: subscribeAuthDiagnostics,

    getSnapshot: getAuthDiagnosticSnapshot,

    getServerSnapshot:
      getAuthDiagnosticServerSnapshot,

    clear: clearAuthDiagnostics,

    getStatus: getAuthDiagnosticsStatus,
  });

// ==========================================
// END — SPL TRADEX PRO
// AUTHENTICATION DIAGNOSTICS ENGINE V1.0
// ==========================================

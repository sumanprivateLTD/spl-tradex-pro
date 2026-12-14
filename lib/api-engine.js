
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED API COMMUNICATION ENGINE
// VERSION 1.0
// ==========================================

import {
  getSupabaseBrowserClient,
} from "@/lib/supabase/client";

// ==========================================
// 01. GLOBAL API CONFIGURATION
// ==========================================

export const API_CONFIG = Object.freeze({
  version: 1,

  applicationName: "SPL Tradex Pro",

  timeoutMs: 15000,

  maximumTimeoutMs: 60000,

  maximumRetries: 2,

  retryDelayMs: 800,

  maximumRetryDelayMs: 10000,

  maximumResponseBytes: 5 * 1024 * 1024,

  maximumRequestBytes: 1024 * 1024,

  retryableMethods: Object.freeze([
    "GET",
    "HEAD",
  ]),

  retryableStatuses: Object.freeze([
    408,
    429,
    500,
    502,
    503,
    504,
  ]),

  realFinancialOperationsEnabled: false,
});

// ==========================================
// 02. API CONNECTION STATUS
// ==========================================

export const API_STATUS = Object.freeze({
  CONNECTED: "connected",

  CONNECTING: "connecting",

  OFFLINE: "offline",

  UNAVAILABLE: "unavailable",

  NOT_CONFIGURED: "not_configured",

  UNAUTHORIZED: "unauthorized",

  CANCELLED: "cancelled",
});

// ==========================================
// 03. SUPPORTED HTTP METHODS
// ==========================================

export const HTTP_METHODS = Object.freeze([
  "GET",
  "HEAD",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
]);

// ==========================================
// 04. STANDARD API ERROR
// ==========================================

export class ApiError extends Error {
  constructor(
    code,
    message,
    {
      status = 0,
      retryable = false,
      requestId = null,
      retryAfterMs = null,
    } = {}
  ) {
    super(message);

    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.retryable = retryable;
    this.requestId = requestId;
    this.retryAfterMs = retryAfterMs;
  }
}

// ==========================================
// 05. STANDARD ERROR NORMALIZATION
// ==========================================

export function normalizeApiError(error) {
  if (error instanceof ApiError) {
    return {
      code: error.code,
      message: error.message,
      status: error.status,
      retryable: error.retryable,
      requestId: error.requestId,
    };
  }

  return {
    code: "UNEXPECTED_API_ERROR",

    message:
      "Unable to complete the API request.",

    status: 0,

    retryable: false,

    requestId: null,
  };
}

// ==========================================
// 06. STANDARD RESPONSE FORMAT
// ==========================================

function success(data, metadata = {}) {
  return {
    success: true,
    data,
    error: null,
    metadata,
  };
}

function failure(error, metadata = {}) {
  return {
    success: false,
    data: null,
    error: normalizeApiError(error),
    metadata,
  };
}

// ==========================================
// 07. BACKEND ENVIRONMENT CONFIGURATION
// ==========================================

function getBackendEnvironment() {
  return (
    process.env.NEXT_PUBLIC_BACKEND_URL ??
    ""
  ).trim();
}

// ==========================================
// 08. SECURE BACKEND URL VALIDATION
// ==========================================

export function validateBackendUrl(value) {
  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    return {
      valid: false,
      url: null,
      error: "Backend URL is not configured.",
    };
  }

  try {
    const url = new URL(value.trim());

    const localDevelopment =
      process.env.NODE_ENV !== "production" &&
      [
        "localhost",
        "127.0.0.1",
        "[::1]",
      ].includes(url.hostname);

    const secureProtocol =
      url.protocol === "https:" ||
      (
        localDevelopment &&
        url.protocol === "http:"
      );

    if (
      !secureProtocol ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== "/"
    ) {
      return {
        valid: false,
        url: null,
        error:
          "A valid HTTPS backend origin is required.",
      };
    }

    return {
      valid: true,
      url: url.origin,
      error: null,
    };

  } catch {
    return {
      valid: false,
      url: null,
      error: "Invalid backend URL.",
    };
  }
}

// ==========================================
// 09. API CONFIGURATION STATUS
// ==========================================

export function getApiConfigStatus() {
  const backend =
    getBackendEnvironment();

  const validation =
    validateBackendUrl(backend);

  return {
    configured: validation.valid,

    backendConfigured:
      Boolean(backend),

    backendUrlValid:
      validation.valid,

    backendOrigin:
      validation.url,

    environment:
      process.env.NODE_ENV ??
      "development",

    errors: validation.error
      ? [validation.error]
      : [],
  };
}

export function isApiConfigured() {
  return getApiConfigStatus().configured;
}

// ==========================================
// 10. NETWORK CONNECTION STATUS
// ==========================================

export function getApiNetworkStatus() {
  const browser =
    typeof window !== "undefined" &&
    typeof navigator !== "undefined";

  return {
    browser,

    online: browser
      ? navigator.onLine
      : null,

    secureContext: browser
      ? window.isSecureContext === true
      : null,

    backendReachabilityVerified: false,
  };
}

// ==========================================
// 11. SECURE ENDPOINT VALIDATION
//
// Prevent arbitrary external requests
// and accidental token disclosure.
// ==========================================

export function validateApiEndpoint(
  endpoint
) {
  if (
    typeof endpoint !== "string" ||
    endpoint.length > 2048 ||
    !endpoint.startsWith("/") ||
    endpoint.startsWith("//") ||
    !/^\/[a-zA-Z0-9/_-]*$/.test(endpoint) ||
    endpoint.includes("//")
  ) {
    throw new ApiError(
      "INVALID_API_ENDPOINT",
      "Invalid API endpoint."
    );
  }

  return endpoint;
}

// ==========================================
// 12. QUERY PARAMETER MANAGEMENT
// ==========================================

function appendQueryParameters(
  url,
  query = {}
) {
  if (
    !query ||
    typeof query !== "object" ||
    Array.isArray(query)
  ) {
    throw new ApiError(
      "INVALID_QUERY",
      "Invalid API query parameters."
    );
  }

  for (const [key, value] of Object.entries(query)) {
    if (
      !/^[a-zA-Z0-9_-]{1,100}$/.test(key)
    ) {
      throw new ApiError(
        "INVALID_QUERY_KEY",
        "Invalid query parameter name."
      );
    }

    if (
      value === undefined ||
      value === null
    ) {
      continue;
    }

    const values = Array.isArray(value)
      ? value
      : [value];

    for (const item of values) {
      if (
        ![
          "string",
          "number",
          "boolean",
        ].includes(typeof item) ||
        (
          typeof item === "number" &&
          !Number.isFinite(item)
        )
      ) {
        throw new ApiError(
          "INVALID_QUERY_VALUE",
          "Invalid query parameter value."
        );
      }

      url.searchParams.append(
        key,
        String(item)
      );
    }
  }

  if (url.href.length > 8192) {
    throw new ApiError(
      "API_URL_TOO_LONG",
      "API request URL is too long."
    );
  }

  return url;
}

// ==========================================
// 13. CENTRALIZED API URL BUILDER
//
// Targets:
// backend — configured Python backend.
// local   — same-origin Next.js API.
// ==========================================

export function buildApiUrl(
  endpoint,
  {
    target = "backend",
    query = {},
  } = {}
) {
  const path =
    validateApiEndpoint(endpoint);

  let origin;

  if (target === "backend") {
    const config =
      getApiConfigStatus();

    if (!config.configured) {
      throw new ApiError(
        "BACKEND_NOT_CONFIGURED",
        "Backend API is not configured."
      );
    }

    origin = config.backendOrigin;

  } else if (target === "local") {
    if (typeof window === "undefined") {
      throw new ApiError(
        "BROWSER_REQUIRED",
        "Local API requests require a browser."
      );
    }

    if (!path.startsWith("/api/")) {
      throw new ApiError(
        "INVALID_LOCAL_ENDPOINT",
        "Local API endpoints must begin with /api/."
      );
    }

    origin = window.location.origin;

  } else {
    throw new ApiError(
      "INVALID_API_TARGET",
      "Unsupported API target."
    );
  }

  const url = new URL(path, origin);

  if (url.origin !== origin) {
    throw new ApiError(
      "API_ORIGIN_MISMATCH",
      "Unexpected API destination."
    );
  }

  return appendQueryParameters(
    url,
    query
  ).toString();
}

// ==========================================
// 14. REQUEST IDENTIFICATION
// ==========================================

function createRequestId() {
  if (
    typeof globalThis.crypto?.randomUUID ===
    "function"
  ) {
    return globalThis.crypto.randomUUID();
  }

  return null;
}

// ==========================================
// 15. REQUEST CANCELLATION
// ==========================================

export function createApiCancellation() {
  const controller =
    new AbortController();

  return {
    signal: controller.signal,

    cancel: () => {
      controller.abort();
    },

    isCancelled: () =>
      controller.signal.aborted,
  };
}

function createCancelledError() {
  return new ApiError(
    "REQUEST_CANCELLED",
    "API request was cancelled."
  );
}

// ==========================================
// 16. ABORTABLE ASYNC OPERATIONS
// ==========================================

function waitForOperation(
  operation,
  signal
) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(createCancelledError());
      return;
    }

    const handleAbort = () => {
      cleanup();
      reject(createCancelledError());
    };

    const cleanup = () => {
      signal.removeEventListener(
        "abort",
        handleAbort
      );
    };

    signal.addEventListener(
      "abort",
      handleAbort,
      { once: true }
    );

    Promise.resolve()
      .then(() => {
        if (signal.aborted) {
          throw createCancelledError();
        }

        return operation();
      })
      .then(
        (result) => {
          cleanup();
          resolve(result);
        },
        (error) => {
          cleanup();
          reject(error);
        }
      );
  });
}

// ==========================================
// 17. SECURE AUTHENTICATION HEADER
//
// Tokens are obtained from Supabase.
// Never log or persist them here.
//
// The backend must independently verify
// token signature, issuer and permissions.
// ==========================================

async function getAuthorizationToken() {
  const client =
    getSupabaseBrowserClient();

  const sessionResult =
    await client.auth.getSession();

  if (
    sessionResult.error ||
    !sessionResult.data?.session?.access_token
  ) {
    throw new ApiError(
      "AUTHENTICATION_REQUIRED",
      "Sign in before continuing.",
      { status: 401 }
    );
  }

  const session =
    sessionResult.data.session;

  const userResult =
    await client.auth.getUser(
      session.access_token
    );

  if (
    userResult.error ||
    !userResult.data?.user?.id
  ) {
    const status =
      userResult.error?.status;

    throw new ApiError(
      status === 401 || status === 403
        ? "SESSION_INVALID"
        : "IDENTITY_VERIFICATION_FAILED",

      "Unable to verify your account session.",

      {
        status:
          status === 401 || status === 403
            ? 401
            : 503,
      }
    );
  }

  if (
    userResult.data.user.id !==
    session.user?.id ||
    userResult.data.user.is_anonymous
  ) {
    throw new ApiError(
      "SESSION_IDENTITY_MISMATCH",
      "Account identity could not be confirmed.",
      { status: 401 }
    );
  }

  const current =
    await client.auth.getSession();

  if (
    current.error ||
    current.data?.session?.user?.id !==
      session.user.id ||
    current.data?.session?.access_token !==
      session.access_token
  ) {
    throw new ApiError(
      "SESSION_CHANGED",
      "Account session changed. Please retry.",
      { status: 401 }
    );
  }

  return session.access_token;
}

// ==========================================
// 18. HTTP METHOD VALIDATION
// ==========================================

function normalizeMethod(method) {
  const normalized =
    String(method ?? "GET")
      .trim()
      .toUpperCase();

  if (!HTTP_METHODS.includes(normalized)) {
    throw new ApiError(
      "INVALID_HTTP_METHOD",
      "Unsupported HTTP request method."
    );
  }

  return normalized;
}

// ==========================================
// 19. REQUEST BODY SERIALIZATION
// ==========================================

function serializeRequestBody(
  method,
  body
) {
  if (body === undefined) {
    return undefined;
  }

  if (
    method === "GET" ||
    method === "HEAD"
  ) {
    throw new ApiError(
      "REQUEST_BODY_NOT_ALLOWED",
      "This request method cannot contain a body."
    );
  }

  let serialized;

  try {
    serialized = JSON.stringify(body);

  } catch {
    throw new ApiError(
      "INVALID_REQUEST_BODY",
      "Unable to serialize API request data."
    );
  }

  if (typeof serialized !== "string") {
    throw new ApiError(
      "INVALID_REQUEST_BODY",
      "Invalid JSON request body."
    );
  }

  const size =
    new TextEncoder()
      .encode(serialized)
      .byteLength;

  if (
    size >
    API_CONFIG.maximumRequestBytes
  ) {
    throw new ApiError(
      "REQUEST_BODY_TOO_LARGE",
      "API request exceeds the size limit."
    );
  }

  return serialized;
}

// ==========================================
// 20. REQUEST TIMEOUT NORMALIZATION
// ==========================================

function normalizeTimeout(value) {
  const timeout = Number(value);

  return Number.isFinite(timeout)
    ? Math.max(
        1000,
        Math.min(
          API_CONFIG.maximumTimeoutMs,
          Math.trunc(timeout)
        )
      )
    : API_CONFIG.timeoutMs;
}

// ==========================================
// 21. CONTROLLED RETRY CONFIGURATION
//
// Never automatically retry mutations.
// Financial requests must eventually use
// server-enforced idempotency controls.
// ==========================================

function normalizeRetries(
  method,
  retries
) {
  if (
    !API_CONFIG.retryableMethods
      .includes(method)
  ) {
    return 0;
  }

  const value = Number(retries);

  return Number.isFinite(value)
    ? Math.max(
        0,
        Math.min(
          API_CONFIG.maximumRetries,
          Math.trunc(value)
        )
      )
    : 0;
}

// ==========================================
// 22. RETRY-AFTER HEADER
// ==========================================

function getRetryAfterMs(response) {
  const value =
    response.headers.get("Retry-After");

  if (!value) {
    return null;
  }

  const seconds = Number(value);

  if (
    Number.isFinite(seconds) &&
    seconds >= 0
  ) {
    return seconds * 1000;
  }

  const date = Date.parse(value);

  return Number.isFinite(date)
    ? Math.max(0, date - Date.now())
    : null;
}

// ==========================================
// 23. EXPONENTIAL RETRY DELAY
// ==========================================

function calculateRetryDelay(
  attempt,
  retryAfterMs
) {
  const exponential =
    API_CONFIG.retryDelayMs *
    Math.pow(2, attempt);

  const jitter =
    Math.floor(Math.random() * 250);

  return Math.min(
    API_CONFIG.maximumRetryDelayMs,
    Math.max(
      exponential + jitter,
      retryAfterMs ?? 0
    )
  );
}

function waitForRetry(
  delay,
  signal
) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(createCancelledError());
      return;
    }

    const handleAbort = () => {
      clearTimeout(timer);

      signal.removeEventListener(
        "abort",
        handleAbort
      );

      reject(createCancelledError());
    };

    const timer = setTimeout(() => {
      signal.removeEventListener(
        "abort",
        handleAbort
      );

      resolve();
    }, delay);

    signal.addEventListener(
      "abort",
      handleAbort,
      { once: true }
    );
  });
}

// ==========================================
// 24. STANDARD HTTP ERROR MESSAGES
// ==========================================

const HTTP_ERROR_MESSAGES = Object.freeze({
  400: "Invalid API request.",
  401: "Authentication is required.",
  403: "You do not have permission.",
  404: "The requested resource was not found.",
  408: "The API request timed out.",
  409: "The request conflicts with existing data.",
  413: "The request is too large.",
  422: "The submitted data is invalid.",
  429: "Too many requests. Please try again later.",
  500: "The server encountered an error.",
  502: "The backend service is unavailable.",
  503: "The service is temporarily unavailable.",
  504: "The backend response timed out.",
});

function createHttpError(
  response,
  requestId
) {
  const status = response.status;

  return new ApiError(
    `HTTP_${status}`,

    HTTP_ERROR_MESSAGES[status] ??
      "The API request could not be completed.",

    {
      status,

      requestId,

      retryable:
        API_CONFIG.retryableStatuses
          .includes(status),

      retryAfterMs:
        getRetryAfterMs(response),
    }
  );
}

// ==========================================
// 25. SIZE-LIMITED RESPONSE READER
// ==========================================

async function readResponseText(
  response
) {
  const declaredLength =
    Number(
      response.headers.get(
        "Content-Length"
      )
    );

  if (
    declaredLength >
    API_CONFIG.maximumResponseBytes
  ) {
    await response.body?.cancel();

    throw new ApiError(
      "RESPONSE_TOO_LARGE",
      "API response exceeds the size limit."
    );
  }

  if (!response.body) {
    return "";
  }

  const reader =
    response.body.getReader();

  const decoder =
    new TextDecoder();

  let totalBytes = 0;
  let text = "";

  try {
    while (true) {
      const { done, value } =
        await reader.read();

      if (done) {
        break;
      }

      totalBytes += value.byteLength;

      if (
        totalBytes >
        API_CONFIG.maximumResponseBytes
      ) {
        await reader.cancel();

        throw new ApiError(
          "RESPONSE_TOO_LARGE",
          "API response exceeds the size limit."
        );
      }

      text += decoder.decode(
        value,
        { stream: true }
      );
    }

    text += decoder.decode();

    return text;

  } finally {
    reader.releaseLock();
  }
}

// ==========================================
// 26. JSON RESPONSE VALIDATION
// ==========================================

async function parseApiResponse(
  response,
  method
) {
  if (
    method === "HEAD" ||
    response.status === 204 ||
    response.status === 205
  ) {
    return null;
  }

  const contentType =
    response.headers.get(
      "Content-Type"
    ) ?? "";

  const mimeType =
    contentType
      .split(";")[0]
      .trim()
      .toLowerCase();

  if (
    mimeType !== "application/json" &&
    !mimeType.endsWith("+json")
  ) {
    await response.body?.cancel();

    throw new ApiError(
      "INVALID_RESPONSE_TYPE",
      "The server returned an unexpected response."
    );
  }

  const text =
    await readResponseText(response);

  try {
    return JSON.parse(text);

  } catch {
    throw new ApiError(
      "INVALID_JSON_RESPONSE",
      "The server returned invalid JSON."
    );
  }
}

// ==========================================
// 27. SINGLE API REQUEST ATTEMPT
// ==========================================

async function executeRequest({
  url,
  method,
  body,
  token,
  signal,
  requestId,
}) {
  const headers = new Headers({
    Accept: "application/json",
  });

  if (body !== undefined) {
    headers.set(
      "Content-Type",
      "application/json"
    );
  }

  if (token) {
    headers.set(
      "Authorization",
      `Bearer ${token}`
    );
  }

  let response;

  try {
    response = await fetch(url, {
      method,

      headers,

      body,

      signal,

      cache: "no-store",

      credentials: "omit",

      redirect: "error",

      referrerPolicy: "no-referrer",
    });

  } catch (error) {
    if (signal.aborted) {
      throw createCancelledError();
    }

    throw new ApiError(
      "NETWORK_REQUEST_FAILED",
      "Unable to reach the API service.",
      {
        retryable: true,
        requestId,
      }
    );
  }

  if (!response.ok) {
    const error =
      createHttpError(
        response,
        requestId
      );

    try {
      await response.body?.cancel();
    } catch {
      // Preserve the original HTTP error.
    }

    throw error;
  }

  const data =
    await parseApiResponse(
      response,
      method
    );

  return {
    data,
    status: response.status,
  };
}

// ==========================================
// 28. CENTRALIZED API REQUEST ENGINE
//
// Total timeout includes authentication,
// network attempts and retry delays.
// ==========================================

export async function apiRequest(
  endpoint,
  {
    method = "GET",
    target = "backend",
    query = {},
    body,
    authenticated = false,
    timeoutMs = API_CONFIG.timeoutMs,
    retries = API_CONFIG.maximumRetries,
    signal: externalSignal,
  } = {}
) {
  const startedAt = Date.now();

  const requestId =
    createRequestId();

  const controller =
    new AbortController();

  let timeout = null;
  let timedOut = false;
  let attempts = 0;

  const handleExternalAbort = () => {
    controller.abort();
  };

  const metadata = (extra = {}) => ({
    requestId,

    attempts,

    durationMs:
      Date.now() - startedAt,

    ...extra,
  });

  try {
    if (externalSignal?.aborted) {
      throw createCancelledError();
    }

    if (
      typeof navigator !== "undefined" &&
      navigator.onLine === false
    ) {
      throw new ApiError(
        "NETWORK_OFFLINE",
        "Check your internet connection."
      );
    }

    externalSignal?.addEventListener(
      "abort",
      handleExternalAbort,
      { once: true }
    );

    timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, normalizeTimeout(timeoutMs));

    const requestMethod =
      normalizeMethod(method);

    const maximumRetries =
      normalizeRetries(
        requestMethod,
        retries
      );

    const url = buildApiUrl(
      endpoint,
      {
        target,
        query,
      }
    );

    const serializedBody =
      serializeRequestBody(
        requestMethod,
        body
      );

    let initialToken = null;

    for (
      let attempt = 0;
      attempt <= maximumRetries;
      attempt += 1
    ) {
      if (controller.signal.aborted) {
        throw createCancelledError();
      }

      attempts = attempt + 1;

      try {
        const token =
          authenticated
            ? await waitForOperation(
                getAuthorizationToken,
                controller.signal
              )
            : null;

        if (authenticated) {
          if (attempt === 0) {
            initialToken = token;

          } else if (token !== initialToken) {
            throw new ApiError(
              "SESSION_CHANGED",
              "Account session changed. Please retry.",
              { status: 401 }
            );
          }
        }

        const result =
          await executeRequest({
            url,

            method: requestMethod,

            body: serializedBody,

            token,

            signal: controller.signal,

            requestId,
          });

        if (controller.signal.aborted) {
          throw createCancelledError();
        }

        return success(
          result.data,

          metadata({
            status: result.status,
            target,
            method: requestMethod,
          })
        );

      } catch (error) {
        const retryAfterMs =
          error instanceof ApiError
            ? error.retryAfterMs
            : null;

        const canRetry =
          !controller.signal.aborted &&
          attempt < maximumRetries &&
          error instanceof ApiError &&
          error.retryable === true &&
          (
            retryAfterMs === null ||
            retryAfterMs <=
              API_CONFIG.maximumRetryDelayMs
          );

        if (!canRetry) {
          throw error;
        }

        await waitForRetry(
          calculateRetryDelay(
            attempt,
            retryAfterMs
          ),
          controller.signal
        );
      }
    }

    throw new ApiError(
      "API_REQUEST_FAILED",
      "Unable to complete the API request."
    );

  } catch (error) {
    let finalError = error;

    if (timedOut) {
      finalError = new ApiError(
        "REQUEST_TIMEOUT",
        "The API request exceeded its time limit.",
        { requestId }
      );

    } else if (controller.signal.aborted) {
      finalError =
        createCancelledError();
    }

    return failure(
      finalError,
      metadata()
    );

  } finally {
    if (timeout !== null) {
      clearTimeout(timeout);
    }

    externalSignal?.removeEventListener(
      "abort",
      handleExternalAbort
    );
  }
}

// ==========================================
// 29. STANDARD HTTP REQUEST HELPERS
// ==========================================

export function apiGet(
  endpoint,
  options = {}
) {
  return apiRequest(endpoint, {
    ...options,
    method: "GET",
  });
}

export function apiHead(
  endpoint,
  options = {}
) {
  return apiRequest(endpoint, {
    ...options,
    method: "HEAD",
  });
}

export function apiPost(
  endpoint,
  body,
  options = {}
) {
  return apiRequest(endpoint, {
    ...options,
    method: "POST",
    body,
    retries: 0,
  });
}

export function apiPut(
  endpoint,
  body,
  options = {}
) {
  return apiRequest(endpoint, {
    ...options,
    method: "PUT",
    body,
    retries: 0,
  });
}

export function apiPatch(
  endpoint,
  body,
  options = {}
) {
  return apiRequest(endpoint, {
    ...options,
    method: "PATCH",
    body,
    retries: 0,
  });
}

export function apiDelete(
  endpoint,
  options = {}
) {
  return apiRequest(endpoint, {
    ...options,
    method: "DELETE",
    retries: 0,
  });
}

// ==========================================
// 30. AUTHENTICATED API REQUEST
// ==========================================

export function authenticatedRequest(
  endpoint,
  options = {}
) {
  return apiRequest(endpoint, {
    ...options,
    authenticated: true,
  });
}

// ==========================================
// 31. PYTHON BACKEND HEALTH CHECK
//
// Matches the existing FastAPI endpoint:
// GET /health
// ==========================================

export async function checkBackendHealth({
  signal,
  timeoutMs = 5000,
} = {}) {
  const config =
    getApiConfigStatus();

  if (!config.configured) {
    return {
      connected: false,

      status:
        API_STATUS.NOT_CONFIGURED,

      latencyMs: null,

      checkedAt: Date.now(),

      error: {
        code: "BACKEND_NOT_CONFIGURED",

        message:
          "Backend API is not configured.",
      },
    };
  }

  const result = await apiGet(
    "/health",

    {
      target: "backend",

      authenticated: false,

      timeoutMs,

      retries: 0,

      signal,
    }
  );

  const healthy =
    result.success &&
    result.data?.status === "ok" &&
    result.data?.service ===
      "spl-tradex-pro-api";

  let status =
    API_STATUS.UNAVAILABLE;

  if (healthy) {
    status = API_STATUS.CONNECTED;

  } else if (
    result.error?.code ===
    "NETWORK_OFFLINE"
  ) {
    status = API_STATUS.OFFLINE;

  } else if (
    result.error?.code ===
    "REQUEST_CANCELLED"
  ) {
    status = API_STATUS.CANCELLED;

  } else if (
    result.error?.status === 401 ||
    result.error?.status === 403
  ) {
    status = API_STATUS.UNAUTHORIZED;
  }

  return {
    connected: healthy,

    status,

    latencyMs:
      healthy
        ? result.metadata.durationMs
        : null,

    checkedAt: Date.now(),

    service:
      healthy
        ? result.data.service
        : null,

    error:
      healthy
        ? null
        : result.error ?? {
            code: "INVALID_HEALTH_RESPONSE",

            message:
              "Unexpected backend health response.",
          },

    databaseVerified: false,

    financialServicesVerified: false,
  };
}

// ==========================================
// 32. BACKEND APPLICATION INFORMATION
//
// Matches existing FastAPI GET / endpoint.
// ==========================================

export async function getBackendInfo(
  options = {}
) {
  return apiGet("/", {
    ...options,

    target: "backend",

    authenticated: false,
  });
}

// ==========================================
// 33. API ENGINE STATUS
// ==========================================

export function getApiEngineStatus() {
  const config =
    getApiConfigStatus();

  const network =
    getApiNetworkStatus();

  return {
    version: API_CONFIG.version,

    configured: config.configured,

    online: network.online,

    backendOrigin:
      config.backendOrigin,

    supportedMethods:
      HTTP_METHODS,

    authenticationSupported: true,

    requestCancellationSupported: true,

    requestTimeoutSupported: true,

    controlledRetrySupported: true,

    responseSizeProtection: true,

    automaticMutationRetry: false,

    requestLoggingEnabled: false,

    tokenLoggingEnabled: false,

    backendReachabilityVerified: false,

    backendAuthorizationVerified: false,

    realFinancialOperationsEnabled: false,

    errors: config.errors,
  };
}

// ==========================================
// 34. GLOBAL API ENGINE INTERFACE
// ==========================================

export const apiEngine = Object.freeze({
  request: apiRequest,

  authenticatedRequest,

  get: apiGet,

  head: apiHead,

  post: apiPost,

  put: apiPut,

  patch: apiPatch,

  delete: apiDelete,

  buildUrl: buildApiUrl,

  validateEndpoint:
    validateApiEndpoint,

  validateBackendUrl,

  createCancellation:
    createApiCancellation,

  checkHealth:
    checkBackendHealth,

  getBackendInfo,

  getConfigStatus:
    getApiConfigStatus,

  getNetworkStatus:
    getApiNetworkStatus,

  getStatus:
    getApiEngineStatus,

  isConfigured:
    isApiConfigured,
});

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED API COMMUNICATION ENGINE V1
// ==========================================

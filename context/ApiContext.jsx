
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL API CONTEXT
// VERSION 1.0
// ==========================================

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";

import {
  apiEngine,
  API_CONFIG,
  API_STATUS,
  normalizeApiError,
} from "@/lib/api-engine";

import {
  useAuth,
} from "@/context/AuthContext";

// ==========================================
// 01. GLOBAL API CONTEXT CONFIGURATION
// ==========================================

export const API_CONTEXT_CONFIG =
  Object.freeze({
    version: 1,

    healthCheckIntervalMs: 30000,

    healthCheckTimeoutMs: 5000,

    healthStaleAfterMs: 90000,

    maximumLatencyRecords: 30,

    maximumRequestRecords: 100,

    maximumConcurrentRequests: 12,

    refreshOnReconnect: true,

    refreshOnWindowFocus: true,

    foregroundMonitoringOnly: true,

    persistentRequestHistory: false,

    storeRequestPayloads: false,

    storeResponsePayloads: false,

    storeAuthenticationTokens: false,

    realFinancialOperationsEnabled: false,
  });

// ==========================================
// 02. GLOBAL API CONTEXT
// ==========================================

const ApiContext = createContext(null);

const INITIAL_HEALTH = Object.freeze({
  connected: false,

  status: API_STATUS.CONNECTING,

  latencyMs: null,

  checkedAt: null,

  service: null,

  error: null,

  databaseVerified: false,

  financialServicesVerified: false,
});

// ==========================================
// 03. STANDARD CONTEXT ERROR RESPONSE
// ==========================================

function createFailure(
  code,
  message,
  status = 0
) {
  return {
    success: false,

    data: null,

    error: {
      code,
      message,
      status,
      retryable: false,
      requestId: null,
    },

    metadata: {
      attempts: 0,
      durationMs: 0,
    },
  };
}

// ==========================================
// 04. REQUEST IDENTIFICATION
// ==========================================

let requestSequence = 0;

function createLocalRequestId() {
  if (
    typeof globalThis.crypto?.randomUUID ===
    "function"
  ) {
    return globalThis.crypto.randomUUID();
  }

  requestSequence += 1;

  return `spl-api-${Date.now()}-${requestSequence}`;
}

// ==========================================
// 05. LATENCY QUALITY CLASSIFICATION
// ==========================================

export function getLatencyQuality(
  latencyMs
) {
  if (
    typeof latencyMs !== "number" ||
    !Number.isFinite(latencyMs) ||
    latencyMs < 0
  ) {
    return "unknown";
  }

  if (latencyMs <= 150) {
    return "excellent";
  }

  if (latencyMs <= 400) {
    return "good";
  }

  if (latencyMs <= 1000) {
    return "moderate";
  }

  return "slow";
}

// ==========================================
// 06. LATENCY ANALYTICS
// ==========================================

function calculateLatencyStatistics(
  records
) {
  const values = records
    .map((record) => record.latencyMs)
    .filter(
      (value) =>
        Number.isFinite(value) &&
        value >= 0
    );

  if (!values.length) {
    return {
      count: 0,
      average: null,
      minimum: null,
      maximum: null,
      latest: null,
      median: null,
      quality: "unknown",
    };
  }

  const average =
    values.reduce(
      (total, value) => total + value,
      0
    ) / values.length;

  const sorted = [...values].sort(
    (a, b) => a - b
  );

  const middle =
    Math.floor(sorted.length / 2);

  const median =
    sorted.length % 2 === 0
      ? (
          sorted[middle - 1] +
          sorted[middle]
        ) / 2
      : sorted[middle];

  return {
    count: values.length,

    average: Math.round(average),

    minimum: Math.min(...values),

    maximum: Math.max(...values),

    latest: values[0],

    median: Math.round(median),

    quality: getLatencyQuality(average),
  };
}

// ==========================================
// 07. REQUEST HISTORY ANALYTICS
// ==========================================

function calculateRequestStatistics(
  records
) {
  const total = records.length;

  const successful = records.filter(
    (record) =>
      record.status === "success"
  ).length;

  const failed = records.filter(
    (record) =>
      record.status === "failed"
  ).length;

  const cancelled = records.filter(
    (record) =>
      record.status === "cancelled"
  ).length;

  const timedOut = records.filter(
    (record) =>
      record.errorCode ===
      "REQUEST_TIMEOUT"
  ).length;

  const completed =
    successful + failed;

  const durations = records
    .filter(
      (record) =>
        record.status === "success"
    )
    .map(
      (record) => record.durationMs
    )
    .filter(Number.isFinite);

  return {
    total,

    successful,

    failed,

    cancelled,

    timedOut,

    successRate:
      completed > 0
        ? Number(
            (
              successful /
              completed *
              100
            ).toFixed(2)
          )
        : null,

    averageDurationMs:
      durations.length > 0
        ? Math.round(
            durations.reduce(
              (sum, value) =>
                sum + value,
              0
            ) / durations.length
          )
        : null,

    totalAttempts:
      records.reduce(
        (sum, record) =>
          sum + record.attempts,
        0
      ),

    scope: "recent_session_requests",
  };
}

// ==========================================
// 08. GLOBAL API PROVIDER
// ==========================================

export function ApiProvider({
  children,
}) {
  const auth = useAuth();

  const [ready, setReady] =
    useState(false);

  const [online, setOnline] =
    useState(null);

  const [visible, setVisible] =
    useState(false);

  const [configuration, setConfiguration] =
    useState(
      () => apiEngine.getConfigStatus()
    );

  const [health, setHealth] =
    useState(INITIAL_HEALTH);

  const [checkingHealth, setCheckingHealth] =
    useState(false);

  const [monitoringEnabled, setMonitoringEnabled] =
    useState(true);

  const [latencyHistory, setLatencyHistory] =
    useState([]);

  const [requestHistory, setRequestHistory] =
    useState([]);

  const [activeRequests, setActiveRequests] =
    useState([]);

  const [backendInfo, setBackendInfo] =
    useState(null);

  const [loadingBackendInfo, setLoadingBackendInfo] =
    useState(false);

  const [lastSuccessfulHealthAt, setLastSuccessfulHealthAt] =
    useState(null);

  const [error, setError] =
    useState(null);

  const [clock, setClock] =
    useState(null);

  // ========================================
  // 09. INTERNAL REQUEST REFERENCES
  // ========================================

  const mountedRef = useRef(false);

  const authRef = useRef(auth);

  const identityRef = useRef(null);

  const identityVersionRef = useRef(0);

  const requestsRef = useRef(new Map());

  const healthControllerRef = useRef(null);

  const healthSequenceRef = useRef(0);

  const infoSequenceRef = useRef(0);

  const infoControllerRef = useRef(null);

  // ========================================
  // 10. AUTHENTICATION SYNCHRONIZATION
  // ========================================

  useEffect(() => {
    authRef.current = auth;
  }, [auth]);

  // ========================================
  // 11. BROWSER INITIALIZATION
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    setOnline(navigator.onLine);

    setVisible(
      document.visibilityState ===
      "visible"
    );

    setConfiguration(
      apiEngine.getConfigStatus()
    );

    setClock(Date.now());

    setReady(true);

    return () => {
      mountedRef.current = false;

      identityVersionRef.current += 1;

      healthSequenceRef.current += 1;

      infoSequenceRef.current += 1;

      healthControllerRef.current?.abort();

      infoControllerRef.current?.abort();

      healthControllerRef.current = null;

      infoControllerRef.current = null;

      for (
        const request of
        requestsRef.current.values()
      ) {
        request.controller.abort();
      }

      requestsRef.current.clear();
    };
  }, []);

  // ========================================
  // 12. ACTIVE REQUEST STATE
  //
  // Never expose request bodies, tokens,
  // query parameters or response payloads.
  // ========================================

  const synchronizeActiveRequests =
    useCallback(() => {
      if (!mountedRef.current) {
        return;
      }

      setActiveRequests(
        Array.from(
          requestsRef.current.values()
        ).map((request) => ({
          id: request.id,

          method: request.method,

          target: request.target,

          authenticated:
            request.authenticated,

          startedAt:
            request.startedAt,
        }))
      );
    }, []);

  // ========================================
  // 13. ACCOUNT ISOLATION
  // ========================================

  useEffect(() => {
    const identity =
      auth.hasVerifiedIdentity
        ? auth.userId ?? null
        : null;

    if (
      identityRef.current === identity
    ) {
      return;
    }

    identityRef.current = identity;

    identityVersionRef.current += 1;

    for (
      const [id, request] of
      requestsRef.current.entries()
    ) {
      if (request.authenticated) {
        request.controller.abort();

        requestsRef.current.delete(id);
      }
    }

    setRequestHistory([]);

    setError(null);

    synchronizeActiveRequests();

  }, [
    auth.userId,
    auth.hasVerifiedIdentity,
    synchronizeActiveRequests,
  ]);

  // ========================================
  // 14. CANCEL BACKEND HEALTH CHECK
  // ========================================

  const cancelHealthCheck =
    useCallback(() => {
      healthSequenceRef.current += 1;

      healthControllerRef.current?.abort();

      healthControllerRef.current = null;

      if (mountedRef.current) {
        setCheckingHealth(false);
      }
    }, []);

  // ========================================
  // 15. ADVANCED BACKEND HEALTH CHECK
  // ========================================

  const refreshHealth = useCallback(
    async ({
      force = false,
    } = {}) => {
      if (!mountedRef.current) {
        return null;
      }

      if (
        healthControllerRef.current &&
        !force
      ) {
        return null;
      }

      cancelHealthCheck();

      const config =
        apiEngine.getConfigStatus();

      setConfiguration(config);

      if (!config.configured) {
        const result = {
          ...INITIAL_HEALTH,

          status:
            API_STATUS.NOT_CONFIGURED,

          checkedAt: Date.now(),

          error: {
            code:
              "BACKEND_NOT_CONFIGURED",

            message:
              "Backend API is not configured.",
          },
        };

        setHealth(result);

        return result;
      }

      if (navigator.onLine === false) {
        const result = {
          ...INITIAL_HEALTH,

          status: API_STATUS.OFFLINE,

          checkedAt: Date.now(),

          error: {
            code: "NETWORK_OFFLINE",

            message:
              "Internet connection is unavailable.",
          },
        };

        setHealth(result);

        return result;
      }

      const controller =
        new AbortController();

      const sequence =
        ++healthSequenceRef.current;

      healthControllerRef.current =
        controller;

      setCheckingHealth(true);

      const isCurrent = () =>
        mountedRef.current &&
        sequence ===
          healthSequenceRef.current &&
        !controller.signal.aborted;

      try {
        const result =
          await apiEngine.checkHealth({
            signal: controller.signal,

            timeoutMs:
              API_CONTEXT_CONFIG
                .healthCheckTimeoutMs,
          });

        if (!isCurrent()) {
          return null;
        }

        setHealth(result);

        setClock(Date.now());

        if (result.connected) {
          setLastSuccessfulHealthAt(
            result.checkedAt
          );

          if (
            Number.isFinite(
              result.latencyMs
            )
          ) {
            setLatencyHistory(
              (previous) => [
                {
                  latencyMs:
                    result.latencyMs,

                  checkedAt:
                    result.checkedAt,
                },
                ...previous,
              ].slice(
                0,
                API_CONTEXT_CONFIG
                  .maximumLatencyRecords
              )
            );
          }
        }

        return result;

      } catch {
        if (!isCurrent()) {
          return null;
        }

        const result = {
          ...INITIAL_HEALTH,

          status:
            API_STATUS.UNAVAILABLE,

          checkedAt: Date.now(),

          error: {
            code: "HEALTH_CHECK_FAILED",

            message:
              "Unable to check backend health.",
          },
        };

        setHealth(result);

        return result;

      } finally {
        if (
          mountedRef.current &&
          sequence ===
            healthSequenceRef.current
        ) {
          healthControllerRef.current =
            null;

          setCheckingHealth(false);
        }
      }
    },
    [cancelHealthCheck]
  );

  // ========================================
  // 16. ONLINE / OFFLINE MONITORING
  // ========================================

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true);

      if (
        monitoringEnabled &&
        document.visibilityState ===
          "visible"
      ) {
        void refreshHealth({
          force: true,
        });
      }
    };

    const handleOffline = () => {
      setOnline(false);

      cancelHealthCheck();

      setHealth({
        ...INITIAL_HEALTH,

        status: API_STATUS.OFFLINE,

        checkedAt: Date.now(),

        error: {
          code: "NETWORK_OFFLINE",

          message:
            "Internet connection was lost.",
        },
      });
    };

    const handleVisibility = () => {
      const isVisible =
        document.visibilityState ===
        "visible";

      setVisible(isVisible);

      if (!isVisible) {
        cancelHealthCheck();

        return;
      }

      if (
        monitoringEnabled &&
        navigator.onLine
      ) {
        void refreshHealth();
      }
    };

    const handleFocus = () => {
      if (
        monitoringEnabled &&
        navigator.onLine &&
        document.visibilityState ===
          "visible"
      ) {
        void refreshHealth();
      }
    };

    window.addEventListener(
      "online",
      handleOnline
    );

    window.addEventListener(
      "offline",
      handleOffline
    );

    window.addEventListener(
      "focus",
      handleFocus
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    return () => {
      window.removeEventListener(
        "online",
        handleOnline
      );

      window.removeEventListener(
        "offline",
        handleOffline
      );

      window.removeEventListener(
        "focus",
        handleFocus
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, [
    monitoringEnabled,
    refreshHealth,
    cancelHealthCheck,
  ]);

  // ========================================
  // 17. AUTOMATIC HEALTH MONITORING
  // ========================================

  useEffect(() => {
    if (
      !ready ||
      !monitoringEnabled ||
      !visible ||
      online !== true
    ) {
      cancelHealthCheck();

      return;
    }

    void refreshHealth();

    const timer = setInterval(() => {
      if (
        navigator.onLine &&
        document.visibilityState ===
          "visible"
      ) {
        void refreshHealth();
      }
    },
    API_CONTEXT_CONFIG
      .healthCheckIntervalMs);

    return () => {
      clearInterval(timer);

      cancelHealthCheck();
    };
  }, [
    ready,
    monitoringEnabled,
    visible,
    online,
    refreshHealth,
    cancelHealthCheck,
  ]);

  // ========================================
  // 18. CONNECTION FRESHNESS CLOCK
  // ========================================

  useEffect(() => {
    if (!ready || !visible) {
      return;
    }

    setClock(Date.now());

    const timer = setInterval(() => {
      setClock(Date.now());
    }, 5000);

    return () => {
      clearInterval(timer);
    };
  }, [ready, visible]);

  // ========================================
  // 19. PRIVACY-SAFE REQUEST HISTORY
  // ========================================

  const recordRequest = useCallback(
    (request, result) => {
      if (!mountedRef.current) {
        return;
      }

      const cancelled =
        result.error?.code ===
        "REQUEST_CANCELLED";

      const record = {
        id: request.id,

        method: request.method,

        target: request.target,

        authenticated:
          request.authenticated,

        status: result.success
          ? "success"
          : cancelled
            ? "cancelled"
            : "failed",

        httpStatus:
          result.metadata?.status ??
          result.error?.status ??
          null,

        errorCode:
          result.error?.code ?? null,

        durationMs:
          result.metadata?.durationMs ??
          Date.now() -
            request.startedAt,

        attempts:
          result.metadata?.attempts ??
          0,

        startedAt:
          request.startedAt,

        completedAt: Date.now(),
      };

      setRequestHistory(
        (previous) => [
          record,
          ...previous,
        ].slice(
          0,
          API_CONTEXT_CONFIG
            .maximumRequestRecords
        )
      );
    },
    []
  );

  // ========================================
  // 20. CENTRALIZED REQUEST MANAGER
  // ========================================

  const request = useCallback(
    async (
      endpoint,
      options = {}
    ) => {
      if (!mountedRef.current) {
        return createFailure(
          "API_CONTEXT_NOT_READY",
          "API services are initializing."
        );
      }

      const authenticated =
        options.authenticated === true;

      const currentAuth =
        authRef.current;

      const ownerId =
        authenticated
          ? currentAuth.userId
          : null;

      const identityVersion =
        identityVersionRef.current;

      if (
        authenticated &&
        (
          !currentAuth
            .hasVerifiedIdentity ||
          !ownerId
        )
      ) {
        return createFailure(
          "AUTHENTICATION_REQUIRED",
          "A verified account session is required.",
          401
        );
      }

      if (
        requestsRef.current.size >=
        API_CONTEXT_CONFIG
          .maximumConcurrentRequests
      ) {
        return createFailure(
          "REQUEST_LIMIT_REACHED",
          "Too many active requests. Please wait.",
          429
        );
      }

      if (options.signal?.aborted) {
        return createFailure(
          "REQUEST_CANCELLED",
          "API request was cancelled."
        );
      }

      const controller =
        new AbortController();

      const id =
        createLocalRequestId();

      const method =
        String(
          options.method ?? "GET"
        ).toUpperCase();

      const target =
        options.target ?? "backend";

      const externalSignal =
        options.signal;

      const handleAbort = () => {
        controller.abort();
      };

      externalSignal?.addEventListener(
        "abort",
        handleAbort,
        { once: true }
      );

      const activeRequest = {
        id,

        method,

        target,

        authenticated,

        controller,

        startedAt: Date.now(),
      };

      requestsRef.current.set(
        id,
        activeRequest
      );

      synchronizeActiveRequests();

      const identityIsCurrent = () =>
        identityVersion ===
          identityVersionRef.current &&
        (
          !authenticated ||
          (
            authRef.current
              .hasVerifiedIdentity &&
            authRef.current.userId ===
              ownerId
          )
        );

      try {
        const result =
          await apiEngine.request(
            endpoint,
            {
              ...options,

              authenticated,

              signal:
                controller.signal,
            }
          );

        if (
          !mountedRef.current ||
          controller.signal.aborted ||
          (
            authenticated &&
            !identityIsCurrent()
          )
        ) {
          return createFailure(
            "REQUEST_CANCELLED",
            "The request is no longer active."
          );
        }

        if (identityIsCurrent()) {
          recordRequest(
            activeRequest,
            result
          );

          if (
            !result.success &&
            options.silent !== true &&
            result.error?.code !==
              "REQUEST_CANCELLED"
          ) {
            setError(result.error);
          }
        }

        return result;

      } catch (requestError) {
        if (
          !mountedRef.current ||
          controller.signal.aborted ||
          (
            authenticated &&
            !identityIsCurrent()
          )
        ) {
          return createFailure(
            "REQUEST_CANCELLED",
            "API request was cancelled."
          );
        }

        const result = {
          success: false,

          data: null,

          error:
            normalizeApiError(
              requestError
            ),

          metadata: {
            attempts: 0,

            durationMs:
              Date.now() -
              activeRequest.startedAt,
          },
        };

        if (identityIsCurrent()) {
          recordRequest(
            activeRequest,
            result
          );

          if (
            options.silent !== true
          ) {
            setError(result.error);
          }
        }

        return result;

      } finally {
        externalSignal?.removeEventListener(
          "abort",
          handleAbort
        );

        requestsRef.current.delete(id);

        synchronizeActiveRequests();
      }
    },
    [
      synchronizeActiveRequests,
      recordRequest,
    ]
  );

  // ========================================
  // 21. AUTHENTICATED REQUEST HELPER
  // ========================================

  const authenticatedRequest =
    useCallback(
      (endpoint, options = {}) =>
        request(endpoint, {
          ...options,

          authenticated: true,
        }),
      [request]
    );

  // ========================================
  // 22. HTTP METHOD HELPERS
  // ========================================

  const get = useCallback(
    (endpoint, options = {}) =>
      request(endpoint, {
        ...options,
        method: "GET",
      }),
    [request]
  );

  const head = useCallback(
    (endpoint, options = {}) =>
      request(endpoint, {
        ...options,
        method: "HEAD",
      }),
    [request]
  );

  const post = useCallback(
    (endpoint, body, options = {}) =>
      request(endpoint, {
        ...options,
        method: "POST",
        body,
        retries: 0,
      }),
    [request]
  );

  const put = useCallback(
    (endpoint, body, options = {}) =>
      request(endpoint, {
        ...options,
        method: "PUT",
        body,
        retries: 0,
      }),
    [request]
  );

  const patch = useCallback(
    (endpoint, body, options = {}) =>
      request(endpoint, {
        ...options,
        method: "PATCH",
        body,
        retries: 0,
      }),
    [request]
  );

  const remove = useCallback(
    (endpoint, options = {}) =>
      request(endpoint, {
        ...options,
        method: "DELETE",
        retries: 0,
      }),
    [request]
  );

  // ========================================
  // 23. INDIVIDUAL REQUEST CANCELLATION
  // ========================================

  const cancelRequest = useCallback(
    (id) => {
      const active =
        requestsRef.current.get(id);

      if (!active) {
        return false;
      }

      active.controller.abort();

      return true;
    },
    []
  );

  // ========================================
  // 24. CANCEL ALL ACTIVE REQUESTS
  // ========================================

  const cancelAllRequests =
    useCallback(
      ({
        authenticatedOnly = false,
      } = {}) => {
        let count = 0;

        for (
          const active of
          requestsRef.current.values()
        ) {
          if (
            authenticatedOnly &&
            !active.authenticated
          ) {
            continue;
          }

          if (
            !active.controller.signal
              .aborted
          ) {
            active.controller.abort();

            count += 1;
          }
        }

        return count;
      },
      []
    );

  // ========================================
  // 25. BACKEND APPLICATION INFORMATION
  // ========================================

  const refreshBackendInfo =
    useCallback(async () => {
      if (!mountedRef.current) {
        return createFailure(
          "API_CONTEXT_NOT_READY",
          "API services are initializing."
        );
      }

      infoControllerRef.current?.abort();

      const controller =
        new AbortController();

      infoControllerRef.current =
        controller;

      const sequence =
        ++infoSequenceRef.current;

      setLoadingBackendInfo(true);

      const isCurrent = () =>
        mountedRef.current &&
        sequence ===
          infoSequenceRef.current &&
        !controller.signal.aborted;

      try {
        const result =
          await apiEngine.getBackendInfo({
            timeoutMs: 10000,

            retries: 0,

            signal: controller.signal,
          });

        if (!isCurrent()) {
          return createFailure(
            "REQUEST_CANCELLED",
            "Backend information request was cancelled."
          );
        }

        if (!result.success) {
          setBackendInfo(null);

          setError(result.error);

          return result;
        }

        const data = result.data;

        if (
          !data ||
          typeof data.application !==
            "string" ||
          typeof data.version !==
            "string"
        ) {
          const failure = createFailure(
            "INVALID_BACKEND_INFO",
            "Unexpected backend information."
          );

          setBackendInfo(null);

          setError(failure.error);

          return failure;
        }

        // Store only expected public fields.

        const information = {
          application:
            data.application.slice(0, 100),

          version:
            data.version.slice(0, 40),

          markets:
            Array.isArray(data.markets)
              ? data.markets.filter(
                  (market) =>
                    market === "crypto" ||
                    market === "forex"
                )
              : [],

          defaultCurrency:
            typeof data.default_currency ===
              "string"
              ? data.default_currency
                  .slice(0, 10)
              : null,

          tradingMode:
            typeof data.trading_mode ===
              "string"
              ? data.trading_mode
                  .slice(0, 40)
              : null,

          marketDataMode:
            typeof data.market_data_mode ===
              "string"
              ? data.market_data_mode
                  .slice(0, 40)
              : null,

          walletMode:
            typeof data.wallet_mode ===
              "string"
              ? data.wallet_mode
                  .slice(0, 40)
              : null,

          reportedRealTradingEnabled:
            data.real_trading_enabled ===
            true,

          reportedRealDepositsEnabled:
            data.real_deposits_enabled ===
            true,

          reportedRealWithdrawalsEnabled:
            data.real_withdrawals_enabled ===
            true,

          fetchedAt: Date.now(),

          authorizationVerified: false,
        };

        setBackendInfo(information);

        return {
          ...result,

          data: information,
        };

      } catch (requestError) {
        if (!isCurrent()) {
          return createFailure(
            "REQUEST_CANCELLED",
            "Backend information request was cancelled."
          );
        }

        const failure = {
          success: false,

          data: null,

          error:
            normalizeApiError(
              requestError
            ),
        };

        setBackendInfo(null);

        setError(failure.error);

        return failure;

      } finally {
        if (
          mountedRef.current &&
          sequence ===
            infoSequenceRef.current
        ) {
          infoControllerRef.current =
            null;

          setLoadingBackendInfo(false);
        }
      }
    }, []);

  // ========================================
  // 26. ERROR MANAGEMENT
  // ========================================

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // ========================================
  // 27. LOCAL DIAGNOSTICS MANAGEMENT
  // ========================================

  const clearRequestHistory =
    useCallback(() => {
      setRequestHistory([]);
    }, []);

  const clearLatencyHistory =
    useCallback(() => {
      setLatencyHistory([]);
    }, []);

  const resetDiagnostics =
    useCallback(() => {
      setRequestHistory([]);

      setLatencyHistory([]);

      setError(null);
    }, []);

  // ========================================
  // 28. DERIVED LATENCY STATISTICS
  // ========================================

  const latencyStatistics = useMemo(
    () =>
      calculateLatencyStatistics(
        latencyHistory
      ),
    [latencyHistory]
  );

  // ========================================
  // 29. DERIVED REQUEST STATISTICS
  // ========================================

  const requestStatistics = useMemo(
    () =>
      calculateRequestStatistics(
        requestHistory
      ),
    [requestHistory]
  );

  // ========================================
  // 30. CONNECTION FRESHNESS
  // ========================================

  const healthAgeMs =
    health.checkedAt !== null &&
    clock !== null
      ? Math.max(
          0,
          clock - health.checkedAt
        )
      : null;

  const healthStale =
    healthAgeMs === null ||
    healthAgeMs >
      API_CONTEXT_CONFIG
        .healthStaleAfterMs;

  // ========================================
  // 31. GLOBAL CONNECTION STATUS
  // ========================================

  const connectionStatus =
    !ready
      ? API_STATUS.CONNECTING
      : !configuration.configured
        ? API_STATUS.NOT_CONFIGURED
        : online === false
          ? API_STATUS.OFFLINE
          : checkingHealth &&
            !health.connected
            ? API_STATUS.CONNECTING
            : health.connected &&
              healthStale
              ? "stale"
              : health.status;

  const connected =
    ready &&
    online === true &&
    configuration.configured &&
    health.connected &&
    !healthStale;

  const latencyMs =
    connected
      ? health.latencyMs
      : null;

  const latencyQuality =
    getLatencyQuality(latencyMs);

  const connectionLabel =
    connectionStatus ===
      API_STATUS.CONNECTED
      ? "Backend connected"
      : connectionStatus ===
          API_STATUS.CONNECTING
        ? "Checking connection"
        : connectionStatus ===
            API_STATUS.OFFLINE
          ? "Internet offline"
          : connectionStatus ===
              API_STATUS.NOT_CONFIGURED
            ? "Backend not configured"
            : connectionStatus ===
                API_STATUS.UNAUTHORIZED
              ? "Access restricted"
              : connectionStatus ===
                  "stale"
                ? "Connection check outdated"
                : "Backend unavailable";

  // ========================================
  // 32. GLOBAL API ENGINE STATUS
  // ========================================

  const engineStatus = {
    ...apiEngine.getStatus(),

    backendReachabilityVerified:
      connected,

    backendAuthorizationVerified: false,

    databaseVerified: false,

    financialServicesVerified: false,

    realFinancialOperationsEnabled: false,
  };

  // ========================================
  // 33. GLOBAL API CONTEXT INTERFACE
  // ========================================

  const value = {
    // Initialization

    ready,

    configured:
      configuration.configured,

    configuration,

    // Network state

    online,

    visible,

    connected,

    connectionStatus,

    connectionLabel,

    // Backend health

    health,

    checkingHealth,

    healthError:
      health.error,

    healthAgeMs,

    healthStale,

    lastHealthCheckAt:
      health.checkedAt,

    lastSuccessfulHealthAt,

    refreshHealth,

    cancelHealthCheck,

    // Automatic monitoring

    monitoringEnabled,

    setMonitoringEnabled,

    monitoringIntervalMs:
      API_CONTEXT_CONFIG
        .healthCheckIntervalMs,

    // Latency management

    latencyMs,

    latencyQuality,

    latencyHistory,

    latencyStatistics,

    clearLatencyHistory,

    // Backend information

    backendInfo,

    loadingBackendInfo,

    refreshBackendInfo,

    // Request methods

    request,

    authenticatedRequest,

    get,

    head,

    post,

    put,

    patch,

    delete: remove,

    // Request management

    activeRequests,

    activeRequestCount:
      activeRequests.length,

    isRequesting:
      activeRequests.length > 0,

    cancelRequest,

    cancelAllRequests,

    createCancellation:
      apiEngine.createCancellation,

    // Request diagnostics

    requestHistory,

    requestStatistics,

    clearRequestHistory,

    resetDiagnostics,

    // Error state

    error,

    clearError,

    // Authentication availability

    authenticatedRequestsAvailable:
      auth.hasVerifiedIdentity === true &&
      Boolean(auth.userId),

    // Engine configuration

    config: API_CONFIG,

    contextConfig:
      API_CONTEXT_CONFIG,

    engineStatus,

    // Explicit development limitations

    databaseVerified: false,

    financialServicesVerified: false,

    backendAuthorizationVerified: false,

    realFinancialOperationsEnabled: false,

    backgroundMonitoringEnabled: false,

    persistentRequestHistory: false,
  };

  return (
    <ApiContext.Provider value={value}>
      {children}
    </ApiContext.Provider>
  );
}

// ==========================================
// 34. PRIMARY GLOBAL API HOOK
// ==========================================

export function useApi() {
  const context =
    useContext(ApiContext);

  if (!context) {
    throw new Error(
      "useApi must be used inside ApiProvider."
    );
  }

  return context;
}

// ==========================================
// 35. API CONNECTION HOOK
// ==========================================

export function useApiConnection() {
  const api = useApi();

  return {
    ready: api.ready,

    configured: api.configured,

    online: api.online,

    connected: api.connected,

    status: api.connectionStatus,

    label: api.connectionLabel,

    checking: api.checkingHealth,

    stale: api.healthStale,

    latencyMs: api.latencyMs,

    latencyQuality:
      api.latencyQuality,

    lastCheckedAt:
      api.lastHealthCheckAt,

    lastSuccessfulAt:
      api.lastSuccessfulHealthAt,

    error: api.healthError,

    refresh: api.refreshHealth,
  };
}

// ==========================================
// 36. GLOBAL REQUEST HOOK
// ==========================================

export function useApiRequest() {
  const api = useApi();

  return {
    request: api.request,

    authenticatedRequest:
      api.authenticatedRequest,

    get: api.get,

    head: api.head,

    post: api.post,

    put: api.put,

    patch: api.patch,

    delete: api.delete,

    loading: api.isRequesting,

    error: api.error,

    clearError: api.clearError,

    createCancellation:
      api.createCancellation,

    authenticatedRequestsAvailable:
      api.authenticatedRequestsAvailable,
  };
}

// ==========================================
// 37. API LATENCY ANALYTICS HOOK
// ==========================================

export function useApiLatency() {
  const api = useApi();

  return {
    latencyMs: api.latencyMs,

    quality: api.latencyQuality,

    history: api.latencyHistory,

    statistics:
      api.latencyStatistics,

    clear: api.clearLatencyHistory,

    refresh: api.refreshHealth,
  };
}

// ==========================================
// 38. API MONITORING HOOK
// ==========================================

export function useApiMonitoring() {
  const api = useApi();

  return {
    enabled:
      api.monitoringEnabled,

    setEnabled:
      api.setMonitoringEnabled,

    intervalMs:
      api.monitoringIntervalMs,

    checking:
      api.checkingHealth,

    health: api.health,

    refresh:
      api.refreshHealth,

    cancel:
      api.cancelHealthCheck,

    foregroundOnly: true,
  };
}

// ==========================================
// 39. ACTIVE REQUEST MANAGEMENT HOOK
// ==========================================

export function useActiveApiRequests() {
  const api = useApi();

  return {
    requests:
      api.activeRequests,

    count:
      api.activeRequestCount,

    loading:
      api.isRequesting,

    cancel:
      api.cancelRequest,

    cancelAll:
      api.cancelAllRequests,
  };
}

// ==========================================
// 40. API DIAGNOSTICS HOOK
// ==========================================

export function useApiDiagnostics() {
  const api = useApi();

  return {
    history:
      api.requestHistory,

    statistics:
      api.requestStatistics,

    latencyStatistics:
      api.latencyStatistics,

    error: api.error,

    clearError:
      api.clearError,

    clearHistory:
      api.clearRequestHistory,

    reset:
      api.resetDiagnostics,

    engineStatus:
      api.engineStatus,

    persistent: false,

    authoritativeAuditLog: false,
  };
}

// ==========================================
// 41. BACKEND INFORMATION HOOK
// ==========================================

export function useBackendInfo() {
  const api = useApi();

  return {
    information:
      api.backendInfo,

    loading:
      api.loadingBackendInfo,

    refresh:
      api.refreshBackendInfo,

    connected:
      api.connected,

    configured:
      api.configured,

    authorizationVerified: false,

    databaseVerified: false,
  };
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL API CONTEXT V1
// ==========================================

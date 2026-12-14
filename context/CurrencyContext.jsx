
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL CURRENCY CONTEXT
// VERSION 1.0
// ==========================================

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import {
  CURRENCY_CONFIG,
  SUPPORTED_CURRENCIES,
  getCurrencyInfo,
  normalizeCurrency,
  createRateSnapshot,
  createSampleRateSnapshot,
  validateRateSnapshot,
  getRateStatus,
  getAvailableCurrencies,
  getMissingCurrencies,
  getExchangeRate,
  convertCurrency,
  tryConvertCurrency,
  convertAndFormat,
  getDisplayAmount,
  formatMoney,
  formatForexPrice,
  convertWalletBalances,
  convertTransactionAmount,
  calculateMultiCurrencyTotal,
  serializeRateSnapshot,
  deserializeRateSnapshot,
  shouldRefreshRates,
} from "@/lib/currency-engine";

// ==========================================
// 01. GLOBAL CONFIGURATION
// ==========================================

export const CURRENCY_CONTEXT_CONFIG =
  Object.freeze({
    baseCurrency: "USD",

    storageKey:
      "spl_tradex_pro_exchange_rates_v1",

    defaultMode: "sample",

    apiEndpoint:
      "/api/currency/rates",

    requestTimeoutMs: 12000,

    refreshIntervalMs:
      CURRENCY_CONFIG.refreshIntervalMs,

    statusCheckIntervalMs: 15000,

    retryIntervalMs: 60000,

    maximumCacheAgeMs:
      24 * 60 * 60 * 1000,
  });

// ==========================================
// 02. CONTEXT INITIALIZATION
// ==========================================

const CurrencyContext =
  createContext(null);

// ==========================================
// 03. ERROR NORMALIZATION
// ==========================================

function normalizeError(error) {
  return {
    code:
      error?.code ??
      "CURRENCY_ERROR",

    message:
      error?.message ??
      "Currency operation failed.",
  };
}

// ==========================================
// 04. REQUEST ERROR HELPER
// ==========================================

function createError(code, message) {
  const error = new Error(message);

  error.code = code;

  return error;
}

// ==========================================
// 05. CACHE VALIDATION
// ==========================================

function isCacheUsable(snapshot) {
  if (!snapshot) return false;

  try {
    const data =
      validateRateSnapshot(snapshot);

    if (
      !["live", "cached"].includes(
        data.source
      )
    ) {
      return false;
    }

    const age =
      Date.now() - data.timestamp;

    return (
      age >=
        -CURRENCY_CONFIG.maximumFutureOffsetMs &&
      age <=
        CURRENCY_CONTEXT_CONFIG.maximumCacheAgeMs
    );
  } catch {
    return false;
  }
}

// ==========================================
// 06. READ EXCHANGE RATE CACHE
// ==========================================

function readRateCache() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const serialized =
      window.localStorage.getItem(
        CURRENCY_CONTEXT_CONFIG.storageKey
      );

    if (!serialized) return null;

    const snapshot =
      deserializeRateSnapshot(
        serialized
      );

    if (!isCacheUsable(snapshot)) {
      return null;
    }

    return createRateSnapshot({
      ...snapshot,

      source: "cached",
    });
  } catch {
    return null;
  }
}

// ==========================================
// 07. SAVE EXCHANGE RATE CACHE
// ==========================================

function writeRateCache(snapshot) {
  if (typeof window === "undefined") {
    return false;
  }

  if (!isCacheUsable(snapshot)) {
    return false;
  }

  try {
    window.localStorage.setItem(
      CURRENCY_CONTEXT_CONFIG.storageKey,

      serializeRateSnapshot(snapshot)
    );

    return true;
  } catch {
    return false;
  }
}

// ==========================================
// 08. CLEAR EXCHANGE RATE CACHE
// ==========================================

function removeRateCache() {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    window.localStorage.removeItem(
      CURRENCY_CONTEXT_CONFIG.storageKey
    );

    return true;
  } catch {
    return false;
  }
}

// ==========================================
// 09. LIVE API RESPONSE VALIDATION
// ==========================================

function normalizeProviderResponse(payload) {
  if (
    !payload ||
    typeof payload !== "object"
  ) {
    throw createError(
      "INVALID_RESPONSE",

      "Invalid exchange rate response."
    );
  }

  if (payload.success === false) {
    throw createError(
      "PROVIDER_ERROR",

      "Exchange rate provider rejected the request."
    );
  }

  const data =
    payload.data ?? payload;

  if (
    !data ||
    data.source !== "live" ||
    data.synthetic === true
  ) {
    throw createError(
      "INVALID_RATE_SOURCE",

      "Verified live rate data is required."
    );
  }

  const snapshot =
    createRateSnapshot({
      base: data.base,

      rates: data.rates,

      source: "live",

      provider: data.provider,

      timestamp: data.timestamp,

      staleAfterMs:
        CURRENCY_CONFIG.staleAfterMs,
    });

  const status =
    getRateStatus(snapshot);

  if (!status.usable) {
    throw createError(
      "EXPIRED_PROVIDER_RATES",

      "Provider returned expired exchange rates."
    );
  }

  return snapshot;
}

// ==========================================
// 10. EXCHANGE RATE API CLIENT
// ==========================================

async function fetchExchangeRates(
  endpoint,
  signal
) {
  const response = await fetch(
    endpoint,
    {
      method: "GET",

      headers: {
        Accept: "application/json",
      },

      cache: "no-store",

      credentials: "same-origin",

      signal,
    }
  );

  if (!response.ok) {
    throw createError(
      "RATE_REQUEST_FAILED",

      `Exchange rate request failed (${response.status}).`
    );
  }

  const payload =
    await response.json();

  return normalizeProviderResponse(
    payload
  );
}

// ==========================================
// 11. GLOBAL CURRENCY PROVIDER
// ==========================================

export function CurrencyProvider({
  children,

  mode =
    CURRENCY_CONTEXT_CONFIG.defaultMode,

  endpoint =
    CURRENCY_CONTEXT_CONFIG.apiEndpoint,
}) {
  const {
    preferences,

    setCurrency,

    ready: preferencesReady,
  } = useAppPreferences();

  // ========================================
  // 12. PROVIDER MODE
  // ========================================

  const activeMode =
    mode === "live"
      ? "live"
      : "sample";

  const currency =
    normalizeCurrency(
      preferences.currency
    );

  const privacyMode =
    preferences.privacyMode;

  // ========================================
  // 13. PROVIDER STATE
  // ========================================

  const [snapshot, setSnapshot] =
    useState(null);

  const [initialized, setInitialized] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState(null);

  const [online, setOnline] =
    useState(true);

  const [
    cacheAvailable,
    setCacheAvailable,
  ] = useState(false);

  const [
    lastAttemptAt,
    setLastAttemptAt,
  ] = useState(null);

  const [
    lastSuccessfulRefreshAt,
    setLastSuccessfulRefreshAt,
  ] = useState(null);

  const [clock, setClock] =
    useState(0);

  // ========================================
  // 14. PROVIDER REFERENCES
  // ========================================

  const mountedRef =
    useRef(false);

  const snapshotRef =
    useRef(null);

  const requestRef =
    useRef(null);

  const lastAttemptRef =
    useRef(0);

  // ========================================
  // 15. SNAPSHOT CONTROLLER
  // ========================================

  const applySnapshot = useCallback(
    (nextSnapshot) => {
      snapshotRef.current =
        nextSnapshot;

      if (mountedRef.current) {
        setSnapshot(nextSnapshot);

        setClock(Date.now());
      }
    },
    []
  );

  // ========================================
  // 16. CANCEL ACTIVE REQUEST
  // ========================================

  const cancelRefresh = useCallback(
    () => {
      const activeRequest =
        requestRef.current;

      if (activeRequest) {
        requestRef.current = null;

        activeRequest.controller.abort();
      }

      if (mountedRef.current) {
        setLoading(false);
      }
    },
    []
  );

  // ========================================
  // 17. ADVANCED REFRESH CONTROLLER
  // ========================================

  const refreshRates = useCallback(
    async ({
      force = false,
    } = {}) => {
      if (!mountedRef.current) {
        return {
          success: false,

          reason: "provider_unmounted",
        };
      }

      // Sample mode never requests
      // external live exchange rates.

      if (activeMode === "sample") {
        const sample =
          createSampleRateSnapshot();

        applySnapshot(sample);

        setError(null);

        return {
          success: true,

          source: "sample",

          snapshot: sample,
        };
      }

      // Reuse an active request.

      if (requestRef.current) {
        return requestRef.current.promise;
      }

      // Avoid unnecessary requests.

      if (
        !force &&
        !shouldRefreshRates(
          snapshotRef.current
        )
      ) {
        return {
          success: true,

          skipped: true,

          snapshot:
            snapshotRef.current,
        };
      }

      if (
        typeof navigator !== "undefined" &&
        navigator.onLine === false
      ) {
        setOnline(false);

        const offlineError = {
          code: "OFFLINE",

          message:
            "Internet connection is unavailable.",
        };

        setError(offlineError);

        return {
          success: false,

          error: offlineError,
        };
      }

      const now = Date.now();

      if (
        !force &&
        now - lastAttemptRef.current <
          CURRENCY_CONTEXT_CONFIG.retryIntervalMs
      ) {
        return {
          success: false,

          skipped: true,

          reason: "retry_cooldown",
        };
      }

      lastAttemptRef.current = now;

      setLastAttemptAt(now);

      setLoading(true);

      setError(null);

      const controller =
        new AbortController();

      const request = {
        controller,

        promise: null,
      };

      requestRef.current = request;

      let timedOut = false;

      const timeout = setTimeout(
        () => {
          timedOut = true;

          controller.abort();
        },

        CURRENCY_CONTEXT_CONFIG.requestTimeoutMs
      );

      const isCurrentRequest = () =>
        mountedRef.current &&
        requestRef.current === request;

      request.promise = (async () => {
        try {
          const nextSnapshot =
            await fetchExchangeRates(
              endpoint,

              controller.signal
            );

          if (
            !isCurrentRequest() ||
            controller.signal.aborted
          ) {
            return {
              success: false,

              reason: "cancelled",
            };
          }

          applySnapshot(nextSnapshot);

          setCacheAvailable(
            writeRateCache(nextSnapshot)
          );

          setLastSuccessfulRefreshAt(
            Date.now()
          );

          setError(null);

          return {
            success: true,

            source: "live",

            snapshot: nextSnapshot,
          };
        } catch (requestError) {
          if (!isCurrentRequest()) {
            return {
              success: false,

              reason: "cancelled",
            };
          }

          const normalizedError =
            timedOut
              ? {
                  code: "REQUEST_TIMEOUT",

                  message:
                    "Exchange rate request timed out.",
                }
              : normalizeError(
                  requestError
                );

          setError(normalizedError);

          // Preserve the last known snapshot.
          // Stale rates remain restricted.

          return {
            success: false,

            error: normalizedError,
          };
        } finally {
          clearTimeout(timeout);

          if (
            requestRef.current === request
          ) {
            requestRef.current = null;

            if (mountedRef.current) {
              setLoading(false);
            }
          }
        }
      })();

      return request.promise;
    },
    [
      activeMode,

      endpoint,

      applySnapshot,
    ]
  );

  // ========================================
  // 18. PROVIDER INITIALIZATION
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    lastAttemptRef.current = 0;

    setInitialized(false);

    setError(null);

    setClock(Date.now());

    setOnline(
      navigator.onLine !== false
    );

    setLastAttemptAt(null);

    setLastSuccessfulRefreshAt(null);

    if (activeMode === "sample") {
      applySnapshot(
        createSampleRateSnapshot()
      );

      setCacheAvailable(false);
    } else {
      const cached =
        readRateCache();

      applySnapshot(cached);

      setCacheAvailable(
        Boolean(cached)
      );
    }

    setInitialized(true);

    if (activeMode === "live") {
      void refreshRates();
    }

    return () => {
      mountedRef.current = false;

      const request =
        requestRef.current;

      requestRef.current = null;

      request?.controller.abort();
    };
  }, [
    activeMode,

    endpoint,

    applySnapshot,

    refreshRates,
  ]);

  // ========================================
  // 19. ONLINE / OFFLINE MONITOR
  // ========================================

  useEffect(() => {
    function handleOnline() {
      setOnline(true);

      setClock(Date.now());

      if (activeMode === "live") {
        void refreshRates({
          force: true,
        });
      }
    }

    function handleOffline() {
      setOnline(false);

      setClock(Date.now());

      if (activeMode === "live") {
        cancelRefresh();

        setError({
          code: "OFFLINE",

          message:
            "Internet connection is unavailable.",
        });
      }
    }

    window.addEventListener(
      "online",
      handleOnline
    );

    window.addEventListener(
      "offline",
      handleOffline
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
    };
  }, [
    activeMode,

    refreshRates,

    cancelRefresh,
  ]);

  // ========================================
  // 20. AUTOMATIC REFRESH ENGINE
  // ========================================

  useEffect(() => {
    if (
      !initialized ||
      activeMode !== "live"
    ) {
      return;
    }

    function checkRates() {
      setClock(Date.now());

      if (
        document.visibilityState !==
          "visible" ||
        navigator.onLine === false
      ) {
        return;
      }

      if (
        shouldRefreshRates(
          snapshotRef.current
        )
      ) {
        void refreshRates();
      }
    }

    const interval = setInterval(
      checkRates,

      CURRENCY_CONTEXT_CONFIG.retryIntervalMs
    );

    document.addEventListener(
      "visibilitychange",

      checkRates
    );

    return () => {
      clearInterval(interval);

      document.removeEventListener(
        "visibilitychange",

        checkRates
      );
    };
  }, [
    initialized,

    activeMode,

    refreshRates,
  ]);

  // ========================================
  // 21. RATE FRESHNESS MONITOR
  // ========================================

  useEffect(() => {
    if (!initialized) return;

    const interval = setInterval(
      () => {
        setClock(Date.now());
      },

      CURRENCY_CONTEXT_CONFIG.statusCheckIntervalMs
    );

    return () => {
      clearInterval(interval);
    };
  }, [initialized]);

  // ========================================
  // 22. MULTI-TAB CACHE SYNCHRONIZATION
  // ========================================

  useEffect(() => {
    if (activeMode !== "live") {
      return;
    }

    function handleStorage(event) {
      if (
        event.key !==
        CURRENCY_CONTEXT_CONFIG.storageKey
      ) {
        return;
      }

      if (!event.newValue) {
        setCacheAvailable(false);

        return;
      }

      const cached =
        readRateCache();

      if (!cached) return;

      setCacheAvailable(true);

      const current =
        snapshotRef.current;

      if (
        !current ||
        cached.timestamp >
          current.timestamp
      ) {
        applySnapshot(cached);
      }
    }

    window.addEventListener(
      "storage",

      handleStorage
    );

    return () => {
      window.removeEventListener(
        "storage",

        handleStorage
      );
    };
  }, [
    activeMode,

    applySnapshot,
  ]);

  // ========================================
  // 23. RATE STATUS
  // ========================================

  const rateStatus = useMemo(
    () =>
      getRateStatus(
        snapshot,

        clock || Date.now()
      ),
    [
      snapshot,

      clock,
    ]
  );

  const availableCurrencies =
    useMemo(
      () =>
        getAvailableCurrencies(
          snapshot
        ),

      [snapshot]
    );

  const missingCurrencies =
    useMemo(
      () =>
        getMissingCurrencies(
          snapshot
        ),

      [snapshot]
    );

  const activeCurrency =
    useMemo(
      () =>
        getCurrencyInfo(currency),

      [currency]
    );

  const ready =
    initialized &&
    preferencesReady;

  // ========================================
  // 24. CONVERSION POLICY
  //
  // Sample rates are permitted only
  // in explicitly selected sample mode.
  //
  // Stale, manual and historical rates
  // are not accepted for current values.
  // ========================================

  const conversionPolicy =
    useMemo(
      () => ({
        allowSample:
          activeMode === "sample",

        allowStale: false,

        allowManual: false,

        allowHistorical: false,
      }),

      [activeMode]
    );

  // ========================================
  // 25. SAFE CURRENCY SELECTION
  // ========================================

  const changeCurrency =
    useCallback(
      (nextCurrency) => {
        try {
          const normalized =
            normalizeCurrency(
              nextCurrency
            );

          setCurrency(normalized);

          return true;
        } catch {
          return false;
        }
      },

      [setCurrency]
    );

  // ========================================
  // 26. EXCHANGE RATE LOOKUP
  // ========================================

  const getRate = useCallback(
    (
      fromCurrency = "USD",

      toCurrency = currency
    ) =>
      getExchangeRate(
        fromCurrency,

        toCurrency,

        snapshot,

        conversionPolicy
      ),

    [
      currency,

      snapshot,

      conversionPolicy,
    ]
  );

  // ========================================
  // 27. GLOBAL CONVERSION CONTROLLER
  // ========================================

  const convert = useCallback(
    (
      amount,

      fromCurrency = "USD",

      toCurrency = currency,

      options = {}
    ) =>
      convertCurrency(
        amount,

        fromCurrency,

        toCurrency,

        snapshot,

        {
          ...options,

          ...conversionPolicy,
        }
      ),

    [
      currency,

      snapshot,

      conversionPolicy,
    ]
  );

  // ========================================
  // 28. SAFE CONVERSION CONTROLLER
  // ========================================

  const tryConvert = useCallback(
    (
      amount,

      fromCurrency = "USD",

      toCurrency = currency,

      options = {}
    ) =>
      tryConvertCurrency(
        amount,

        fromCurrency,

        toCurrency,

        snapshot,

        {
          ...options,

          ...conversionPolicy,
        }
      ),

    [
      currency,

      snapshot,

      conversionPolicy,
    ]
  );

  // ========================================
  // 29. ORIGINAL CURRENCY FORMATTING
  //
  // Does not perform conversion.
  // ========================================

  const formatOriginalAmount =
    useCallback(
      (
        amount,

        originalCurrency = "USD",

        options = {}
      ) =>
        formatMoney(
          amount,

          originalCurrency,

          {
            ...options,

            privacyMode:
              privacyMode ||
              options.privacyMode === true,
          }
        ),

      [privacyMode]
    );

  // ========================================
  // 30. CONVERTED DISPLAY AMOUNT
  //
  // Returns original currency if
  // exchange rates are unavailable.
  // ========================================

  const displayAmount = useCallback(
    (
      amount,

      originalCurrency = "USD",

      options = {}
    ) =>
      getDisplayAmount(
        amount,

        originalCurrency,

        currency,

        snapshot,

        {
          ...options,

          ...conversionPolicy,

          privacyMode:
            privacyMode ||
            options.privacyMode === true,
        }
      ),

    [
      currency,

      snapshot,

      conversionPolicy,

      privacyMode,
    ]
  );

  // ========================================
  // 31. FORMATTED DISPLAY VALUE
  // ========================================

  const formatDisplayAmount =
    useCallback(
      (
        amount,

        originalCurrency = "USD",

        options = {}
      ) =>
        displayAmount(
          amount,

          originalCurrency,

          options
        ).formatted,

      [displayAmount]
    );

  // ========================================
  // 32. STRICT CONVERT AND FORMAT
  // ========================================

  const convertFormatted =
    useCallback(
      (
        amount,

        fromCurrency = "USD",

        toCurrency = currency,

        options = {}
      ) =>
        convertAndFormat(
          amount,

          fromCurrency,

          toCurrency,

          snapshot,

          {
            ...options,

            ...conversionPolicy,

            privacyMode:
              privacyMode ||
              options.privacyMode === true,
          }
        ),

      [
        currency,

        snapshot,

        conversionPolicy,

        privacyMode,
      ]
    );

  // ========================================
  // 33. WALLET BALANCE CONVERSION
  // ========================================

  const convertWallet =
    useCallback(
      (
        wallet,

        options = {}
      ) => {
        const originalCurrency =
          normalizeCurrency(
            wallet.currency ?? "USD"
          );

        const settings = {
          ...options,

          ...conversionPolicy,

          privacyMode:
            privacyMode ||
            options.privacyMode === true,
        };

        try {
          const result =
            convertWalletBalances(
              wallet,

              currency,

              snapshot,

              settings
            );

          return {
            ...result,

            fallback: false,

            error: null,
          };
        } catch (conversionError) {
          // Preserve the original wallet
          // currency if conversion fails.

          const original =
            convertWalletBalances(
              wallet,

              originalCurrency,

              null,

              settings
            );

          return {
            ...original,

            fallback: true,

            requestedCurrency:
              currency,

            error:
              normalizeError(
                conversionError
              ),
          };
        }
      },

      [
        currency,

        snapshot,

        conversionPolicy,

        privacyMode,
      ]
    );

  // ========================================
  // 34. TRANSACTION VALUATION
  // ========================================

  const convertTransaction =
    useCallback(
      (
        transaction,

        options = {}
      ) =>
        convertTransactionAmount(
          transaction,

          currency,

          snapshot,

          {
            ...options,

            ...conversionPolicy,

            privacyMode:
              privacyMode ||
              options.privacyMode === true,
          }
        ),

      [
        currency,

        snapshot,

        conversionPolicy,

        privacyMode,
      ]
    );

  // ========================================
  // 35. MULTI-CURRENCY PORTFOLIO
  // ========================================

  const convertPortfolio =
    useCallback(
      (
        entries,

        options = {}
      ) => {
        try {
          const result =
            calculateMultiCurrencyTotal(
              entries,

              currency,

              snapshot,

              {
                ...options,

                ...conversionPolicy,

                privacyMode:
                  privacyMode ||
                  options.privacyMode === true,
              }
            );

          return {
            success: true,

            data: result,

            error: null,
          };
        } catch (portfolioError) {
          return {
            success: false,

            data: null,

            error:
              normalizeError(
                portfolioError
              ),
          };
        }
      },

      [
        currency,

        snapshot,

        conversionPolicy,

        privacyMode,
      ]
    );

  // ========================================
  // 36. FOREX PRICE FORMATTING
  //
  // Original quote currency is preserved.
  // ========================================

  const formatForexQuote =
    useCallback(
      (
        price,

        quoteCurrency,

        options = {}
      ) =>
        formatForexPrice(
          price,

          quoteCurrency,

          options
        ),

      []
    );

  // ========================================
  // 37. CLEAR LOCAL RATE CACHE
  // ========================================

  const clearCache = useCallback(
    () => {
      const removed =
        removeRateCache();

      if (removed) {
        setCacheAvailable(false);
      }

      // Active in-memory rates are
      // preserved until refreshed.

      return removed;
    },

    []
  );

  // ========================================
  // 38. DISPLAY CONNECTION STATUS
  // ========================================

  const connectionStatus =
    useMemo(() => {
      if (!initialized) {
        return "initializing";
      }

      if (activeMode === "sample") {
        return "sample";
      }

      if (!online) {
        return "offline";
      }

      if (loading) {
        return "refreshing";
      }

      if (rateStatus.status === "stale") {
        return "stale";
      }

      if (error) {
        return "error";
      }

      return rateStatus.status;
    }, [
      initialized,

      activeMode,

      online,

      loading,

      rateStatus,

      error,
    ]);

  // ========================================
  // 39. GLOBAL CONTEXT VALUE
  // ========================================

  const value = useMemo(
    () => ({
      ready,

      initialized,

      loading,

      error,

      online,

      mode: activeMode,

      currency,

      activeCurrency,

      baseCurrency:
        CURRENCY_CONTEXT_CONFIG.baseCurrency,

      privacyMode,

      supportedCurrencies:
        SUPPORTED_CURRENCIES,

      availableCurrencies,

      missingCurrencies,

      snapshot,

      rateStatus,

      connectionStatus,

      cacheAvailable,

      lastAttemptAt,

      lastSuccessfulRefreshAt,

      rateTimestamp:
        snapshot?.timestamp ?? null,

      rateProvider:
        snapshot?.provider ?? null,

      isSample:
        activeMode === "sample",

      isLive:
        activeMode === "live" &&
        online &&
        !error &&
        rateStatus.status === "live",

      isStale:
        rateStatus.stale,

      hasUsableRates:
        rateStatus.usable,

      setCurrency:
        changeCurrency,

      refreshRates,

      cancelRefresh,

      clearCache,

      getRate,

      convert,

      tryConvert,

      convertFormatted,

      formatOriginalAmount,

      displayAmount,

      formatDisplayAmount,

      convertWallet,

      convertTransaction,

      convertPortfolio,

      formatForexQuote,
    }),

    [
      ready,

      initialized,

      loading,

      error,

      online,

      activeMode,

      currency,

      activeCurrency,

      privacyMode,

      availableCurrencies,

      missingCurrencies,

      snapshot,

      rateStatus,

      connectionStatus,

      cacheAvailable,

      lastAttemptAt,

      lastSuccessfulRefreshAt,

      changeCurrency,

      refreshRates,

      cancelRefresh,

      clearCache,

      getRate,

      convert,

      tryConvert,

      convertFormatted,

      formatOriginalAmount,

      displayAmount,

      formatDisplayAmount,

      convertWallet,

      convertTransaction,

      convertPortfolio,

      formatForexQuote,
    ]
  );

  // ========================================
  // 40. PROVIDER RENDER
  // ========================================

  return (
    <CurrencyContext.Provider
      value={value}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

// ==========================================
// 41. MAIN GLOBAL CURRENCY HOOK
// ==========================================

export function useCurrency() {
  const context =
    useContext(CurrencyContext);

  if (!context) {
    throw new Error(
      "useCurrency must be used inside CurrencyProvider."
    );
  }

  return context;
}

// ==========================================
// 42. EXCHANGE RATE STATUS HOOK
// ==========================================

export function useExchangeRates() {
  const context =
    useCurrency();

  return {
    ready: context.ready,

    loading: context.loading,

    online: context.online,

    error: context.error,

    snapshot: context.snapshot,

    status: context.rateStatus,

    connectionStatus:
      context.connectionStatus,

    timestamp:
      context.rateTimestamp,

    provider:
      context.rateProvider,

    isLive:
      context.isLive,

    isSample:
      context.isSample,

    isStale:
      context.isStale,

    cacheAvailable:
      context.cacheAvailable,

    availableCurrencies:
      context.availableCurrencies,

    missingCurrencies:
      context.missingCurrencies,

    refresh:
      context.refreshRates,

    cancel:
      context.cancelRefresh,

    clearCache:
      context.clearCache,

    getRate:
      context.getRate,
  };
}

// ==========================================
// 43. GLOBAL DISPLAY CURRENCY HOOK
// ==========================================

export function useDisplayCurrency() {
  const context =
    useCurrency();

  return {
    ready:
      context.ready,

    currency:
      context.currency,

    activeCurrency:
      context.activeCurrency,

    privacyMode:
      context.privacyMode,

    setCurrency:
      context.setCurrency,

    format:
      context.formatDisplayAmount,

    display:
      context.displayAmount,

    formatOriginal:
      context.formatOriginalAmount,
  };
}

// ==========================================
// 44. WALLET CURRENCY HOOK
// ==========================================

export function useWalletCurrency() {
  const context =
    useCurrency();

  return {
    ready:
      context.ready,

    currency:
      context.currency,

    privacyMode:
      context.privacyMode,

    convertWallet:
      context.convertWallet,

    convertTransaction:
      context.convertTransaction,

    displayAmount:
      context.displayAmount,
  };
}

// ==========================================
// 45. PORTFOLIO CURRENCY HOOK
// ==========================================

export function usePortfolioCurrency() {
  const context =
    useCurrency();

  return {
    ready:
      context.ready,

    currency:
      context.currency,

    privacyMode:
      context.privacyMode,

    convertPortfolio:
      context.convertPortfolio,

    convert:
      context.convert,

    displayAmount:
      context.displayAmount,
  };
}

// ==========================================
// 46. SINGLE CONVERTED AMOUNT HOOK
// ==========================================

export function useConvertedAmount(
  amount,

  originalCurrency = "USD"
) {
  const {
    ready,

    displayAmount,

    currency,

    connectionStatus,
  } = useCurrency();

  return useMemo(() => {
    if (!ready) {
      return {
        ready: false,

        formatted: "—",

        currency,

        error: null,
      };
    }

    try {
      return {
        ready: true,

        ...displayAmount(
          amount,

          originalCurrency
        ),

        connectionStatus,
      };
    } catch (error) {
      return {
        ready: true,

        formatted: "—",

        currency,

        error:
          normalizeError(error),
      };
    }
  }, [
    ready,

    amount,

    originalCurrency,

    currency,

    displayAmount,

    connectionStatus,
  ]);
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL CURRENCY CONTEXT V1
// ==========================================

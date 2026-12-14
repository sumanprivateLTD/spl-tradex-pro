
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL PORTFOLIO CONTEXT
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
  useCurrency,
} from "@/context/CurrencyContext";

import {
  useTrading,
} from "@/context/TradingContext";

import {
  PORTFOLIO_CONFIG,
  PORTFOLIO_PERIODS,
  calculatePaperPortfolio,
  createEquitySnapshot,
  tryCreatePortfolioReport,
  filterPortfolioTrades,
  exportTradeHistoryCSV,
  exportEquityHistoryCSV,
  createReportFileName,
  getPortfolioEngineStatus,
} from "@/lib/portfolio-engine";

// ==========================================
// 01. GLOBAL CONFIGURATION
// ==========================================

export const PORTFOLIO_CONTEXT_CONFIG =
  Object.freeze({
    version: 1,

    mode: "paper",

    baseCurrency: "USD",

    defaultPeriod: "all",

    defaultReportInterval: "day",

    snapshotIntervalMs: 60000,

    maximumEquityPoints:
      PORTFOLIO_CONFIG.maximumEquityPoints,

    persistentHistory: false,

    realWalletIncluded: false,

    livePortfolioEnabled: false,
  });

// ==========================================
// 02. CONTEXT INITIALIZATION
// ==========================================

const PortfolioContext =
  createContext(null);

// ==========================================
// 03. DEFAULT ANALYTICS FILTERS
// ==========================================

export const DEFAULT_PORTFOLIO_FILTERS =
  Object.freeze({
    category: "all",

    marketId: "all",

    side: "all",

    outcome: "all",
  });

// ==========================================
// 04. STANDARD OPERATION RESULTS
// ==========================================

function success(data = null) {
  return {
    success: true,
    data,
    error: null,
  };
}

function failure(code, message) {
  return {
    success: false,
    data: null,

    error: {
      code,
      message,
    },
  };
}

function normalizeError(error) {
  return failure(
    error?.code ?? "PORTFOLIO_ERROR",

    error?.message ??
      "Portfolio operation failed."
  );
}

// ==========================================
// 05. PERIOD VALIDATION
// ==========================================

function isValidPeriod(period) {
  return PORTFOLIO_PERIODS.some(
    (item) => item.id === period
  );
}

// ==========================================
// 06. FILTER NORMALIZATION
// ==========================================

function normalizeFilters(input = {}) {
  return {
    category: [
      "all",
      "crypto",
      "forex",
    ].includes(input.category)

      ? input.category

      : "all",

    marketId:
      typeof input.marketId === "string" &&
      input.marketId.length <= 100

        ? input.marketId

        : "all",

    side: [
      "all",
      "long",
      "short",
    ].includes(input.side)

      ? input.side

      : "all",

    outcome: [
      "all",
      "profit",
      "loss",
      "neutral",
    ].includes(input.outcome)

      ? input.outcome

      : "all",
  };
}

// ==========================================
// 07. EQUITY HISTORY CONTROLLER
//
// Records actual observations of the
// local paper trading account.
//
// Never fabricates historical points.
// ==========================================

function appendSnapshot(history, point) {
  const previous =
    history[history.length - 1];

  if (
    previous &&
    point.timestamp < previous.timestamp
  ) {
    return history;
  }

  if (
    previous &&
    point.timestamp === previous.timestamp
  ) {
    return [
      ...history.slice(0, -1),

      point,
    ];
  }

  return [
    ...history,

    point,
  ].slice(
    -PORTFOLIO_CONTEXT_CONFIG
      .maximumEquityPoints
  );
}

// ==========================================
// 08. SECURE LOCAL CSV DOWNLOAD
//
// Browser-only operation.
// No external file upload.
// ==========================================

function downloadCSV(content, fileName) {
  if (
    typeof window === "undefined" ||
    typeof document === "undefined"
  ) {
    throw new Error(
      "Downloads require a browser."
    );
  }

  const blob = new Blob(
    ["\uFEFF", content],

    {
      type: "text/csv;charset=utf-8;",
    }
  );

  const url =
    URL.createObjectURL(blob);

  const anchor =
    document.createElement("a");

  try {
    anchor.href = url;

    anchor.download = fileName;

    anchor.style.display = "none";

    document.body.appendChild(anchor);

    anchor.click();
  } finally {
    anchor.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  return {
    fileName,

    requested: true,

    downloaded: null,

    bytes: blob.size,

    mode: "paper",
  };
}

// ==========================================
// 09. GLOBAL PORTFOLIO PROVIDER
// ==========================================

export function PortfolioProvider({
  children,
}) {
  const {
    ready: preferencesReady,

    preferences,

    feedback,
  } = useAppPreferences();

  const currencyContext =
    useCurrency();

  const trading =
    useTrading();

  const {
    accountSummary,

    account,

    history: tradeHistory,

    positions,

    marks,

    conversionRates,

    lastUpdatedAt,
  } = trading;

  // ========================================
  // 10. GLOBAL PORTFOLIO STATE
  // ========================================

  const [period, setPeriodState] =
    useState(
      PORTFOLIO_CONTEXT_CONFIG
        .defaultPeriod
    );

  const [reportInterval, setReportIntervalState] =
    useState(
      PORTFOLIO_CONTEXT_CONFIG
        .defaultReportInterval
    );

  const [filters, setFilters] =
    useState({
      ...DEFAULT_PORTFOLIO_FILTERS,
    });

  const [equityHistory, setEquityHistory] =
    useState([]);

  const [clock, setClock] =
    useState(0);

  const [recordingEnabled, setRecordingEnabled] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [operationError, setOperationError] =
    useState(null);

  const [lastExport, setLastExport] =
    useState(null);

  const [selectedTradeId, setSelectedTradeId] =
    useState(null);

  const previousAccountRef =
    useRef(account);

  const previousUpdateRef =
    useRef(lastUpdatedAt);

  const mountedRef =
    useRef(false);

  const refreshLock =
    useRef(false);

  const ready =
    preferencesReady &&
    trading.ready &&
    currencyContext.ready &&
    clock > 0;

  // ========================================
  // 11. COMPONENT LIFECYCLE
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    setClock(Date.now());

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // ========================================
  // 12. CURRENT PAPER PORTFOLIO
  // ========================================

  const portfolioResult =
    useMemo(() => {
      try {
        return success(
          calculatePaperPortfolio(
            accountSummary
          )
        );
      } catch (error) {
        return normalizeError(error);
      }
    }, [accountSummary]);

  const portfolio =
    portfolioResult.data;

  // ========================================
  // 13. MANUAL EQUITY OBSERVATION
  // ========================================

  const recordEquitySnapshot =
    useCallback(() => {
      if (
        !preferencesReady ||
        !trading.ready
      ) {
        return failure(
          "PORTFOLIO_NOT_READY",

          "Paper account is not ready."
        );
      }

      try {
        const point =
          createEquitySnapshot({
            accountSummary,

            observedAt: Date.now(),

            netCashFlow: "0",
          });

        setEquityHistory(
          (previous) =>
            appendSnapshot(
              previous,

              point
            )
        );

        setClock(point.timestamp);

        setOperationError(null);

        return success(point);
      } catch (error) {
        const result =
          normalizeError(error);

        setOperationError(
          result.error
        );

        return result;
      }
    }, [
      accountSummary,
      preferencesReady,
      trading.ready,
    ]);

  // ========================================
  // 14. ACCOUNT RESET DETECTION
  //
  // TradingContext resets its timestamp
  // to null when a new session starts.
  // Do not mix separate account histories.
  // ========================================

  useEffect(() => {
    const previousAccount =
      previousAccountRef.current;

    const previousUpdate =
      previousUpdateRef.current;

    const accountWasReset =
      previousAccount !== account &&
      previousUpdate !== null &&
      lastUpdatedAt === null;

    previousAccountRef.current =
      account;

    previousUpdateRef.current =
      lastUpdatedAt;

    if (!accountWasReset) {
      return;
    }

    setEquityHistory([]);

    setSelectedTradeId(null);

    setLastExport(null);

    setOperationError(null);

    if (recordingEnabled) {
      recordEquitySnapshot();
    }
  }, [
    account,
    lastUpdatedAt,
    recordingEnabled,
    recordEquitySnapshot,
  ]);

  // ========================================
  // 15. AUTOMATIC EQUITY RECORDING
  //
  // Records when the simulated account
  // changes and at visible-page intervals.
  // ========================================

  useEffect(() => {
    if (
      !preferencesReady ||
      !trading.ready ||
      !recordingEnabled
    ) {
      return;
    }

    recordEquitySnapshot();
  }, [
    preferencesReady,
    trading.ready,
    recordingEnabled,
    recordEquitySnapshot,
  ]);

  useEffect(() => {
    if (
      !ready ||
      !recordingEnabled
    ) {
      return;
    }

    const timer =
      window.setInterval(() => {
        if (
          document.visibilityState ===
          "visible"
        ) {
          recordEquitySnapshot();
        }
      },

      PORTFOLIO_CONTEXT_CONFIG
        .snapshotIntervalMs);

    function handleVisibility() {
      if (
        document.visibilityState ===
        "visible"
      ) {
        recordEquitySnapshot();
      }
    }

    document.addEventListener(
      "visibilitychange",

      handleVisibility
    );

    return () => {
      window.clearInterval(timer);

      document.removeEventListener(
        "visibilitychange",

        handleVisibility
      );
    };
  }, [
    ready,
    recordingEnabled,
    recordEquitySnapshot,
  ]);

  // ========================================
  // 16. ANALYTICS CLOCK
  //
  // Keeps rolling period filters current,
  // even when recording is paused.
  // ========================================

  useEffect(() => {
    const timer =
      window.setInterval(() => {
        setClock(Date.now());
      }, 60000);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  // ========================================
  // 17. PERIOD CONTROLLER
  // ========================================

  const setPeriod = useCallback(
    (nextPeriod) => {
      if (!isValidPeriod(nextPeriod)) {
        return false;
      }

      setPeriodState(nextPeriod);

      setClock(Date.now());

      void feedback("click");

      return true;
    },

    [feedback]
  );

  // ========================================
  // 18. REPORT INTERVAL CONTROLLER
  // ========================================

  const setReportInterval =
    useCallback(
      (interval) => {
        if (
          !["day", "week", "month"]
            .includes(interval)
        ) {
          return false;
        }

        setReportIntervalState(
          interval
        );

        void feedback("click");

        return true;
      },

      [feedback]
    );

  // ========================================
  // 19. FILTER MANAGEMENT
  // ========================================

  const updateFilters =
    useCallback((patch) => {
      setFilters((previous) =>
        normalizeFilters({
          ...previous,

          ...patch,
        })
      );
    }, []);

  const resetFilters =
    useCallback(() => {
      setFilters({
        ...DEFAULT_PORTFOLIO_FILTERS,
      });
    }, []);

  // ========================================
  // 20. FILTERED TRADE HISTORY
  // ========================================

  const filteredTradesResult =
    useMemo(() => {
      if (!clock) {
        return success([]);
      }

      try {
        const result =
          filterPortfolioTrades(
            tradeHistory,

            {
              ...filters,

              period,

              now: clock,
            }
          );

        return success(result);
      } catch (error) {
        return normalizeError(error);
      }
    }, [
      tradeHistory,
      filters,
      period,
      clock,
    ]);

  const filteredTrades =
    filteredTradesResult.data ?? [];

  // ========================================
  // 21. FILTERED RAW TRADE RECORDS
  //
  // PortfolioEngine requires original
  // TradingContext records for reports.
  // ========================================

  const selectedRawTrades =
    useMemo(() => {
      const ids = new Set(
        filteredTrades.map(
          (trade) => trade.id
        )
      );

      return tradeHistory.filter(
        (trade) =>
          ids.has(trade.id)
      );
    }, [
      filteredTrades,
      tradeHistory,
    ]);

  // ========================================
  // 22. CENTRALIZED PORTFOLIO REPORT
  //
  // Account summary and exposure:
  // current account, all-time scope.
  //
  // Trade analytics:
  // selected period and filters.
  // ========================================

  const reportResult =
    useMemo(() => {
      if (!clock) {
        return success(null);
      }

      if (!filteredTradesResult.success) {
        return filteredTradesResult;
      }

      return tryCreatePortfolioReport({
        accountSummary,

        trades: selectedRawTrades,

        positions,

        marks,

        conversionRates,

        equityHistory,

        period,

        now: clock,
      });
    }, [
      accountSummary,
      selectedRawTrades,
      filteredTradesResult,
      positions,
      marks,
      conversionRates,
      equityHistory,
      period,
      clock,
    ]);

  const report =
    reportResult.data;

  // ========================================
  // 23. GROUPED PERFORMANCE REPORTS
  // ========================================

  const groupedPerformance =
    useMemo(() => {
      if (!report) {
        return [];
      }

      if (reportInterval === "week") {
        return report.weeklyPerformance;
      }

      if (reportInterval === "month") {
        return report.monthlyPerformance;
      }

      return report.dailyPerformance;
    }, [
      report,
      reportInterval,
    ]);

  // ========================================
  // 24. GLOBAL CURRENCY DISPLAY
  //
  // Account calculations remain USD.
  // Display currency is converted only.
  // ========================================

  const {
    displayAmount,
    currency,
    privacyMode,
  } = currencyContext;

  const formatValue =
    useCallback(
      (value, originalCurrency = "USD") => {
        if (
          value === null ||
          value === undefined
        ) {
          return "—";
        }

        if (privacyMode) {
          return "••••••••";
        }

        try {
          return displayAmount(
            value,

            originalCurrency
          ).formatted;
        } catch {
          return "—";
        }
      },

      [
        displayAmount,
        privacyMode,
      ]
    );

  const getDisplayValue =
    useCallback(
      (value, originalCurrency = "USD") => {
        if (privacyMode) {
          return {
            formatted: "••••••••",

            masked: true,

            currency,
          };
        }

        if (
          value === null ||
          value === undefined
        ) {
          return {
            formatted: "—",

            unavailable: true,
          };
        }

        try {
          return displayAmount(
            value,

            originalCurrency
          );
        } catch {
          return {
            formatted: "—",

            unavailable: true,
          };
        }
      },

      [
        displayAmount,
        privacyMode,
        currency,
      ]
    );

  // ========================================
  // 25. FORMATTED PORTFOLIO SUMMARY
  // ========================================

  const displayPortfolio =
    useMemo(() => {
      if (!portfolio) {
        return null;
      }

      return {
        currency,

        privacyMode,

        initialBalance:
          formatValue(
            portfolio.initialBalance
          ),

        balance:
          formatValue(
            portfolio.balance
          ),

        equity:
          formatValue(
            portfolio.equity
          ),

        realizedPnL:
          formatValue(
            portfolio.realizedPnL
          ),

        unrealizedPnL:
          formatValue(
            portfolio.unrealizedPnL
          ),

        totalReturn:
          formatValue(
            portfolio.totalReturn
          ),

        totalFees:
          formatValue(
            portfolio.totalFees
          ),

        estimatedExitFees:
          formatValue(
            portfolio.estimatedExitFees
          ),

        usedMargin:
          formatValue(
            portfolio.usedMargin
          ),

        freeMargin:
          formatValue(
            portfolio.freeMargin
          ),

        availableCapital:
          formatValue(
            portfolio.availableCapital
          ),

        roi:
          privacyMode

            ? "••••"

            : portfolio.roi === null

              ? "—"

              : `${portfolio.roi}%`,

        marginUtilization:
          privacyMode

            ? "••••"

            : portfolio.marginUtilization === null

              ? "—"

              : `${portfolio.marginUtilization}%`,

        equityValuation:
          getDisplayValue(
            portfolio.equity
          ),

        mode: "paper",
      };
    }, [
      portfolio,
      currency,
      privacyMode,
      formatValue,
      getDisplayValue,
    ]);

  // ========================================
  // 26. PERFORMANCE DISPLAY
  // ========================================

  const displayPerformance =
    useMemo(() => {
      const performance =
        report?.performance;

      if (!performance) {
        return null;
      }

      function metric(value, suffix = "") {
        if (privacyMode) {
          return "••••";
        }

        if (
          value === null ||
          value === undefined
        ) {
          return "—";
        }

        return `${value}${suffix}`;
      }

      return {
        totalTrades:
          metric(
            performance.totalTrades
          ),

        winningTrades:
          metric(
            performance.winningTrades
          ),

        losingTrades:
          metric(
            performance.losingTrades
          ),

        winRate:
          metric(
            performance.winRate,

            "%"
          ),

        profitFactor:
          metric(
            performance.profitFactor
          ),

        grossProfit:
          formatValue(
            performance.grossProfit
          ),

        grossLoss:
          formatValue(
            performance.grossLoss
          ),

        netRealizedPnL:
          formatValue(
            performance.netRealizedPnL
          ),

        bestTrade:
          formatValue(
            performance.bestTrade
          ),

        worstTrade:
          formatValue(
            performance.worstTrade
          ),

        averageTrade:
          formatValue(
            performance.averageTrade
          ),

        totalFees:
          formatValue(
            performance.totalFees
          ),

        maximumDrawdown:
          metric(
            report.drawdown
              ?.maximumDrawdown,

            "%"
          ),

        sharpeRatio:
          metric(
            report.riskAdjustedReturns
              ?.sharpeRatio
          ),

        sortinoRatio:
          metric(
            report.riskAdjustedReturns
              ?.sortinoRatio
          ),

        annualizedVolatility:
          metric(
            report.riskAdjustedReturns
              ?.annualizedVolatility,

            "%"
          ),
      };
    }, [
      report,
      privacyMode,
      formatValue,
    ]);

  // ========================================
  // 27. CHART DATA CONTROLLER
  //
  // Charts retain original USD values.
  // Current FX rates are not applied to
  // historical points as historical rates.
  // ========================================

  const chartData =
    useMemo(() => {
      if (
        privacyMode ||
        !report
      ) {
        return {
          equity: [],

          realizedPnL: [],

          drawdown: [],

          allocation: [],

          currency: "USD",

          masked: privacyMode,
        };
      }

      return {
        equity:
          report.equityHistory.map(
            (point) => ({
              timestamp:
                point.timestamp,

              value:
                point.equity,
            })
          ),

        realizedPnL:
          report.realizedPnLCurve.map(
            (point) => ({
              timestamp:
                point.timestamp,

              value:
                point.cumulativePnL,
            })
          ),

        drawdown:
          report.drawdown
            ?.series ?? [],

        allocation:
          report.allocation
            ?.allocation ?? [],

        currency: "USD",

        masked: false,

        synthetic: true,

        historicalFXApplied: false,
      };
    }, [
      report,
      privacyMode,
    ]);

  // ========================================
  // 28. SELECTED TRADE MANAGEMENT
  // ========================================

  const getTrade =
    useCallback(
      (id) =>
        tradeHistory.find(
          (trade) =>
            trade.id === id
        ) ?? null,

      [tradeHistory]
    );

  const selectedTrade =
    useMemo(
      () =>
        getTrade(selectedTradeId),

      [
        getTrade,
        selectedTradeId,
      ]
    );

  const selectTrade =
    useCallback(
      (id) => {
        if (id === null) {
          setSelectedTradeId(null);

          return true;
        }

        if (!getTrade(id)) {
          return false;
        }

        setSelectedTradeId(id);

        void feedback("navigation");

        return true;
      },

      [
        getTrade,
        feedback,
      ]
    );

  // ========================================
  // 29. PORTFOLIO REFRESH
  //
  // Local calculation refresh only.
  // No live provider request.
  // ========================================

  const refreshPortfolio =
    useCallback(async () => {
      if (refreshLock.current) {
        return failure(
          "REFRESH_IN_PROGRESS",

          "Portfolio refresh is already running."
        );
      }

      if (!ready) {
        return failure(
          "PORTFOLIO_NOT_READY",

          "Portfolio is not ready."
        );
      }

      refreshLock.current = true;

      setRefreshing(true);

      try {
        const time = Date.now();

        setClock(time);

        const result =
          recordingEnabled

            ? recordEquitySnapshot()

            : success({
                refreshedAt: time,
              });

        if (!result.success) {
          return result;
        }

        setOperationError(null);

        void feedback("click");

        return success({
          refreshedAt: time,

          mode: "paper",

          live: false,
        });
      } catch (error) {
        const result =
          normalizeError(error);

        setOperationError(
          result.error
        );

        return result;
      } finally {
        refreshLock.current = false;

        if (mountedRef.current) {
          setRefreshing(false);
        }
      }
    }, [
      ready,
      recordingEnabled,
      recordEquitySnapshot,
      feedback,
    ]);

  // ========================================
  // 30. RECORDING MANAGEMENT
  // ========================================

  const setRecording =
    useCallback(
      (enabled) => {
        setRecordingEnabled(
          Boolean(enabled)
        );

        return true;
      },

      []
    );

  // ========================================
  // 31. CLEAR HISTORICAL OBSERVATIONS
  //
  // Does not reset trades or balances.
  // ========================================

  const clearEquityHistory =
    useCallback(
      (confirmation) => {
        if (
          confirmation !==
          "CLEAR_EQUITY_HISTORY"
        ) {
          return failure(
            "CONFIRMATION_REQUIRED",

            "Confirm historical data removal."
          );
        }

        setEquityHistory([]);

        setLastExport(null);

        if (recordingEnabled) {
          recordEquitySnapshot();
        }

        return success({
          cleared: true,

          tradingAccountChanged: false,
        });
      },

      [
        recordingEnabled,
        recordEquitySnapshot,
      ]
    );

  // ========================================
  // 32. CSV REPORT EXPORT
  //
  // Privacy mode blocks export.
  // Export scope follows selected period.
  // ========================================

  const exportReport =
    useCallback(
      (type = "trades") => {
        if (privacyMode) {
          return failure(
            "PRIVACY_MODE_ENABLED",

            "Disable privacy mode before exporting."
          );
        }

        if (!ready || !report) {
          return failure(
            "REPORT_NOT_READY",

            "Portfolio report is unavailable."
          );
        }

        try {
          let content;

          if (type === "trades") {
            content =
              exportTradeHistoryCSV(
                selectedRawTrades,

                {
                  privacyMode,
                }
              );
          } else if (type === "equity") {
            content =
              exportEquityHistoryCSV(
                report.equityHistory,

                {
                  privacyMode,
                }
              );
          } else {
            return failure(
              "INVALID_REPORT_TYPE",

              "Unsupported report type."
            );
          }

          const fileName =
            createReportFileName(
              type,

              Date.now()
            );

          const result =
            downloadCSV(
              content,

              fileName
            );

          setLastExport({
            ...result,

            type,

            period,

            requestedAt:
              new Date().toISOString(),
          });

          setOperationError(null);

          void feedback("click");

          return success(result);
        } catch (error) {
          const result =
            normalizeError(error);

          setOperationError(
            result.error
          );

          void feedback("error");

          return result;
        }
      },

      [
        privacyMode,
        ready,
        report,
        selectedRawTrades,
        period,
        feedback,
      ]
    );

  // ========================================
  // 33. HISTORICAL DATA STATUS
  // ========================================

  const historicalStatus =
    useMemo(() => {
      const count =
        equityHistory.length;

      return {
        observations: count,

        selectedPeriodObservations:
          report?.historicalObservations ?? 0,

        firstObservation:
          equityHistory[0]
            ?.timestamp ?? null,

        lastObservation:
          equityHistory[count - 1]
            ?.timestamp ?? null,

        recordingEnabled,

        drawdownAvailable:
          report?.drawdown
            ?.available === true,

        riskMetricsAvailable:
          report?.riskAdjustedReturns
            ?.available === true,

        minimumRiskObservations:
          PORTFOLIO_CONFIG
            .minimumRiskObservations,

        persistent: false,

        source: "paper-account",

        historyLimitReached:
          count >=
          PORTFOLIO_CONTEXT_CONFIG
            .maximumEquityPoints,
      };
    }, [
      equityHistory,
      report,
      recordingEnabled,
    ]);

  // ========================================
  // 34. GLOBAL ERROR MANAGEMENT
  // ========================================

  const error =
    operationError ??
    reportResult.error ??
    portfolioResult.error ??
    filteredTradesResult.error ??
    null;

  const clearError =
    useCallback(() => {
      setOperationError(null);
    }, []);

  // ========================================
  // 35. GLOBAL CONTEXT VALUE
  // ========================================

  const value = {
    ready,

    loading: !ready,

    refreshing,

    error,

    clearError,

    mode: "paper",

    isPaper: true,

    isLive: false,

    includesRealWallet: false,

    privacyMode,

    animationsEnabled:
      preferences.animations,

    currency,

    baseCurrency: "USD",

    currencyStatus:
      currencyContext.connectionStatus,

    currencyIsSample:
      currencyContext.isSample,

    portfolio,

    displayPortfolio,

    report,

    performance:
      report?.performance ?? null,

    displayPerformance,

    exposure:
      report?.exposure ?? null,

    allocation:
      report?.allocation ?? null,

    categoryAllocation:
      report?.categoryAllocation ?? null,

    concentration:
      report?.concentration ?? null,

    drawdown:
      report?.drawdown ?? null,

    riskAdjustedReturns:
      report?.riskAdjustedReturns ?? null,

    marketPerformance:
      report?.marketPerformance ?? [],

    categoryPerformance:
      report?.categoryPerformance ?? [],

    sidePerformance:
      report?.sidePerformance ?? [],

    groupedPerformance,

    chartData,

    period,

    periods:
      PORTFOLIO_PERIODS,

    setPeriod,

    reportInterval,

    setReportInterval,

    filters,

    updateFilters,

    resetFilters,

    tradeHistory,

    filteredTrades,

    selectedTradeId,

    selectedTrade,

    getTrade,

    selectTrade,

    equityHistory,

    historicalStatus,

    recordingEnabled,

    setRecording,

    recordEquitySnapshot,

    clearEquityHistory,

    formatValue,

    getDisplayValue,

    refreshPortfolio,

    exportReport,

    lastExport,

    engineStatus: {
      ...getPortfolioEngineStatus(),

      automaticSessionRecording: true,

      persistentHistoryAvailable: false,

      csvDownloadRequestAvailable: true,
    },

    lastCalculatedAt:
      report?.generatedAt ?? null,
  };

  return (
    <PortfolioContext.Provider
      value={value}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

// ==========================================
// 36. MAIN PORTFOLIO HOOK
// ==========================================

export function usePortfolio() {
  const context =
    useContext(PortfolioContext);

  if (!context) {
    throw new Error(
      "usePortfolio must be used inside PortfolioProvider."
    );
  }

  return context;
}

// ==========================================
// 37. PORTFOLIO SUMMARY HOOK
// ==========================================

export function usePortfolioSummary() {
  const context = usePortfolio();

  return {
    ready: context.ready,

    loading: context.loading,

    refreshing: context.refreshing,

    portfolio: context.portfolio,

    display:
      context.displayPortfolio,

    currency: context.currency,

    privacyMode:
      context.privacyMode,

    refresh:
      context.refreshPortfolio,

    error: context.error,

    mode: context.mode,
  };
}

// ==========================================
// 38. PORTFOLIO PERFORMANCE HOOK
// ==========================================

export function usePortfolioPerformance() {
  const context = usePortfolio();

  return {
    performance:
      context.performance,

    display:
      context.displayPerformance,

    marketPerformance:
      context.marketPerformance,

    categoryPerformance:
      context.categoryPerformance,

    sidePerformance:
      context.sidePerformance,

    groupedPerformance:
      context.groupedPerformance,

    period:
      context.period,

    setPeriod:
      context.setPeriod,

    interval:
      context.reportInterval,

    setInterval:
      context.setReportInterval,
  };
}

// ==========================================
// 39. PORTFOLIO ALLOCATION HOOK
// ==========================================

export function usePortfolioAllocation() {
  const context = usePortfolio();

  return {
    exposure:
      context.exposure,

    allocation:
      context.allocation,

    categoryAllocation:
      context.categoryAllocation,

    concentration:
      context.concentration,

    privacyMode:
      context.privacyMode,

    formatValue:
      context.formatValue,
  };
}

// ==========================================
// 40. PORTFOLIO RISK HOOK
// ==========================================

export function usePortfolioRisk() {
  const context = usePortfolio();

  return {
    drawdown:
      context.drawdown,

    riskAdjustedReturns:
      context.riskAdjustedReturns,

    concentration:
      context.concentration,

    historicalStatus:
      context.historicalStatus,

    exposure:
      context.exposure,

    portfolio:
      context.portfolio,

    grossExposureToEquity:
      context.report
        ?.grossExposureToEquity ?? null,

    privacyMode:
      context.privacyMode,
  };
}

// ==========================================
// 41. PORTFOLIO HISTORY HOOK
// ==========================================

export function usePortfolioHistory() {
  const context = usePortfolio();

  return {
    equityHistory:
      context.equityHistory,

    tradeHistory:
      context.tradeHistory,

    filteredTrades:
      context.filteredTrades,

    chartData:
      context.chartData,

    filters:
      context.filters,

    updateFilters:
      context.updateFilters,

    resetFilters:
      context.resetFilters,

    selectedTrade:
      context.selectedTrade,

    selectTrade:
      context.selectTrade,

    getTrade:
      context.getTrade,

    historicalStatus:
      context.historicalStatus,

    recordingEnabled:
      context.recordingEnabled,

    setRecording:
      context.setRecording,

    recordSnapshot:
      context.recordEquitySnapshot,

    clearHistory:
      context.clearEquityHistory,
  };
}

// ==========================================
// 42. PORTFOLIO REPORTS HOOK
// ==========================================

export function usePortfolioReports() {
  const context = usePortfolio();

  return {
    ready: context.ready,

    report: context.report,

    period: context.period,

    setPeriod:
      context.setPeriod,

    periods: context.periods,

    exportReport:
      context.exportReport,

    lastExport:
      context.lastExport,

    privacyMode:
      context.privacyMode,

    error: context.error,

    mode: context.mode,
  };
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL PORTFOLIO CONTEXT V1
// ==========================================


"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL WALLET CONTEXT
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
  WALLET_CONFIG,
  TRANSACTION_TYPES,
  TRANSACTION_STATUS,
  DEMO_TRANSACTION_POLICY,
  DEMO_WALLET,
  DEMO_TRANSACTIONS,
  normalizeWallet,
  normalizeTransactionHistory,
  getWalletSummary,
  formatWalletSummary,
  validateDeposit,
  validateWithdrawal,
  getMaximumWithdrawable,
  createTransactionDraft,
  getTransactionDetails,
  getTransactionById,
  getTransactionByReference,
  getTransactionStatistics,
  queryTransactions,
  createReceiptData,
} from "@/lib/wallet-engine";

// ==========================================
// 01. GLOBAL WALLET CONFIGURATION
// ==========================================

export const WALLET_CONTEXT_CONFIG =
  Object.freeze({
    version: 1,

    mode: "demo",

    baseCurrency: "USD",

    realDepositsEnabled: false,

    realWithdrawalsEnabled: false,

    realTransfersEnabled: false,

    realConversionEnabled: false,

    maximumSearchLength: 150,

    defaultPageSize: 20,

    maximumPageSize: 100,

    api: Object.freeze({
      wallet: "/api/wallet",

      transactions:
        "/api/wallet/transactions",

      deposit:
        "/api/wallet/deposit",

      withdrawal:
        "/api/wallet/withdraw",

      transfer:
        "/api/wallet/transfer",

      convert:
        "/api/wallet/convert",
    }),
  });

// ==========================================
// 02. CONTEXT INITIALIZATION
// ==========================================

const WalletContext =
  createContext(null);

// ==========================================
// 03. DEFAULT TRANSACTION FILTERS
// ==========================================

export const DEFAULT_WALLET_FILTERS =
  Object.freeze({
    search: "",

    type: "all",

    status: "all",

    currency: "all",

    fromDate: null,

    toDate: null,

    sort: "newest",

    page: 1,

    pageSize:
      WALLET_CONTEXT_CONFIG.defaultPageSize,
  });

// ==========================================
// 04. DEMO PAYMENT METHODS
//
// No real payment details are collected.
// ==========================================

export const DEMO_PAYMENT_METHODS =
  Object.freeze([
    Object.freeze({
      id: "demo-bank-transfer",

      name: "Bank transfer",

      description:
        "Illustrative bank transfer method",

      icon: "landmark",

      category: "bank",

      deposit: true,

      withdrawal: true,

      currency: "USD",

      enabled: true,

      live: false,
    }),

    Object.freeze({
      id: "demo-card",

      name: "Debit / Credit card",

      description:
        "Illustrative card payment method",

      icon: "credit-card",

      category: "card",

      deposit: true,

      withdrawal: false,

      currency: "USD",

      enabled: true,

      live: false,
    }),

    Object.freeze({
      id: "demo-digital-wallet",

      name: "Digital wallet",

      description:
        "Illustrative digital wallet method",

      icon: "wallet",

      category: "wallet",

      deposit: true,

      withdrawal: true,

      currency: "USD",

      enabled: true,

      live: false,
    }),
  ]);

// ==========================================
// 05. ERROR NORMALIZATION
// ==========================================

function normalizeError(error) {
  return {
    code:
      error?.code ??
      "WALLET_ERROR",

    message:
      error?.message ??
      "Wallet operation failed.",

    details:
      error?.details ?? null,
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

// ==========================================
// 06. DATE FILTER VALIDATION
// ==========================================

function normalizeFilterDate(
  value,
  endOfDay = false
) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  if (typeof value !== "string") {
    return null;
  }

  let input = value;

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    input = endOfDay
      ? `${value}T23:59:59.999Z`
      : `${value}T00:00:00.000Z`;
  }

  const timestamp =
    Date.parse(input);

  return Number.isFinite(timestamp)
    ? new Date(timestamp).toISOString()
    : null;
}

// ==========================================
// 07. TRANSACTION FILTER NORMALIZATION
// ==========================================

function normalizeFilters(input = {}) {
  const source =
    input && typeof input === "object"
      ? input
      : {};

  const validTypes = [
    "all",
    ...Object.values(TRANSACTION_TYPES),
  ];

  const validStatuses = [
    "all",
    ...Object.values(TRANSACTION_STATUS),
  ];

  const fromDate =
    normalizeFilterDate(
      source.fromDate
    );

  const toDate =
    normalizeFilterDate(
      source.toDate,
      true
    );

  return {
    search:
      typeof source.search === "string"
        ? source.search.slice(
            0,
            WALLET_CONTEXT_CONFIG
              .maximumSearchLength
          )
        : "",

    type:
      validTypes.includes(source.type)
        ? source.type
        : "all",

    status:
      validStatuses.includes(source.status)
        ? source.status
        : "all",

    // Current wallet ledger is USD only.
    currency:
      source.currency === "USD"
        ? "USD"
        : "all",

    fromDate,

    toDate,

    sort:
      source.sort === "oldest"
        ? "oldest"
        : "newest",

    page:
      Number.isSafeInteger(source.page) &&
      source.page > 0
        ? source.page
        : 1,

    pageSize:
      Number.isSafeInteger(source.pageSize) &&
      source.pageSize > 0
        ? Math.min(
            source.pageSize,
            WALLET_CONTEXT_CONFIG
              .maximumPageSize
          )
        : WALLET_CONTEXT_CONFIG
            .defaultPageSize,
  };
}

// ==========================================
// 08. DEFAULT PAYMENT FORM
// ==========================================

function createDefaultForm() {
  return {
    amount: "",

    methodId: "",
  };
}

// ==========================================
// 09. PAYMENT FORM NORMALIZATION
// ==========================================

function normalizeForm(input = {}) {
  return {
    amount:
      typeof input.amount === "string"
        ? input.amount.slice(0, 64)
        : "",

    methodId:
      typeof input.methodId === "string"
        ? input.methodId.slice(0, 100)
        : "",
  };
}

// ==========================================
// 10. PAYMENT METHOD LOOKUP
// ==========================================

function findPaymentMethod(
  methodId,
  type
) {
  return (
    DEMO_PAYMENT_METHODS.find(
      (method) =>
        method.id === methodId &&
        method.enabled &&
        method[type] === true
    ) ?? null
  );
}

// ==========================================
// 11. EMPTY TRANSACTION QUERY
// ==========================================

function createEmptyQuery(
  pageSize =
    WALLET_CONTEXT_CONFIG.defaultPageSize
) {
  return {
    items: [],

    page: 1,

    pageSize,

    total: 0,

    totalPages: 0,

    hasNext: false,

    hasPrevious: false,
  };
}

// ==========================================
// 12. WALLET PROVIDER
// ==========================================

export function WalletProvider({
  children,
}) {
  const {
    ready: preferencesReady,

    preferences,

    feedback,
  } = useAppPreferences();

  const {
    ready: currencyReady,

    currency: displayCurrency,

    convertWallet,

    convertTransaction,

    displayAmount,
  } = useCurrency();

  // ========================================
  // 13. GLOBAL WALLET STATE
  // ========================================

  const [wallet, setWallet] =
    useState(null);

  const [
    transactions,
    setTransactions,
  ] = useState([]);

  const [
    initialized,
    setInitialized,
  ] = useState(false);

  const [loading, setLoading] =
    useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [error, setError] =
    useState(null);

  const [
    lastRefreshAt,
    setLastRefreshAt,
  ] = useState(null);

  const [online, setOnline] =
    useState(true);

  // ========================================
  // 14. TRANSACTION FILTER STATE
  // ========================================

  const [filters, setFilters] =
    useState({
      ...DEFAULT_WALLET_FILTERS,
    });

  const [
    selectedTransactionId,
    setSelectedTransactionId,
  ] = useState(null);

  // ========================================
  // 15. PAYMENT FORM STATE
  // ========================================

  const [
    depositForm,
    setDepositForm,
  ] = useState(createDefaultForm);

  const [
    withdrawalForm,
    setWithdrawalForm,
  ] = useState(createDefaultForm);

  const [
    depositDraft,
    setDepositDraft,
  ] = useState(null);

  const [
    withdrawalDraft,
    setWithdrawalDraft,
  ] = useState(null);

  // ========================================
  // 16. REQUEST PROTECTION
  // ========================================

  const mountedRef =
    useRef(false);

  const refreshLock =
    useRef(false);

  const depositDraftRef =
    useRef(null);

  const withdrawalDraftRef =
    useRef(null);

  // ========================================
  // 17. PRIVACY & READINESS
  // ========================================

  const privacyMode =
    preferences.privacyMode === true;

  const ready =
    initialized &&
    preferencesReady &&
    currencyReady;

  // ========================================
  // 18. DEMO WALLET INITIALIZATION
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    try {
      const nextWallet =
        normalizeWallet(DEMO_WALLET);

      const nextTransactions =
        normalizeTransactionHistory(
          DEMO_TRANSACTIONS
        );

      setWallet(nextWallet);

      setTransactions(
        nextTransactions.filter(
          (item) =>
            item.walletId === nextWallet.id
        )
      );

      setOnline(
        navigator.onLine !== false
      );

      setError(null);

      setLastRefreshAt(
        new Date().toISOString()
      );
    } catch (initializationError) {
      setError(
        normalizeError(
          initializationError
        )
      );
    } finally {
      setInitialized(true);

      setLoading(false);
    }

    return () => {
      mountedRef.current = false;

      refreshLock.current = false;
    };
  }, []);

  // ========================================
  // 19. NETWORK STATUS MONITOR
  // ========================================

  useEffect(() => {
    function handleOnline() {
      setOnline(true);
    }

    function handleOffline() {
      setOnline(false);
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
  }, []);

  // ========================================
  // 20. WALLET REFRESH CONTROLLER
  //
  // Demo reload only.
  // Does not contact a financial backend.
  // ========================================

  const refreshWallet = useCallback(
    async ({
      playFeedback = true,
    } = {}) => {
      if (!mountedRef.current) {
        return failure(
          "PROVIDER_UNAVAILABLE",
          "Wallet provider is unavailable."
        );
      }

      if (refreshLock.current) {
        return failure(
          "REFRESH_IN_PROGRESS",
          "Wallet refresh is already running."
        );
      }

      refreshLock.current = true;

      setRefreshing(true);

      setError(null);

      try {
        const nextWallet =
          normalizeWallet(DEMO_WALLET);

        const nextTransactions =
          normalizeTransactionHistory(
            DEMO_TRANSACTIONS
          ).filter(
            (item) =>
              item.walletId === nextWallet.id
          );

        if (!mountedRef.current) {
          return failure(
            "REFRESH_CANCELLED",
            "Wallet refresh was cancelled."
          );
        }

        setWallet(nextWallet);

        setTransactions(
          nextTransactions
        );

        setLastRefreshAt(
          new Date().toISOString()
        );

        if (playFeedback) {
          void feedback("click");
        }

        return {
          success: true,

          mode: "demo",

          data: {
            wallet: nextWallet,

            transactionCount:
              nextTransactions.length,
          },
        };
      } catch (refreshError) {
        const normalized =
          normalizeError(refreshError);

        if (mountedRef.current) {
          setError(normalized);

          if (playFeedback) {
            void feedback("error");
          }
        }

        return {
          success: false,

          data: null,

          error: normalized,
        };
      } finally {
        refreshLock.current = false;

        if (mountedRef.current) {
          setRefreshing(false);
        }
      }
    },

    [feedback]
  );

  // ========================================
  // 21. ORIGINAL WALLET SUMMARY
  // ========================================

  const walletSummary =
    useMemo(() => {
      if (!wallet) return null;

      return getWalletSummary(wallet);
    }, [wallet]);

  // ========================================
  // 22. ORIGINAL FORMATTED BALANCES
  // ========================================

  const formattedWallet =
    useMemo(() => {
      if (!wallet) return null;

      return formatWalletSummary(
        wallet,
        {
          privacyMode,
        }
      );
    }, [
      wallet,
      privacyMode,
    ]);

  // ========================================
  // 23. GLOBAL CURRENCY CONVERSION
  // ========================================

  const convertedWallet =
    useMemo(() => {
      if (!wallet || !currencyReady) {
        return null;
      }

      try {
        return convertWallet(wallet);
      } catch {
        return null;
      }
    }, [
      wallet,
      currencyReady,
      convertWallet,
    ]);

  // ========================================
  // 24. INDIVIDUAL DISPLAY BALANCES
  //
  // Original ledger currency is preserved.
  // ========================================

  const displayBalances =
    useMemo(() => {
      if (!wallet || !currencyReady) {
        return null;
      }

      function safeDisplay(amount) {
        try {
          return displayAmount(
            amount,
            wallet.currency
          );
        } catch {
          return {
            formatted: "—",

            currency: wallet.currency,

            fallback: true,
          };
        }
      }

      return {
        total:
          safeDisplay(
            wallet.totalBalance
          ),

        available:
          safeDisplay(
            wallet.availableBalance
          ),

        locked:
          safeDisplay(
            wallet.lockedBalance
          ),

        pendingDeposits:
          safeDisplay(
            wallet.pendingDeposits
          ),

        pendingWithdrawals:
          safeDisplay(
            wallet.pendingWithdrawals
          ),
      };
    }, [
      wallet,
      currencyReady,
      displayAmount,
    ]);

  // ========================================
  // 25. MAXIMUM WITHDRAWAL AMOUNT
  // ========================================

  const maximumWithdrawable =
    useMemo(() => {
      if (!wallet) return "0.00";

      try {
        return getMaximumWithdrawable(
          wallet,

          DEMO_TRANSACTION_POLICY
        );
      } catch {
        return "0.00";
      }
    }, [wallet]);

  // ========================================
  // 26. FILTER UPDATE CONTROLLER
  // ========================================

  const updateFilters = useCallback(
    (patch) => {
      if (
        !patch ||
        typeof patch !== "object"
      ) {
        return;
      }

      setFilters((previous) =>
        normalizeFilters({
          ...previous,

          ...patch,

          page: 1,
        })
      );
    },

    []
  );

  const setSearch = useCallback(
    (search) =>
      updateFilters({ search }),

    [updateFilters]
  );

  const setTransactionType =
    useCallback(
      (type) =>
        updateFilters({ type }),

      [updateFilters]
    );

  const setTransactionStatus =
    useCallback(
      (status) =>
        updateFilters({ status }),

      [updateFilters]
    );

  const setSort = useCallback(
    (sort) =>
      updateFilters({ sort }),

    [updateFilters]
  );

  const setDateRange = useCallback(
    (fromDate, toDate) =>
      updateFilters({
        fromDate,
        toDate,
      }),

    [updateFilters]
  );

  const setPageSize = useCallback(
    (pageSize) =>
      updateFilters({ pageSize }),

    [updateFilters]
  );

  const setPage = useCallback(
    (page) => {
      setFilters((previous) =>
        normalizeFilters({
          ...previous,
          page,
        })
      );
    },

    []
  );

  const resetFilters = useCallback(
    () => {
      setFilters({
        ...DEFAULT_WALLET_FILTERS,
      });
    },

    []
  );

  // ========================================
  // 27. TRANSACTION HISTORY QUERY
  // ========================================

  const historyResult =
    useMemo(() => {
      try {
        if (
          filters.fromDate &&
          filters.toDate &&
          Date.parse(filters.fromDate) >
            Date.parse(filters.toDate)
        ) {
          return {
            ...createEmptyQuery(
              filters.pageSize
            ),

            error: {
              code: "INVALID_DATE_RANGE",

              message:
                "Start date must precede end date.",
            },
          };
        }

        return {
          ...queryTransactions(
            transactions,
            filters
          ),

          error: null,
        };
      } catch (queryError) {
        return {
          ...createEmptyQuery(
            filters.pageSize
          ),

          error:
            normalizeError(queryError),
        };
      }
    }, [
      transactions,
      filters,
    ]);

  // ========================================
  // 28. PAGINATION CONTROLLERS
  // ========================================

  const nextPage = useCallback(
    () => {
      if (historyResult.hasNext) {
        setPage(
          historyResult.page + 1
        );
      }
    },

    [
      historyResult,
      setPage,
    ]
  );

  const previousPage = useCallback(
    () => {
      if (historyResult.hasPrevious) {
        setPage(
          historyResult.page - 1
        );
      }
    },

    [
      historyResult,
      setPage,
    ]
  );

  // ========================================
  // 29. RECENT TRANSACTIONS
  // ========================================

  const recentTransactions =
    useMemo(
      () =>
        queryTransactions(
          transactions,
          {
            sort: "newest",

            page: 1,

            pageSize: 5,
          }
        ).items,

      [transactions]
    );

  // ========================================
  // 30. TRANSACTION STATISTICS
  // ========================================

  const statistics =
    useMemo(
      () =>
        getTransactionStatistics(
          transactions
        ),

      [transactions]
    );

  // ========================================
  // 31. TRANSACTION LOOKUP
  // ========================================

  const getTransaction = useCallback(
    (id) =>
      getTransactionById(
        transactions,
        id
      ),

    [transactions]
  );

  const findByReference =
    useCallback(
      (reference) =>
        getTransactionByReference(
          transactions,
          reference
        ),

      [transactions]
    );

  // ========================================
  // 32. SELECTED TRANSACTION
  // ========================================

  const selectTransaction =
    useCallback(
      (id) => {
        const transaction =
          getTransaction(id);

        if (!transaction) {
          return false;
        }

        setSelectedTransactionId(id);

        void feedback("navigation");

        return true;
      },

      [
        getTransaction,
        feedback,
      ]
    );

  const clearSelectedTransaction =
    useCallback(
      () =>
        setSelectedTransactionId(null),

      []
    );

  const selectedTransaction =
    useMemo(() => {
      if (!selectedTransactionId) {
        return null;
      }

      return getTransaction(
        selectedTransactionId
      );
    }, [
      selectedTransactionId,
      getTransaction,
    ]);

  // ========================================
  // 33. TRANSACTION DETAILS
  // ========================================

  const getDetails = useCallback(
    (id) => {
      const transaction =
        getTransaction(id);

      if (!transaction) {
        return null;
      }

      return getTransactionDetails(
        transaction,
        {
          privacyMode,
        }
      );
    },

    [
      getTransaction,
      privacyMode,
    ]
  );

  const selectedTransactionDetails =
    useMemo(() => {
      if (!selectedTransactionId) {
        return null;
      }

      return getDetails(
        selectedTransactionId
      );
    }, [
      selectedTransactionId,
      getDetails,
    ]);

  // ========================================
  // 34. TRANSACTION DISPLAY VALUATION
  // ========================================

  const getConvertedTransaction =
    useCallback(
      (id) => {
        const transaction =
          getTransaction(id);

        if (
          !transaction ||
          !currencyReady
        ) {
          return null;
        }

        try {
          return convertTransaction(
            transaction
          );
        } catch {
          return null;
        }
      },

      [
        getTransaction,
        currencyReady,
        convertTransaction,
      ]
    );

  // ========================================
  // 35. RECEIPT GENERATION
  // ========================================

  const getReceipt = useCallback(
    (id) => {
      const transaction =
        getTransaction(id);

      if (!transaction) {
        return null;
      }

      return createReceiptData(
        transaction,
        {
          privacyMode,
        }
      );
    },

    [
      getTransaction,
      privacyMode,
    ]
  );

  // ========================================
  // 36. AVAILABLE PAYMENT METHODS
  // ========================================

  const depositMethods =
    useMemo(
      () =>
        DEMO_PAYMENT_METHODS.filter(
          (method) =>
            method.enabled &&
            method.deposit
        ),

      []
    );

  const withdrawalMethods =
    useMemo(
      () =>
        DEMO_PAYMENT_METHODS.filter(
          (method) =>
            method.enabled &&
            method.withdrawal
        ),

      []
    );

  // ========================================
  // 37. INVALIDATE REQUEST DRAFTS
  // ========================================

  const clearDepositDraft =
    useCallback(() => {
      depositDraftRef.current = null;

      setDepositDraft(null);
    }, []);

  const clearWithdrawalDraft =
    useCallback(() => {
      withdrawalDraftRef.current = null;

      setWithdrawalDraft(null);
    }, []);

  // ========================================
  // 38. DEPOSIT FORM CONTROLLER
  // ========================================

  const updateDepositForm =
    useCallback(
      (patch) => {
        if (
          !patch ||
          typeof patch !== "object"
        ) {
          return;
        }

        clearDepositDraft();

        setDepositForm((previous) =>
          normalizeForm({
            ...previous,
            ...patch,
          })
        );
      },

      [clearDepositDraft]
    );

  const setDepositAmount =
    useCallback(
      (amount) =>
        updateDepositForm({
          amount,
        }),

      [updateDepositForm]
    );

  const setDepositMethod =
    useCallback(
      (methodId) => {
        if (
          !findPaymentMethod(
            methodId,
            "deposit"
          )
        ) {
          return false;
        }

        updateDepositForm({
          methodId,
        });

        return true;
      },

      [updateDepositForm]
    );

  const resetDepositForm =
    useCallback(() => {
      clearDepositDraft();

      setDepositForm(
        createDefaultForm()
      );
    }, [clearDepositDraft]);

  // ========================================
  // 39. WITHDRAWAL FORM CONTROLLER
  // ========================================

  const updateWithdrawalForm =
    useCallback(
      (patch) => {
        if (
          !patch ||
          typeof patch !== "object"
        ) {
          return;
        }

        clearWithdrawalDraft();

        setWithdrawalForm((previous) =>
          normalizeForm({
            ...previous,
            ...patch,
          })
        );
      },

      [clearWithdrawalDraft]
    );

  const setWithdrawalAmount =
    useCallback(
      (amount) =>
        updateWithdrawalForm({
          amount,
        }),

      [updateWithdrawalForm]
    );

  const setWithdrawalMethod =
    useCallback(
      (methodId) => {
        if (
          !findPaymentMethod(
            methodId,
            "withdrawal"
          )
        ) {
          return false;
        }

        updateWithdrawalForm({
          methodId,
        });

        return true;
      },

      [updateWithdrawalForm]
    );

  const useMaximumWithdrawal =
    useCallback(
      () => {
        setWithdrawalAmount(
          maximumWithdrawable
        );
      },

      [
        maximumWithdrawable,
        setWithdrawalAmount,
      ]
    );

  const resetWithdrawalForm =
    useCallback(() => {
      clearWithdrawalDraft();

      setWithdrawalForm(
        createDefaultForm()
      );
    }, [clearWithdrawalDraft]);

  // ========================================
  // 40. DEPOSIT QUOTE VALIDATION
  // ========================================

  const depositValidation =
    useMemo(() => {
      if (!wallet) {
        return failure(
          "WALLET_UNAVAILABLE",
          "Wallet is unavailable."
        );
      }

      if (wallet.status !== "active") {
        return failure(
          "WALLET_RESTRICTED",
          "Wallet is restricted."
        );
      }

      if (!depositForm.amount.trim()) {
        return failure(
          "AMOUNT_REQUIRED",
          "Enter a deposit amount."
        );
      }

      return validateDeposit({
        amount: depositForm.amount,

        currency: wallet.currency,

        policy:
          DEMO_TRANSACTION_POLICY,
      });
    }, [
      wallet,
      depositForm.amount,
    ]);

  // ========================================
  // 41. WITHDRAWAL QUOTE VALIDATION
  // ========================================

  const withdrawalValidation =
    useMemo(() => {
      if (!wallet) {
        return failure(
          "WALLET_UNAVAILABLE",
          "Wallet is unavailable."
        );
      }

      if (!withdrawalForm.amount.trim()) {
        return failure(
          "AMOUNT_REQUIRED",
          "Enter a withdrawal amount."
        );
      }

      return validateWithdrawal({
        wallet,

        amount:
          withdrawalForm.amount,

        policy:
          DEMO_TRANSACTION_POLICY,
      });
    }, [
      wallet,
      withdrawalForm.amount,
    ]);

  // ========================================
  // 42. PAYMENT FORM READINESS
  // ========================================

  const selectedDepositMethod =
    useMemo(
      () =>
        findPaymentMethod(
          depositForm.methodId,
          "deposit"
        ),

      [depositForm.methodId]
    );

  const selectedWithdrawalMethod =
    useMemo(
      () =>
        findPaymentMethod(
          withdrawalForm.methodId,
          "withdrawal"
        ),

      [withdrawalForm.methodId]
    );

  const canPrepareDeposit =
    ready &&
    depositValidation.success &&
    Boolean(selectedDepositMethod);

  const canPrepareWithdrawal =
    ready &&
    withdrawalValidation.success &&
    Boolean(selectedWithdrawalMethod);

  // ========================================
  // 43. PREPARE DEPOSIT REQUEST
  //
  // No payment is initiated.
  // ========================================

  const prepareDeposit =
    useCallback(() => {
      if (!canPrepareDeposit) {
        return failure(
          "INVALID_DEPOSIT_FORM",
          "Enter a valid amount and payment method."
        );
      }

      try {
        const existing =
          depositDraftRef.current;

        if (
          existing &&
          existing.walletId === wallet.id &&
          existing.amount ===
            depositValidation.data.amount &&
          existing.currency ===
            wallet.currency &&
          existing.method ===
            selectedDepositMethod.id
        ) {
          return {
            success: true,

            data: existing,

            reused: true,
          };
        }

        const draft =
          createTransactionDraft({
            walletId: wallet.id,

            type: "deposit",

            amount:
              depositValidation.data.amount,

            currency: wallet.currency,

            method:
              selectedDepositMethod.id,
          });

        depositDraftRef.current =
          draft;

        setDepositDraft(draft);

        void feedback("click");

        return {
          success: true,

          data: draft,

          submitted: false,
        };
      } catch (draftError) {
        return {
          success: false,

          data: null,

          error:
            normalizeError(draftError),
        };
      }
    }, [
      canPrepareDeposit,
      wallet,
      depositValidation,
      selectedDepositMethod,
      feedback,
    ]);

  // ========================================
  // 44. PREPARE WITHDRAWAL REQUEST
  //
  // No funds are reserved or debited.
  // ========================================

  const prepareWithdrawal =
    useCallback(() => {
      if (!canPrepareWithdrawal) {
        return failure(
          "INVALID_WITHDRAWAL_FORM",
          "Enter a valid amount and payment method."
        );
      }

      try {
        const existing =
          withdrawalDraftRef.current;

        if (
          existing &&
          existing.walletId === wallet.id &&
          existing.amount ===
            withdrawalValidation.data.amount &&
          existing.currency ===
            wallet.currency &&
          existing.method ===
            selectedWithdrawalMethod.id
        ) {
          return {
            success: true,

            data: existing,

            reused: true,
          };
        }

        const draft =
          createTransactionDraft({
            walletId: wallet.id,

            type: "withdrawal",

            amount:
              withdrawalValidation.data.amount,

            currency: wallet.currency,

            method:
              selectedWithdrawalMethod.id,
          });

        withdrawalDraftRef.current =
          draft;

        setWithdrawalDraft(draft);

        void feedback("click");

        return {
          success: true,

          data: draft,

          submitted: false,
        };
      } catch (draftError) {
        return {
          success: false,

          data: null,

          error:
            normalizeError(draftError),
        };
      }
    }, [
      canPrepareWithdrawal,
      wallet,
      withdrawalValidation,
      selectedWithdrawalMethod,
      feedback,
    ]);

  // ========================================
  // 45. REAL FINANCIAL OPERATION GUARDS
  //
  // These methods intentionally fail.
  // Future backend integration required.
  // ========================================

  const submitDeposit =
    useCallback(async () => {
      return failure(
        "DEPOSITS_DISABLED",
        "Real deposit processing is not connected."
      );
    }, []);

  const submitWithdrawal =
    useCallback(async () => {
      return failure(
        "WITHDRAWALS_DISABLED",
        "Real withdrawal processing is not connected."
      );
    }, []);

  const submitTransfer =
    useCallback(async () => {
      return failure(
        "TRANSFERS_DISABLED",
        "Real wallet transfers are not connected."
      );
    }, []);

  const submitConversion =
    useCallback(async () => {
      return failure(
        "CONVERSION_DISABLED",
        "Real currency exchange is not connected."
      );
    }, []);

  // ========================================
  // 46. WALLET CONNECTION STATUS
  // ========================================

  const connectionStatus =
    useMemo(() => {
      if (loading) {
        return "initializing";
      }

      if (error) {
        return "error";
      }

      if (refreshing) {
        return "refreshing";
      }

      return "demo";
    }, [
      loading,
      error,
      refreshing,
    ]);

  // ========================================
  // 47. RESET WALLET VIEW
  //
  // Resets UI only, never financial data.
  // ========================================

  const resetWalletView =
    useCallback(() => {
      resetFilters();

      resetDepositForm();

      resetWithdrawalForm();

      clearSelectedTransaction();
    }, [
      resetFilters,
      resetDepositForm,
      resetWithdrawalForm,
      clearSelectedTransaction,
    ]);

  // ========================================
  // 48. GLOBAL CONTEXT VALUE
  // ========================================

  const value = useMemo(
    () => ({
      ready,

      initialized,

      loading,

      refreshing,

      error,

      online,

      connectionStatus,

      lastRefreshAt,

      mode: "demo",

      isDemo: true,

      isLive: false,

      backendConnected: false,

      privacyMode,

      displayCurrency,

      ledgerCurrency:
        wallet?.currency ??
        WALLET_CONFIG.baseCurrency,

      wallet,

      walletSummary,

      formattedWallet,

      convertedWallet,

      displayBalances,

      maximumWithdrawable,

      policy:
        DEMO_TRANSACTION_POLICY,

      realDepositsEnabled: false,

      realWithdrawalsEnabled: false,

      realTransfersEnabled: false,

      realConversionEnabled: false,

      transactions,

      recentTransactions,

      transactionCount:
        transactions.length,

      statistics,

      filters,

      historyResult,

      updateFilters,

      setSearch,

      setTransactionType,

      setTransactionStatus,

      setSort,

      setDateRange,

      setPage,

      setPageSize,

      nextPage,

      previousPage,

      resetFilters,

      selectedTransactionId,

      selectedTransaction,

      selectedTransactionDetails,

      selectTransaction,

      clearSelectedTransaction,

      getTransaction,

      findByReference,

      getDetails,

      getConvertedTransaction,

      getReceipt,

      depositMethods,

      withdrawalMethods,

      depositForm,

      depositDraft,

      depositValidation,

      depositQuote:
        depositValidation.data,

      selectedDepositMethod,

      canPrepareDeposit,

      updateDepositForm,

      setDepositAmount,

      setDepositMethod,

      resetDepositForm,

      clearDepositDraft,

      prepareDeposit,

      submitDeposit,

      withdrawalForm,

      withdrawalDraft,

      withdrawalValidation,

      withdrawalQuote:
        withdrawalValidation.data,

      selectedWithdrawalMethod,

      canPrepareWithdrawal,

      updateWithdrawalForm,

      setWithdrawalAmount,

      setWithdrawalMethod,

      useMaximumWithdrawal,

      resetWithdrawalForm,

      clearWithdrawalDraft,

      prepareWithdrawal,

      submitWithdrawal,

      submitTransfer,

      submitConversion,

      refreshWallet,

      resetWalletView,
    }),

    [
      ready,
      initialized,
      loading,
      refreshing,
      error,
      online,
      connectionStatus,
      lastRefreshAt,
      privacyMode,
      displayCurrency,
      wallet,
      walletSummary,
      formattedWallet,
      convertedWallet,
      displayBalances,
      maximumWithdrawable,
      transactions,
      recentTransactions,
      statistics,
      filters,
      historyResult,
      updateFilters,
      setSearch,
      setTransactionType,
      setTransactionStatus,
      setSort,
      setDateRange,
      setPage,
      setPageSize,
      nextPage,
      previousPage,
      resetFilters,
      selectedTransactionId,
      selectedTransaction,
      selectedTransactionDetails,
      selectTransaction,
      clearSelectedTransaction,
      getTransaction,
      findByReference,
      getDetails,
      getConvertedTransaction,
      getReceipt,
      depositMethods,
      withdrawalMethods,
      depositForm,
      depositDraft,
      depositValidation,
      selectedDepositMethod,
      canPrepareDeposit,
      updateDepositForm,
      setDepositAmount,
      setDepositMethod,
      resetDepositForm,
      clearDepositDraft,
      prepareDeposit,
      submitDeposit,
      withdrawalForm,
      withdrawalDraft,
      withdrawalValidation,
      selectedWithdrawalMethod,
      canPrepareWithdrawal,
      updateWithdrawalForm,
      setWithdrawalAmount,
      setWithdrawalMethod,
      useMaximumWithdrawal,
      resetWithdrawalForm,
      clearWithdrawalDraft,
      prepareWithdrawal,
      submitWithdrawal,
      submitTransfer,
      submitConversion,
      refreshWallet,
      resetWalletView,
    ]
  );

  // ========================================
  // 49. GLOBAL PROVIDER RENDER
  // ========================================

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
}

// ==========================================
// 50. MAIN WALLET HOOK
// ==========================================

export function useWallet() {
  const context =
    useContext(WalletContext);

  if (!context) {
    throw new Error(
      "useWallet must be used inside WalletProvider."
    );
  }

  return context;
}

// ==========================================
// 51. WALLET BALANCE HOOK
// ==========================================

export function useWalletBalance() {
  const context = useWallet();

  return {
    ready: context.ready,

    loading: context.loading,

    wallet: context.wallet,

    summary: context.walletSummary,

    formatted: context.formattedWallet,

    converted: context.convertedWallet,

    balances: context.displayBalances,

    currency: context.displayCurrency,

    ledgerCurrency:
      context.ledgerCurrency,

    privacyMode:
      context.privacyMode,

    maximumWithdrawable:
      context.maximumWithdrawable,

    refresh:
      context.refreshWallet,
  };
}

// ==========================================
// 52. TRANSACTION HISTORY HOOK
// ==========================================

export function useWalletTransactions() {
  const context = useWallet();

  return {
    ready: context.ready,

    transactions:
      context.transactions,

    recent:
      context.recentTransactions,

    count:
      context.transactionCount,

    statistics:
      context.statistics,

    filters:
      context.filters,

    history:
      context.historyResult,

    updateFilters:
      context.updateFilters,

    setSearch:
      context.setSearch,

    setType:
      context.setTransactionType,

    setStatus:
      context.setTransactionStatus,

    setSort:
      context.setSort,

    setDateRange:
      context.setDateRange,

    setPage:
      context.setPage,

    setPageSize:
      context.setPageSize,

    nextPage:
      context.nextPage,

    previousPage:
      context.previousPage,

    resetFilters:
      context.resetFilters,

    getTransaction:
      context.getTransaction,

    findByReference:
      context.findByReference,

    selectTransaction:
      context.selectTransaction,
  };
}

// ==========================================
// 53. INDIVIDUAL TRANSACTION HOOK
// ==========================================

export function useWalletTransaction(id) {
  const {
    ready,

    getTransaction,

    getDetails,

    getConvertedTransaction,

    getReceipt,
  } = useWallet();

  return useMemo(() => {
    if (!ready || !id) {
      return {
        ready,

        found: false,

        transaction: null,

        details: null,

        converted: null,

        receipt: null,
      };
    }

    const transaction =
      getTransaction(id);

    return {
      ready: true,

      found: Boolean(transaction),

      transaction,

      details:
        transaction
          ? getDetails(id)
          : null,

      converted:
        transaction
          ? getConvertedTransaction(id)
          : null,

      receipt:
        transaction
          ? getReceipt(id)
          : null,
    };
  }, [
    ready,
    id,
    getTransaction,
    getDetails,
    getConvertedTransaction,
    getReceipt,
  ]);
}

// ==========================================
// 54. DEPOSIT MANAGEMENT HOOK
// ==========================================

export function useWalletDeposit() {
  const context = useWallet();

  return {
    ready: context.ready,

    enabled:
      context.realDepositsEnabled,

    form:
      context.depositForm,

    methods:
      context.depositMethods,

    selectedMethod:
      context.selectedDepositMethod,

    validation:
      context.depositValidation,

    quote:
      context.depositQuote,

    draft:
      context.depositDraft,

    canPrepare:
      context.canPrepareDeposit,

    policy:
      context.policy.deposit,

    currency:
      context.ledgerCurrency,

    setAmount:
      context.setDepositAmount,

    setMethod:
      context.setDepositMethod,

    updateForm:
      context.updateDepositForm,

    prepare:
      context.prepareDeposit,

    submit:
      context.submitDeposit,

    reset:
      context.resetDepositForm,

    clearDraft:
      context.clearDepositDraft,
  };
}

// ==========================================
// 55. WITHDRAWAL MANAGEMENT HOOK
// ==========================================

export function useWalletWithdrawal() {
  const context = useWallet();

  return {
    ready: context.ready,

    enabled:
      context.realWithdrawalsEnabled,

    form:
      context.withdrawalForm,

    methods:
      context.withdrawalMethods,

    selectedMethod:
      context.selectedWithdrawalMethod,

    validation:
      context.withdrawalValidation,

    quote:
      context.withdrawalQuote,

    draft:
      context.withdrawalDraft,

    canPrepare:
      context.canPrepareWithdrawal,

    policy:
      context.policy.withdrawal,

    currency:
      context.ledgerCurrency,

    maximum:
      context.maximumWithdrawable,

    availableBalance:
      context.wallet?.availableBalance ??
      "0.00",

    setAmount:
      context.setWithdrawalAmount,

    setMethod:
      context.setWithdrawalMethod,

    updateForm:
      context.updateWithdrawalForm,

    setMaximum:
      context.useMaximumWithdrawal,

    prepare:
      context.prepareWithdrawal,

    submit:
      context.submitWithdrawal,

    reset:
      context.resetWithdrawalForm,

    clearDraft:
      context.clearWithdrawalDraft,
  };
}

// ==========================================
// 56. WALLET CONNECTION HOOK
// ==========================================

export function useWalletConnection() {
  const context = useWallet();

  return {
    ready: context.ready,

    loading: context.loading,

    refreshing: context.refreshing,

    error: context.error,

    online: context.online,

    mode: context.mode,

    status:
      context.connectionStatus,

    isDemo:
      context.isDemo,

    isLive:
      context.isLive,

    backendConnected:
      context.backendConnected,

    lastRefreshAt:
      context.lastRefreshAt,

    refresh:
      context.refreshWallet,
  };
}

// ==========================================
// 57. WALLET STATISTICS HOOK
// ==========================================

export function useWalletStatistics() {
  const context = useWallet();

  return {
    ready:
      context.ready,

    statistics:
      context.statistics,

    summary:
      context.walletSummary,

    transactionCount:
      context.transactionCount,

    currency:
      context.ledgerCurrency,

    privacyMode:
      context.privacyMode,
  };
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL WALLET CONTEXT V1
// ==========================================


"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL TRADING CONTEXT
// VERSION 1.0
// ==========================================

import {
  createContext,
  useContext,
  useState,
  useMemo,
  useCallback,
  useRef,
} from "react";

import Decimal from "decimal.js";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import {
  getTradingMarket,
  getTradingPolicy,
  validateOrder,
  createPaperOrder,
  createPositionId,
  transitionPaperOrder,
  evaluatePaperOrder,
  simulatePaperFill,
  calculateMargin,
  calculateTradingFee,
  calculateProfitLoss,
  calculatePositionMetrics,
  calculateTrailingStop,
  validateProtectionLevels,
  evaluatePositionProtection,
  queryOrders,
  getOrderStatistics,
  getTradingEngineStatus,
} from "@/lib/trading-engine";

// ==========================================
// 01. GLOBAL TRADING CONFIGURATION
// ==========================================

const D = Decimal.clone({
  precision: 50,
  rounding: Decimal.ROUND_HALF_EVEN,
});

export const TRADING_CONTEXT_CONFIG =
  Object.freeze({
    version: 1,

    mode: "paper",

    accountCurrency: "USD",

    initialBalance: "10000.00",

    maximumOpenOrders: 100,

    maximumOpenPositions: 100,

    maximumHistoryRecords: 5000,

    defaultSlippagePercentage: "0",

    realTradingEnabled: false,

    persistentAccount: false,
  });

// ==========================================
// 02. CONTEXT INITIALIZATION
// ==========================================

const TradingContext =
  createContext(null);

// ==========================================
// 03. DEFAULT ORDER FORM
// ==========================================

export const DEFAULT_ORDER_FORM =
  Object.freeze({
    marketId: "btc-usd",

    type: "market",

    side: "buy",

    quantity: "",

    leverage: 1,

    limitPrice: "",

    stopPrice: "",

    stopLoss: "",

    takeProfit: "",

    trailingPercentage: "",

    timeInForce: "gtc",
  });

// ==========================================
// 04. DEFAULT ORDER FILTERS
// ==========================================

export const DEFAULT_ORDER_FILTERS =
  Object.freeze({
    search: "",

    marketId: "all",

    status: "all",

    type: "all",

    side: "all",

    sort: "newest",

    page: 1,

    pageSize: 20,
  });

// ==========================================
// 05. DECIMAL HELPERS
// ==========================================

function amount(value) {
  const result = new D(value);

  if (!result.isFinite()) {
    throw new Error(
      "Invalid financial amount."
    );
  }

  return result;
}

function add(a, b) {
  return amount(a)
    .plus(b)
    .toFixed();
}

function subtract(a, b) {
  return amount(a)
    .minus(b)
    .toFixed();
}

function multiply(a, b) {
  return amount(a)
    .mul(b)
    .toFixed();
}

function sum(values) {
  return values
    .reduce(
      (total, value) =>
        total.plus(value),

      new D(0)
    )
    .toFixed();
}

function now() {
  return new Date().toISOString();
}

// ==========================================
// 06. STANDARD OPERATION RESULTS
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
    error?.code ?? "TRADING_ERROR",

    error?.message ??
      "Trading operation failed."
  );
}

// ==========================================
// 07. INITIAL PAPER ACCOUNT
//
// Completely independent from WalletContext.
// ==========================================

function createInitialState() {
  return {
    account: {
      id: "spl-local-paper-account",

      currency:
        TRADING_CONTEXT_CONFIG.accountCurrency,

      initialBalance:
        TRADING_CONTEXT_CONFIG.initialBalance,

      balance:
        TRADING_CONTEXT_CONFIG.initialBalance,

      realizedPnL: "0",

      totalFees: "0",

      mode: "paper",
    },

    orders: [],

    positions: [],

    history: [],

    marks: {},

    conversionRates: {
      USD: "1",
    },

    updatedAt: null,
  };
}

// ==========================================
// 08. ACTIVE ORDER HELPERS
// ==========================================

function isActiveOrder(order) {
  return [
    "open",
    "triggered",
  ].includes(order.status);
}

function isOpenPosition(position) {
  return position.status === "open";
}

// ==========================================
// 09. QUOTE CURRENCY CONVERSION
//
// Rate = USD per one quote currency unit.
//
// Non-USD markets require an explicit
// illustrative conversion rate.
// ==========================================

function getConversionRate(
  state,
  currency
) {
  if (currency === "USD") {
    return "1";
  }

  const rate =
    state.conversionRates[currency];

  if (
    !rate ||
    amount(rate).lte(0)
  ) {
    throw new Error(
      `Paper conversion rate unavailable for ${currency}.`
    );
  }

  return rate;
}

// ==========================================
// 10. PAPER POSITION METRICS
// ==========================================

function getPositionMetrics(
  state,
  position
) {
  const mark =
    state.marks[position.marketId] ??
    position.entryPrice;

  const metrics =
    calculatePositionMetrics({
      marketId: position.marketId,

      side: position.side,

      quantity: position.quantity,

      entryPrice: position.entryPrice,

      markPrice: mark,

      leverage: position.leverage,

      entryFee: position.entryFeeQuote,
    });

  const rate = getConversionRate(
    state,

    position.quoteCurrency
  );

  return {
    ...metrics,

    positionId: position.id,

    grossPnLAccount:
      multiply(
        metrics.grossUnrealizedPnL,
        rate
      ),

    estimatedExitFeeAccount:
      multiply(
        metrics.estimatedExitFee,
        rate
      ),

    estimatedNetPnLAccount:
      subtract(
        subtract(
          multiply(
            metrics.grossUnrealizedPnL,
            rate
          ),

          multiply(
            metrics.estimatedExitFee,
            rate
          )
        ),

        position.entryFeeAccount
      ),

    accountCurrency: "USD",
  };
}

// ==========================================
// 11. ACCOUNT SUMMARY
//
// Balance includes settled fees and P&L.
// Reserved margin is not deducted twice.
// ==========================================

function calculateAccountSummary(state) {
  const openOrders =
    state.orders.filter(isActiveOrder);

  const openPositions =
    state.positions.filter(isOpenPosition);

  const reservedOrderMargin = sum(
    openOrders.map(
      (order) =>
        order.reservedCapital ?? "0"
    )
  );

  const usedPositionMargin = sum(
    openPositions.map(
      (position) =>
        position.marginAccount
    )
  );

  const metrics = openPositions.map(
    (position) =>
      getPositionMetrics(
        state,
        position
      )
  );

  const unrealizedPnL = sum(
    metrics.map(
      (item) =>
        item.grossPnLAccount
    )
  );

  const estimatedExitFees = sum(
    metrics.map(
      (item) =>
        item.estimatedExitFeeAccount
    )
  );

  const equity = subtract(
    add(
      state.account.balance,

      unrealizedPnL
    ),

    estimatedExitFees
  );

  const usedMargin = add(
    reservedOrderMargin,

    usedPositionMargin
  );

  const freeMargin = subtract(
    equity,

    usedMargin
  );

  // Conservative paper capital policy:
  // unrealized profits cannot fund new orders.

  const availableCapital = D.max(
    0,

    D.min(
      amount(freeMargin),

      amount(state.account.balance)
        .minus(usedMargin)
    )
  ).toFixed();

  const marginLevel =
    amount(usedMargin).gt(0)

      ? amount(equity)
          .div(usedMargin)
          .mul(100)
          .toFixed(4)

      : null;

  return {
    currency: "USD",

    balance: state.account.balance,

    initialBalance:
      state.account.initialBalance,

    equity,

    availableCapital,

    freeMargin,

    usedMargin,

    reservedOrderMargin,

    usedPositionMargin,

    unrealizedPnL,

    estimatedExitFees,

    realizedPnL:
      state.account.realizedPnL,

    totalFees:
      state.account.totalFees,

    marginLevel,

    openOrderCount:
      openOrders.length,

    openPositionCount:
      openPositions.length,

    positionMetrics: metrics,

    mode: "paper",
  };
}

// ==========================================
// 12. ORDER RECORD REPLACEMENT
// ==========================================

function replaceOrder(
  state,
  updatedOrder
) {
  return {
    ...state,

    orders: state.orders.map(
      (order) =>
        order.id === updatedOrder.id

          ? updatedOrder

          : order
    ),

    updatedAt: now(),
  };
}

// ==========================================
// 13. POSITION RECORD REPLACEMENT
// ==========================================

function replacePosition(
  state,
  updatedPosition
) {
  return {
    ...state,

    positions: state.positions.map(
      (position) =>
        position.id === updatedPosition.id

          ? updatedPosition

          : position
    ),

    updatedAt: now(),
  };
}

// ==========================================
// 14. FORM NORMALIZATION
// ==========================================

function normalizeForm(input) {
  const next = {
    ...DEFAULT_ORDER_FORM,

    ...input,
  };

  const fields = [
    "quantity",
    "limitPrice",
    "stopPrice",
    "stopLoss",
    "takeProfit",
    "trailingPercentage",
  ];

  for (const field of fields) {
    next[field] =
      String(next[field] ?? "")
        .slice(0, 64);
  }

  if (
    !["buy", "sell"].includes(next.side)
  ) {
    next.side = "buy";
  }

  if (
    ![
      "market",
      "limit",
      "stop",
      "stop_limit",
    ].includes(next.type)
  ) {
    next.type = "market";
  }

  next.timeInForce = "gtc";

  return next;
}

// ==========================================
// 15. BUILD ENGINE INPUT
// ==========================================

function buildOrderInput(
  state,
  form
) {
  const market =
    getTradingMarket(form.marketId);

  const summary =
    calculateAccountSummary(state);

  const rate =
    getConversionRate(
      state,
      market.quote
    );

  return {
    marketId: form.marketId,

    type: form.type,

    side: form.side,

    quantity: form.quantity,

    leverage: form.leverage,

    limitPrice:
      ["limit", "stop_limit"].includes(
        form.type
      )
        ? form.limitPrice
        : null,

    stopPrice:
      ["stop", "stop_limit"].includes(
        form.type
      )
        ? form.stopPrice
        : null,

    stopLoss:
      form.stopLoss || null,

    takeProfit:
      form.takeProfit || null,

    accountCurrency: "USD",

    availableBalance:
      summary.availableCapital,

    quoteToAccountRate: rate,

    timeInForce: "gtc",
  };
}

// ==========================================
// 16. PAPER ORDER REJECTION
// ==========================================

function rejectOrder(
  state,
  order,
  reason
) {
  const rejected =
    transitionPaperOrder(
      order,
      "rejected"
    );

  return replaceOrder(
    state,
    {
      ...rejected,

      reservedCapital: "0",

      rejectionReason: reason,
    }
  );
}

// ==========================================
// 17. PAPER ORDER SETTLEMENT
//
// Full fills only.
// No actual exchange communication.
// ==========================================

function settlePaperOrder(
  state,
  orderId,
  observedPrice
) {
  const order = state.orders.find(
    (item) => item.id === orderId
  );

  if (
    !order ||
    !isActiveOrder(order)
  ) {
    throw new Error(
      "Order is not active."
    );
  }

  const simulation =
    simulatePaperFill({
      order,

      currentPrice: observedPrice,

      slippagePercentage:
        TRADING_CONTEXT_CONFIG
          .defaultSlippagePercentage,
    });

  if (!simulation.success) {
    return {
      state,

      filled: false,
    };
  }

  const openPositionCount =
    state.positions.filter(
      isOpenPosition
    ).length;

  if (
    openPositionCount >=
    TRADING_CONTEXT_CONFIG
      .maximumOpenPositions
  ) {
    return {
      state: rejectOrder(
        state,

        order,

        "POSITION_LIMIT_REACHED"
      ),

      filled: false,
    };
  }

  const fill = simulation.fill;

  const rate = getConversionRate(
    state,

    fill.currency
  );

  const margin = calculateMargin({
    marketId: order.marketId,

    quantity: fill.quantity,

    price: fill.price,

    leverage: order.leverage,
  });

  const marginAccount = multiply(
    margin.initialMargin,

    rate
  );

  const feeAccount = multiply(
    fill.fee,

    rate
  );

  const requiredCapital = add(
    marginAccount,

    feeAccount
  );

  // Recalculate available capital after
  // releasing this order's reservation.

  const releasedState = replaceOrder(
    state,

    {
      ...order,

      reservedCapital: "0",
    }
  );

  const available =
    calculateAccountSummary(
      releasedState
    ).availableCapital;

  if (
    amount(available).lt(
      requiredCapital
    )
  ) {
    return {
      state: rejectOrder(
        state,

        order,

        "INSUFFICIENT_FILL_MARGIN"
      ),

      filled: false,
    };
  }

  // Revalidate SL and TP against actual
  // simulated fill price.

  try {
    validateProtectionLevels({
      side: order.positionSide,

      entryPrice: fill.price,

      stopLoss: order.stopLoss,

      takeProfit: order.takeProfit,
    });
  } catch {
    return {
      state: rejectOrder(
        state,

        order,

        "INVALID_PROTECTION_AT_FILL"
      ),

      filled: false,
    };
  }

  const positionId =
    createPositionId();

  const position = {
    id: positionId,

    orderId: order.id,

    marketId: order.marketId,

    symbol: order.symbol,

    pair: order.pair,

    category: order.category,

    side: order.positionSide,

    quantity: fill.quantity,

    entryPrice: fill.price,

    leverage: order.leverage,

    quoteCurrency: fill.currency,

    accountCurrency: "USD",

    marginAccount,

    entryFeeQuote: fill.fee,

    entryFeeAccount: feeAccount,

    entryConversionRate: rate,

    stopLoss: order.stopLoss,

    takeProfit: order.takeProfit,

    trailingPercentage:
      order.trailingPercentage ?? null,

    trailingAnchor: fill.price,

    trailingStop: null,

    status: "open",

    mode: "paper",

    openedAt: now(),

    closedAt: null,
  };

  const filledOrder = {
    ...order,

    status: "filled",

    positionId,

    filledQuantity: fill.quantity,

    remainingQuantity: "0",

    averageFillPrice: fill.price,

    reservedCapital: "0",

    executionFee: fill.fee,

    executionFeeAccount: feeAccount,

    filledAt: now(),

    updatedAt: now(),

    simulated: true,
  };

  const next = replaceOrder(
    state,

    filledOrder
  );

  return {
    state: {
      ...next,

      account: {
        ...next.account,

        balance: subtract(
          next.account.balance,

          feeAccount
        ),

        totalFees: add(
          next.account.totalFees,

          feeAccount
        ),
      },

      positions: [
        position,

        ...next.positions,
      ],

      updatedAt: now(),
    },

    filled: true,

    order: filledOrder,

    position,
  };
}

// ==========================================
// 18. CLOSE PAPER POSITION
//
// Closing fee and realized P&L settlement.
// ==========================================

function settlePositionClose(
  state,
  positionId,
  exitPrice,
  reason = "manual"
) {
  const position =
    state.positions.find(
      (item) => item.id === positionId
    );

  if (
    !position ||
    !isOpenPosition(position)
  ) {
    throw new Error(
      "Position is not open."
    );
  }

  const rate = getConversionRate(
    state,

    position.quoteCurrency
  );

  const exitFee =
    calculateTradingFee({
      marketId: position.marketId,

      quantity: position.quantity,

      price: exitPrice,

      liquidity: "taker",
    });

  const pnl =
    calculateProfitLoss({
      side: position.side,

      quantity: position.quantity,

      entryPrice: position.entryPrice,

      exitPrice,

      entryFee: "0",

      exitFee: "0",
    });

  const grossAccount = multiply(
    pnl.grossProfitLoss,

    rate
  );

  const exitFeeAccount = multiply(
    exitFee.fee,

    rate
  );

  const netAccount = subtract(
    subtract(
      grossAccount,

      exitFeeAccount
    ),

    position.entryFeeAccount
  );

  // Entry fee was deducted at opening.
  // Only gross P&L and exit fee settle now.

  const balanceChange = subtract(
    grossAccount,

    exitFeeAccount
  );

  const closedPosition = {
    ...position,

    status: "closed",

    exitPrice:
      amount(exitPrice).toFixed(),

    grossRealizedPnL:
      grossAccount,

    realizedPnL: netAccount,

    exitFeeQuote: exitFee.fee,

    exitFeeAccount,

    exitConversionRate: rate,

    closeReason: reason,

    closedAt: now(),

    mode: "paper",
  };

  const next = replacePosition(
    state,

    closedPosition
  );

  return {
    state: {
      ...next,

      account: {
        ...next.account,

        balance: add(
          next.account.balance,

          balanceChange
        ),

        realizedPnL: add(
          next.account.realizedPnL,

          netAccount
        ),

        totalFees: add(
          next.account.totalFees,

          exitFeeAccount
        ),
      },

      history: [
        closedPosition,

        ...next.history,
      ],

      updatedAt: now(),
    },

    position: closedPosition,
  };
}

// ==========================================
// 19. GLOBAL TRADING PROVIDER
// ==========================================

export function TradingProvider({
  children,
}) {
  const {
    ready: preferencesReady,

    preferences,

    feedback,
  } = useAppPreferences();

  const [state, setState] =
    useState(createInitialState);

  const stateRef =
    useRef(state);

  const operationLock =
    useRef(false);

  const [form, setForm] =
    useState({
      ...DEFAULT_ORDER_FORM,
    });

  const [filters, setFilters] =
    useState({
      ...DEFAULT_ORDER_FILTERS,
    });

  const [selectedOrderId, setSelectedOrderId] =
    useState(null);

  const [
    selectedPositionId,
    setSelectedPositionId,
  ] = useState(null);

  const [error, setError] =
    useState(null);

  // ========================================
  // 20. ATOMIC LOCAL STATE CONTROLLER
  // ========================================

  const execute = useCallback(
    (operation) => {
      if (operationLock.current) {
        return failure(
          "OPERATION_IN_PROGRESS",

          "Another operation is running."
        );
      }

      operationLock.current = true;

      try {
        const result = operation(
          stateRef.current
        );

        if (result.state) {
          stateRef.current =
            result.state;

          setState(result.state);
        }

        setError(
          result.result?.error ?? null
        );

        return result.result;
      } catch (operationError) {
        const result =
          normalizeError(operationError);

        setError(result.error);

        return result;
      } finally {
        operationLock.current = false;
      }
    },

    []
  );

  // ========================================
  // 21. ACCOUNT & POSITION SUMMARY
  // ========================================

  const accountSummary =
    useMemo(
      () =>
        calculateAccountSummary(state),

      [state]
    );

  const openOrders =
    useMemo(
      () =>
        state.orders.filter(
          isActiveOrder
        ),

      [state.orders]
    );

  const openPositions =
    useMemo(
      () =>
        state.positions.filter(
          isOpenPosition
        ),

      [state.positions]
    );

  // ========================================
  // 22. FORM CONTROLLERS
  // ========================================

  const updateForm = useCallback(
    (patch) => {
      setForm((previous) =>
        normalizeForm({
          ...previous,

          ...patch,
        })
      );
    },

    []
  );

  const resetForm = useCallback(
    () => {
      setForm({
        ...DEFAULT_ORDER_FORM,
      });
    },

    []
  );

  const setMarket = useCallback(
    (marketId) => {
      try {
        getTradingMarket(marketId);

        setForm({
          ...DEFAULT_ORDER_FORM,

          marketId,
        });

        return true;
      } catch {
        return false;
      }
    },

    []
  );

  const setSide = useCallback(
    (side) => {
      updateForm({
        side,

        stopLoss: "",

        takeProfit: "",
      });
    },

    [updateForm]
  );

  const setOrderType = useCallback(
    (type) => {
      updateForm({
        type,

        limitPrice: "",

        stopPrice: "",
      });
    },

    [updateForm]
  );

  // ========================================
  // 23. LIVE FORM PREVIEW
  //
  // Preview uses illustrative market data.
  // ========================================

  const validation =
    useMemo(() => {
      try {
        if (form.trailingPercentage) {
          const trailing =
            amount(
              form.trailingPercentage
            );

          if (
            trailing.lte(0) ||
            trailing.gte(100)
          ) {
            return failure(
              "INVALID_TRAILING_STOP",

              "Trailing percentage must be between 0 and 100."
            );
          }
        }

        return validateOrder(
          buildOrderInput(
            state,

            form
          )
        );
      } catch (validationError) {
        return normalizeError(
          validationError
        );
      }
    }, [
      state,
      form,
    ]);

  // ========================================
  // 24. PAPER ORDER PLACEMENT
  //
  // Creates a virtual order and reserves
  // capital. Market orders are simulated
  // immediately using the sample quote.
  // ========================================

  const placePaperOrder =
    useCallback(
      (input = form) => {
        const result = execute(
          (current) => {
            const normalized =
              normalizeForm(input);

            const activeCount =
              current.orders.filter(
                isActiveOrder
              ).length;

            if (
              activeCount >=
              TRADING_CONTEXT_CONFIG
                .maximumOpenOrders
            ) {
              return {
                result: failure(
                  "ORDER_LIMIT_REACHED",

                  "Maximum open order limit reached."
                ),
              };
            }

            if (
              current.orders.length >=
                TRADING_CONTEXT_CONFIG
                  .maximumHistoryRecords ||

              current.positions.length >=
                TRADING_CONTEXT_CONFIG
                  .maximumHistoryRecords
            ) {
              return {
                result: failure(
                  "HISTORY_LIMIT_REACHED",

                  "Paper session record limit reached."
                ),
              };
            }

            let trailingPercentage =
              null;

            if (
              normalized.trailingPercentage
            ) {
              const trailing = amount(
                normalized.trailingPercentage
              );

              if (
                trailing.lte(0) ||
                trailing.gte(100)
              ) {
                throw new Error(
                  "Invalid trailing percentage."
                );
              }

              trailingPercentage =
                trailing.toFixed();
            }

            const engineInput =
              buildOrderInput(
                current,

                normalized
              );

            const draft =
              createPaperOrder(
                engineInput
              );

            const pending =
              transitionPaperOrder(
                draft,

                "pending"
              );

            const opened =
              transitionPaperOrder(
                pending,

                "open"
              );

            const order = {
              ...opened,

              reservedCapital:
                draft.capital
                  .requiredAccount,

              trailingPercentage,

              submitted: true,

              simulated: true,
            };

            let next = {
              ...current,

              orders: [
                order,

                ...current.orders,
              ],

              updatedAt: now(),
            };

            if (
              order.type === "market"
            ) {
              const market =
                getTradingMarket(
                  order.marketId
                );

              const price =
                current.marks[
                  order.marketId
                ] ?? market.price;

              next = {
                ...next,

                marks: {
                  ...next.marks,

                  [order.marketId]:
                    String(price),
                },
              };

              const settlement =
                settlePaperOrder(
                  next,

                  order.id,

                  price
                );

              next =
                settlement.state;
            }

            const finalOrder =
              next.orders.find(
                (item) =>
                  item.id === order.id
              );

            return {
              state: next,

              result:
                finalOrder.status ===
                "rejected"

                  ? failure(
                      "PAPER_ORDER_REJECTED",

                      finalOrder
                        .rejectionReason ??
                        "Paper order rejected."
                    )

                  : success(finalOrder),
            };
          }
        );

        if (result.success) {
          void feedback(
            result.data.status === "filled"

              ? "orderExecuted"

              : "orderPlaced"
          );
        } else {
          void feedback("error");
        }

        return result;
      },

      [
        form,
        execute,
        feedback,
      ]
    );

  // ========================================
  // 25. CANCEL PAPER ORDER
  // ========================================

  const cancelOrder = useCallback(
    (orderId) => {
      const result = execute(
        (current) => {
          const order =
            current.orders.find(
              (item) =>
                item.id === orderId
            );

          if (
            !order ||
            !isActiveOrder(order)
          ) {
            return {
              result: failure(
                "ORDER_NOT_ACTIVE",

                "This order cannot be cancelled."
              ),
            };
          }

          const cancelled = {
            ...transitionPaperOrder(
              order,

              "cancelled"
            ),

            reservedCapital: "0",

            cancelledAt: now(),
          };

          return {
            state: replaceOrder(
              current,

              cancelled
            ),

            result:
              success(cancelled),
          };
        }
      );

      if (result.success) {
        void feedback(
          "orderCancelled"
        );
      }

      return result;
    },

    [
      execute,
      feedback,
    ]
  );

  // ========================================
  // 26. MANUAL POSITION CLOSING
  // ========================================

  const closePosition = useCallback(
    (positionId) => {
      const result = execute(
        (current) => {
          const position =
            current.positions.find(
              (item) =>
                item.id === positionId
            );

          if (
            !position ||
            !isOpenPosition(position)
          ) {
            return {
              result: failure(
                "POSITION_NOT_OPEN",

                "Position is not open."
              ),
            };
          }

          const price =
            current.marks[
              position.marketId
            ] ?? position.entryPrice;

          const settlement =
            settlePositionClose(
              current,

              positionId,

              price,

              "manual"
            );

          return {
            state:
              settlement.state,

            result:
              success(
                settlement.position
              ),
          };
        }
      );

      if (result.success) {
        void feedback(
          "orderExecuted"
        );
      }

      return result;
    },

    [
      execute,
      feedback,
    ]
  );

  // ========================================
  // 27. MODIFY POSITION PROTECTION
  // ========================================

  const updatePositionProtection =
    useCallback(
      (positionId, patch = {}) => {
        return execute(
          (current) => {
            const position =
              current.positions.find(
                (item) =>
                  item.id === positionId
              );

            if (
              !position ||
              !isOpenPosition(position)
            ) {
              return {
                result: failure(
                  "POSITION_NOT_OPEN",

                  "Position is not open."
                ),
              };
            }

            const mark =
              current.marks[
                position.marketId
              ] ?? position.entryPrice;

            const stopLoss =
              Object.hasOwn(
                patch,
                "stopLoss"
              )
                ? patch.stopLoss
                : position.stopLoss;

            const takeProfit =
              Object.hasOwn(
                patch,
                "takeProfit"
              )
                ? patch.takeProfit
                : position.takeProfit;

            const protection =
              validateProtectionLevels({
                side: position.side,

                entryPrice: mark,

                stopLoss,

                takeProfit,
              });

            const trailingChanged =
              Object.hasOwn(
                patch,
                "trailingPercentage"
              );

            let trailingPercentage =
              trailingChanged

                ? patch.trailingPercentage

                : position.trailingPercentage;

            if (
              trailingPercentage === "" ||
              trailingPercentage === null
            ) {
              trailingPercentage = null;
            } else {
              const rate =
                amount(trailingPercentage);

              if (
                rate.lte(0) ||
                rate.gte(100)
              ) {
                throw new Error(
                  "Invalid trailing percentage."
                );
              }

              trailingPercentage =
                rate.toFixed();
            }

            const updated = {
              ...position,

              stopLoss:
                protection.stopLoss,

              takeProfit:
                protection.takeProfit,

              trailingPercentage,

              trailingAnchor:
                trailingChanged

                  ? String(mark)

                  : position.trailingAnchor,

              trailingStop:
                trailingChanged

                  ? null

                  : position.trailingStop,

              updatedAt: now(),
            };

            return {
              state: replacePosition(
                current,

                updated
              ),

              result: success(updated),
            };
          }
        );
      },

      [execute]
    );

  // ========================================
  // 28. SIMULATED PRICE UPDATE ENGINE
  //
  // Explicit sample price observations.
  // Not a live market feed.
  // ========================================

  const processPaperPrice =
    useCallback(
      (marketId, price) => {
        const result = execute(
          (current) => {
            getTradingMarket(marketId);

            const observed =
              amount(price);

            if (
              observed.lte(0) ||
              observed.gt("1000000000000")
            ) {
              throw new Error(
                "Invalid simulated price."
              );
            }

            const mark =
              observed.toFixed();

            let next = {
              ...current,

              marks: {
                ...current.marks,

                [marketId]: mark,
              },

              updatedAt: now(),
            };

            const events = [];

            // Process existing position
            // protection before new fills.

            const positions =
              next.positions.filter(
                (position) =>
                  isOpenPosition(position) &&
                  position.marketId === marketId
              );

            for (
              const original of positions
            ) {
              let position = original;

              let trailingTriggered =
                false;

              if (
                position.trailingPercentage
              ) {
                const trailing =
                  calculateTrailingStop({
                    side: position.side,

                    currentPrice: mark,

                    previousAnchor:
                      position.trailingAnchor,

                    previousStop:
                      position.trailingStop,

                    trailingPercentage:
                      position.trailingPercentage,
                  });

                position = {
                  ...position,

                  trailingAnchor:
                    trailing.anchor,

                  trailingStop:
                    trailing.stopPrice,
                };

                next = replacePosition(
                  next,

                  position
                );

                trailingTriggered =
                  trailing.triggered;
              }

              const protection =
                evaluatePositionProtection({
                  side: position.side,

                  currentPrice: mark,

                  stopLoss:
                    position.stopLoss,

                  takeProfit:
                    position.takeProfit,
                });

              const metrics =
                getPositionMetrics(
                  next,

                  position
                );

              const liquidation =
                metrics.liquidation?.price;

              const liquidationReached =
                liquidation !== null &&
                liquidation !== undefined &&

                (
                  position.side === "long"

                    ? observed.lte(
                        liquidation
                      )

                    : observed.gte(
                        liquidation
                      )
                );

              if (
                liquidationReached ||
                protection.closeSuggested ||
                trailingTriggered
              ) {
                const reason =
                  liquidationReached

                    ? "estimated_liquidation"

                    : protection.closeSuggested

                      ? protection.reason

                      : "trailing_stop";

                const closed =
                  settlePositionClose(
                    next,

                    position.id,

                    mark,

                    reason
                  );

                next = closed.state;

                events.push({
                  type: "position_closed",

                  positionId:
                    position.id,

                  reason,
                });
              }
            }

            // Evaluate pending limit,
            // stop and stop-limit orders.

            const orders =
              next.orders.filter(
                (order) =>
                  isActiveOrder(order) &&
                  order.marketId === marketId
              );

            for (const original of orders) {
              let order = original;

              const evaluation =
                evaluatePaperOrder(
                  order,

                  mark
                );

              if (
                evaluation.triggered &&
                !order.triggerActivated &&
                [
                  "stop",
                  "stop_limit",
                ].includes(order.type)
              ) {
                order =
                  transitionPaperOrder(
                    order,

                    "triggered"
                  );

                next = replaceOrder(
                  next,

                  order
                );
              }

              if (evaluation.eligible) {
                const settlement =
                  settlePaperOrder(
                    next,

                    order.id,

                    mark
                  );

                next =
                  settlement.state;

                if (settlement.filled) {
                  events.push({
                    type: "order_filled",

                    orderId: order.id,
                  });
                }
              }
            }

            return {
              state: next,

              result: success({
                marketId,

                price: mark,

                events,

                simulated: true,
              }),
            };
          }
        );

        if (
          result.success &&
          result.data.events.length > 0
        ) {
          void feedback(
            "orderExecuted"
          );
        }

        return result;
      },

      [
        execute,
        feedback,
      ]
    );

  // ========================================
  // 29. PAPER FX RATE CONTROLLER
  //
  // Explicitly supplied sample rates only.
  // No live FX connection.
  // ========================================

  const setPaperConversionRate =
    useCallback(
      (currency, rate) => {
        return execute(
          (current) => {
            const code =
              String(currency)
                .toUpperCase();

            if (
              ![
                "USD",
                "EUR",
                "GBP",
                "JPY",
                "AUD",
                "CAD",
                "CHF",
                "NZD",
              ].includes(code)
            ) {
              throw new Error(
                "Unsupported quote currency."
              );
            }

            const value =
              amount(rate);

            if (
              value.lte(0) ||
              value.gt("1000000")
            ) {
              throw new Error(
                "Invalid conversion rate."
              );
            }

            if (
              code === "USD" &&
              !value.eq(1)
            ) {
              throw new Error(
                "USD conversion rate must equal one."
              );
            }

            return {
              state: {
                ...current,

                conversionRates: {
                  ...current.conversionRates,

                  [code]:
                    value.toFixed(),
                },

                updatedAt: now(),
              },

              result: success({
                currency: code,

                rate: value.toFixed(),

                source: "sample",
              }),
            };
          }
        );
      },

      [execute]
    );

  // ========================================
  // 30. ORDER HISTORY FILTERS
  // ========================================

  const updateFilters =
    useCallback(
      (patch) => {
        setFilters((previous) => ({
          ...previous,

          ...patch,

          page: 1,
        }));
      },

      []
    );

  const setPage = useCallback(
    (page) => {
      if (
        Number.isSafeInteger(page) &&
        page > 0
      ) {
        setFilters((previous) => ({
          ...previous,

          page,
        }));
      }
    },

    []
  );

  const resetFilters =
    useCallback(() => {
      setFilters({
        ...DEFAULT_ORDER_FILTERS,
      });
    }, []);

  const orderHistory =
    useMemo(() => {
      try {
        return queryOrders(
          state.orders,

          filters
        );
      } catch {
        return {
          items: [],

          page: 1,

          total: 0,

          totalPages: 0,

          hasNext: false,

          hasPrevious: false,
        };
      }
    }, [
      state.orders,
      filters,
    ]);

  const orderStatistics =
    useMemo(
      () =>
        getOrderStatistics(
          state.orders
        ),

      [state.orders]
    );

  // ========================================
  // 31. ORDER & POSITION LOOKUP
  // ========================================

  const getOrder = useCallback(
    (id) =>
      state.orders.find(
        (order) =>
          order.id === id
      ) ?? null,

    [state.orders]
  );

  const getPosition = useCallback(
    (id) =>
      state.positions.find(
        (position) =>
          position.id === id
      ) ?? null,

    [state.positions]
  );

  const selectedOrder =
    useMemo(
      () =>
        getOrder(selectedOrderId),

      [
        selectedOrderId,
        getOrder,
      ]
    );

  const selectedPosition =
    useMemo(
      () =>
        getPosition(
          selectedPositionId
        ),

      [
        selectedPositionId,
        getPosition,
      ]
    );

  // ========================================
  // 32. TRADING PERFORMANCE
  // ========================================

  const performance =
    useMemo(() => {
      const history =
        state.history;

      const winners = history.filter(
        (position) =>
          amount(
            position.realizedPnL
          ).gt(0)
      );

      const losers = history.filter(
        (position) =>
          amount(
            position.realizedPnL
          ).lt(0)
      );

      const grossProfit = sum(
        winners.map(
          (position) =>
            position.realizedPnL
        )
      );

      const grossLoss = amount(
        sum(
          losers.map(
            (position) =>
              position.realizedPnL
          )
        )
      ).abs().toFixed();

      const total = history.length;

      return {
        totalClosedTrades: total,

        winningTrades:
          winners.length,

        losingTrades:
          losers.length,

        breakEvenTrades:
          total -
          winners.length -
          losers.length,

        winRate:
          total > 0

            ? amount(winners.length)
                .div(total)
                .mul(100)
                .toFixed(2)

            : null,

        grossProfit,

        grossLoss,

        profitFactor:
          amount(grossLoss).gt(0)

            ? amount(grossProfit)
                .div(grossLoss)
                .toFixed(4)

            : null,

        netRealizedPnL:
          state.account.realizedPnL,

        totalFees:
          state.account.totalFees,

        currency: "USD",

        mode: "paper",
      };
    }, [
      state.history,
      state.account,
    ]);

  // ========================================
  // 33. RESET PAPER ACCOUNT
  //
  // Explicit confirmation required.
  // Never affects the actual Wallet.
  // ========================================

  const resetPaperAccount =
    useCallback(
      (confirmation) => {
        if (
          confirmation !== "RESET_PAPER_ACCOUNT"
        ) {
          return failure(
            "CONFIRMATION_REQUIRED",

            "Confirm the paper account reset."
          );
        }

        const result = execute(
          () => ({
            state:
              createInitialState(),

            result:
              success({
                reset: true,
              }),
          })
        );

        if (result.success) {
          resetForm();

          resetFilters();

          setSelectedOrderId(null);

          setSelectedPositionId(null);
        }

        return result;
      },

      [
        execute,
        resetForm,
        resetFilters,
      ]
    );

  // ========================================
  // 34. REAL TRADING PROTECTION
  // ========================================

  const submitRealOrder =
    useCallback(async () => {
      return failure(
        "REAL_TRADING_DISABLED",

        "Real trading is not connected."
      );
    }, []);

  // ========================================
  // 35. GLOBAL CONTEXT VALUE
  // ========================================

  const value = {
    ready: preferencesReady,

    mode: "paper",

    isPaper: true,

    isLive: false,

    realTradingEnabled: false,

    privacyMode:
      preferences.privacyMode,

    displayCurrency:
      preferences.currency,

    account: state.account,

    accountSummary,

    orders: state.orders,

    positions: state.positions,

    history: state.history,

    marks: state.marks,

    conversionRates:
      state.conversionRates,

    openOrders,

    openPositions,

    orderStatistics,

    performance,

    form,

    validation,

    preview:
      validation.data ?? null,

    canPlaceOrder:
      preferencesReady &&
      validation.success,

    updateForm,

    resetForm,

    setMarket,

    setSide,

    setOrderType,

    setQuantity:
      (quantity) =>
        updateForm({ quantity }),

    setLeverage:
      (leverage) =>
        updateForm({ leverage }),

    setLimitPrice:
      (limitPrice) =>
        updateForm({ limitPrice }),

    setStopPrice:
      (stopPrice) =>
        updateForm({ stopPrice }),

    setStopLoss:
      (stopLoss) =>
        updateForm({ stopLoss }),

    setTakeProfit:
      (takeProfit) =>
        updateForm({ takeProfit }),

    setTrailingPercentage:
      (trailingPercentage) =>
        updateForm({
          trailingPercentage,
        }),

    placePaperOrder,

    cancelOrder,

    closePosition,

    updatePositionProtection,

    processPaperPrice,

    setPaperConversionRate,

    filters,

    updateFilters,

    setPage,

    resetFilters,

    orderHistory,

    getOrder,

    getPosition,

    selectedOrderId,

    selectedOrder,

    selectOrder:
      setSelectedOrderId,

    selectedPositionId,

    selectedPosition,

    selectPosition:
      setSelectedPositionId,

    getTradingPolicy,

    resetPaperAccount,

    submitRealOrder,

    engineStatus: {
      ...getTradingEngineStatus(),

      paperAccountSettlementAvailable:
        true,

      persistentAccount: false,

      livePriceMonitoring: false,
    },

    lastUpdatedAt:
      state.updatedAt,

    error,

    clearError:
      () => setError(null),
  };

  return (
    <TradingContext.Provider value={value}>
      {children}
    </TradingContext.Provider>
  );
}

// ==========================================
// 36. MAIN TRADING HOOK
// ==========================================

export function useTrading() {
  const context =
    useContext(TradingContext);

  if (!context) {
    throw new Error(
      "useTrading must be used inside TradingProvider."
    );
  }

  return context;
}

// ==========================================
// 37. TRADING ACCOUNT HOOK
// ==========================================

export function useTradingAccount() {
  const context = useTrading();

  return {
    ready: context.ready,

    account: context.account,

    summary:
      context.accountSummary,

    privacyMode:
      context.privacyMode,

    performance:
      context.performance,

    reset:
      context.resetPaperAccount,

    mode: context.mode,
  };
}

// ==========================================
// 38. ORDER FORM HOOK
// ==========================================

export function useTradingForm() {
  const context = useTrading();

  return {
    form: context.form,

    validation:
      context.validation,

    preview: context.preview,

    canPlaceOrder:
      context.canPlaceOrder,

    updateForm:
      context.updateForm,

    setMarket:
      context.setMarket,

    setSide:
      context.setSide,

    setType:
      context.setOrderType,

    setQuantity:
      context.setQuantity,

    setLeverage:
      context.setLeverage,

    setLimitPrice:
      context.setLimitPrice,

    setStopPrice:
      context.setStopPrice,

    setStopLoss:
      context.setStopLoss,

    setTakeProfit:
      context.setTakeProfit,

    setTrailingPercentage:
      context.setTrailingPercentage,

    placeOrder:
      context.placePaperOrder,

    reset:
      context.resetForm,
  };
}

// ==========================================
// 39. ORDER MANAGEMENT HOOK
// ==========================================

export function useTradingOrders() {
  const context = useTrading();

  return {
    orders: context.orders,

    openOrders:
      context.openOrders,

    history:
      context.orderHistory,

    statistics:
      context.orderStatistics,

    filters:
      context.filters,

    updateFilters:
      context.updateFilters,

    setPage:
      context.setPage,

    resetFilters:
      context.resetFilters,

    getOrder:
      context.getOrder,

    selectedOrder:
      context.selectedOrder,

    selectOrder:
      context.selectOrder,

    cancelOrder:
      context.cancelOrder,
  };
}

// ==========================================
// 40. POSITION MANAGEMENT HOOK
// ==========================================

export function useTradingPositions() {
  const context = useTrading();

  return {
    positions:
      context.positions,

    openPositions:
      context.openPositions,

    metrics:
      context.accountSummary
        .positionMetrics,

    history:
      context.history,

    selectedPosition:
      context.selectedPosition,

    selectPosition:
      context.selectPosition,

    getPosition:
      context.getPosition,

    closePosition:
      context.closePosition,

    updateProtection:
      context.updatePositionProtection,
  };
}

// ==========================================
// 41. TRADING PERFORMANCE HOOK
// ==========================================

export function useTradingPerformance() {
  const context = useTrading();

  return {
    performance:
      context.performance,

    accountSummary:
      context.accountSummary,

    history:
      context.history,

    mode: context.mode,
  };
}

// ==========================================
// 42. PAPER MARKET SIMULATION HOOK
// ==========================================

export function usePaperMarket() {
  const context = useTrading();

  return {
    marks: context.marks,

    conversionRates:
      context.conversionRates,

    processPrice:
      context.processPaperPrice,

    setConversionRate:
      context.setPaperConversionRate,

    mode: "paper",

    isLive: false,
  };
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL TRADING CONTEXT V1
// ==========================================


import Decimal from "decimal.js";

import {
  normalizeCurrency,
  convertCurrency,
  formatMoney,
} from "./currency-engine.js";

// ==========================================
// SPL TRADEX PRO
// ADVANCED PORTFOLIO & ANALYTICS ENGINE
// VERSION 1.0
// ==========================================

const D = Decimal.clone({
  precision: 50,
  rounding: Decimal.ROUND_HALF_EVEN,
});

export const PORTFOLIO_CONFIG = Object.freeze({
  version: 1,
  baseCurrency: "USD",
  maximumRecords: 50000,
  maximumEquityPoints: 20000,
  annualizationDays: 365,
  minimumRiskObservations: 30,
  defaultRiskFreeRate: "0",
  supportedMarkets: Object.freeze([
    "crypto",
    "forex",
  ]),
});

export const PORTFOLIO_PERIODS = Object.freeze([
  { id: "1d", label: "Today" },
  { id: "7d", label: "7 Days" },
  { id: "30d", label: "30 Days" },
  { id: "90d", label: "90 Days" },
  { id: "1y", label: "1 Year" },
  { id: "all", label: "All Time" },
]);

// ==========================================
// 01. ERROR HANDLING
// ==========================================

export class PortfolioError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "PortfolioError";
    this.code = code;
  }
}

function fail(code, message) {
  throw new PortfolioError(code, message);
}

// ==========================================
// 02. DECIMAL HELPERS
// ==========================================

function number(value, label = "Value") {
  if (
    value === null ||
    value === undefined ||
    typeof value === "boolean" ||
    (
      typeof value === "string" &&
      (!value.trim() || value.length > 100)
    )
  ) {
    fail(
      "INVALID_NUMBER",
      `${label} must be a valid number.`
    );
  }

  let result;

  try {
    result = new D(
      Decimal.isDecimal(value)
        ? value.toString()
        : value
    );
  } catch {
    fail(
      "INVALID_NUMBER",
      `${label} must be a valid number.`
    );
  }

  if (
    !result.isFinite() ||
    result.abs().gt("1000000000000000000")
  ) {
    fail(
      "INVALID_NUMBER",
      `${label} is outside supported limits.`
    );
  }

  return result;
}

function nonNegative(value, label) {
  const result = number(value, label);

  if (result.lt(0)) {
    fail(
      "NEGATIVE_VALUE",
      `${label} cannot be negative.`
    );
  }

  return result;
}

function positive(value, label) {
  const result = number(value, label);

  if (result.lte(0)) {
    fail(
      "INVALID_POSITIVE_VALUE",
      `${label} must exceed zero.`
    );
  }

  return result;
}

function sum(values) {
  return values.reduce(
    (total, value) =>
      total.plus(number(value)),
    new D(0)
  );
}

function output(value, places = 8) {
  return number(value)
    .toDecimalPlaces(places)
    .toFixed();
}

function average(values) {
  return values.length
    ? sum(values).div(values.length)
    : null;
}

function percent(part, total) {
  const denominator = number(total);

  return denominator.isZero()
    ? null
    : output(
        number(part)
          .div(denominator)
          .mul(100),
        6
      );
}

function validateList(
  records,
  maximum = PORTFOLIO_CONFIG.maximumRecords
) {
  if (
    !Array.isArray(records) ||
    records.length > maximum
  ) {
    fail(
      "INVALID_RECORDS",
      "Invalid or oversized analytics dataset."
    );
  }

  return records;
}

// ==========================================
// 03. TIMESTAMP VALIDATION
// ==========================================

function timestamp(value) {
  const result =
    typeof value === "number"
      ? value
      : Date.parse(value);

  if (
    !Number.isFinite(result) ||
    result < 0 ||
    result > 8640000000000000
  ) {
    fail(
      "INVALID_TIMESTAMP",
      "Invalid observation timestamp."
    );
  }

  return result;
}

function iso(value) {
  return new Date(
    timestamp(value)
  ).toISOString();
}

// ==========================================
// 04. PERIOD RANGE ENGINE
//
// Calendar boundaries use UTC.
// ==========================================

export function getPortfolioPeriodRange(
  period = "all",
  now = Date.now()
) {
  const end = timestamp(now);

  if (period === "all") {
    return {
      period,
      start: null,
      end,
      timezone: "UTC",
    };
  }

  if (period === "1d") {
    const start = new Date(end);

    start.setUTCHours(0, 0, 0, 0);

    return {
      period,
      start: start.getTime(),
      end,
      timezone: "UTC",
    };
  }

  const days = {
    "7d": 7,
    "30d": 30,
    "90d": 90,
    "1y": 365,
  }[period];

  if (!days) {
    fail(
      "INVALID_PERIOD",
      "Unsupported portfolio period."
    );
  }

  return {
    period,
    start: end - days * 86400000,
    end,
    timezone: "UTC",
  };
}

// ==========================================
// 05. ROI CALCULATION
//
// Simple return, not time-weighted return.
// External cash flows must be supplied.
// ==========================================

export function calculateROI({
  initialValue,
  currentValue,
  netCashFlows = "0",
}) {
  const initial = positive(
    initialValue,
    "Initial value"
  );

  const current = number(
    currentValue,
    "Current value"
  );

  const flows = number(
    netCashFlows,
    "Net cash flows"
  );

  const profit = current
    .minus(initial)
    .minus(flows);

  return {
    initialValue: initial.toFixed(),
    currentValue: current.toFixed(),
    netCashFlows: flows.toFixed(),
    profitLoss: profit.toFixed(),
    roi: output(
      profit.div(initial).mul(100),
      6
    ),
    method: "simple-cash-flow-adjusted",
    direction: profit.gt(0)
      ? "profit"
      : profit.lt(0)
        ? "loss"
        : "neutral",
  };
}

// ==========================================
// 06. PAPER TRADE NORMALIZATION
//
// Compatible with TradingContext V1.
// Realized P&L is already in USD.
// ==========================================

export function normalizeClosedTrade(trade) {
  if (
    !trade ||
    trade.mode !== "paper" ||
    trade.status !== "closed" ||
    typeof trade.id !== "string" ||
    !trade.id
  ) {
    fail(
      "INVALID_TRADE",
      "A closed paper trade is required."
    );
  }

  if (
    !PORTFOLIO_CONFIG.supportedMarkets.includes(
      trade.category
    )
  ) {
    fail(
      "INVALID_MARKET",
      "Unsupported trade category."
    );
  }

  if (!["long", "short"].includes(trade.side)) {
    fail(
      "INVALID_SIDE",
      "Invalid position side."
    );
  }

  if (trade.accountCurrency !== "USD") {
    fail(
      "INVALID_ACCOUNT_CURRENCY",
      "Paper account must use USD."
    );
  }

  const openedAt = timestamp(trade.openedAt);
  const closedAt = timestamp(trade.closedAt);

  if (closedAt < openedAt) {
    fail(
      "INVALID_TRADE_DURATION",
      "Closing time precedes opening time."
    );
  }

  const pnl = number(
    trade.realizedPnL,
    "Realized P&L"
  );

  const entryFee = nonNegative(
    trade.entryFeeAccount,
    "Entry fee"
  );

  const exitFee = nonNegative(
    trade.exitFeeAccount,
    "Exit fee"
  );

  return {
    id: trade.id,
    marketId: trade.marketId,
    symbol: trade.symbol,
    pair: trade.pair,
    category: trade.category,
    side: trade.side,
    quantity: positive(
      trade.quantity,
      "Quantity"
    ).toFixed(),
    entryPrice: positive(
      trade.entryPrice,
      "Entry price"
    ).toFixed(),
    exitPrice: positive(
      trade.exitPrice,
      "Exit price"
    ).toFixed(),
    realizedPnL: pnl.toFixed(),
    totalFees: entryFee
      .plus(exitFee)
      .toFixed(),
    marginAccount: positive(
      trade.marginAccount,
      "Position margin"
    ).toFixed(),
    openedAt,
    closedAt,
    durationMs: closedAt - openedAt,
    closeReason:
      trade.closeReason ?? "unknown",
    currency: "USD",
    mode: "paper",
  };
}

export function normalizeTradeHistory(trades) {
  const records = validateList(trades);
  const unique = new Map();

  for (const trade of records) {
    const normalized =
      normalizeClosedTrade(trade);

    if (unique.has(normalized.id)) {
      fail(
        "DUPLICATE_TRADE",
        "Duplicate closed trade detected."
      );
    }

    unique.set(
      normalized.id,
      normalized
    );
  }

  return [...unique.values()].sort(
    (a, b) =>
      a.closedAt - b.closedAt ||
      a.id.localeCompare(b.id)
  );
}

// ==========================================
// 07. TRADE HISTORY FILTERING
// ==========================================

export function filterPortfolioTrades(
  trades,
  {
    period = "all",
    category = "all",
    marketId = "all",
    side = "all",
    outcome = "all",
    now = Date.now(),
  } = {}
) {
  const range =
    getPortfolioPeriodRange(period, now);

  return normalizeTradeHistory(trades)
    .filter((trade) => {
      if (
        range.start !== null &&
        trade.closedAt < range.start
      ) {
        return false;
      }

      if (trade.closedAt > range.end) {
        return false;
      }

      if (
        category !== "all" &&
        trade.category !== category
      ) {
        return false;
      }

      if (
        marketId !== "all" &&
        trade.marketId !== marketId
      ) {
        return false;
      }

      if (
        side !== "all" &&
        trade.side !== side
      ) {
        return false;
      }

      const pnl = number(
        trade.realizedPnL
      );

      if (outcome === "profit") {
        return pnl.gt(0);
      }

      if (outcome === "loss") {
        return pnl.lt(0);
      }

      if (outcome === "neutral") {
        return pnl.isZero();
      }

      return true;
    });
}

// ==========================================
// 08. TRADING PERFORMANCE ENGINE
// ==========================================

function summarizeTrades(records) {
  const winners = records.filter(
    (trade) =>
      number(trade.realizedPnL).gt(0)
  );

  const losers = records.filter(
    (trade) =>
      number(trade.realizedPnL).lt(0)
  );

  const grossProfit = sum(
    winners.map(
      (trade) => trade.realizedPnL
    )
  );

  const grossLoss = sum(
    losers.map(
      (trade) => trade.realizedPnL
    )
  ).abs();

  const net = grossProfit.minus(
    grossLoss
  );

  const total = records.length;

  const fees = sum(
    records.map(
      (trade) => trade.totalFees
    )
  );

  let winningStreak = 0;
  let losingStreak = 0;
  let maximumWinningStreak = 0;
  let maximumLosingStreak = 0;

  for (const trade of records) {
    const pnl = number(
      trade.realizedPnL
    );

    winningStreak = pnl.gt(0)
      ? winningStreak + 1
      : 0;

    losingStreak = pnl.lt(0)
      ? losingStreak + 1
      : 0;

    maximumWinningStreak = Math.max(
      maximumWinningStreak,
      winningStreak
    );

    maximumLosingStreak = Math.max(
      maximumLosingStreak,
      losingStreak
    );
  }

  return {
    totalTrades: total,
    winningTrades: winners.length,
    losingTrades: losers.length,

    breakEvenTrades:
      total -
      winners.length -
      losers.length,

    winRate: total
      ? output(
          new D(winners.length)
            .div(total)
            .mul(100),
          4
        )
      : null,

    grossProfit:
      grossProfit.toFixed(),

    grossLoss:
      grossLoss.toFixed(),

    netRealizedPnL:
      net.toFixed(),

    totalFees:
      fees.toFixed(),

    averageTrade: total
      ? output(net.div(total))
      : null,

    averageWin: winners.length
      ? output(
          grossProfit.div(
            winners.length
          )
        )
      : null,

    averageLoss: losers.length
      ? output(
          grossLoss.div(
            losers.length
          )
        )
      : null,

    profitFactor: grossLoss.gt(0)
      ? output(
          grossProfit.div(grossLoss),
          6
        )
      : null,

    profitFactorStatus:
      grossLoss.gt(0)
        ? "available"
        : grossProfit.gt(0)
          ? "no-losing-trades"
          : "insufficient-data",

    bestTrade: total
      ? D.max(
          ...records.map(
            (trade) =>
              number(trade.realizedPnL)
          )
        ).toFixed()
      : null,

    worstTrade: total
      ? D.min(
          ...records.map(
            (trade) =>
              number(trade.realizedPnL)
          )
        ).toFixed()
      : null,

    averageDurationMs: total
      ? Math.round(
          records.reduce(
            (value, trade) =>
              value + trade.durationMs,
            0
          ) / total
        )
      : null,

    maximumWinningStreak,
    maximumLosingStreak,

    currency: "USD",
    mode: "paper",

    // Realized P&L already includes fees.
    feesAlreadyIncludedInPnL: true,
  };
}

export function calculateTradePerformance(
  trades,
  options = {}
) {
  return summarizeTrades(
    filterPortfolioTrades(
      trades,
      options
    )
  );
}

// ==========================================
// 09. MULTI-CURRENCY ASSET VALUATION
//
// Intended for actual asset holdings.
// Leveraged positions must not be treated
// as owned asset balances.
// ==========================================

export function calculateAssetValuation({
  holdings = [],
  targetCurrency = "USD",
  rateSnapshot = null,
  conversionOptions = {},
} = {}) {
  const currency =
    normalizeCurrency(targetCurrency);

  const records =
    validateList(holdings);

  const valued = [];
  const unavailable = [];

  for (const holding of records) {
    if (
      !holding ||
      typeof holding.id !== "string"
    ) {
      fail(
        "INVALID_HOLDING",
        "Invalid holding record."
      );
    }

    const quantity = nonNegative(
      holding.quantity,
      "Holding quantity"
    );

    const price = nonNegative(
      holding.price,
      "Asset price"
    );

    const quoteCurrency =
      normalizeCurrency(
        holding.quoteCurrency
      );

    const originalValue =
      quantity.mul(price);

    try {
      const conversion =
        convertCurrency(
          originalValue.toFixed(),
          quoteCurrency,
          currency,
          rateSnapshot,
          conversionOptions
        );

      valued.push({
        id: holding.id,
        symbol: holding.symbol,
        category:
          holding.category ?? "other",
        quantity: quantity.toFixed(),
        price: price.toFixed(),
        originalValue:
          originalValue.toFixed(),
        originalCurrency:
          quoteCurrency,
        value:
          conversion.unroundedAmount,
        currency,
        rateSource:
          conversion.rateSource,
        synthetic:
          conversion.synthetic === true ||
          holding.synthetic === true,
        stale:
          conversion.stale === true,
      });
    } catch (error) {
      unavailable.push({
        id: holding.id,
        symbol: holding.symbol,
        originalValue:
          originalValue.toFixed(),
        originalCurrency:
          quoteCurrency,
        reason:
          error.code ??
          "VALUATION_UNAVAILABLE",
      });
    }
  }

  const knownTotal = sum(
    valued.map(
      (holding) => holding.value
    )
  );

  const complete =
    unavailable.length === 0;

  return {
    currency,

    total: complete
      ? knownTotal.toFixed()
      : null,

    knownTotal:
      knownTotal.toFixed(),

    complete,

    holdings: valued,
    unavailable,

    synthetic: valued.some(
      (holding) => holding.synthetic
    ),

    stale: valued.some(
      (holding) => holding.stale
    ),
  };
}

// ==========================================
// 10. ASSET ALLOCATION
// ==========================================

export function calculateAssetAllocation(
  entries,
  { currency = "USD" } = {}
) {
  const code =
    normalizeCurrency(currency);

  const groups = new Map();

  for (const entry of validateList(entries)) {
    if (
      normalizeCurrency(entry.currency) !== code
    ) {
      fail(
        "CURRENCY_MISMATCH",
        "Allocation requires one currency."
      );
    }

    const key = String(
      entry.id ?? entry.symbol
    );

    const value = nonNegative(
      entry.value,
      "Asset value"
    );

    const existing =
      groups.get(key);

    groups.set(key, {
      id: key,
      label:
        entry.label ??
        entry.symbol ??
        key,
      category:
        entry.category ?? "other",
      value: value.plus(
        existing?.value ?? "0"
      ).toFixed(),
    });
  }

  const records =
    [...groups.values()];

  const total = sum(
    records.map(
      (entry) => entry.value
    )
  );

  const allocation = records
    .map((entry) => ({
      ...entry,
      percentage: total.gt(0)
        ? percent(entry.value, total)
        : "0",
      currency: code,
    }))
    .sort(
      (a, b) =>
        number(b.value)
          .comparedTo(a.value)
    );

  return {
    total: total.toFixed(),
    currency: code,
    allocation,
  };
}

// ==========================================
// 11. CATEGORY ALLOCATION
// ==========================================

export function calculateCategoryAllocation(
  entries,
  options = {}
) {
  return calculateAssetAllocation(
    validateList(entries).map(
      (entry) => ({
        ...entry,
        id:
          entry.category ?? "other",
        label:
          entry.category ?? "other",
      })
    ),
    options
  );
}

// ==========================================
// 12. PORTFOLIO CONCENTRATION
//
// HHI measures concentration, not
// volatility or probability of loss.
// ==========================================

export function calculateConcentrationRisk(
  entries,
  options = {}
) {
  const result =
    calculateAssetAllocation(
      entries,
      options
    );

  const total = number(
    result.total
  );

  if (total.isZero()) {
    return {
      available: false,
      hhi: null,
      effectiveAssetCount: null,
      largestAllocation: null,
      topThreeAllocation: null,
    };
  }

  const weights =
    result.allocation.map(
      (entry) =>
        number(entry.value)
          .div(total)
    );

  const hhi = weights.reduce(
    (value, weight) =>
      value.plus(weight.pow(2)),
    new D(0)
  );

  return {
    available: true,

    hhi: output(hhi, 8),

    effectiveAssetCount:
      output(
        new D(1).div(hhi),
        4
      ),

    largestAllocation:
      result.allocation[0],

    topThreeAllocation:
      output(
        sum(
          weights.slice(0, 3)
        ).mul(100),
        4
      ),

    method:
      "herfindahl-hirschman-index",
  };
}

// ==========================================
// 13. PAPER ACCOUNT VALUATION
//
// Wallet funds are never included.
// ==========================================

export function calculatePaperPortfolio(
  accountSummary
) {
  if (
    !accountSummary ||
    accountSummary.mode !== "paper" ||
    accountSummary.currency !== "USD"
  ) {
    fail(
      "INVALID_PAPER_ACCOUNT",
      "Valid USD paper account required."
    );
  }

  const balance = number(
    accountSummary.balance
  );

  const unrealized = number(
    accountSummary.unrealizedPnL
  );

  const exitFees = nonNegative(
    accountSummary.estimatedExitFees,
    "Estimated exit fees"
  );

  const equity = balance
    .plus(unrealized)
    .minus(exitFees);

  const usedMargin = nonNegative(
    accountSummary.usedMargin,
    "Used margin"
  );

  const initial = positive(
    accountSummary.initialBalance,
    "Initial balance"
  );

  return {
    mode: "paper",
    currency: "USD",

    initialBalance:
      initial.toFixed(),

    balance:
      balance.toFixed(),

    equity:
      equity.toFixed(),

    realizedPnL:
      number(
        accountSummary.realizedPnL
      ).toFixed(),

    unrealizedPnL:
      unrealized.toFixed(),

    estimatedExitFees:
      exitFees.toFixed(),

    totalFees:
      nonNegative(
        accountSummary.totalFees,
        "Total fees"
      ).toFixed(),

    totalReturn:
      equity.minus(initial).toFixed(),

    roi:
      calculateROI({
        initialValue: initial,
        currentValue: equity,
      }).roi,

    usedMargin:
      usedMargin.toFixed(),

    freeMargin:
      equity.minus(usedMargin)
        .toFixed(),

    availableCapital:
      nonNegative(
        accountSummary.availableCapital,
        "Available capital"
      ).toFixed(),

    marginUtilization:
      equity.gt(0)
        ? percent(usedMargin, equity)
        : null,

    openOrderCount:
      accountSummary.openOrderCount,

    openPositionCount:
      accountSummary.openPositionCount,

    estimated: true,
    includesRealWallet: false,
  };
}

// ==========================================
// 14. OPEN POSITION EXPOSURE
//
// Uses absolute marked notional in USD.
// Exposure is not portfolio equity.
// ==========================================

export function calculatePositionExposure({
  positions = [],
  marks = {},
  conversionRates = { USD: "1" },
} = {}) {
  const exposures = [];
  const unavailable = [];

  for (const position of validateList(positions)) {
    if (
      position?.mode !== "paper" ||
      position.status !== "open"
    ) {
      continue;
    }

    if (
      !["long", "short"].includes(
        position.side
      )
    ) {
      fail(
        "INVALID_POSITION_SIDE",
        "Invalid position side."
      );
    }

    const mark =
      marks[position.marketId];

    const rate =
      position.quoteCurrency === "USD"
        ? "1"
        : conversionRates[
            position.quoteCurrency
          ];

    if (
      mark === undefined ||
      rate === undefined
    ) {
      unavailable.push({
        id: position.id,
        marketId: position.marketId,
        reason:
          "MARK_OR_CONVERSION_UNAVAILABLE",
      });

      continue;
    }

    const notional = positive(
      position.quantity,
      "Position quantity"
    )
      .mul(
        positive(mark, "Mark price")
      )
      .mul(
        positive(rate, "Conversion rate")
      );

    exposures.push({
      id: position.id,
      marketId: position.marketId,
      symbol: position.symbol,
      category: position.category,
      side: position.side,
      value: notional.toFixed(),
      currency: "USD",
    });
  }

  const longExposure = sum(
    exposures
      .filter(
        (item) => item.side === "long"
      )
      .map((item) => item.value)
  );

  const shortExposure = sum(
    exposures
      .filter(
        (item) => item.side === "short"
      )
      .map((item) => item.value)
  );

  const complete =
    unavailable.length === 0;

  return {
    currency: "USD",
    complete,

    grossExposure: complete
      ? longExposure
          .plus(shortExposure)
          .toFixed()
      : null,

    netExposure: complete
      ? longExposure
          .minus(shortExposure)
          .toFixed()
      : null,

    knownLongExposure:
      longExposure.toFixed(),

    knownShortExposure:
      shortExposure.toFixed(),

    exposures,
    unavailable,

    estimated: true,
    mode: "paper",
  };
}

// ==========================================
// 15. REALIZED PERFORMANCE CURVE
//
// Closed-trade P&L only.
// Not an account equity curve.
// ==========================================

export function createRealizedPnLCurve(
  trades
) {
  const records =
    normalizeTradeHistory(trades);

  let cumulative = new D(0);

  return records.map((trade) => {
    cumulative = cumulative.plus(
      trade.realizedPnL
    );

    return {
      tradeId: trade.id,
      timestamp: trade.closedAt,
      date: iso(trade.closedAt),
      realizedPnL:
        trade.realizedPnL,
      cumulativePnL:
        cumulative.toFixed(),
      currency: "USD",
      mode: "paper",
    };
  });
}

// ==========================================
// 16. EQUITY SNAPSHOT CREATION
//
// Call only for genuine observations
// of the simulated account state.
// ==========================================

export function createEquitySnapshot({
  accountSummary,
  observedAt = Date.now(),
  netCashFlow = "0",
}) {
  const portfolio =
    calculatePaperPortfolio(
      accountSummary
    );

  return {
    timestamp:
      timestamp(observedAt),

    equity:
      portfolio.equity,

    balance:
      portfolio.balance,

    netCashFlow:
      number(netCashFlow).toFixed(),

    currency: "USD",
    source: "paper-account",
    mode: "paper",
  };
}

export function normalizeEquityHistory(
  snapshots
) {
  const records = validateList(
    snapshots,
    PORTFOLIO_CONFIG.maximumEquityPoints
  );

  const unique = new Map();

  for (const point of records) {
    if (
      point.mode !== "paper" ||
      point.currency !== "USD" ||
      point.source !== "paper-account"
    ) {
      fail(
        "INVALID_EQUITY_SOURCE",
        "Paper equity observations required."
      );
    }

    const time =
      timestamp(point.timestamp);

    if (unique.has(time)) {
      fail(
        "DUPLICATE_EQUITY_TIMESTAMP",
        "Duplicate equity timestamp."
      );
    }

    unique.set(time, {
      timestamp: time,

      equity:
        number(point.equity).toFixed(),

      balance:
        number(point.balance).toFixed(),

      netCashFlow:
        number(
          point.netCashFlow ?? "0"
        ).toFixed(),

      currency: "USD",
      source: "paper-account",
      mode: "paper",
    });
  }

  return [...unique.values()].sort(
    (a, b) =>
      a.timestamp - b.timestamp
  );
}

// ==========================================
// 17. MAXIMUM DRAWDOWN
//
// Requires actual equity observations.
// Cash flows must be zero for this model.
// ==========================================

export function calculateMaximumDrawdown(
  snapshots
) {
  const points =
    normalizeEquityHistory(snapshots);

  if (
    points.length < 2 ||
    number(points[0].equity).lte(0)
  ) {
    return {
      available: false,
      maximumDrawdown: null,
      reason: "INSUFFICIENT_DATA",
    };
  }

  if (
    points.some(
      (point) =>
        !number(
          point.netCashFlow
        ).isZero()
    )
  ) {
    return {
      available: false,
      maximumDrawdown: null,
      reason: "CASH_FLOW_ADJUSTMENT_REQUIRED",
    };
  }

  let peak = number(
    points[0].equity
  );

  let peakTime =
    points[0].timestamp;

  let maximum = new D(0);
  let maximumAmount = new D(0);

  let drawdownStart = null;
  let drawdownEnd = null;

  const series = [];

  for (const point of points) {
    const equity = number(
      point.equity
    );

    if (equity.gt(peak)) {
      peak = equity;
      peakTime = point.timestamp;
    }

    const loss =
      peak.minus(equity);

    const drawdown =
      loss.div(peak).mul(100);

    if (drawdown.gt(maximum)) {
      maximum = drawdown;
      maximumAmount = loss;
      drawdownStart = peakTime;
      drawdownEnd =
        point.timestamp;
    }

    series.push({
      timestamp: point.timestamp,
      equity: equity.toFixed(),
      peak: peak.toFixed(),
      drawdown:
        output(drawdown, 6),
    });
  }

  return {
    available: true,

    maximumDrawdown:
      output(maximum, 6),

    maximumDrawdownAmount:
      maximumAmount.toFixed(),

    drawdownStart,
    drawdownEnd,

    observations:
      points.length,

    series,

    currency: "USD",
    mode: "paper",
  };
}

// ==========================================
// 18. DAILY RETURN SERIES
//
// Requires consecutive UTC daily
// closing observations.
// No missing dates are fabricated.
// ==========================================

export function calculateDailyReturns(
  snapshots
) {
  const points =
    normalizeEquityHistory(snapshots);

  const days = new Map();

  for (const point of points) {
    const day = iso(
      point.timestamp
    ).slice(0, 10);

    const previous =
      days.get(day);

    days.set(day, {
      ...point,
      day,
      netCashFlow: number(
        previous?.netCashFlow ?? "0"
      )
        .plus(point.netCashFlow)
        .toFixed(),
    });
  }

  const daily = [...days.values()];

  const returns = [];
  let missingIntervals = 0;
  let invalidIntervals = 0;

  for (
    let index = 1;
    index < daily.length;
    index += 1
  ) {
    const previous =
      daily[index - 1];

    const current =
      daily[index];

    const gap =
      Date.parse(current.day) -
      Date.parse(previous.day);

    if (gap !== 86400000) {
      missingIntervals += 1;
      continue;
    }

    const start = number(
      previous.equity
    );

    const end = number(
      current.equity
    );

    if (
      start.lte(0) ||
      end.lte(0) ||
      !number(
        current.netCashFlow
      ).isZero()
    ) {
      invalidIntervals += 1;
      continue;
    }

    const value = end
      .minus(start)
      .div(start);

    returns.push({
      date: current.day,
      timestamp:
        current.timestamp,
      value: value.toFixed(),
      percentage:
        output(value.mul(100), 8),
    });
  }

  return {
    returns,
    observations:
      returns.length,
    missingIntervals,
    invalidIntervals,
    dailyClosingObservations:
      daily.length,
    complete:
      missingIntervals === 0 &&
      invalidIntervals === 0,
  };
}

// ==========================================
// 19. RISK-ADJUSTED PERFORMANCE
//
// Daily sample standard deviation.
// Annual risk-free rate is decimal:
// 0.04 means 4% annually.
// ==========================================

export function calculateRiskAdjustedReturns(
  snapshots,
  {
    annualRiskFreeRate = "0",
    annualizationDays =
      PORTFOLIO_CONFIG.annualizationDays,
  } = {}
) {
  if (
    !Number.isInteger(
      annualizationDays
    ) ||
    annualizationDays < 1 ||
    annualizationDays > 366
  ) {
    fail(
      "INVALID_ANNUALIZATION",
      "Invalid annualization period."
    );
  }

  const daily =
    calculateDailyReturns(snapshots);

  if (
    !daily.complete ||
    daily.observations <
      PORTFOLIO_CONFIG
        .minimumRiskObservations
  ) {
    return {
      available: false,
      sharpeRatio: null,
      sortinoRatio: null,
      annualizedVolatility: null,
      observations:
        daily.observations,
      reason: !daily.complete
        ? "INCOMPLETE_DAILY_HISTORY"
        : "INSUFFICIENT_DAILY_HISTORY",
    };
  }

  const values = daily.returns.map(
    (item) => number(item.value)
  );

  const riskFree = number(
    annualRiskFreeRate,
    "Risk-free rate"
  );

  if (riskFree.lte(-1)) {
    fail(
      "INVALID_RISK_FREE_RATE",
      "Risk-free rate must exceed -100%."
    );
  }

  const dailyRiskFree =
    new D(1)
      .plus(riskFree)
      .pow(
        new D(1).div(
          annualizationDays
        )
      )
      .minus(1);

  const mean = average(values);

  const variance = values.reduce(
    (total, value) =>
      total.plus(
        value.minus(mean).pow(2)
      ),
    new D(0)
  ).div(values.length - 1);

  const deviation =
    variance.sqrt();

  const downsideVariance =
    values.reduce(
      (total, value) =>
        total.plus(
          D.min(
            0,
            value.minus(
              dailyRiskFree
            )
          ).pow(2)
        ),
      new D(0)
    ).div(values.length);

  const downsideDeviation =
    downsideVariance.sqrt();

  const annualFactor =
    new D(annualizationDays)
      .sqrt();

  const excessReturn =
    mean.minus(dailyRiskFree);

  return {
    available: true,

    sharpeRatio:
      deviation.gt(0)
        ? output(
            excessReturn
              .div(deviation)
              .mul(annualFactor),
            6
          )
        : null,

    sortinoRatio:
      downsideDeviation.gt(0)
        ? output(
            excessReturn
              .div(downsideDeviation)
              .mul(annualFactor),
            6
          )
        : null,

    annualizedVolatility:
      output(
        deviation
          .mul(annualFactor)
          .mul(100),
        6
      ),

    averageDailyReturn:
      output(mean.mul(100), 8),

    annualRiskFreeRate:
      riskFree.toFixed(),

    annualizationDays,

    observations:
      values.length,

    estimated: true,
    mode: "paper",
  };
}

// ==========================================
// 20. PERFORMANCE GROUPING
//
// UTC daily, weekly and monthly reports.
// Weeks begin on Monday.
// ==========================================

function getGroupKey(time, interval) {
  const date = new Date(time);

  if (interval === "day") {
    return date.toISOString()
      .slice(0, 10);
  }

  if (interval === "month") {
    return date.toISOString()
      .slice(0, 7);
  }

  if (interval === "week") {
    date.setUTCHours(0, 0, 0, 0);

    const weekday =
      (date.getUTCDay() + 6) % 7;

    date.setUTCDate(
      date.getUTCDate() - weekday
    );

    return date.toISOString()
      .slice(0, 10);
  }

  fail(
    "INVALID_INTERVAL",
    "Unsupported report interval."
  );
}

export function groupTradePerformance(
  trades,
  interval = "day"
) {
  if (
    !["day", "week", "month"].includes(
      interval
    )
  ) {
    fail(
      "INVALID_INTERVAL",
      "Unsupported report interval."
    );
  }

  const groups = new Map();

  for (
    const trade of normalizeTradeHistory(
      trades
    )
  ) {
    const key = getGroupKey(
      trade.closedAt,
      interval
    );

    const records =
      groups.get(key) ?? [];

    records.push(trade);

    groups.set(key, records);
  }

  return [...groups.entries()]
    .map(([period, records]) => ({
      period,
      interval,
      ...summarizeTrades(records),
    }))
    .sort(
      (a, b) =>
        a.period.localeCompare(b.period)
    );
}

// ==========================================
// 21. MARKET PERFORMANCE BREAKDOWN
// ==========================================

export function calculateMarketPerformance(
  trades
) {
  const groups = new Map();

  for (
    const trade of normalizeTradeHistory(
      trades
    )
  ) {
    const records =
      groups.get(trade.marketId) ?? [];

    records.push(trade);

    groups.set(
      trade.marketId,
      records
    );
  }

  return [...groups.entries()]
    .map(([marketId, records]) => ({
      marketId,
      symbol: records[0].symbol,
      pair: records[0].pair,
      category: records[0].category,
      ...summarizeTrades(records),
    }))
    .sort(
      (a, b) =>
        number(b.netRealizedPnL)
          .comparedTo(
            a.netRealizedPnL
          )
    );
}

// ==========================================
// 22. CATEGORY PERFORMANCE
// ==========================================

export function calculateCategoryPerformance(
  trades
) {
  const records =
    normalizeTradeHistory(trades);

  return PORTFOLIO_CONFIG
    .supportedMarkets.map(
      (category) => ({
        category,

        ...summarizeTrades(
          records.filter(
            (trade) =>
              trade.category === category
          )
        ),
      })
    );
}

// ==========================================
// 23. LONG / SHORT PERFORMANCE
// ==========================================

export function calculateSidePerformance(
  trades
) {
  const records =
    normalizeTradeHistory(trades);

  return ["long", "short"].map(
    (side) => ({
      side,

      ...summarizeTrades(
        records.filter(
          (trade) =>
            trade.side === side
        )
      ),
    })
  );
}

// ==========================================
// 24. PORTFOLIO DISPLAY VALUATION
//
// Original account remains USD.
// Never relabel unavailable conversions.
// ==========================================

export function formatPortfolioValue({
  amount,
  originalCurrency = "USD",
  displayCurrency = "USD",
  rateSnapshot = null,
  privacyMode = false,
  conversionOptions = {},
}) {
  const from =
    normalizeCurrency(
      originalCurrency
    );

  const to =
    normalizeCurrency(
      displayCurrency
    );

  if (privacyMode) {
    return {
      formatted: "••••••••",
      masked: true,
      currency: to,
    };
  }

  const value =
    number(amount).toFixed();

  try {
    const result =
      convertCurrency(
        value,
        from,
        to,
        rateSnapshot,
        conversionOptions
      );

    return {
      formatted: formatMoney(
        result.convertedAmount,
        to
      ),

      amount:
        result.convertedAmount,

      currency: to,

      converted: from !== to,

      rateSource:
        result.rateSource,

      synthetic:
        result.synthetic,

      stale:
        result.stale,

      fallback: false,
    };
  } catch (error) {
    return {
      formatted:
        formatMoney(value, from),

      amount: value,
      currency: from,
      requestedCurrency: to,
      converted: false,
      fallback: true,

      reason:
        error.code ??
        "CONVERSION_UNAVAILABLE",
    };
  }
}

// ==========================================
// 25. COMPLETE PORTFOLIO REPORT
//
// Current account summary is all-time.
// Period filters apply to closed trades.
// ==========================================

export function createPortfolioReport({
  accountSummary,
  trades = [],
  positions = [],
  marks = {},
  conversionRates = { USD: "1" },
  equityHistory = [],
  period = "all",
  now = Date.now(),
} = {}) {
  const portfolio =
    calculatePaperPortfolio(
      accountSummary
    );

  const exposure =
    calculatePositionExposure({
      positions,
      marks,
      conversionRates,
    });

  const selectedTrades =
    filterPortfolioTrades(
      trades,
      { period, now }
    );

  const range =
    getPortfolioPeriodRange(
      period,
      now
    );

  const history =
    normalizeEquityHistory(
      equityHistory
    ).filter(
      (point) =>
        point.timestamp <= range.end &&
        (
          range.start === null ||
          point.timestamp >= range.start
        )
    );

  const selectedIds = new Set(
    selectedTrades.map(
      (trade) => trade.id
    )
  );

  const rawSelectedTrades =
    trades.filter(
      (trade) =>
        selectedIds.has(trade.id)
    );

  const allocation =
    exposure.complete
      ? calculateAssetAllocation(
          exposure.exposures.map(
            (entry) => ({
              ...entry,
              id: entry.marketId,
            })
          )
        )
      : null;

  return {
    version:
      PORTFOLIO_CONFIG.version,

    generatedAt: iso(now),

    mode: "paper",
    currency: "USD",
    period,
    range,

    accountScope: "all-time",

    portfolio,

    performance:
      summarizeTrades(
        selectedTrades
      ),

    exposure,

    grossExposureToEquity:
      exposure.complete &&
      number(portfolio.equity).gt(0)
        ? output(
            number(
              exposure.grossExposure
            ).div(portfolio.equity),
            6
          )
        : null,

    allocation,

    categoryAllocation:
      exposure.complete
        ? calculateCategoryAllocation(
            exposure.exposures
          )
        : null,

    concentration:
      exposure.complete
        ? calculateConcentrationRisk(
            exposure.exposures.map(
              (entry) => ({
                ...entry,
                id: entry.marketId,
              })
            )
          )
        : null,

    marketPerformance:
      calculateMarketPerformance(
        rawSelectedTrades
      ),

    categoryPerformance:
      calculateCategoryPerformance(
        rawSelectedTrades
      ),

    sidePerformance:
      calculateSidePerformance(
        rawSelectedTrades
      ),

    realizedPnLCurve:
      createRealizedPnLCurve(
        rawSelectedTrades
      ),

    equityHistory: history,

    drawdown:
      calculateMaximumDrawdown(
        history
      ),

    riskAdjustedReturns:
      calculateRiskAdjustedReturns(
        history
      ),

    dailyPerformance:
      groupTradePerformance(
        rawSelectedTrades,
        "day"
      ),

    weeklyPerformance:
      groupTradePerformance(
        rawSelectedTrades,
        "week"
      ),

    monthlyPerformance:
      groupTradePerformance(
        rawSelectedTrades,
        "month"
      ),

    historicalObservations:
      history.length,

    includesRealWallet: false,
    estimated: true,
  };
}

// ==========================================
// 26. SAFE REPORT GENERATION
// ==========================================

export function tryCreatePortfolioReport(
  input
) {
  try {
    return {
      success: true,
      data:
        createPortfolioReport(input),
      error: null,
    };
  } catch (error) {
    return {
      success: false,
      data: null,

      error: {
        code:
          error.code ??
          "PORTFOLIO_ERROR",

        message:
          error.message ??
          "Portfolio calculation failed.",
      },
    };
  }
}

// ==========================================
// 27. CSV EXPORT ENGINE
//
// Protect text fields against spreadsheet
// formula injection.
// ==========================================

function csvCell(value, numeric = false) {
  let text = String(value ?? "");

  if (
    !numeric &&
    /^[\s]*[=+\-@\t\r\n]/.test(text)
  ) {
    text = `'${text}`;
  }

  return `"${text.replaceAll(
    '"',
    '""'
  )}"`;
}

export function exportTradeHistoryCSV(
  trades,
  { privacyMode = false } = {}
) {
  if (privacyMode) {
    fail(
      "PRIVACY_MODE_ENABLED",
      "Disable privacy mode before exporting."
    );
  }

  const records =
    normalizeTradeHistory(trades);

  const headers = [
    "Trade ID",
    "Market",
    "Category",
    "Side",
    "Quantity",
    "Entry Price",
    "Exit Price",
    "Realized PnL",
    "Total Fees",
    "Account Currency",
    "Opened At UTC",
    "Closed At UTC",
    "Close Reason",
    "Mode",
  ];

  const rows = records.map(
    (trade) => [
      csvCell(trade.id),
      csvCell(trade.pair),
      csvCell(trade.category),
      csvCell(trade.side),
      csvCell(trade.quantity, true),
      csvCell(trade.entryPrice, true),
      csvCell(trade.exitPrice, true),
      csvCell(trade.realizedPnL, true),
      csvCell(trade.totalFees, true),
      csvCell(trade.currency),
      csvCell(iso(trade.openedAt)),
      csvCell(iso(trade.closedAt)),
      csvCell(trade.closeReason),
      csvCell(trade.mode),
    ].join(",")
  );

  return [
    headers.map(
      (header) => csvCell(header)
    ).join(","),

    ...rows,
  ].join("\r\n");
}

// ==========================================
// 28. EQUITY HISTORY CSV
// ==========================================

export function exportEquityHistoryCSV(
  snapshots,
  { privacyMode = false } = {}
) {
  if (privacyMode) {
    fail(
      "PRIVACY_MODE_ENABLED",
      "Disable privacy mode before exporting."
    );
  }

  const records =
    normalizeEquityHistory(
      snapshots
    );

  const headers = [
    "Timestamp UTC",
    "Equity",
    "Balance",
    "Net Cash Flow",
    "Currency",
    "Mode",
  ];

  const rows = records.map(
    (point) => [
      csvCell(iso(point.timestamp)),
      csvCell(point.equity, true),
      csvCell(point.balance, true),
      csvCell(point.netCashFlow, true),
      csvCell(point.currency),
      csvCell(point.mode),
    ].join(",")
  );

  return [
    headers.map(
      (header) => csvCell(header)
    ).join(","),

    ...rows,
  ].join("\r\n");
}

// ==========================================
// 29. REPORT FILE NAME
// ==========================================

export function createReportFileName(
  type = "portfolio",
  now = Date.now()
) {
  const allowed = [
    "portfolio",
    "trades",
    "equity",
    "performance",
  ];

  if (!allowed.includes(type)) {
    fail(
      "INVALID_REPORT_TYPE",
      "Unsupported report type."
    );
  }

  const date = iso(now)
    .replaceAll(":", "-")
    .replaceAll(".", "-");

  return `spl-tradex-pro-paper-${type}-${date}.csv`;
}

// ==========================================
// 30. ENGINE STATUS
// ==========================================

export function getPortfolioEngineStatus() {
  return {
    version:
      PORTFOLIO_CONFIG.version,

    mode: "paper",

    portfolioValuationAvailable: true,
    performanceAnalyticsAvailable: true,
    assetAllocationAvailable: true,
    multiCurrencyAvailable: true,
    csvExportAvailable: true,

    historicalMetricsRequireData: true,

    minimumRiskObservations:
      PORTFOLIO_CONFIG
        .minimumRiskObservations,

    persistentHistoryAvailable: false,
    livePortfolioAvailable: false,
    realWalletIncluded: false,

    message:
      "Paper portfolio analytics engine. Historical metrics require recorded observations.",
  };
}

// ==========================================
// 31. PUBLIC ENGINE INTERFACE
// ==========================================

export const portfolioEngine =
  Object.freeze({
    getPortfolioPeriodRange,
    calculateROI,
    normalizeClosedTrade,
    normalizeTradeHistory,
    filterPortfolioTrades,
    calculateTradePerformance,
    calculateAssetValuation,
    calculateAssetAllocation,
    calculateCategoryAllocation,
    calculateConcentrationRisk,
    calculatePaperPortfolio,
    calculatePositionExposure,
    createRealizedPnLCurve,
    createEquitySnapshot,
    normalizeEquityHistory,
    calculateMaximumDrawdown,
    calculateDailyReturns,
    calculateRiskAdjustedReturns,
    groupTradePerformance,
    calculateMarketPerformance,
    calculateCategoryPerformance,
    calculateSidePerformance,
    formatPortfolioValue,
    createPortfolioReport,
    tryCreatePortfolioReport,
    exportTradeHistoryCSV,
    exportEquityHistoryCSV,
    createReportFileName,
    getPortfolioEngineStatus,
  });

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED PORTFOLIO ENGINE V1
// ==========================================

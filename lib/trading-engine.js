
import Decimal from "decimal.js";

import {
  getMarketById,
} from "./market-engine.js";

// ==========================================
// SPL TRADEX PRO
// ADVANCED TRADING & ORDER MANAGEMENT ENGINE
// VERSION 1.0
// ==========================================

const D = Decimal.clone({
  precision: 50,
  rounding: Decimal.ROUND_HALF_EVEN,
  toExpNeg: -50,
  toExpPos: 50,
});

// ==========================================
// 01. GLOBAL TRADING CONFIGURATION
// ==========================================

export const TRADING_CONFIG = Object.freeze({
  version: 1,

  mode: "paper",

  paperTradingEnabled: true,

  realTradingEnabled: false,

  baseCurrency: "USD",

  maximumLeverage: 100,

  defaultLeverage: 1,

  defaultRiskPercentage: "1",

  maximumRiskPercentage: "100",

  maximumQuantity: "1000000000",

  maximumNotional: "1000000000000",

  defaultPageSize: 20,

  maximumPageSize: 100,

  supportedMarkets: Object.freeze([
    "crypto",
    "forex",
  ]),
});

// ==========================================
// 02. ORDER TYPES
// ==========================================

export const ORDER_TYPES = Object.freeze({
  MARKET: "market",

  LIMIT: "limit",

  STOP: "stop",

  STOP_LIMIT: "stop_limit",
});

export const ORDER_SIDES = Object.freeze({
  BUY: "buy",

  SELL: "sell",
});

export const POSITION_SIDES = Object.freeze({
  LONG: "long",

  SHORT: "short",
});

export const ORDER_STATUS = Object.freeze({
  DRAFT: "draft",

  PENDING: "pending",

  OPEN: "open",

  TRIGGERED: "triggered",

  PARTIALLY_FILLED: "partially_filled",

  FILLED: "filled",

  CANCELLED: "cancelled",

  REJECTED: "rejected",

  EXPIRED: "expired",
});

export const POSITION_STATUS = Object.freeze({
  OPEN: "open",

  CLOSED: "closed",

  LIQUIDATED: "liquidated",
});

export const TIME_IN_FORCE = Object.freeze({
  GTC: "gtc",

  IOC: "ioc",

  FOK: "fok",

  DAY: "day",
});

// ==========================================
// 03. ORDER STATUS TRANSITIONS
// ==========================================

const STATUS_TRANSITIONS = Object.freeze({
  draft: Object.freeze([
    "pending",
    "cancelled",
    "rejected",
  ]),

  pending: Object.freeze([
    "open",
    "rejected",
    "cancelled",
    "expired",
  ]),

  open: Object.freeze([
    "triggered",
    "partially_filled",
    "filled",
    "cancelled",
    "expired",
    "rejected",
  ]),

  triggered: Object.freeze([
    "partially_filled",
    "filled",
    "cancelled",
    "expired",
    "rejected",
  ]),

  partially_filled: Object.freeze([
    "filled",
    "cancelled",
    "expired",
  ]),

  filled: Object.freeze([]),

  cancelled: Object.freeze([]),

  rejected: Object.freeze([]),

  expired: Object.freeze([]),
});

export const FINAL_ORDER_STATUSES =
  Object.freeze([
    "filled",
    "cancelled",
    "rejected",
    "expired",
  ]);

// ==========================================
// 04. DEMO TRADING POLICIES
//
// Illustrative settings only.
// Not actual broker or exchange policies.
// ==========================================

export const DEMO_TRADING_POLICIES =
  Object.freeze({
    crypto: Object.freeze({
      maximumLeverage: 20,

      makerFeePercentage: "0.02",

      takerFeePercentage: "0.05",

      maintenanceMarginPercentage: "0.50",

      minimumNotional: "10",

      quantityStep: "0.00000001",
    }),

    forex: Object.freeze({
      maximumLeverage: 100,

      makerFeePercentage: "0.01",

      takerFeePercentage: "0.02",

      maintenanceMarginPercentage: "0.25",

      minimumNotional: "10",

      quantityStep: "1",
    }),
  });

// ==========================================
// 05. TRADING ERROR CLASS
// ==========================================

export class TradingError extends Error {
  constructor(code, message, details = null) {
    super(message);

    this.name = "TradingError";

    this.code = code;

    this.details = details;
  }
}

// ==========================================
// 06. DECIMAL VALIDATION
// ==========================================

function decimal(value, label = "Value") {
  if (
    value === null ||
    value === undefined ||
    typeof value === "boolean" ||
    (
      typeof value === "string" &&
      (
        !value.trim() ||
        value.length > 100
      )
    )
  ) {
    throw new TradingError(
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
    throw new TradingError(
      "INVALID_NUMBER",
      `${label} must be a valid number.`
    );
  }

  if (
    !result.isFinite() ||
    result.abs().gt("1000000000000000000")
  ) {
    throw new TradingError(
      "INVALID_NUMBER",
      `${label} is outside supported limits.`
    );
  }

  return result;
}

function positive(value, label) {
  const result = decimal(value, label);

  if (result.lte(0)) {
    throw new TradingError(
      "INVALID_POSITIVE_VALUE",
      `${label} must be greater than zero.`
    );
  }

  return result;
}

function nonNegative(value, label) {
  const result = decimal(value, label);

  if (result.lt(0)) {
    throw new TradingError(
      "NEGATIVE_VALUE",
      `${label} cannot be negative.`
    );
  }

  return result;
}

function percentage(value, label) {
  const result = nonNegative(value, label);

  if (result.gt(100)) {
    throw new TradingError(
      "INVALID_PERCENTAGE",
      `${label} cannot exceed 100%.`
    );
  }

  return result;
}

function output(value, places = 12) {
  return decimal(value)
    .toDecimalPlaces(
      places,
      Decimal.ROUND_HALF_EVEN
    )
    .toFixed();
}

function optionalPrice(value, label) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  return positive(value, label);
}

// ==========================================
// 07. MARKET VALIDATION
// ==========================================

export function getTradingMarket(marketId) {
  const market = getMarketById(marketId);

  if (!market) {
    throw new TradingError(
      "MARKET_NOT_FOUND",
      "Selected market is unavailable."
    );
  }

  if (
    !TRADING_CONFIG.supportedMarkets.includes(
      market.category
    )
  ) {
    throw new TradingError(
      "UNSUPPORTED_MARKET",
      "This market is not supported."
    );
  }

  return market;
}

export function getTradingPolicy(marketId) {
  const market = getTradingMarket(marketId);

  return {
    ...DEMO_TRADING_POLICIES[
      market.category
    ],

    marketId: market.id,

    quoteCurrency: market.quote,

    mode: "paper",
  };
}

// ==========================================
// 08. ORDER VALIDATION HELPERS
// ==========================================

export function normalizeOrderType(type) {
  if (!Object.values(ORDER_TYPES).includes(type)) {
    throw new TradingError(
      "INVALID_ORDER_TYPE",
      "Unsupported order type."
    );
  }

  return type;
}

export function normalizeOrderSide(side) {
  if (!Object.values(ORDER_SIDES).includes(side)) {
    throw new TradingError(
      "INVALID_ORDER_SIDE",
      "Unsupported order side."
    );
  }

  return side;
}

export function normalizePositionSide(side) {
  if (!Object.values(POSITION_SIDES).includes(side)) {
    throw new TradingError(
      "INVALID_POSITION_SIDE",
      "Unsupported position side."
    );
  }

  return side;
}

export function normalizeOrderStatus(status) {
  if (!Object.values(ORDER_STATUS).includes(status)) {
    throw new TradingError(
      "INVALID_ORDER_STATUS",
      "Unsupported order status."
    );
  }

  return status;
}

export function getPositionSide(orderSide) {
  return normalizeOrderSide(orderSide) === "buy"
    ? "long"
    : "short";
}

export function canTransitionOrderStatus(
  currentStatus,
  nextStatus
) {
  normalizeOrderStatus(currentStatus);

  normalizeOrderStatus(nextStatus);

  return STATUS_TRANSITIONS[
    currentStatus
  ].includes(nextStatus);
}

export function isFinalOrderStatus(status) {
  return FINAL_ORDER_STATUSES.includes(status);
}

// ==========================================
// 09. SECURE IDENTIFIERS
// ==========================================

function secureUUID() {
  if (
    typeof globalThis.crypto?.randomUUID !==
    "function"
  ) {
    throw new TradingError(
      "SECURE_RANDOM_UNAVAILABLE",
      "Secure identifier generation is unavailable."
    );
  }

  return globalThis.crypto.randomUUID();
}

export function createOrderId() {
  return `spl-paper-order-${secureUUID()}`;
}

export function createPositionId() {
  return `spl-paper-position-${secureUUID()}`;
}

export function createOrderReference() {
  return `SPL-ORD-${secureUUID().toUpperCase()}`;
}

export function createOrderIdempotencyKey() {
  return `spl-trade-${secureUUID()}`;
}

// ==========================================
// 10. QUANTITY VALIDATION
//
// Quantity is expressed in base asset units.
// Forex quantity is units, not lots.
// ==========================================

export function normalizeQuantity(
  quantity,
  marketId
) {
  const value = positive(
    quantity,
    "Quantity"
  );

  const policy = getTradingPolicy(marketId);

  const step = positive(
    policy.quantityStep,
    "Quantity step"
  );

  if (
    value.gt(TRADING_CONFIG.maximumQuantity)
  ) {
    throw new TradingError(
      "QUANTITY_LIMIT_EXCEEDED",
      "Quantity exceeds the supported limit."
    );
  }

  if (!value.mod(step).isZero()) {
    throw new TradingError(
      "INVALID_QUANTITY_STEP",
      `Quantity must be a multiple of ${step}.`
    );
  }

  return value.toFixed();
}

// ==========================================
// 11. LEVERAGE VALIDATION
// ==========================================

export function normalizeLeverage(
  leverage,
  marketId
) {
  const policy = getTradingPolicy(marketId);

  const value = positive(
    leverage,
    "Leverage"
  );

  if (
    !value.isInteger() ||
    value.lt(1) ||
    value.gt(policy.maximumLeverage)
  ) {
    throw new TradingError(
      "INVALID_LEVERAGE",
      `Leverage must be between 1 and ${policy.maximumLeverage}.`
    );
  }

  return value.toNumber();
}

// ==========================================
// 12. FOREX LOT CONVERSION
// ==========================================

export function forexLotsToUnits(
  lots,
  contractSize = "100000"
) {
  return positive(lots, "Lots")
    .mul(
      positive(contractSize, "Contract size")
    )
    .toFixed();
}

export function forexUnitsToLots(
  units,
  contractSize = "100000"
) {
  return output(
    positive(units, "Units").div(
      positive(contractSize, "Contract size")
    )
  );
}

// ==========================================
// 13. NOTIONAL VALUE
//
// Linear contract model.
// Result is denominated in quote currency.
// ==========================================

export function calculateNotional({
  quantity,
  price,
}) {
  const result = positive(
    quantity,
    "Quantity"
  ).mul(
    positive(price, "Price")
  );

  if (result.gt(TRADING_CONFIG.maximumNotional)) {
    throw new TradingError(
      "NOTIONAL_LIMIT_EXCEEDED",
      "Order value exceeds supported limits."
    );
  }

  return result.toFixed();
}

// ==========================================
// 14. TRADING FEE CALCULATION
// ==========================================

export function calculateTradingFee({
  marketId,

  quantity,

  price,

  liquidity = "taker",
}) {
  if (!["maker", "taker"].includes(liquidity)) {
    throw new TradingError(
      "INVALID_LIQUIDITY_TYPE",
      "Unsupported liquidity type."
    );
  }

  const policy = getTradingPolicy(marketId);

  const notional = decimal(
    calculateNotional({
      quantity,
      price,
    })
  );

  const rate = percentage(
    liquidity === "maker"
      ? policy.makerFeePercentage
      : policy.takerFeePercentage,

    "Fee percentage"
  );

  const fee = notional
    .mul(rate)
    .div(100);

  return {
    notional: notional.toFixed(),

    fee: fee.toFixed(),

    feePercentage: rate.toFixed(),

    liquidity,

    currency: policy.quoteCurrency,

    estimated: true,
  };
}

// ==========================================
// 15. MARGIN CALCULATION
// ==========================================

export function calculateMargin({
  marketId,

  quantity,

  price,

  leverage = 1,
}) {
  const policy = getTradingPolicy(marketId);

  const normalizedLeverage =
    normalizeLeverage(
      leverage,
      marketId
    );

  const notional = decimal(
    calculateNotional({
      quantity,
      price,
    })
  );

  const initialMargin =
    notional.div(normalizedLeverage);

  const maintenanceMargin =
    notional.mul(
      policy.maintenanceMarginPercentage
    ).div(100);

  return {
    notional: notional.toFixed(),

    leverage: normalizedLeverage,

    initialMargin:
      output(initialMargin),

    maintenanceMargin:
      output(maintenanceMargin),

    currency: policy.quoteCurrency,

    estimated: true,
  };
}

// ==========================================
// 16. REQUIRED ORDER CAPITAL
//
// Explicit quote-to-account conversion.
// No currency relabeling.
// ==========================================

export function calculateRequiredCapital({
  marketId,

  quantity,

  price,

  leverage = 1,

  accountCurrency = "USD",

  quoteToAccountRate = null,
}) {
  const market = getTradingMarket(marketId);

  const account = String(
    accountCurrency
  ).toUpperCase();

  if (!/^[A-Z]{3}$/.test(account)) {
    throw new TradingError(
      "INVALID_ACCOUNT_CURRENCY",
      "Invalid account currency."
    );
  }

  const sameCurrency =
    market.quote === account;

  if (
    sameCurrency &&
    quoteToAccountRate !== null &&
    !decimal(quoteToAccountRate).eq(1)
  ) {
    throw new TradingError(
      "INVALID_CONVERSION_RATE",
      "Same-currency conversion must equal one."
    );
  }

  const rate = sameCurrency
    ? new D(1)
    : positive(
        quoteToAccountRate,
        "Quote-to-account exchange rate"
      );

  const margin = calculateMargin({
    marketId,
    quantity,
    price,
    leverage,
  });

  const fees = calculateTradingFee({
    marketId,
    quantity,
    price,
    liquidity: "taker",
  });

  const requiredQuote = decimal(
    margin.initialMargin
  ).plus(fees.fee);

  return {
    quoteCurrency: market.quote,

    accountCurrency: account,

    conversionRate: rate.toFixed(),

    requiredQuote:
      output(requiredQuote),

    requiredAccount:
      output(requiredQuote.mul(rate)),

    margin,

    fees,

    estimated: true,
  };
}

// ==========================================
// 17. PROFIT & LOSS CALCULATION
// ==========================================

export function calculateProfitLoss({
  side,

  quantity,

  entryPrice,

  exitPrice,

  entryFee = "0",

  exitFee = "0",
}) {
  const direction =
    normalizePositionSide(side);

  const size = positive(
    quantity,
    "Quantity"
  );

  const entry = positive(
    entryPrice,
    "Entry price"
  );

  const exit = positive(
    exitPrice,
    "Exit price"
  );

  const totalFees =
    nonNegative(entryFee, "Entry fee")
      .plus(
        nonNegative(exitFee, "Exit fee")
      );

  const gross = direction === "long"
    ? exit.minus(entry).mul(size)
    : entry.minus(exit).mul(size);

  const net = gross.minus(totalFees);

  return {
    grossProfitLoss: gross.toFixed(),

    netProfitLoss: net.toFixed(),

    totalFees: totalFees.toFixed(),

    priceChangePercentage:
      output(
        exit.minus(entry)
          .div(entry)
          .mul(100),
        6
      ),

    profitable: net.gt(0),

    direction:
      net.gt(0)
        ? "profit"
        : net.lt(0)
          ? "loss"
          : "neutral",
  };
}

// ==========================================
// 18. RETURN ON MARGIN
// ==========================================

export function calculateReturnOnMargin({
  profitLoss,

  initialMargin,
}) {
  return output(
    decimal(profitLoss, "Profit or loss")
      .div(
        positive(
          initialMargin,
          "Initial margin"
        )
      )
      .mul(100),

    6
  );
}

// ==========================================
// 19. BREAK-EVEN PRICE
//
// Entry fee and estimated exit fee included.
// ==========================================

export function calculateBreakEvenPrice({
  side,

  quantity,

  entryPrice,

  entryFee = "0",

  exitFeePercentage = "0",
}) {
  const direction =
    normalizePositionSide(side);

  const size = positive(
    quantity,
    "Quantity"
  );

  const entry = positive(
    entryPrice,
    "Entry price"
  );

  const feePerUnit =
    nonNegative(entryFee, "Entry fee")
      .div(size);

  const rate = percentage(
    exitFeePercentage,
    "Exit fee percentage"
  ).div(100);

  if (rate.gte(1)) {
    throw new TradingError(
      "INVALID_EXIT_FEE",
      "Exit fee must be below 100%."
    );
  }

  const price = direction === "long"
    ? entry.plus(feePerUnit)
        .div(new D(1).minus(rate))

    : entry.minus(feePerUnit)
        .div(new D(1).plus(rate));

  return price.gt(0)
    ? output(price)
    : null;
}

// ==========================================
// 20. STOP-LOSS & TAKE-PROFIT VALIDATION
// ==========================================

export function validateProtectionLevels({
  side,

  entryPrice,

  stopLoss = null,

  takeProfit = null,
}) {
  const direction =
    normalizePositionSide(side);

  const entry = positive(
    entryPrice,
    "Entry price"
  );

  const stop = optionalPrice(
    stopLoss,
    "Stop-loss"
  );

  const target = optionalPrice(
    takeProfit,
    "Take-profit"
  );

  if (direction === "long") {
    if (stop && stop.gte(entry)) {
      throw new TradingError(
        "INVALID_STOP_LOSS",
        "Long stop-loss must be below entry."
      );
    }

    if (target && target.lte(entry)) {
      throw new TradingError(
        "INVALID_TAKE_PROFIT",
        "Long take-profit must be above entry."
      );
    }
  } else {
    if (stop && stop.lte(entry)) {
      throw new TradingError(
        "INVALID_STOP_LOSS",
        "Short stop-loss must be above entry."
      );
    }

    if (target && target.gte(entry)) {
      throw new TradingError(
        "INVALID_TAKE_PROFIT",
        "Short take-profit must be below entry."
      );
    }
  }

  return {
    stopLoss: stop?.toFixed() ?? null,

    takeProfit: target?.toFixed() ?? null,

    valid: true,
  };
}

// ==========================================
// 21. RISK-REWARD CALCULATION
//
// Gross estimate before fees and slippage.
// ==========================================

export function calculateRiskReward({
  side,

  quantity,

  entryPrice,

  stopLoss,

  takeProfit,
}) {
  const levels =
    validateProtectionLevels({
      side,
      entryPrice,
      stopLoss,
      takeProfit,
    });

  if (!levels.stopLoss || !levels.takeProfit) {
    throw new TradingError(
      "PROTECTION_LEVELS_REQUIRED",
      "Stop-loss and take-profit are required."
    );
  }

  const entry = positive(
    entryPrice,
    "Entry price"
  );

  const size = positive(
    quantity,
    "Quantity"
  );

  const risk = entry
    .minus(levels.stopLoss)
    .abs()
    .mul(size);

  const reward = decimal(
    levels.takeProfit
  )
    .minus(entry)
    .abs()
    .mul(size);

  return {
    estimatedRisk: risk.toFixed(),

    estimatedReward: reward.toFixed(),

    riskRewardRatio:
      output(reward.div(risk), 4),

    includesFees: false,

    guaranteed: false,
  };
}

// ==========================================
// 22. RISK-BASED POSITION SIZING
//
// Account balance must already be converted
// to the instrument's quote currency.
// ==========================================

export function calculatePositionSize({
  marketId,

  side,

  balanceInQuoteCurrency,

  riskPercentage,

  entryPrice,

  stopLoss,
}) {
  const policy = getTradingPolicy(marketId);

  const levels =
    validateProtectionLevels({
      side,
      entryPrice,
      stopLoss,
    });

  if (!levels.stopLoss) {
    throw new TradingError(
      "STOP_LOSS_REQUIRED",
      "Stop-loss is required for risk sizing."
    );
  }

  const balance = positive(
    balanceInQuoteCurrency,
    "Balance"
  );

  const riskRate = percentage(
    riskPercentage,
    "Risk percentage"
  );

  if (riskRate.isZero()) {
    throw new TradingError(
      "INVALID_RISK_PERCENTAGE",
      "Risk percentage must exceed zero."
    );
  }

  const riskBudget = balance
    .mul(riskRate)
    .div(100);

  const entry = positive(
    entryPrice,
    "Entry price"
  );

  const stop = decimal(
    levels.stopLoss
  );

  const distance = entry
    .minus(stop)
    .abs();

  const feeRate = decimal(
    policy.takerFeePercentage
  ).div(100);

  const estimatedFeesPerUnit =
    entry.plus(stop).mul(feeRate);

  const riskPerUnit = distance.plus(
    estimatedFeesPerUnit
  );

  const step = positive(
    policy.quantityStep,
    "Quantity step"
  );

  const rawQuantity =
    riskBudget.div(riskPerUnit);

  const quantity = D.min(
    rawQuantity,
    TRADING_CONFIG.maximumQuantity
  )
    .div(step)
    .floor()
    .mul(step);

  const notional = quantity.mul(entry);

  return {
    quantity: quantity.toFixed(),

    riskBudget: riskBudget.toFixed(),

    riskPerUnit: riskPerUnit.toFixed(),

    estimatedRisk:
      output(quantity.mul(riskPerUnit)),

    notional: notional.toFixed(),

    meetsMinimum:
      quantity.gt(0) &&
      notional.gte(policy.minimumNotional) &&
      notional.lte(TRADING_CONFIG.maximumNotional),

    currency: policy.quoteCurrency,

    estimated: true,

    guaranteed: false,
  };
}

// ==========================================
// 23. ESTIMATED LIQUIDATION PRICE
//
// Simplified isolated linear margin model.
// Excludes funding, fees, tiered margin,
// broker rules and cross-margin balances.
// ==========================================

export function estimateLiquidationPrice({
  marketId,

  side,

  entryPrice,

  leverage,
}) {
  const direction =
    normalizePositionSide(side);

  const entry = positive(
    entryPrice,
    "Entry price"
  );

  const normalizedLeverage =
    normalizeLeverage(
      leverage,
      marketId
    );

  const policy = getTradingPolicy(marketId);

  const maintenanceRate = decimal(
    policy.maintenanceMarginPercentage
  ).div(100);

  const initialRate =
    new D(1).div(normalizedLeverage);

  if (initialRate.lte(maintenanceRate)) {
    throw new TradingError(
      "INSUFFICIENT_INITIAL_MARGIN",
      "Initial margin must exceed maintenance margin."
    );
  }

  const price = direction === "long"
    ? entry
        .mul(new D(1).minus(initialRate))
        .div(new D(1).minus(maintenanceRate))

    : entry
        .mul(new D(1).plus(initialRate))
        .div(new D(1).plus(maintenanceRate));

  return {
    price:
      price.gt(0)
        ? output(price)
        : null,

    currency: policy.quoteCurrency,

    model: "isolated-linear-estimate",

    estimated: true,

    executable: false,
  };
}

// ==========================================
// 24. TRAILING STOP ENGINE
//
// Trailing stop moves only in a favorable
// direction. Does not execute an order.
// ==========================================

export function calculateTrailingStop({
  side,

  currentPrice,

  previousAnchor = null,

  previousStop = null,

  trailingPercentage,
}) {
  const direction =
    normalizePositionSide(side);

  const current = positive(
    currentPrice,
    "Current price"
  );

  const rate = positive(
    trailingPercentage,
    "Trailing percentage"
  );

  if (rate.gte(100)) {
    throw new TradingError(
      "INVALID_TRAILING_PERCENTAGE",
      "Trailing percentage must be below 100."
    );
  }

  const distance = rate.div(100);

  const oldAnchor = optionalPrice(
    previousAnchor,
    "Previous anchor"
  );

  const oldStop = optionalPrice(
    previousStop,
    "Previous stop"
  );

  const anchor = oldAnchor
    ? direction === "long"
      ? D.max(oldAnchor, current)
      : D.min(oldAnchor, current)
    : current;

  const candidate = direction === "long"
    ? anchor.mul(new D(1).minus(distance))
    : anchor.mul(new D(1).plus(distance));

  const stop = oldStop
    ? direction === "long"
      ? D.max(oldStop, candidate)
      : D.min(oldStop, candidate)
    : candidate;

  return {
    anchor: output(anchor),

    stopPrice: output(stop),

    triggered:
      direction === "long"
        ? current.lte(stop)
        : current.gte(stop),

    trailingPercentage: rate.toFixed(),

    executable: false,
  };
}

// ==========================================
// 25. ORDER PRICE VALIDATION
// ==========================================

function validateOrderPrices({
  type,

  side,

  marketPrice,

  limitPrice,

  stopPrice,
}) {
  const current = positive(
    marketPrice,
    "Market price"
  );

  const limit = optionalPrice(
    limitPrice,
    "Limit price"
  );

  const stop = optionalPrice(
    stopPrice,
    "Stop price"
  );

  if (
    ["limit", "stop_limit"].includes(type) &&
    !limit
  ) {
    throw new TradingError(
      "LIMIT_PRICE_REQUIRED",
      "Limit price is required."
    );
  }

  if (
    ["stop", "stop_limit"].includes(type) &&
    !stop
  ) {
    throw new TradingError(
      "STOP_PRICE_REQUIRED",
      "Stop price is required."
    );
  }

  if (
    !["limit", "stop_limit"].includes(type) &&
    limit
  ) {
    throw new TradingError(
      "UNEXPECTED_LIMIT_PRICE",
      "This order type does not use a limit price."
    );
  }

  if (
    !["stop", "stop_limit"].includes(type) &&
    stop
  ) {
    throw new TradingError(
      "UNEXPECTED_STOP_PRICE",
      "This order type does not use a stop price."
    );
  }

  if (stop) {
    if (
      side === "buy" &&
      stop.lte(current)
    ) {
      throw new TradingError(
        "INVALID_BUY_STOP",
        "Buy stop must be above the current price."
      );
    }

    if (
      side === "sell" &&
      stop.gte(current)
    ) {
      throw new TradingError(
        "INVALID_SELL_STOP",
        "Sell stop must be below the current price."
      );
    }
  }

  return {
    marketPrice: current.toFixed(),

    limitPrice: limit?.toFixed() ?? null,

    stopPrice: stop?.toFixed() ?? null,
  };
}

// ==========================================
// 26. COMPLETE ORDER PREVIEW
//
// No order is submitted.
// No wallet balance is modified.
// ==========================================

export function createOrderPreview({
  marketId,

  type = "market",

  side = "buy",

  quantity,

  leverage = 1,

  limitPrice = null,

  stopPrice = null,

  stopLoss = null,

  takeProfit = null,

  accountCurrency = "USD",

  availableBalance = null,

  quoteToAccountRate = null,
}) {
  const market = getTradingMarket(marketId);

  const policy = getTradingPolicy(marketId);

  const orderType =
    normalizeOrderType(type);

  const orderSide =
    normalizeOrderSide(side);

  const positionSide =
    getPositionSide(orderSide);

  const size =
    normalizeQuantity(
      quantity,
      marketId
    );

  const normalizedLeverage =
    normalizeLeverage(
      leverage,
      marketId
    );

  const prices = validateOrderPrices({
    type: orderType,

    side: orderSide,

    marketPrice: market.price,

    limitPrice,

    stopPrice,
  });

  const estimatedEntry =
    orderType === "limit" ||
    orderType === "stop_limit"
      ? prices.limitPrice

      : orderType === "stop"
        ? prices.stopPrice

        : prices.marketPrice;

  const notional = decimal(
    calculateNotional({
      quantity: size,

      price: estimatedEntry,
    })
  );

  if (notional.lt(policy.minimumNotional)) {
    throw new TradingError(
      "BELOW_MINIMUM_NOTIONAL",
      "Order value is below the demo minimum."
    );
  }

  const protection =
    validateProtectionLevels({
      side: positionSide,

      entryPrice: estimatedEntry,

      stopLoss,

      takeProfit,
    });

  const capital =
    calculateRequiredCapital({
      marketId,

      quantity: size,

      price: estimatedEntry,

      leverage: normalizedLeverage,

      accountCurrency,

      quoteToAccountRate,
    });

  const sufficientBalance =
    availableBalance === null
      ? null
      : nonNegative(
          availableBalance,
          "Available balance"
        ).gte(capital.requiredAccount);

  if (sufficientBalance === false) {
    throw new TradingError(
      "INSUFFICIENT_MARGIN",
      "Available balance is insufficient."
    );
  }

  const riskReward =
    protection.stopLoss &&
    protection.takeProfit

      ? calculateRiskReward({
          side: positionSide,

          quantity: size,

          entryPrice: estimatedEntry,

          ...protection,
        })

      : null;

  const liquidation =
    estimateLiquidationPrice({
      marketId,

      side: positionSide,

      entryPrice: estimatedEntry,

      leverage: normalizedLeverage,
    });

  return Object.freeze({
    marketId: market.id,

    symbol: market.symbol,

    pair: market.pair,

    category: market.category,

    baseCurrency: market.base,

    quoteCurrency: market.quote,

    type: orderType,

    side: orderSide,

    positionSide,

    quantity: size,

    leverage: normalizedLeverage,

    ...prices,

    estimatedEntry,

    notional: notional.toFixed(),

    stopLoss: protection.stopLoss,

    takeProfit: protection.takeProfit,

    capital,

    sufficientBalance,

    riskReward,

    liquidation,

    mode: "paper",

    estimated: true,

    executable: false,
  });
}

// ==========================================
// 27. SAFE ORDER VALIDATION
// ==========================================

export function validateOrder(input) {
  try {
    return {
      success: true,

      data: createOrderPreview(input),

      error: null,
    };
  } catch (error) {
    return {
      success: false,

      data: null,

      error: {
        code:
          error.code ?? "TRADING_ERROR",

        message:
          error.message ??
          "Order validation failed.",

        details:
          error.details ?? null,
      },
    };
  }
}

// ==========================================
// 28. PAPER ORDER DRAFT
// ==========================================

export function createPaperOrder(input) {
  const preview = createOrderPreview(input);

  const timeInForce =
    input.timeInForce ?? "gtc";

  // V1 simulator supports GTC only.
  // IOC, FOK and DAY require additional
  // execution and expiration logic.

  if (timeInForce !== "gtc") {
    throw new TradingError(
      "TIME_IN_FORCE_NOT_IMPLEMENTED",
      "Only GTC is supported by the V1 simulator."
    );
  }

  if (preview.sufficientBalance !== true) {
    throw new TradingError(
      "BALANCE_CHECK_REQUIRED",
      "A valid paper account balance is required."
    );
  }

  const idempotencyKey =
    input.idempotencyKey ??
    createOrderIdempotencyKey();

  if (
    typeof idempotencyKey !== "string" ||
    !/^[a-zA-Z0-9_-]{16,128}$/.test(
      idempotencyKey
    )
  ) {
    throw new TradingError(
      "INVALID_IDEMPOTENCY_KEY",
      "Invalid idempotency key."
    );
  }

  const now = new Date().toISOString();

  return Object.freeze({
    ...preview,

    id: createOrderId(),

    reference: createOrderReference(),

    idempotencyKey,

    timeInForce,

    status: "draft",

    filledQuantity: "0",

    remainingQuantity: preview.quantity,

    averageFillPrice: null,

    triggerActivated: false,

    createdAt: now,

    updatedAt: now,

    submitted: false,

    mode: "paper",
  });
}

// ==========================================
// 29. ORDER STATUS UPDATE
//
// Paper state transition only.
// Fill-related states must be produced by
// an execution controller, not this helper.
// ==========================================

export function transitionPaperOrder(
  order,
  nextStatus
) {
  if (!order || order.mode !== "paper") {
    throw new TradingError(
      "INVALID_PAPER_ORDER",
      "A valid paper order is required."
    );
  }

  if (
    ["filled", "partially_filled"].includes(
      nextStatus
    )
  ) {
    throw new TradingError(
      "EXECUTION_REQUIRED",
      "Fill status requires execution data."
    );
  }

  if (
    !canTransitionOrderStatus(
      order.status,
      nextStatus
    )
  ) {
    throw new TradingError(
      "INVALID_STATUS_TRANSITION",
      "Order status transition is not allowed."
    );
  }

  return Object.freeze({
    ...order,

    status: nextStatus,

    triggerActivated:
      order.triggerActivated ||
      nextStatus === "triggered",

    updatedAt:
      new Date().toISOString(),
  });
}

// ==========================================
// 30. PAPER ORDER TRIGGER EVALUATION
//
// Evaluates a supplied price observation.
// No liquidity or order-book simulation.
// ==========================================

export function evaluatePaperOrder(
  order,
  currentPrice
) {
  if (!order || order.mode !== "paper") {
    throw new TradingError(
      "INVALID_PAPER_ORDER",
      "A valid paper order is required."
    );
  }

  const current = positive(
    currentPrice,
    "Current price"
  );

  if (
    !["open", "triggered"].includes(
      order.status
    )
  ) {
    return {
      eligible: false,

      triggered: false,

      reason: "ORDER_NOT_ACTIVE",

      executable: false,
    };
  }

  const type = normalizeOrderType(
    order.type
  );

  const side = normalizeOrderSide(
    order.side
  );

  const isBuy = side === "buy";

  let triggered =
    order.triggerActivated === true ||
    order.status === "triggered";

  if (
    ["stop", "stop_limit"].includes(type) &&
    !triggered
  ) {
    const stop = positive(
      order.stopPrice,
      "Stop price"
    );

    triggered = isBuy
      ? current.gte(stop)
      : current.lte(stop);
  }

  let eligible = false;

  if (type === "market") {
    eligible = true;
  }

  if (type === "limit") {
    const limit = positive(
      order.limitPrice,
      "Limit price"
    );

    eligible = isBuy
      ? current.lte(limit)
      : current.gte(limit);
  }

  if (type === "stop") {
    eligible = triggered;
  }

  if (type === "stop_limit" && triggered) {
    const limit = positive(
      order.limitPrice,
      "Limit price"
    );

    eligible = isBuy
      ? current.lte(limit)
      : current.gte(limit);
  }

  return {
    eligible,

    triggered,

    observedPrice: current.toFixed(),

    reason:
      eligible
        ? "PAPER_FILL_ELIGIBLE"
        : "WAITING_FOR_PRICE",

    executable: false,

    simulated: true,
  };
}

// ==========================================
// 31. PAPER FILL PREVIEW
//
// Returns hypothetical full-fill details.
// Does not update orders or account balances.
// ==========================================

export function simulatePaperFill({
  order,

  currentPrice,

  slippagePercentage = "0",
}) {
  const evaluation =
    evaluatePaperOrder(
      order,
      currentPrice
    );

  if (!evaluation.eligible) {
    return {
      success: false,

      evaluation,

      fill: null,
    };
  }

  const rate = percentage(
    slippagePercentage,
    "Slippage percentage"
  ).div(100);

  if (rate.gte(1)) {
    throw new TradingError(
      "INVALID_SLIPPAGE",
      "Slippage must be below 100%."
    );
  }

  const observed = positive(
    currentPrice,
    "Current price"
  );

  const price = order.side === "buy"
    ? observed.mul(new D(1).plus(rate))
    : observed.mul(new D(1).minus(rate));

  if (
    ["limit", "stop_limit"].includes(
      order.type
    )
  ) {
    const limit = positive(
      order.limitPrice,
      "Limit price"
    );

    const exceedsLimit =
      order.side === "buy"
        ? price.gt(limit)
        : price.lt(limit);

    if (exceedsLimit) {
      return {
        success: false,

        evaluation,

        fill: null,

        reason: "SLIPPAGE_EXCEEDS_LIMIT",
      };
    }
  }

  const quantity = normalizeQuantity(
    order.remainingQuantity,
    order.marketId
  );

  const fees = calculateTradingFee({
    marketId: order.marketId,

    quantity,

    price,

    liquidity: "taker",
  });

  return {
    success: true,

    evaluation,

    fill: {
      orderId: order.id,

      marketId: order.marketId,

      quantity,

      price: price.toFixed(),

      notional: fees.notional,

      fee: fees.fee,

      currency: fees.currency,

      simulatedAt:
        new Date().toISOString(),

      simulated: true,

      settled: false,
    },
  };
}

// ==========================================
// 32. PAPER POSITION VALUATION
// ==========================================

export function calculatePositionMetrics({
  marketId,

  side,

  quantity,

  entryPrice,

  markPrice,

  leverage = 1,

  entryFee = "0",
}) {
  const market = getTradingMarket(marketId);

  const exitFee = calculateTradingFee({
    marketId,

    quantity,

    price: markPrice,
  });

  const pnl = calculateProfitLoss({
    side,

    quantity,

    entryPrice,

    exitPrice: markPrice,

    entryFee,

    exitFee: exitFee.fee,
  });

  const margin = calculateMargin({
    marketId,

    quantity,

    price: entryPrice,

    leverage,
  });

  return {
    marketId,

    pair: market.pair,

    side,

    quantity: normalizeQuantity(
      quantity,
      marketId
    ),

    entryPrice:
      positive(entryPrice, "Entry price")
        .toFixed(),

    markPrice:
      positive(markPrice, "Mark price")
        .toFixed(),

    grossUnrealizedPnL:
      pnl.grossProfitLoss,

    estimatedNetUnrealizedPnL:
      pnl.netProfitLoss,

    estimatedExitFee:
      exitFee.fee,

    initialMargin:
      margin.initialMargin,

    returnOnMargin:
      calculateReturnOnMargin({
        profitLoss: pnl.netProfitLoss,

        initialMargin:
          margin.initialMargin,
      }),

    liquidation:
      estimateLiquidationPrice({
        marketId,
        side,
        entryPrice,
        leverage,
      }),

    currency: market.quote,

    mode: "paper",

    estimated: true,
  };
}

// ==========================================
// 33. POSITION PROTECTION EVALUATION
// ==========================================

export function evaluatePositionProtection({
  side,

  currentPrice,

  stopLoss = null,

  takeProfit = null,
}) {
  const direction =
    normalizePositionSide(side);

  const current = positive(
    currentPrice,
    "Current price"
  );

  const stop = optionalPrice(
    stopLoss,
    "Stop-loss"
  );

  const target = optionalPrice(
    takeProfit,
    "Take-profit"
  );

  const stopTriggered = stop
    ? direction === "long"
      ? current.lte(stop)
      : current.gte(stop)
    : false;

  const targetTriggered = target
    ? direction === "long"
      ? current.gte(target)
      : current.lte(target)
    : false;

  return {
    stopLossTriggered: stopTriggered,

    takeProfitTriggered: targetTriggered,

    closeSuggested:
      stopTriggered || targetTriggered,

    reason:
      stopTriggered && targetTriggered
        ? "AMBIGUOUS_PROTECTION_LEVELS"
        : stopTriggered
          ? "STOP_LOSS"
          : targetTriggered
            ? "TAKE_PROFIT"
            : null,

    observedPrice: current.toFixed(),

    executable: false,
  };
}

// ==========================================
// 34. ORDER SEARCH & FILTER
// ==========================================

export function filterOrders(
  orders,
  {
    search = "",

    marketId = "all",

    status = "all",

    type = "all",

    side = "all",

    sort = "newest",
  } = {}
) {
  if (!Array.isArray(orders)) {
    throw new TradingError(
      "INVALID_ORDER_HISTORY",
      "Order history must be an array."
    );
  }

  const query = String(search)
    .trim()
    .slice(0, 150)
    .toLowerCase();

  return orders
    .filter((order) => {
      if (
        !order ||
        order.mode !== "paper"
      ) {
        return false;
      }

      if (
        marketId !== "all" &&
        order.marketId !== marketId
      ) {
        return false;
      }

      if (
        status !== "all" &&
        order.status !== status
      ) {
        return false;
      }

      if (
        type !== "all" &&
        order.type !== type
      ) {
        return false;
      }

      if (
        side !== "all" &&
        order.side !== side
      ) {
        return false;
      }

      if (query) {
        return [
          order.id,
          order.reference,
          order.symbol,
          order.pair,
          order.type,
          order.status,
        ].some((value) =>
          String(value ?? "")
            .toLowerCase()
            .includes(query)
        );
      }

      return true;
    })
    .sort((a, b) => {
      const difference =
        Date.parse(b.createdAt) -
        Date.parse(a.createdAt);

      return sort === "oldest"
        ? -difference
        : difference;
    });
}

// ==========================================
// 35. ORDER PAGINATION
// ==========================================

export function paginateOrders(
  orders,
  {
    page = 1,

    pageSize = TRADING_CONFIG.defaultPageSize,
  } = {}
) {
  if (!Array.isArray(orders)) {
    throw new TradingError(
      "INVALID_ORDERS",
      "Invalid order list."
    );
  }

  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(pageSize) ||
    pageSize < 1
  ) {
    throw new TradingError(
      "INVALID_PAGINATION",
      "Invalid pagination settings."
    );
  }

  const size = Math.min(
    pageSize,
    TRADING_CONFIG.maximumPageSize
  );

  const total = orders.length;

  const totalPages =
    Math.ceil(total / size);

  const currentPage = Math.min(
    page,
    Math.max(1, totalPages)
  );

  const start =
    (currentPage - 1) * size;

  return {
    items:
      orders.slice(start, start + size),

    page: currentPage,

    pageSize: size,

    total,

    totalPages,

    hasNext:
      currentPage < totalPages,

    hasPrevious:
      currentPage > 1,
  };
}

export function queryOrders(
  orders,
  options = {}
) {
  return paginateOrders(
    filterOrders(orders, options),
    options
  );
}

// ==========================================
// 36. ORDER STATISTICS
// ==========================================

export function getOrderStatistics(orders) {
  if (!Array.isArray(orders)) {
    throw new TradingError(
      "INVALID_ORDERS",
      "Invalid order history."
    );
  }

  const paperOrders = orders.filter(
    (order) => order?.mode === "paper"
  );

  return {
    total: paperOrders.length,

    open: paperOrders.filter(
      (order) =>
        [
          "open",
          "triggered",
          "partially_filled",
        ].includes(order.status)
    ).length,

    pending: paperOrders.filter(
      (order) =>
        order.status === "pending"
    ).length,

    filled: paperOrders.filter(
      (order) =>
        order.status === "filled"
    ).length,

    cancelled: paperOrders.filter(
      (order) =>
        order.status === "cancelled"
    ).length,

    rejected: paperOrders.filter(
      (order) =>
        order.status === "rejected"
    ).length,

    mode: "paper",
  };
}

// ==========================================
// 37. REAL TRADING GUARD
// ==========================================

export async function submitRealOrder() {
  return {
    success: false,

    data: null,

    error: {
      code: "REAL_TRADING_DISABLED",

      message:
        "Real order execution is not connected.",
    },
  };
}

// ==========================================
// 38. TRADING ENGINE STATUS
// ==========================================

export function getTradingEngineStatus() {
  return {
    version: TRADING_CONFIG.version,

    mode: "paper",

    paperCalculationsAvailable: true,

    paperSimulationAvailable: true,

    paperAccountSettlementAvailable: false,

    realTradingEnabled: false,

    brokerConnected: false,

    exchangeConnected: false,

    supportedMarkets: [
      ...TRADING_CONFIG.supportedMarkets,
    ],

    supportedOrderTypes:
      Object.values(ORDER_TYPES),

    supportedTimeInForce: ["gtc"],

    message:
      "Paper trading calculation engine. No real execution.",
  };
}

// ==========================================
// 39. PUBLIC TRADING ENGINE INTERFACE
// ==========================================

export const tradingEngine =
  Object.freeze({
    getTradingMarket,

    getTradingPolicy,

    normalizeOrderType,

    normalizeOrderSide,

    normalizePositionSide,

    normalizeOrderStatus,

    normalizeQuantity,

    normalizeLeverage,

    getPositionSide,

    canTransitionOrderStatus,

    isFinalOrderStatus,

    createOrderId,

    createPositionId,

    createOrderReference,

    createOrderIdempotencyKey,

    forexLotsToUnits,

    forexUnitsToLots,

    calculateNotional,

    calculateTradingFee,

    calculateMargin,

    calculateRequiredCapital,

    calculateProfitLoss,

    calculateReturnOnMargin,

    calculateBreakEvenPrice,

    validateProtectionLevels,

    calculateRiskReward,

    calculatePositionSize,

    estimateLiquidationPrice,

    calculateTrailingStop,

    createOrderPreview,

    validateOrder,

    createPaperOrder,

    transitionPaperOrder,

    evaluatePaperOrder,

    simulatePaperFill,

    calculatePositionMetrics,

    evaluatePositionProtection,

    filterOrders,

    paginateOrders,

    queryOrders,

    getOrderStatistics,

    submitRealOrder,

    getTradingEngineStatus,
  });

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED TRADING ENGINE V1
// ==========================================

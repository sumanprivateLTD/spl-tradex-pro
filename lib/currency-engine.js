
import Decimal from "decimal.js";

import {
  CURRENCIES,
  CURRENCY_DETAILS,
} from "./app-config.js";

// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL CURRENCY ENGINE
// VERSION 1.0
// ==========================================

// ==========================================
// 01. FINANCIAL DECIMAL CONFIGURATION
// ==========================================

const Money = Decimal.clone({
  precision: 50,

  rounding: Decimal.ROUND_HALF_EVEN,

  toExpNeg: -50,

  toExpPos: 50,
});

export const CURRENCY_CONFIG = Object.freeze({
  baseCurrency: "USD",

  maximumAmount: "1000000000000000000",

  maximumRate: "1000000000000",

  minimumRate: "0.000000000001",

  calculationDecimals: 18,

  rateDecimals: 18,

  refreshIntervalMs: 300000,

  staleAfterMs: 900000,

  maximumFutureOffsetMs: 60000,

  privacyMask: "••••••••",
});

// ==========================================
// 02. CURRENCY METADATA
// ==========================================

export const SUPPORTED_CURRENCIES =
  Object.freeze([...CURRENCIES]);

export const CURRENCY_DECIMALS =
  Object.freeze({
    USD: 2,
    EUR: 2,
    GBP: 2,
    INR: 2,
    JPY: 0,
    AUD: 2,
    CAD: 2,
    CHF: 2,
    SGD: 2,
    AED: 2,
  });

export const RATE_SOURCES =
  Object.freeze([
    "sample",
    "live",
    "cached",
    "manual",
    "historical",
  ]);

// ==========================================
// 03. CUSTOM CURRENCY ERROR
// ==========================================

export class CurrencyError extends Error {
  constructor(code, message) {
    super(message);

    this.name = "CurrencyError";

    this.code = code;
  }
}

// ==========================================
// 04. CURRENCY CODE VALIDATION
// ==========================================

export function normalizeCurrency(currency) {
  if (typeof currency !== "string") {
    throw new CurrencyError(
      "INVALID_CURRENCY",
      "Currency code must be a string."
    );
  }

  const code =
    currency.trim().toUpperCase();

  if (!SUPPORTED_CURRENCIES.includes(code)) {
    throw new CurrencyError(
      "UNSUPPORTED_CURRENCY",
      `Unsupported currency: ${code}`
    );
  }

  return code;
}

export function isSupportedCurrency(currency) {
  try {
    normalizeCurrency(currency);

    return true;
  } catch {
    return false;
  }
}

// ==========================================
// 05. CURRENCY INFORMATION
// ==========================================

export function getCurrencyInfo(currency) {
  const code =
    normalizeCurrency(currency);

  return {
    code,

    ...CURRENCY_DETAILS[code],

    decimals: CURRENCY_DECIMALS[code],
  };
}

export function getSupportedCurrencies() {
  return SUPPORTED_CURRENCIES.map(
    getCurrencyInfo
  );
}

// ==========================================
// 06. DECIMAL VALUE VALIDATION
// ==========================================

function parseDecimal(value, label = "Amount") {
  if (
    typeof value !== "string" &&
    typeof value !== "number" &&
    !Decimal.isDecimal(value)
  ) {
    throw new CurrencyError(
      "INVALID_NUMBER",
      `${label} must be a valid decimal value.`
    );
  }

  if (typeof value === "string") {
    const input = value.trim();

    if (
      input.length > 100 ||
      !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(input)
    ) {
      throw new CurrencyError(
        "INVALID_NUMBER",
        `${label} contains an invalid number.`
      );
    }

    value = input;
  }

  let decimal;

  try {
    decimal = new Money(value);
  } catch {
    throw new CurrencyError(
      "INVALID_NUMBER",
      `${label} contains an invalid number.`
    );
  }

  if (!decimal.isFinite()) {
    throw new CurrencyError(
      "NON_FINITE_NUMBER",
      `${label} must be finite.`
    );
  }

  return decimal;
}

// ==========================================
// 07. AMOUNT VALIDATION
// ==========================================

export function normalizeAmount(
  amount,
  {
    allowNegative = true,
  } = {}
) {
  const value = parseDecimal(
    amount,
    "Amount"
  );

  if (
    !allowNegative &&
    value.lt(0)
  ) {
    throw new CurrencyError(
      "NEGATIVE_AMOUNT",
      "Negative amounts are not allowed."
    );
  }

  if (
    value.abs().gt(
      CURRENCY_CONFIG.maximumAmount
    )
  ) {
    throw new CurrencyError(
      "AMOUNT_LIMIT_EXCEEDED",
      "Amount exceeds the supported limit."
    );
  }

  return value;
}

// ==========================================
// 08. EXCHANGE RATE VALIDATION
// ==========================================

export function normalizeExchangeRate(rate) {
  const value = parseDecimal(
    rate,
    "Exchange rate"
  );

  if (
    value.lt(CURRENCY_CONFIG.minimumRate) ||
    value.gt(CURRENCY_CONFIG.maximumRate)
  ) {
    throw new CurrencyError(
      "INVALID_EXCHANGE_RATE",
      "Exchange rate is outside the supported range."
    );
  }

  return value;
}

// ==========================================
// 09. TIMESTAMP NORMALIZATION
// ==========================================

function normalizeTimestamp(value) {
  let timestamp;

  if (typeof value === "number") {
    timestamp = value;
  } else if (typeof value === "string") {
    timestamp = Date.parse(value);
  } else {
    throw new CurrencyError(
      "INVALID_TIMESTAMP",
      "A valid rate timestamp is required."
    );
  }

  if (
    !Number.isFinite(timestamp) ||
    timestamp <= 0 ||
    timestamp > 8640000000000000
  ) {
    throw new CurrencyError(
      "INVALID_TIMESTAMP",
      "Exchange rate timestamp is invalid."
    );
  }

  return Math.floor(timestamp);
}

// ==========================================
// 10. EXCHANGE RATE SNAPSHOT
//
// Rate convention:
// 1 base currency = N target currency.
//
// Example:
// base: USD
// rates: { USD: 1, INR: 85 }
//
// Means:
// 1 USD = 85 INR
// ==========================================

export function createRateSnapshot({
  base = "USD",

  rates,

  source = "manual",

  provider = null,

  timestamp,

  staleAfterMs =
    CURRENCY_CONFIG.staleAfterMs,
} = {}) {
  const baseCurrency =
    normalizeCurrency(base);

  if (
    !rates ||
    typeof rates !== "object" ||
    Array.isArray(rates)
  ) {
    throw new CurrencyError(
      "INVALID_RATE_TABLE",
      "Exchange rate table is required."
    );
  }

  if (!RATE_SOURCES.includes(source)) {
    throw new CurrencyError(
      "INVALID_RATE_SOURCE",
      "Unsupported exchange rate source."
    );
  }

  const observedAt =
    normalizeTimestamp(timestamp);

  if (
    observedAt >
    Date.now() +
      CURRENCY_CONFIG.maximumFutureOffsetMs
  ) {
    throw new CurrencyError(
      "FUTURE_RATE_TIMESTAMP",
      "Exchange rate timestamp is in the future."
    );
  }

  if (
    !Number.isFinite(staleAfterMs) ||
    staleAfterMs <= 0
  ) {
    throw new CurrencyError(
      "INVALID_EXPIRATION",
      "Rate expiration must be positive."
    );
  }

  const normalizedRates = {};

  for (const [currency, rate] of Object.entries(rates)) {
    if (!isSupportedCurrency(currency)) {
      continue;
    }

    const code =
      normalizeCurrency(currency);

    const normalizedRate =
      normalizeExchangeRate(rate)
        .toString();

    if (
      Object.hasOwn(normalizedRates, code) &&
      normalizedRates[code] !== normalizedRate
    ) {
      throw new CurrencyError(
        "DUPLICATE_RATE",
        `Conflicting exchange rates for ${code}.`
      );
    }

    normalizedRates[code] =
      normalizedRate;
  }

  if (
    Object.hasOwn(
      normalizedRates,
      baseCurrency
    ) &&
    !new Money(
      normalizedRates[baseCurrency]
    ).eq(1)
  ) {
    throw new CurrencyError(
      "INVALID_BASE_RATE",
      "Base currency rate must equal one."
    );
  }

  normalizedRates[baseCurrency] = "1";

  return Object.freeze({
    version: 1,

    base: baseCurrency,

    rates: Object.freeze(
      normalizedRates
    ),

    source,

    provider:
      typeof provider === "string"
        ? provider.slice(0, 100)
        : null,

    timestamp: observedAt,

    staleAfterMs,

    synthetic: source === "sample",
  });
}

// ==========================================
// 11. SAMPLE EXCHANGE RATES
//
// Development demonstration only.
// These are not current market rates.
// ==========================================

export const SAMPLE_EXCHANGE_RATES =
  Object.freeze({
    USD: "1",
    EUR: "0.92",
    GBP: "0.78",
    INR: "85",
    JPY: "150",
    AUD: "1.53",
    CAD: "1.42",
    CHF: "0.89",
    SGD: "1.34",
    AED: "3.6725",
  });

export function createSampleRateSnapshot() {
  return createRateSnapshot({
    base: "USD",

    rates: SAMPLE_EXCHANGE_RATES,

    source: "sample",

    provider: "SPL Development Data",

    timestamp: Date.UTC(2025, 0, 1),

    staleAfterMs:
      CURRENCY_CONFIG.staleAfterMs,
  });
}

// ==========================================
// 12. SNAPSHOT VALIDATION
// ==========================================

export function validateRateSnapshot(snapshot) {
  if (
    !snapshot ||
    typeof snapshot !== "object"
  ) {
    throw new CurrencyError(
      "RATE_SNAPSHOT_REQUIRED",
      "An exchange rate snapshot is required."
    );
  }

  return createRateSnapshot(snapshot);
}

// ==========================================
// 13. EXCHANGE RATE FRESHNESS
// ==========================================

export function getRateStatus(
  snapshot,
  now = Date.now()
) {
  if (!snapshot) {
    return {
      status: "unavailable",
      usable: false,
      stale: true,
      ageMs: null,
    };
  }

  let data;

  try {
    data = validateRateSnapshot(snapshot);

    if (!Number.isFinite(now)) {
      throw new Error("Invalid clock.");
    }
  } catch {
    return {
      status: "invalid",
      usable: false,
      stale: true,
      ageMs: null,
    };
  }

  const ageMs = Math.max(
    0,
    now - data.timestamp
  );

  const stale =
    ageMs >= data.staleAfterMs;

  if (data.source === "sample") {
    return {
      status: "sample",
      usable: false,
      stale,
      ageMs,
    };
  }

  if (data.source === "historical") {
    return {
      status: "historical",
      usable: false,
      stale,
      ageMs,
    };
  }

  if (data.source === "manual") {
    return {
      status: "manual",
      usable: false,
      stale,
      ageMs,
    };
  }

  if (stale) {
    return {
      status: "stale",
      usable: false,
      stale: true,
      ageMs,
    };
  }

  return {
    status:
      data.source === "cached"
        ? "cached"
        : "live",

    usable: true,

    stale: false,

    ageMs,
  };
}

// ==========================================
// 14. RATE USAGE POLICY
// ==========================================

function assertRateUsage(
  snapshot,
  {
    allowSample = false,
    allowStale = false,
    allowHistorical = false,
    allowManual = false,
  } = {}
) {
  const status =
    getRateStatus(snapshot);

  if (
    status.status === "invalid" ||
    status.status === "unavailable"
  ) {
    throw new CurrencyError(
      "RATES_UNAVAILABLE",
      "Valid exchange rates are unavailable."
    );
  }

  if (status.status === "sample") {
    if (!allowSample) {
      throw new CurrencyError(
        "SAMPLE_RATE_BLOCKED",
        "Sample rates require explicit permission."
      );
    }

    return status;
  }

  if (status.status === "historical") {
    if (!allowHistorical) {
      throw new CurrencyError(
        "HISTORICAL_RATE_BLOCKED",
        "Historical rates require explicit permission."
      );
    }

    return status;
  }

  if (
    status.status === "manual" &&
    !allowManual
  ) {
    throw new CurrencyError(
      "MANUAL_RATE_BLOCKED",
      "Manual rates require explicit permission."
    );
  }

  if (
    status.stale &&
    !allowStale
  ) {
    throw new CurrencyError(
      "STALE_EXCHANGE_RATE",
      "Exchange rates have expired."
    );
  }

  return status;
}

// ==========================================
// 15. AVAILABLE CURRENCIES
// ==========================================

export function getAvailableCurrencies(
  snapshot
) {
  if (!snapshot) return [];

  const data =
    validateRateSnapshot(snapshot);

  return Object.keys(data.rates)
    .map(getCurrencyInfo);
}

// ==========================================
// 16. MISSING RATE DETECTION
// ==========================================

export function getMissingCurrencies(
  snapshot
) {
  if (!snapshot) {
    return [...SUPPORTED_CURRENCIES];
  }

  const data =
    validateRateSnapshot(snapshot);

  return SUPPORTED_CURRENCIES.filter(
    (currency) =>
      !Object.hasOwn(
        data.rates,
        currency
      )
  );
}

// ==========================================
// 17. CROSS-CURRENCY RATE CALCULATION
//
// EUR -> INR:
// INR rate / EUR rate
// ==========================================

export function getExchangeRate(
  fromCurrency,
  toCurrency,
  snapshot,
  options = {}
) {
  const from =
    normalizeCurrency(fromCurrency);

  const to =
    normalizeCurrency(toCurrency);

  if (from === to) {
    return "1";
  }

  const data =
    validateRateSnapshot(snapshot);

  assertRateUsage(data, options);

  const fromRate =
    data.rates[from];

  const toRate =
    data.rates[to];

  if (
    fromRate === undefined ||
    toRate === undefined
  ) {
    throw new CurrencyError(
      "MISSING_EXCHANGE_RATE",
      `Exchange rate unavailable for ${from}/${to}.`
    );
  }

  return new Money(toRate)
    .div(fromRate)
    .toString();
}

// ==========================================
// 18. ROUNDING CONTROLLER
// ==========================================

function getRoundingMode(mode) {
  const modes = {
    halfEven: Decimal.ROUND_HALF_EVEN,

    halfUp: Decimal.ROUND_HALF_UP,

    down: Decimal.ROUND_DOWN,

    up: Decimal.ROUND_UP,

    floor: Decimal.ROUND_FLOOR,

    ceil: Decimal.ROUND_CEIL,
  };

  if (!Object.hasOwn(modes, mode)) {
    throw new CurrencyError(
      "INVALID_ROUNDING_MODE",
      "Unsupported rounding mode."
    );
  }

  return modes[mode];
}

function normalizeDecimals(decimals) {
  if (
    !Number.isInteger(decimals) ||
    decimals < 0 ||
    decimals > 18
  ) {
    throw new CurrencyError(
      "INVALID_DECIMALS",
      "Decimal places must be between 0 and 18."
    );
  }

  return decimals;
}

export function roundCurrencyAmount(
  amount,
  currency,
  {
    rounding = "halfEven",
    decimals,
  } = {}
) {
  const code =
    normalizeCurrency(currency);

  const value =
    normalizeAmount(amount);

  const digits =
    normalizeDecimals(
      decimals ??
      CURRENCY_DECIMALS[code]
    );

  const rounded = value.toDecimalPlaces(
    digits,
    getRoundingMode(rounding)
  );

  return rounded.isZero()
    ? new Money(0).toFixed(digits)
    : rounded.toFixed(digits);
}

// ==========================================
// 19. ADVANCED CURRENCY CONVERSION
// ==========================================

export function convertCurrency(
  amount,
  fromCurrency,
  toCurrency,
  snapshot = null,
  options = {}
) {
  const from =
    normalizeCurrency(fromCurrency);

  const to =
    normalizeCurrency(toCurrency);

  const original =
    normalizeAmount(amount);

  const rate = getExchangeRate(
    from,
    to,
    snapshot,
    options
  );

  const converted =
    original.mul(rate);

  normalizeAmount(converted);

  const decimals =
    normalizeDecimals(
      options.decimals ??
      CURRENCY_DECIMALS[to]
    );

  const rounding =
    options.rounding ?? "halfEven";

  const result =
    roundCurrencyAmount(
      converted,
      to,
      {
        decimals,
        rounding,
      }
    );

  const rateStatus =
    from === to
      ? {
          status: "identity",
          stale: false,
        }
      : getRateStatus(snapshot);

  return {
    originalAmount:
      original.toString(),

    originalCurrency: from,

    convertedAmount: result,

    unroundedAmount:
      converted.toString(),

    currency: to,

    exchangeRate: rate,

    rateTimestamp:
      from === to
        ? null
        : snapshot.timestamp,

    rateSource:
      from === to
        ? "identity"
        : snapshot.source,

    rateStatus:
      rateStatus.status,

    stale:
      rateStatus.stale,

    synthetic:
      from !== to &&
      snapshot.source === "sample",

    decimals,

    rounding,
  };
}

// ==========================================
// 20. SAFE CONVERSION WRAPPER
// ==========================================

export function tryConvertCurrency(
  ...args
) {
  try {
    return {
      success: true,

      data: convertCurrency(...args),

      error: null,
    };
  } catch (error) {
    return {
      success: false,

      data: null,

      error: {
        code:
          error.code ??
          "CONVERSION_FAILED",

        message:
          error.message ??
          "Currency conversion failed.",
      },
    };
  }
}

// ==========================================
// 21. EXACT CURRENCY FORMATTING
//
// Decimal arithmetic is preserved.
// Intl handles locale and currency display.
// ==========================================

export function formatMoney(
  amount,
  currency = "USD",
  {
    locale,
    decimals,
    privacyMode = false,
    currencyDisplay = "symbol",
    rounding = "halfEven",
  } = {}
) {
  const info =
    getCurrencyInfo(currency);

  if (privacyMode) {
    return CURRENCY_CONFIG.privacyMask;
  }

  const digits =
    normalizeDecimals(
      decimals ?? info.decimals
    );

  const rounded =
    roundCurrencyAmount(
      amount,
      info.code,
      {
        decimals: digits,
        rounding,
      }
    );

  const formatter =
    new Intl.NumberFormat(
      locale ?? info.locale,
      {
        style: "currency",

        currency: info.code,

        currencyDisplay,

        minimumFractionDigits: digits,

        maximumFractionDigits: digits,
      }
    );

  // Modern browsers and Node.js support
  // exact decimal-string Intl formatting.

  return formatter.format(rounded);
}

// ==========================================
// 22. CONVERT AND FORMAT
// ==========================================

export function convertAndFormat(
  amount,
  fromCurrency,
  toCurrency,
  snapshot,
  options = {}
) {
  const conversion =
    convertCurrency(
      amount,
      fromCurrency,
      toCurrency,
      snapshot,
      options
    );

  return {
    ...conversion,

    formatted: formatMoney(
      conversion.convertedAmount,
      conversion.currency,
      {
        locale: options.locale,

        decimals: conversion.decimals,

        privacyMode:
          options.privacyMode,

        currencyDisplay:
          options.currencyDisplay,
      }
    ),
  };
}

// ==========================================
// 23. SAFE DISPLAY CONVERSION
//
// Never relabel original money as a
// different currency when rates fail.
// ==========================================

export function getDisplayAmount(
  amount,
  originalCurrency,
  displayCurrency,
  snapshot,
  options = {}
) {
  const from =
    normalizeCurrency(originalCurrency);

  const to =
    normalizeCurrency(displayCurrency);

  const result =
    tryConvertCurrency(
      amount,
      from,
      to,
      snapshot,
      options
    );

  if (result.success) {
    const data = result.data;

    return {
      ...data,

      converted: from !== to,

      fallback: false,

      formatted: formatMoney(
        data.convertedAmount,
        data.currency,
        options
      ),
    };
  }

  return {
    originalAmount:
      normalizeAmount(amount)
        .toString(),

    originalCurrency: from,

    currency: from,

    requestedCurrency: to,

    converted: false,

    fallback: true,

    formatted: formatMoney(
      amount,
      from,
      options
    ),

    error: result.error,
  };
}

// ==========================================
// 24. FINANCIAL ADDITION
// ==========================================

export function addAmounts(amounts) {
  if (!Array.isArray(amounts)) {
    throw new CurrencyError(
      "INVALID_AMOUNT_LIST",
      "An array of amounts is required."
    );
  }

  const total = amounts.reduce(
    (sum, amount) =>
      sum.plus(normalizeAmount(amount)),

    new Money(0)
  );

  return normalizeAmount(total)
    .toString();
}

// ==========================================
// 25. FINANCIAL SUBTRACTION
// ==========================================

export function subtractAmounts(
  first,
  second
) {
  const result =
    normalizeAmount(first)
      .minus(normalizeAmount(second));

  return normalizeAmount(result)
    .toString();
}

// ==========================================
// 26. FINANCIAL MULTIPLICATION
// ==========================================

export function multiplyAmounts(
  amount,
  multiplier
) {
  const result =
    normalizeAmount(amount)
      .mul(
        parseDecimal(
          multiplier,
          "Multiplier"
        )
      );

  return normalizeAmount(result)
    .toString();
}

// ==========================================
// 27. FINANCIAL DIVISION
// ==========================================

export function divideAmounts(
  amount,
  divisor
) {
  const denominator =
    parseDecimal(divisor, "Divisor");

  if (denominator.isZero()) {
    throw new CurrencyError(
      "DIVISION_BY_ZERO",
      "Cannot divide by zero."
    );
  }

  const result =
    normalizeAmount(amount)
      .div(denominator);

  return normalizeAmount(result)
    .toString();
}

// ==========================================
// 28. PERCENTAGE CALCULATION
// ==========================================

export function calculatePercentage(
  amount,
  percentage
) {
  const result =
    normalizeAmount(amount)
      .mul(
        parseDecimal(
          percentage,
          "Percentage"
        )
      )
      .div(100);

  return normalizeAmount(result)
    .toString();
}

// ==========================================
// 29. PROFIT AND LOSS CALCULATION
//
// Both amounts must already be in the
// same currency.
// ==========================================

export function calculateProfitLoss(
  initialValue,
  currentValue
) {
  const initial =
    normalizeAmount(initialValue, {
      allowNegative: false,
    });

  const current =
    normalizeAmount(currentValue);

  const profitLoss =
    current.minus(initial);

  normalizeAmount(profitLoss);

  return {
    initialValue:
      initial.toString(),

    currentValue:
      current.toString(),

    profitLoss:
      profitLoss.toString(),

    profitLossPercent:
      initial.isZero()
        ? null
        : profitLoss
            .div(initial)
            .mul(100)
            .toDecimalPlaces(8)
            .toString(),

    direction:
      profitLoss.gt(0)
        ? "profit"
        : profitLoss.lt(0)
          ? "loss"
          : "neutral",
  };
}

// ==========================================
// 30. MULTI-CURRENCY TOTAL
//
// Convert every entry using one snapshot.
// Round only after summing.
// ==========================================

export function calculateMultiCurrencyTotal(
  entries,
  targetCurrency,
  snapshot,
  options = {}
) {
  if (!Array.isArray(entries)) {
    throw new CurrencyError(
      "INVALID_ENTRIES",
      "Currency entries must be an array."
    );
  }

  const target =
    normalizeCurrency(targetCurrency);

  const conversions = [];

  let total = new Money(0);

  for (const entry of entries) {
    const conversion =
      convertCurrency(
        entry.amount,
        entry.currency,
        target,
        snapshot,
        options
      );

    total = total.plus(
      conversion.unroundedAmount
    );

    conversions.push(conversion);
  }

  normalizeAmount(total);

  const rounded =
    roundCurrencyAmount(
      total,
      target,
      options
    );

  return {
    currency: target,

    total: rounded,

    unroundedTotal:
      total.toString(),

    count: entries.length,

    conversions,

    formatted: formatMoney(
      rounded,
      target,
      options
    ),

    synthetic: conversions.some(
      (item) => item.synthetic
    ),

    stale: conversions.some(
      (item) => item.stale
    ),
  };
}

// ==========================================
// 31. WALLET DISPLAY CONVERSION
//
// Display only.
// Does not modify the wallet ledger.
// ==========================================

export function convertWalletBalances(
  {
    availableBalance,
    lockedBalance,
    currency = "USD",
  },
  displayCurrency,
  snapshot,
  options = {}
) {
  const from =
    normalizeCurrency(currency);

  const to =
    normalizeCurrency(displayCurrency);

  const available =
    normalizeAmount(
      availableBalance,
      {
        allowNegative: false,
      }
    );

  const locked =
    normalizeAmount(
      lockedBalance,
      {
        allowNegative: false,
      }
    );

  const total =
    available.plus(locked);

  normalizeAmount(total);

  const availableResult =
    convertAndFormat(
      available,
      from,
      to,
      snapshot,
      options
    );

  const lockedResult =
    convertAndFormat(
      locked,
      from,
      to,
      snapshot,
      options
    );

  const totalResult =
    convertAndFormat(
      total,
      from,
      to,
      snapshot,
      options
    );

  return {
    original: {
      currency: from,

      available:
        available.toString(),

      locked:
        locked.toString(),

      total:
        total.toString(),
    },

    display: {
      currency: to,

      available:
        availableResult,

      locked:
        lockedResult,

      total:
        totalResult,
    },

    synthetic:
      totalResult.synthetic,

    rateSource:
      totalResult.rateSource,

    rateTimestamp:
      totalResult.rateTimestamp,
  };
}

// ==========================================
// 32. TRANSACTION DISPLAY CONVERSION
//
// Original transaction amount is preserved.
// Conversion is an additional valuation.
// ==========================================

export function convertTransactionAmount(
  transaction,
  displayCurrency,
  snapshot,
  options = {}
) {
  if (
    !transaction ||
    typeof transaction !== "object"
  ) {
    throw new CurrencyError(
      "INVALID_TRANSACTION",
      "A valid transaction is required."
    );
  }

  const display =
    getDisplayAmount(
      transaction.amount,
      transaction.currency,
      displayCurrency,
      snapshot,
      options
    );

  return {
    ...transaction,

    displayValuation: display,

    originalAmount:
      transaction.amount,

    originalCurrency:
      transaction.currency,
  };
}

// ==========================================
// 33. FOREX QUOTE FORMATTING
//
// Forex pairs retain their original
// quote currency regardless of user
// display preferences.
// ==========================================

export function formatForexPrice(
  price,
  quoteCurrency,
  {
    decimals,
  } = {}
) {
  const quote =
    normalizeCurrency(quoteCurrency);

  const digits =
    normalizeDecimals(
      decimals ??
      (quote === "JPY" ? 3 : 5)
    );

  const value =
    normalizeAmount(price, {
      allowNegative: false,
    });

  return value.toFixed(
    digits,
    Decimal.ROUND_HALF_EVEN
  );
}

// ==========================================
// 34. SNAPSHOT SERIALIZATION
// ==========================================

export function serializeRateSnapshot(
  snapshot
) {
  const data =
    validateRateSnapshot(snapshot);

  return JSON.stringify(data);
}

export function deserializeRateSnapshot(
  serialized
) {
  if (
    typeof serialized !== "string" ||
    serialized.length > 100000
  ) {
    throw new CurrencyError(
      "INVALID_SERIALIZED_RATES",
      "Serialized exchange rates are invalid."
    );
  }

  let parsed;

  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new CurrencyError(
      "INVALID_SERIALIZED_RATES",
      "Unable to parse exchange rates."
    );
  }

  return validateRateSnapshot(parsed);
}

// ==========================================
// 35. RATE REFRESH REQUIREMENT
// ==========================================

export function shouldRefreshRates(
  snapshot,
  now = Date.now()
) {
  const status =
    getRateStatus(snapshot, now);

  if (
    !status.usable ||
    status.ageMs === null
  ) {
    return true;
  }

  return (
    status.ageMs >=
    CURRENCY_CONFIG.refreshIntervalMs
  );
}

// ==========================================
// 36. PUBLIC CURRENCY ENGINE INTERFACE
// ==========================================

export const currencyEngine =
  Object.freeze({
    normalizeCurrency,

    isSupportedCurrency,

    getCurrencyInfo,

    getSupportedCurrencies,

    normalizeAmount,

    normalizeExchangeRate,

    createRateSnapshot,

    createSampleRateSnapshot,

    validateRateSnapshot,

    getRateStatus,

    getAvailableCurrencies,

    getMissingCurrencies,

    getExchangeRate,

    roundCurrencyAmount,

    convertCurrency,

    tryConvertCurrency,

    formatMoney,

    convertAndFormat,

    getDisplayAmount,

    addAmounts,

    subtractAmounts,

    multiplyAmounts,

    divideAmounts,

    calculatePercentage,

    calculateProfitLoss,

    calculateMultiCurrencyTotal,

    convertWalletBalances,

    convertTransactionAmount,

    formatForexPrice,

    serializeRateSnapshot,

    deserializeRateSnapshot,

    shouldRefreshRates,
  });

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL CURRENCY ENGINE V1
// ==========================================

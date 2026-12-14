
import Decimal from "decimal.js";

import {
  normalizeCurrency,
  normalizeAmount,
  formatMoney,
  CURRENCY_DECIMALS,
} from "./currency-engine.js";

// ==========================================
// SPL TRADEX PRO
// ADVANCED WALLET & TRANSACTION ENGINE
// VERSION 1.0
// ==========================================

const Money = Decimal.clone({
  precision: 50,
  rounding: Decimal.ROUND_HALF_EVEN,
  toExpNeg: -50,
  toExpPos: 50,
});

// ==========================================
// 01. WALLET CONFIGURATION
// ==========================================

export const WALLET_CONFIG = Object.freeze({
  version: 1,

  baseCurrency: "USD",

  mode: "demo",

  realDepositsEnabled: false,

  realWithdrawalsEnabled: false,

  defaultPageSize: 20,

  maximumPageSize: 100,

  maximumSearchLength: 150,

  referencePrefix: "SPL",

  maximumAmount: "1000000000000",
});

// ==========================================
// 02. TRANSACTION TYPES
// ==========================================

export const TRANSACTION_TYPES =
  Object.freeze({
    DEPOSIT: "deposit",

    WITHDRAWAL: "withdrawal",

    TRANSFER_IN: "transfer_in",

    TRANSFER_OUT: "transfer_out",

    TRADE_BUY: "trade_buy",

    TRADE_SELL: "trade_sell",

    FEE: "fee",

    REFUND: "refund",

    ADJUSTMENT: "adjustment",
  });

// ==========================================
// 03. TRANSACTION STATUS
// ==========================================

export const TRANSACTION_STATUS =
  Object.freeze({
    CREATED: "created",

    PENDING: "pending",

    UNDER_REVIEW: "under_review",

    APPROVED: "approved",

    PROCESSING: "processing",

    COMPLETED: "completed",

    FAILED: "failed",

    REJECTED: "rejected",

    CANCELLED: "cancelled",

    REVERSED: "reversed",
  });

export const FINAL_STATUSES =
  Object.freeze([
    "completed",
    "failed",
    "rejected",
    "cancelled",
    "reversed",
  ]);

export const PENDING_STATUSES =
  Object.freeze([
    "created",
    "pending",
    "under_review",
    "approved",
    "processing",
  ]);

// ==========================================
// 04. STATUS TRANSITION RULES
// ==========================================

const STATUS_TRANSITIONS = Object.freeze({
  created: Object.freeze([
    "pending",
    "cancelled",
  ]),

  pending: Object.freeze([
    "under_review",
    "approved",
    "processing",
    "rejected",
    "cancelled",
    "failed",
  ]),

  under_review: Object.freeze([
    "approved",
    "rejected",
    "cancelled",
    "failed",
  ]),

  approved: Object.freeze([
    "processing",
    "cancelled",
    "failed",
  ]),

  processing: Object.freeze([
    "completed",
    "failed",
  ]),

  completed: Object.freeze([
    "reversed",
  ]),

  failed: Object.freeze([]),

  rejected: Object.freeze([]),

  cancelled: Object.freeze([]),

  reversed: Object.freeze([]),
});

// ==========================================
// 05. TRANSACTION METADATA
// ==========================================

export const TRANSACTION_METADATA =
  Object.freeze({
    deposit: {
      label: "Deposit",
      direction: "credit",
      icon: "arrow-down-left",
    },

    withdrawal: {
      label: "Withdrawal",
      direction: "debit",
      icon: "arrow-up-right",
    },

    transfer_in: {
      label: "Transfer received",
      direction: "credit",
      icon: "arrow-down-left",
    },

    transfer_out: {
      label: "Transfer sent",
      direction: "debit",
      icon: "arrow-up-right",
    },

    trade_buy: {
      label: "Asset purchase",
      direction: "debit",
      icon: "shopping-cart",
    },

    trade_sell: {
      label: "Asset sale",
      direction: "credit",
      icon: "chart-candlestick",
    },

    fee: {
      label: "Transaction fee",
      direction: "debit",
      icon: "receipt",
    },

    refund: {
      label: "Refund",
      direction: "credit",
      icon: "rotate-ccw",
    },

    adjustment: {
      label: "Balance adjustment",
      direction: "neutral",
      icon: "settings",
    },
  });

export const STATUS_METADATA =
  Object.freeze({
    created: {
      label: "Created",
      variant: "neutral",
    },

    pending: {
      label: "Pending",
      variant: "pending",
    },

    under_review: {
      label: "Under review",
      variant: "warning",
    },

    approved: {
      label: "Approved",
      variant: "info",
    },

    processing: {
      label: "Processing",
      variant: "info",
    },

    completed: {
      label: "Completed",
      variant: "success",
    },

    failed: {
      label: "Failed",
      variant: "failed",
    },

    rejected: {
      label: "Rejected",
      variant: "failed",
    },

    cancelled: {
      label: "Cancelled",
      variant: "neutral",
    },

    reversed: {
      label: "Reversed",
      variant: "warning",
    },
  });

// ==========================================
// 06. DEMO TRANSACTION POLICIES
//
// Illustrative limits and fees only.
// Production policies must be supplied
// and enforced by the backend.
// ==========================================

export const DEMO_TRANSACTION_POLICY =
  Object.freeze({
    currency: "USD",

    deposit: Object.freeze({
      minimum: "10.00",
      maximum: "50000.00",

      fixedFee: "0.00",
      percentageFee: "0.00",
    }),

    withdrawal: Object.freeze({
      minimum: "20.00",
      maximum: "25000.00",

      fixedFee: "1.00",
      percentageFee: "0.50",
    }),
  });

// ==========================================
// 07. WALLET ERROR CLASS
// ==========================================

export class WalletError extends Error {
  constructor(code, message, details = null) {
    super(message);

    this.name = "WalletError";
    this.code = code;
    this.details = details;
  }
}

// ==========================================
// 08. FINANCIAL VALIDATION
// ==========================================

function money(value) {
  const normalized = normalizeAmount(value);

  const result = new Money(
    normalized.toString()
  );

  if (
    result.abs().gt(
      WALLET_CONFIG.maximumAmount
    )
  ) {
    throw new WalletError(
      "AMOUNT_LIMIT_EXCEEDED",
      "Amount exceeds the supported limit."
    );
  }

  return result;
}

function nonNegativeMoney(value) {
  const result = money(value);

  if (result.lt(0)) {
    throw new WalletError(
      "NEGATIVE_AMOUNT",
      "Amount cannot be negative."
    );
  }

  return result;
}

function positiveMoney(value) {
  const result = money(value);

  if (result.lte(0)) {
    throw new WalletError(
      "INVALID_AMOUNT",
      "Amount must be greater than zero."
    );
  }

  return result;
}

function validatePrecision(
  value,
  currency
) {
  const code =
    normalizeCurrency(currency);

  const amount = money(value);

  const decimals =
    CURRENCY_DECIMALS[code];

  if (amount.decimalPlaces() > decimals) {
    throw new WalletError(
      "INVALID_PRECISION",
      `Maximum ${decimals} decimal places allowed.`
    );
  }

  return amount;
}

function fixedMoney(value, currency) {
  const code =
    normalizeCurrency(currency);

  const amount = money(value);

  return amount.toFixed(
    CURRENCY_DECIMALS[code],
    Decimal.ROUND_HALF_EVEN
  );
}

// ==========================================
// 09. GENERAL VALIDATION
// ==========================================

function normalizeText(
  value,
  maximumLength = 150
) {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim().slice(
    0,
    maximumLength
  );
}

function requireIdentifier(value, label) {
  const id = normalizeText(value, 200);

  if (!id) {
    throw new WalletError(
      "IDENTIFIER_REQUIRED",
      `${label} is required.`
    );
  }

  return id;
}

function normalizeDate(value) {
  if (
    typeof value !== "string" &&
    typeof value !== "number"
  ) {
    throw new WalletError(
      "INVALID_DATE",
      "Invalid transaction date."
    );
  }

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    throw new WalletError(
      "INVALID_DATE",
      "Invalid transaction date."
    );
  }

  return date.toISOString();
}

export function normalizeTransactionType(type) {
  if (
    !Object.values(
      TRANSACTION_TYPES
    ).includes(type)
  ) {
    throw new WalletError(
      "INVALID_TRANSACTION_TYPE",
      "Unsupported transaction type."
    );
  }

  return type;
}

export function normalizeTransactionStatus(
  status
) {
  if (
    !Object.values(
      TRANSACTION_STATUS
    ).includes(status)
  ) {
    throw new WalletError(
      "INVALID_TRANSACTION_STATUS",
      "Unsupported transaction status."
    );
  }

  return status;
}

// ==========================================
// 10. SECURE IDENTIFIER GENERATION
// ==========================================

function secureUUID() {
  if (
    typeof globalThis.crypto?.randomUUID !==
    "function"
  ) {
    throw new WalletError(
      "SECURE_RANDOM_UNAVAILABLE",
      "Secure identifier generation is unavailable."
    );
  }

  return globalThis.crypto.randomUUID();
}

export function createIdempotencyKey() {
  return `spl-wallet-${secureUUID()}`;
}

export function createTransactionReference(
  type
) {
  const normalized =
    normalizeTransactionType(type);

  const prefix = {
    deposit: "DEP",
    withdrawal: "WDL",
    transfer_in: "TIN",
    transfer_out: "TOUT",
    trade_buy: "BUY",
    trade_sell: "SELL",
    fee: "FEE",
    refund: "REF",
    adjustment: "ADJ",
  }[normalized];

  const date = new Date()
    .toISOString()
    .slice(0, 10)
    .replaceAll("-", "");

  const unique = secureUUID()
    .replaceAll("-", "")
    .toUpperCase();

  return [
    WALLET_CONFIG.referencePrefix,
    prefix,
    date,
    unique,
  ].join("-");
}

// ==========================================
// 11. WALLET BALANCE NORMALIZATION
//
// Available + Locked = Total balance.
//
// Pending deposits are not spendable.
// Pending withdrawals are already reserved
// within locked balance.
// ==========================================

export function normalizeWallet(wallet) {
  if (
    !wallet ||
    typeof wallet !== "object"
  ) {
    throw new WalletError(
      "INVALID_WALLET",
      "Valid wallet data is required."
    );
  }

  const currency = normalizeCurrency(
    wallet.currency ??
    WALLET_CONFIG.baseCurrency
  );

  const available = nonNegativeMoney(
    validatePrecision(
      wallet.availableBalance,
      currency
    )
  );

  const locked = nonNegativeMoney(
    validatePrecision(
      wallet.lockedBalance,
      currency
    )
  );

  const pendingDeposits = nonNegativeMoney(
    validatePrecision(
      wallet.pendingDeposits ?? "0",
      currency
    )
  );

  const pendingWithdrawals = nonNegativeMoney(
    validatePrecision(
      wallet.pendingWithdrawals ?? "0",
      currency
    )
  );

  if (pendingWithdrawals.gt(locked)) {
    throw new WalletError(
      "INVALID_RESERVED_BALANCE",
      "Pending withdrawals exceed locked balance."
    );
  }

  const total = available.plus(locked);

  money(total);

  if (
    wallet.totalBalance !== undefined &&
    !money(wallet.totalBalance).eq(total)
  ) {
    throw new WalletError(
      "BALANCE_MISMATCH",
      "Wallet total does not match its balances."
    );
  }

  return Object.freeze({
    id: requireIdentifier(
      wallet.id,
      "Wallet ID"
    ),

    currency,

    availableBalance:
      fixedMoney(available, currency),

    lockedBalance:
      fixedMoney(locked, currency),

    pendingDeposits:
      fixedMoney(pendingDeposits, currency),

    pendingWithdrawals:
      fixedMoney(pendingWithdrawals, currency),

    totalBalance:
      fixedMoney(total, currency),

    status:
      ["active", "restricted", "frozen"]
        .includes(wallet.status)
        ? wallet.status
        : "restricted",

    mode:
      wallet.mode === "demo"
        ? "demo"
        : "unverified",

    updatedAt:
      wallet.updatedAt
        ? normalizeDate(wallet.updatedAt)
        : null,
  });
}

// ==========================================
// 12. WALLET BALANCE SUMMARY
// ==========================================

export function getWalletSummary(wallet) {
  const data = normalizeWallet(wallet);

  const available =
    money(data.availableBalance);

  const locked =
    money(data.lockedBalance);

  const total =
    money(data.totalBalance);

  return {
    ...data,

    availablePercentage:
      total.isZero()
        ? "0"
        : available
            .div(total)
            .mul(100)
            .toFixed(2),

    lockedPercentage:
      total.isZero()
        ? "0"
        : locked
            .div(total)
            .mul(100)
            .toFixed(2),

    canRequestWithdrawal:
      data.status === "active" &&
      available.gt(0),
  };
}

// ==========================================
// 13. WALLET DISPLAY FORMATTING
// ==========================================

export function formatWalletSummary(
  wallet,
  {
    privacyMode = false,
    locale,
  } = {}
) {
  const data = getWalletSummary(wallet);

  const format = (amount) =>
    formatMoney(
      amount,
      data.currency,
      {
        privacyMode,
        locale,
      }
    );

  return {
    ...data,

    formatted: {
      available:
        format(data.availableBalance),

      locked:
        format(data.lockedBalance),

      total:
        format(data.totalBalance),

      pendingDeposits:
        format(data.pendingDeposits),

      pendingWithdrawals:
        format(data.pendingWithdrawals),
    },
  };
}

// ==========================================
// 14. TRANSACTION POLICY VALIDATION
// ==========================================

function normalizePolicy(
  policy,
  type,
  currency
) {
  if (
    !policy ||
    normalizeCurrency(policy.currency) !==
      currency
  ) {
    throw new WalletError(
      "POLICY_CURRENCY_MISMATCH",
      "Transaction policy currency mismatch."
    );
  }

  const settings = policy[type];

  if (!settings) {
    throw new WalletError(
      "POLICY_UNAVAILABLE",
      "Transaction policy is unavailable."
    );
  }

  const minimum =
    positiveMoney(
      validatePrecision(
        settings.minimum,
        currency
      )
    );

  const maximum =
    positiveMoney(
      validatePrecision(
        settings.maximum,
        currency
      )
    );

  const fixedFee =
    nonNegativeMoney(
      validatePrecision(
        settings.fixedFee ?? "0",
        currency
      )
    );

  const percentageFee =
    nonNegativeMoney(
      settings.percentageFee ?? "0"
    );

  if (
    maximum.lt(minimum) ||
    percentageFee.gt(100)
  ) {
    throw new WalletError(
      "INVALID_POLICY",
      "Transaction policy is invalid."
    );
  }

  return {
    minimum,
    maximum,
    fixedFee,
    percentageFee,
  };
}

// ==========================================
// 15. TRANSACTION FEE CALCULATION
//
// Deposit: fee deducted from gross amount.
// Withdrawal: fee added to requested payout.
// ==========================================

export function calculateTransactionFee({
  amount,

  type,

  currency = "USD",

  policy = DEMO_TRANSACTION_POLICY,
}) {
  if (
    !["deposit", "withdrawal"].includes(type)
  ) {
    throw new WalletError(
      "INVALID_FEE_TYPE",
      "Unsupported fee calculation type."
    );
  }

  const code = normalizeCurrency(currency);

  const value = positiveMoney(
    validatePrecision(amount, code)
  );

  const settings =
    normalizePolicy(policy, type, code);

  const percentageAmount = value
    .mul(settings.percentageFee)
    .div(100);

  const fee = settings.fixedFee
    .plus(percentageAmount)
    .toDecimalPlaces(
      CURRENCY_DECIMALS[code],
      Decimal.ROUND_HALF_EVEN
    );

  money(fee);

  return {
    currency: code,

    fixedFee:
      fixedMoney(settings.fixedFee, code),

    percentageRate:
      settings.percentageFee.toString(),

    percentageFee:
      fixedMoney(percentageAmount, code),

    totalFee:
      fixedMoney(fee, code),
  };
}

// ==========================================
// 16. TRANSACTION LIMIT VALIDATION
// ==========================================

function validateLimits(
  amount,
  settings,
  currency
) {
  if (amount.lt(settings.minimum)) {
    throw new WalletError(
      "BELOW_MINIMUM",
      "Amount is below the minimum limit.",
      {
        minimum:
          fixedMoney(
            settings.minimum,
            currency
          ),
      }
    );
  }

  if (amount.gt(settings.maximum)) {
    throw new WalletError(
      "ABOVE_MAXIMUM",
      "Amount exceeds the maximum limit.",
      {
        maximum:
          fixedMoney(
            settings.maximum,
            currency
          ),
      }
    );
  }
}

// ==========================================
// 17. DEPOSIT QUOTE
//
// Quote only. Does not credit a wallet.
// ==========================================

export function createDepositQuote({
  amount,

  currency = "USD",

  policy = DEMO_TRANSACTION_POLICY,
}) {
  const code = normalizeCurrency(currency);

  const value = positiveMoney(
    validatePrecision(amount, code)
  );

  const settings =
    normalizePolicy(
      policy,
      "deposit",
      code
    );

  validateLimits(value, settings, code);

  const feeDetails =
    calculateTransactionFee({
      amount: value,
      type: "deposit",
      currency: code,
      policy,
    });

  const fee =
    money(feeDetails.totalFee);

  const netAmount =
    value.minus(fee);

  if (netAmount.lte(0)) {
    throw new WalletError(
      "INVALID_NET_AMOUNT",
      "Deposit amount must exceed its fee."
    );
  }

  return Object.freeze({
    type: "deposit",

    currency: code,

    amount:
      fixedMoney(value, code),

    fee:
      fixedMoney(fee, code),

    totalPayable:
      fixedMoney(value, code),

    netCredit:
      fixedMoney(netAmount, code),

    minimum:
      fixedMoney(settings.minimum, code),

    maximum:
      fixedMoney(settings.maximum, code),

    feeDetails,

    mode: "demo",

    executable: false,
  });
}

// ==========================================
// 18. WITHDRAWAL QUOTE
//
// Quote only. Does not reserve or debit
// an actual wallet.
// ==========================================

export function createWithdrawalQuote({
  wallet,

  amount,

  policy = DEMO_TRANSACTION_POLICY,
}) {
  const data = normalizeWallet(wallet);

  if (data.status !== "active") {
    throw new WalletError(
      "WALLET_RESTRICTED",
      "This wallet cannot request withdrawals."
    );
  }

  const code = data.currency;

  const value = positiveMoney(
    validatePrecision(amount, code)
  );

  const settings =
    normalizePolicy(
      policy,
      "withdrawal",
      code
    );

  validateLimits(value, settings, code);

  const feeDetails =
    calculateTransactionFee({
      amount: value,
      type: "withdrawal",
      currency: code,
      policy,
    });

  const fee =
    money(feeDetails.totalFee);

  const totalDebit =
    value.plus(fee);

  const available =
    money(data.availableBalance);

  if (totalDebit.gt(available)) {
    throw new WalletError(
      "INSUFFICIENT_BALANCE",
      "Available balance is insufficient.",
      {
        required:
          fixedMoney(totalDebit, code),

        available:
          fixedMoney(available, code),
      }
    );
  }

  return Object.freeze({
    type: "withdrawal",

    currency: code,

    amount:
      fixedMoney(value, code),

    fee:
      fixedMoney(fee, code),

    netPayout:
      fixedMoney(value, code),

    totalDebit:
      fixedMoney(totalDebit, code),

    estimatedRemainingBalance:
      fixedMoney(
        available.minus(totalDebit),
        code
      ),

    minimum:
      fixedMoney(settings.minimum, code),

    maximum:
      fixedMoney(settings.maximum, code),

    feeDetails,

    mode: "demo",

    executable: false,
  });
}

// ==========================================
// 19. SAFE VALIDATION WRAPPERS
// ==========================================

function safeOperation(callback) {
  try {
    return {
      success: true,

      data: callback(),

      error: null,
    };
  } catch (error) {
    return {
      success: false,

      data: null,

      error: {
        code:
          error.code ??
          "WALLET_ERROR",

        message:
          error.message ??
          "Wallet operation failed.",

        details:
          error.details ?? null,
      },
    };
  }
}

export function validateDeposit(input) {
  return safeOperation(
    () => createDepositQuote(input)
  );
}

export function validateWithdrawal(input) {
  return safeOperation(
    () => createWithdrawalQuote(input)
  );
}

// ==========================================
// 20. MAXIMUM WITHDRAWABLE AMOUNT
//
// Includes fees and configured limits.
// Binary search over minor currency units.
// ==========================================

export function getMaximumWithdrawable(
  wallet,

  policy = DEMO_TRANSACTION_POLICY
) {
  const data = normalizeWallet(wallet);

  const currency = data.currency;

  if (data.status !== "active") {
    return fixedMoney("0", currency);
  }

  const settings =
    normalizePolicy(
      policy,
      "withdrawal",
      currency
    );

  const scale = new Money(10).pow(
    CURRENCY_DECIMALS[currency]
  );

  const available =
    money(data.availableBalance);

  let low = 0n;

  let high = BigInt(
    Money.min(
      available,
      settings.maximum
    )
      .mul(scale)
      .floor()
      .toFixed(0)
  );

  let best = 0n;

  while (low <= high) {
    const middle =
      (low + high) / 2n;

    const amount = new Money(
      middle.toString()
    ).div(scale);

    const fee = settings.fixedFee
      .plus(
        amount
          .mul(settings.percentageFee)
          .div(100)
      )
      .toDecimalPlaces(
        CURRENCY_DECIMALS[currency],
        Decimal.ROUND_HALF_EVEN
      );

    if (
      amount.plus(fee).lte(available)
    ) {
      best = middle;

      low = middle + 1n;
    } else {
      high = middle - 1n;
    }
  }

  const result = new Money(
    best.toString()
  ).div(scale);

  if (result.lt(settings.minimum)) {
    return fixedMoney("0", currency);
  }

  return fixedMoney(result, currency);
}

// ==========================================
// 21. TRANSACTION STATUS HELPERS
// ==========================================

export function isFinalStatus(status) {
  return FINAL_STATUSES.includes(status);
}

export function isPendingStatus(status) {
  return PENDING_STATUSES.includes(status);
}

export function canTransitionStatus(
  currentStatus,

  nextStatus
) {
  normalizeTransactionStatus(
    currentStatus
  );

  normalizeTransactionStatus(
    nextStatus
  );

  return STATUS_TRANSITIONS[
    currentStatus
  ].includes(nextStatus);
}

export function getAllowedTransitions(
  status
) {
  const normalized =
    normalizeTransactionStatus(status);

  return [
    ...STATUS_TRANSITIONS[normalized],
  ];
}

export function getTransactionMetadata(type) {
  const normalized =
    normalizeTransactionType(type);

  return {
    ...TRANSACTION_METADATA[normalized],
  };
}

export function getStatusMetadata(status) {
  const normalized =
    normalizeTransactionStatus(status);

  return {
    ...STATUS_METADATA[normalized],
  };
}

// ==========================================
// 22. TRANSACTION NORMALIZATION
// ==========================================

export function normalizeTransaction(
  transaction
) {
  if (
    !transaction ||
    typeof transaction !== "object"
  ) {
    throw new WalletError(
      "INVALID_TRANSACTION",
      "Valid transaction data is required."
    );
  }

  const type =
    normalizeTransactionType(
      transaction.type
    );

  const status =
    normalizeTransactionStatus(
      transaction.status
    );

  const currency =
    normalizeCurrency(
      transaction.currency
    );

  const amount = positiveMoney(
    validatePrecision(
      transaction.amount,
      currency
    )
  );

  const fee = nonNegativeMoney(
    validatePrecision(
      transaction.fee ?? "0",
      currency
    )
  );

  if (
    type === "deposit" &&
    fee.gte(amount)
  ) {
    throw new WalletError(
      "INVALID_DEPOSIT_FEE",
      "Deposit fee must be below its amount."
    );
  }

  const createdAt =
    normalizeDate(
      transaction.createdAt
    );

  const updatedAt =
    normalizeDate(
      transaction.updatedAt ??
      createdAt
    );

  if (
    Date.parse(updatedAt) <
    Date.parse(createdAt)
  ) {
    throw new WalletError(
      "INVALID_TRANSACTION_TIMELINE",
      "Updated date precedes creation date."
    );
  }

  return Object.freeze({
    id: requireIdentifier(
      transaction.id,
      "Transaction ID"
    ),

    walletId: requireIdentifier(
      transaction.walletId,
      "Wallet ID"
    ),

    reference: requireIdentifier(
      transaction.reference,
      "Transaction reference"
    ),

    type,

    status,

    currency,

    amount:
      fixedMoney(amount, currency),

    fee:
      fixedMoney(fee, currency),

    method:
      normalizeText(
        transaction.method,
        80
      ) || "Unspecified",

    description:
      normalizeText(
        transaction.description,
        500
      ),

    destinationLabel:
      normalizeText(
        transaction.destinationLabel,
        100
      ),

    failureReason:
      normalizeText(
        transaction.failureReason,
        300
      ),

    createdAt,

    updatedAt,

    mode:
      transaction.mode === "demo"
        ? "demo"
        : "unverified",
  });
}

// ==========================================
// 23. TRANSACTION REQUEST DRAFT
//
// Reuse the same idempotency key when
// retrying the same logical request.
//
// This is not a submitted transaction.
// ==========================================

export function createTransactionDraft({
  walletId,

  type,

  amount,

  currency = "USD",

  method,

  idempotencyKey,
}) {
  if (
    !["deposit", "withdrawal"].includes(type)
  ) {
    throw new WalletError(
      "INVALID_REQUEST_TYPE",
      "Unsupported transaction request."
    );
  }

  const code =
    normalizeCurrency(currency);

  const value = positiveMoney(
    validatePrecision(amount, code)
  );

  const key =
    idempotencyKey ??
    createIdempotencyKey();

  if (
    typeof key !== "string" ||
    !/^[a-zA-Z0-9_-]{16,128}$/.test(key)
  ) {
    throw new WalletError(
      "INVALID_IDEMPOTENCY_KEY",
      "Invalid idempotency key."
    );
  }

  return Object.freeze({
    walletId: requireIdentifier(
      walletId,
      "Wallet ID"
    ),

    type,

    amount:
      fixedMoney(value, code),

    currency: code,

    method: requireIdentifier(
      method,
      "Payment method"
    ),

    idempotencyKey: key,

    createdAt:
      new Date().toISOString(),

    mode: "demo",

    submitted: false,
  });
}

// ==========================================
// 24. TRANSACTION FINANCIAL SUMMARY
// ==========================================

export function getTransactionAmounts(
  transaction
) {
  const data =
    normalizeTransaction(transaction);

  const amount = money(data.amount);

  const fee = money(data.fee);

  let netCredit = null;

  let totalDebit = null;

  let netPayout = null;

  if (data.type === "deposit") {
    netCredit = fixedMoney(
      amount.minus(fee),
      data.currency
    );
  }

  if (data.type === "withdrawal") {
    totalDebit = fixedMoney(
      amount.plus(fee),
      data.currency
    );

    netPayout = data.amount;
  }

  return {
    amount: data.amount,

    fee: data.fee,

    currency: data.currency,

    netCredit,

    totalDebit,

    netPayout,
  };
}

// ==========================================
// 25. TRANSACTION DETAILS
// ==========================================

export function getTransactionDetails(
  transaction,
  {
    privacyMode = false,
    locale,
  } = {}
) {
  const data =
    normalizeTransaction(transaction);

  const amounts =
    getTransactionAmounts(data);

  const metadata =
    getTransactionMetadata(data.type);

  const status =
    getStatusMetadata(data.status);

  const format = (value) =>
    value === null
      ? null
      : formatMoney(
          value,
          data.currency,
          {
            privacyMode,
            locale,
          }
        );

  return {
    ...data,

    title: metadata.label,

    direction: metadata.direction,

    icon: metadata.icon,

    statusLabel: status.label,

    statusVariant: status.variant,

    pending:
      isPendingStatus(data.status),

    final:
      isFinalStatus(data.status),

    amounts,

    formatted: {
      amount:
        format(amounts.amount),

      fee:
        format(amounts.fee),

      netCredit:
        format(amounts.netCredit),

      totalDebit:
        format(amounts.totalDebit),

      netPayout:
        format(amounts.netPayout),
    },
  };
}

// ==========================================
// 26. TRANSACTION HISTORY VALIDATION
// ==========================================

export function normalizeTransactionHistory(
  transactions
) {
  if (!Array.isArray(transactions)) {
    throw new WalletError(
      "INVALID_HISTORY",
      "Transaction history must be an array."
    );
  }

  const ids = new Set();

  const references = new Set();

  return transactions.map((transaction) => {
    const data =
      normalizeTransaction(transaction);

    if (
      ids.has(data.id) ||
      references.has(data.reference)
    ) {
      throw new WalletError(
        "DUPLICATE_TRANSACTION",
        "Duplicate transaction detected."
      );
    }

    ids.add(data.id);

    references.add(data.reference);

    return data;
  });
}

// ==========================================
// 27. TRANSACTION SEARCH & FILTER
// ==========================================

export function filterTransactions(
  transactions,
  {
    search = "",

    type = "all",

    status = "all",

    currency = "all",

    walletId = null,

    fromDate = null,

    toDate = null,

    sort = "newest",
  } = {}
) {
  let results =
    normalizeTransactionHistory(
      transactions
    );

  const query = normalizeText(
    search,
    WALLET_CONFIG.maximumSearchLength
  ).toLowerCase();

  if (query) {
    results = results.filter((item) =>
      [
        item.id,
        item.reference,
        item.type,
        item.status,
        item.method,
        item.description,
      ].some((value) =>
        String(value)
          .toLowerCase()
          .includes(query)
      )
    );
  }

  if (type !== "all") {
    normalizeTransactionType(type);

    results = results.filter(
      (item) => item.type === type
    );
  }

  if (status !== "all") {
    normalizeTransactionStatus(status);

    results = results.filter(
      (item) => item.status === status
    );
  }

  if (currency !== "all") {
    const code =
      normalizeCurrency(currency);

    results = results.filter(
      (item) => item.currency === code
    );
  }

  if (walletId !== null) {
    results = results.filter(
      (item) => item.walletId === walletId
    );
  }

  if (fromDate !== null) {
    const from = Date.parse(
      normalizeDate(fromDate)
    );

    results = results.filter(
      (item) =>
        Date.parse(item.createdAt) >= from
    );
  }

  if (toDate !== null) {
    const to = Date.parse(
      normalizeDate(toDate)
    );

    results = results.filter(
      (item) =>
        Date.parse(item.createdAt) <= to
    );
  }

  if (
    !["newest", "oldest"].includes(sort)
  ) {
    throw new WalletError(
      "INVALID_SORT",
      "Unsupported transaction sort."
    );
  }

  return results.sort((first, second) => {
    const difference =
      Date.parse(second.createdAt) -
      Date.parse(first.createdAt);

    return sort === "oldest"
      ? -difference
      : difference;
  });
}

// ==========================================
// 28. TRANSACTION PAGINATION
// ==========================================

export function paginateTransactions(
  transactions,
  {
    page = 1,

    pageSize =
      WALLET_CONFIG.defaultPageSize,
  } = {}
) {
  if (!Array.isArray(transactions)) {
    throw new WalletError(
      "INVALID_HISTORY",
      "Transaction history is invalid."
    );
  }

  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(pageSize) ||
    pageSize < 1
  ) {
    throw new WalletError(
      "INVALID_PAGINATION",
      "Invalid pagination settings."
    );
  }

  const size = Math.min(
    pageSize,
    WALLET_CONFIG.maximumPageSize
  );

  const total = transactions.length;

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
      transactions.slice(
        start,
        start + size
      ),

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

// ==========================================
// 29. COMPLETE HISTORY QUERY
// ==========================================

export function queryTransactions(
  transactions,
  options = {}
) {
  const filtered =
    filterTransactions(
      transactions,
      options
    );

  return paginateTransactions(
    filtered,
    options
  );
}

// ==========================================
// 30. INDIVIDUAL TRANSACTION LOOKUP
// ==========================================

export function getTransactionById(
  transactions,
  id
) {
  const history =
    normalizeTransactionHistory(
      transactions
    );

  return history.find(
    (item) => item.id === id
  ) ?? null;
}

export function getTransactionByReference(
  transactions,
  reference
) {
  const history =
    normalizeTransactionHistory(
      transactions
    );

  return history.find(
    (item) =>
      item.reference === reference
  ) ?? null;
}

// ==========================================
// 31. TRANSACTION ANALYTICS
//
// Totals grouped by original currency.
// Different currencies are never added
// together without explicit conversion.
// ==========================================

export function getTransactionStatistics(
  transactions
) {
  const history =
    normalizeTransactionHistory(
      transactions
    );

  const currencies = {};

  let completed = 0;

  let pending = 0;

  let failed = 0;

  let cancelled = 0;

  let reversed = 0;

  for (const item of history) {
    if (item.status === "completed") {
      completed++;
    }

    if (isPendingStatus(item.status)) {
      pending++;
    }

    if (
      ["failed", "rejected"].includes(
        item.status
      )
    ) {
      failed++;
    }

    if (item.status === "cancelled") {
      cancelled++;
    }

    if (item.status === "reversed") {
      reversed++;
    }

    if (!currencies[item.currency]) {
      currencies[item.currency] = {
        deposits: new Money(0),

        withdrawals: new Money(0),

        depositCredits: new Money(0),

        withdrawalDebits: new Money(0),

        fees: new Money(0),

        pendingDeposits: new Money(0),

        pendingWithdrawals: new Money(0),
      };
    }

    const totals =
      currencies[item.currency];

    const amount = money(item.amount);

    const fee = money(item.fee);

    if (item.status === "completed") {
      if (item.type === "deposit") {
        totals.deposits =
          totals.deposits.plus(amount);

        totals.depositCredits =
          totals.depositCredits.plus(
            amount.minus(fee)
          );
      }

      if (item.type === "withdrawal") {
        totals.withdrawals =
          totals.withdrawals.plus(amount);

        totals.withdrawalDebits =
          totals.withdrawalDebits.plus(
            amount.plus(fee)
          );
      }

      totals.fees =
        totals.fees.plus(
          item.type === "fee"
            ? amount
            : fee
        );
    }

    if (isPendingStatus(item.status)) {
      if (item.type === "deposit") {
        totals.pendingDeposits =
          totals.pendingDeposits.plus(
            amount.minus(fee)
          );
      }

      if (item.type === "withdrawal") {
        totals.pendingWithdrawals =
          totals.pendingWithdrawals.plus(
            amount.plus(fee)
          );
      }
    }
  }

  const byCurrency = {};

  for (
    const [currency, totals]
    of Object.entries(currencies)
  ) {
    byCurrency[currency] = {};

    for (
      const [key, value]
      of Object.entries(totals)
    ) {
      byCurrency[currency][key] =
        fixedMoney(value, currency);
    }
  }

  return {
    total: history.length,

    completed,

    pending,

    failed,

    cancelled,

    reversed,

    byCurrency,
  };
}

// ==========================================
// 32. TRANSACTION RECEIPT DATA
//
// Frontend preview only.
// Official receipts must be generated
// from authenticated backend records.
// ==========================================

export function createReceiptData(
  transaction,
  {
    privacyMode = false,
  } = {}
) {
  const details =
    getTransactionDetails(
      transaction,
      { privacyMode }
    );

  return Object.freeze({
    title: "Transaction summary",

    application:
      "SPL Tradex Pro",

    official: false,

    watermark:
      details.mode === "demo"
        ? "DEMO — NOT PROOF OF PAYMENT"
        : "UNVERIFIED — NOT PROOF OF PAYMENT",

    reference:
      details.reference,

    type:
      details.title,

    status:
      details.statusLabel,

    currency:
      details.currency,

    amount:
      details.formatted.amount,

    fee:
      details.formatted.fee,

    netCredit:
      details.formatted.netCredit,

    totalDebit:
      details.formatted.totalDebit,

    netPayout:
      details.formatted.netPayout,

    method:
      details.method,

    destination:
      privacyMode
        ? "••••••"
        : details.destinationLabel,

    createdAt:
      details.createdAt,

    updatedAt:
      details.updatedAt,
  });
}

// ==========================================
// 33. DEMO WALLET
//
// Illustrative balances only.
// No real money is represented.
// ==========================================

export const DEMO_WALLET =
  normalizeWallet({
    id: "spl-demo-wallet-001",

    currency: "USD",

    availableBalance: "98450.80",

    lockedBalance: "30000.00",

    pendingDeposits: "2500.00",

    pendingWithdrawals: "1500.00",

    totalBalance: "128450.80",

    status: "active",

    mode: "demo",

    updatedAt:
      "2025-01-15T12:00:00.000Z",
  });

// ==========================================
// 34. DEMO TRANSACTION HISTORY
//
// Sample history is illustrative and is
// not a complete reconciled ledger.
// ==========================================

const DEMO_HISTORY = [
  {
    id: "demo-txn-001",

    reference: "SPL-DEMO-DEP-001",

    type: "deposit",

    status: "completed",

    amount: "10000.00",

    fee: "0.00",

    method: "Demo bank transfer",

    description: "Illustrative deposit",

    createdAt:
      "2025-01-10T10:00:00.000Z",

    updatedAt:
      "2025-01-10T11:00:00.000Z",
  },

  {
    id: "demo-txn-002",

    reference: "SPL-DEMO-WDL-002",

    type: "withdrawal",

    status: "completed",

    amount: "500.00",

    fee: "3.50",

    method: "Demo bank transfer",

    destinationLabel: "Demo account ••4821",

    createdAt:
      "2025-01-11T08:00:00.000Z",

    updatedAt:
      "2025-01-11T12:00:00.000Z",
  },

  {
    id: "demo-txn-003",

    reference: "SPL-DEMO-DEP-003",

    type: "deposit",

    status: "pending",

    amount: "2500.00",

    fee: "0.00",

    method: "Demo payment",

    createdAt:
      "2025-01-14T09:00:00.000Z",
  },

  {
    id: "demo-txn-004",

    reference: "SPL-DEMO-WDL-004",

    type: "withdrawal",

    status: "under_review",

    amount: "1491.54",

    fee: "8.46",

    method: "Demo bank transfer",

    destinationLabel: "Demo account ••4821",

    createdAt:
      "2025-01-15T10:00:00.000Z",
  },

  {
    id: "demo-txn-005",

    reference: "SPL-DEMO-WDL-005",

    type: "withdrawal",

    status: "failed",

    amount: "250.00",

    fee: "2.25",

    method: "Demo payment",

    failureReason:
      "Illustrative provider failure.",

    createdAt:
      "2025-01-12T09:00:00.000Z",
  },
];

export const DEMO_TRANSACTIONS =
  Object.freeze(
    normalizeTransactionHistory(
      DEMO_HISTORY.map((item) => ({
        ...item,

        walletId:
          DEMO_WALLET.id,

        currency: "USD",

        mode: "demo",
      }))
    )
  );

// ==========================================
// 35. PUBLIC WALLET ENGINE INTERFACE
// ==========================================

export const walletEngine =
  Object.freeze({
    normalizeWallet,

    getWalletSummary,

    formatWalletSummary,

    normalizeTransactionType,

    normalizeTransactionStatus,

    calculateTransactionFee,

    createDepositQuote,

    createWithdrawalQuote,

    validateDeposit,

    validateWithdrawal,

    getMaximumWithdrawable,

    createIdempotencyKey,

    createTransactionReference,

    createTransactionDraft,

    isFinalStatus,

    isPendingStatus,

    canTransitionStatus,

    getAllowedTransitions,

    getTransactionMetadata,

    getStatusMetadata,

    normalizeTransaction,

    getTransactionAmounts,

    getTransactionDetails,

    normalizeTransactionHistory,

    filterTransactions,

    paginateTransactions,

    queryTransactions,

    getTransactionById,

    getTransactionByReference,

    getTransactionStatistics,

    createReceiptData,
  });

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED WALLET ENGINE V1
// ==========================================

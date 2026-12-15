
"use client";

// =============================================
// SPL TRADEX PRO
// ADVANCED INTERNAL TRANSFER CENTER
// VERSION 1.0
// =============================================

import {
  useState,
  useEffect,
  useRef,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  motion,
  MotionConfig,
  AnimatePresence,
} from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  ArrowDown,
  ArrowLeftRight,
  Wallet,
  Bitcoin,
  ChartCandlestick,
  ShieldCheck,
  ShieldAlert,
  LockKeyhole,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  RefreshCw,
  LoaderCircle,
  Eye,
  EyeOff,
  Info,
  AlertCircle,
  Globe,
  Layers,
  Receipt,
  Clock3,
  FileText,
  WifiOff,
  Sun,
  Moon,
  Volume2,
  VolumeX,
} from "lucide-react";

import Decimal from "decimal.js";

import { useAuth } from "@/context/AuthContext";
import { useWallet } from "@/context/WalletContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// =============================================
// 01. TRANSFER CONFIGURATION
// =============================================

const CONFIG = Object.freeze({
  version: "1.0",
  mode: "demo",

  minimumAmount: "10",
  maximumAmount: "50000",

  transferFee: "0",

  quickAmounts: [
    "100",
    "250",
    "500",
    "1000",
    "2500",
    "5000",
  ],

  walletPageReady: true,
  transactionHistoryReady: false,

  cryptoAccountConnected: false,
  forexAccountConnected: false,

  financialDatabaseConnected: false,
  serverAuthorizationEnabled: false,
  ledgerConnected: false,
  atomicTransferEnabled: false,
  reconciliationEnabled: false,

  realTransfersEnabled: false,
});

// =============================================
// 02. ACCOUNT DIRECTORY
// =============================================

const ACCOUNTS = Object.freeze([
  {
    id: "funding",
    name: "Funding Wallet",
    description: "Main demonstration wallet",
    icon: Wallet,
    sourceEnabled: true,
    destinationEnabled: false,
  },
  {
    id: "crypto",
    name: "Crypto Trading Account",
    description: "Illustrative crypto destination",
    icon: Bitcoin,
    sourceEnabled: false,
    destinationEnabled: true,
  },
  {
    id: "forex",
    name: "Forex Trading Account",
    description: "Illustrative forex destination",
    icon: ChartCandlestick,
    sourceEnabled: false,
    destinationEnabled: true,
  },
]);

const Money = Decimal.clone({
  precision: 50,
  rounding: Decimal.ROUND_HALF_EVEN,
});

// =============================================
// 03. FINANCIAL UTILITIES
// =============================================

function parseMoney(value) {
  if (
    value === null ||
    value === undefined ||
    String(value).trim() === ""
  ) {
    return null;
  }

  try {
    const amount = new Money(String(value));

    if (
      !amount.isFinite() ||
      amount.isNegative()
    ) {
      return null;
    }

    return amount;
  } catch {
    return null;
  }
}

function formatMoney(
  value,
  currency = "USD",
  privacyMode = false
) {
  if (privacyMode) {
    return "••••••";
  }

  const amount = parseMoney(value);

  if (!amount) {
    return "Unavailable";
  }

  try {
    const number = amount.toNumber();

    if (!Number.isFinite(number)) {
      return `${amount.toFixed(2)} ${currency}`;
    }

    return new Intl.NumberFormat(
      "en-US",
      {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }
    ).format(number);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

function getMaximumTransfer(balance) {
  const available = parseMoney(balance);

  if (!available) {
    return null;
  }

  const maximum = Money.min(
    available,
    new Money(CONFIG.maximumAmount)
  ).toDecimalPlaces(
    2,
    Money.ROUND_DOWN
  );

  if (
    maximum.lt(
      new Money(CONFIG.minimumAmount)
    )
  ) {
    return "0.00";
  }

  return maximum.toFixed(2);
}

// =============================================
// 04. TRANSFER VALIDATION ENGINE
// =============================================

function validateTransfer({
  amount,
  sourceId,
  destinationId,
  availableBalance,
}) {
  const failure = (message) => ({
    success: false,
    message,
    quote: null,
  });

  if (
    typeof amount !== "string" ||
    amount.length > 16 ||
    !/^\d+(?:\.\d{1,2})?$/.test(amount)
  ) {
    return failure(
      "Enter a valid amount with up to two decimal places."
    );
  }

  const source = ACCOUNTS.find(
    (item) => item.id === sourceId
  );

  const destination = ACCOUNTS.find(
    (item) => item.id === destinationId
  );

  if (!source || !destination) {
    return failure(
      "Select a valid source and destination."
    );
  }

  if (sourceId === destinationId) {
    return failure(
      "Source and destination must be different."
    );
  }

  if (!source.sourceEnabled) {
    return failure(
      "This source account is not available."
    );
  }

  if (!destination.destinationEnabled) {
    return failure(
      "This destination account is unavailable."
    );
  }

  const requested = parseMoney(amount);
  const available = parseMoney(
    availableBalance
  );

  if (!requested || !available) {
    return failure(
      "Wallet balance or transfer amount is unavailable."
    );
  }

  const minimum = new Money(
    CONFIG.minimumAmount
  );

  const maximum = new Money(
    CONFIG.maximumAmount
  );

  const fee = new Money(
    CONFIG.transferFee
  );

  if (requested.lt(minimum)) {
    return failure(
      "Amount is below the demo transfer minimum."
    );
  }

  if (requested.gt(maximum)) {
    return failure(
      "Amount exceeds the demo transfer limit."
    );
  }

  const totalDebit = requested.plus(fee);

  if (totalDebit.gt(available)) {
    return failure(
      "Insufficient available demo balance."
    );
  }

  return {
    success: true,
    message: "",
    quote: {
      amount: requested.toFixed(2),
      fee: fee.toFixed(2),
      totalDebit: totalDebit.toFixed(2),

      estimatedCredit:
        requested.toFixed(2),

      estimatedRemainingBalance:
        available
          .minus(totalDebit)
          .toFixed(2),

      sourceId,
      destinationId,

      mode: "demo",
      executable: false,
    },
  };
}

// =============================================
// 05. PREMIUM STATUS BADGE
// =============================================

function Status({
  children,
  color,
}) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold"
      style={{
        color,
        background: `${color}10`,
        borderColor: `${color}30`,
      }}
    >
      {children}
    </span>
  );
}

// =============================================
// 06. PREMIUM NOTICE
// =============================================

function Notice({
  icon: Icon = Info,
  title,
  children,
  color,
}) {
  return (
    <div
      className="flex items-start gap-3 rounded-2xl border p-4"
      style={{
        background: `${color}08`,
        borderColor: `${color}25`,
      }}
    >
      <Icon
        size={21}
        className="mt-0.5 shrink-0"
        style={{ color }}
      />

      <div className="min-w-0 space-y-2">
        {title && (
          <h3
            className="text-xs font-semibold"
            style={{ color }}
          >
            {title}
          </h3>
        )}

        <div className="app-muted text-xs leading-relaxed">
          {children}
        </div>
      </div>
    </div>
  );
}

// =============================================
// 07. FINANCIAL SUMMARY ROW
// =============================================

function SummaryRow({
  label,
  value,
  color,
  strong = false,
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="app-muted text-xs leading-relaxed">
        {label}
      </span>

      <span
        className={`max-w-[65%] break-words text-right tabular-nums ${
          strong
            ? "text-base font-bold"
            : "text-xs font-semibold"
        }`}
        style={{ color }}
      >
        {value}
      </span>
    </div>
  );
}

// =============================================
// 08. SECTION HEADER
// =============================================

function SectionHeader({
  number,
  title,
  description,
  gold,
}) {
  return (
    <div className="flex items-start gap-3">
      <div
        className="flex size-10 shrink-0 items-center justify-center rounded-xl border text-sm font-bold"
        style={{
          color: gold,
          background: `${gold}10`,
          borderColor: `${gold}30`,
        }}
      >
        {number}
      </div>

      <div className="min-w-0 space-y-1">
        <h2 className="text-sm font-semibold">
          {title}
        </h2>

        <p className="app-muted text-xs leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  );
}

// =============================================
// 09. TRANSFER PROGRESS
// =============================================

function TransferProgress({
  step,
  gold,
  green,
  dark,
}) {
  const steps = [
    "Transfer",
    "Review",
    "Prepared",
  ];

  return (
    <div className="flex items-start">
      {steps.map((label, index) => {
        const completed = index < step;
        const active = index === step;

        return (
          <div
            key={label}
            aria-current={
              active ? "step" : undefined
            }
            className="relative flex flex-1 flex-col items-center gap-2"
          >
            {index < steps.length - 1 && (
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-[18px] h-px w-full"
                style={{
                  background: completed
                    ? green
                    : `${gold}30`,
                }}
              />
            )}

            <div
              className="relative z-10 flex size-9 items-center justify-center rounded-full border text-xs font-bold"
              style={{
                background: completed
                  ? green
                  : active
                    ? gold
                    : dark
                      ? "#191a1d"
                      : "#ffffff",

                color:
                  completed || active
                    ? "#17130b"
                    : gold,

                borderColor: completed
                  ? green
                  : `${gold}50`,
              }}
            >
              {completed ? (
                <CheckCircle2 size={19} />
              ) : (
                index + 1
              )}
            </div>

            <span
              className="text-[10px] font-medium"
              style={{
                color: active
                  ? gold
                  : completed
                    ? green
                    : undefined,
              }}
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// =============================================
// 10. PREMIUM TRANSFER HERO
// =============================================

function TransferHero({
  balance,
  maximum,
  currency,
  privacyMode,
  togglePrivacyMode,
  gold,
  dark,
  warning,
  feedback,
}) {
  return (
    <section
      className="relative isolate overflow-hidden rounded-[28px] border p-5 sm:p-7"
      style={{
        background: dark
          ? "linear-gradient(135deg,#3b2d16,#211d16 45%,#101113 90%)"
          : "linear-gradient(135deg,#fff0b8,#f9e8bd 45%,#ffffff 90%)",

        borderColor: `${gold}55`,

        boxShadow: dark
          ? "0 12px 40px rgba(212,175,55,0.08)"
          : "0 12px 40px rgba(148,101,29,0.12)",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-20 size-[240px] rounded-full border"
        style={{
          borderColor: `${gold}20`,
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-12 -right-12 opacity-[0.06]"
        style={{ color: gold }}
      >
        <ArrowLeftRight size={230} />
      </div>

      <div className="relative space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div
            className="flex items-center gap-2"
            style={{ color: gold }}
          >
            <ChartCandlestick size={22} />

            <span className="text-[10px] font-bold tracking-widest">
              SPL TRADEX PRO
            </span>
          </div>

          <Status color={warning}>
            DEMO
          </Status>
        </div>

        <div className="flex items-center gap-4">
          <div
            className="flex size-16 shrink-0 items-center justify-center rounded-[22px] border"
            style={{
              background:
                "linear-gradient(145deg,#fff0b0,#d4af37,#94651d)",

              borderColor: "#e8c878",
              color: "#17130b",
            }}
          >
            <ArrowLeftRight
              size={34}
              strokeWidth={1.8}
            />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold">
              Internal Transfer
            </h2>

            <p className="app-muted text-xs leading-relaxed">
              Preview fund movements between
              demonstration account categories.
            </p>
          </div>
        </div>

        <div
          className="space-y-4 rounded-2xl border p-4"
          style={{
            background: dark
              ? "#08090b35"
              : "#ffffff60",

            borderColor: `${gold}25`,
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 space-y-2">
              <p className="app-muted text-[10px] uppercase tracking-wider">
                Available Funding Balance
              </p>

              <p
                className="break-words text-3xl font-bold tabular-nums"
                style={{ color: gold }}
              >
                {formatMoney(
                  balance,
                  currency,
                  privacyMode
                )}
              </p>

              <p className="app-muted text-[10px]">
                {currency} · Demo funding wallet
              </p>
            </div>

            <button
              type="button"
              aria-label="Toggle balance privacy"
              aria-pressed={privacyMode}
              onClick={() => {
                togglePrivacyMode();
                void feedback("click");
              }}
              className="glass-button flex size-10 shrink-0 items-center justify-center rounded-xl"
              style={{ color: gold }}
            >
              {privacyMode ? (
                <EyeOff size={19} />
              ) : (
                <Eye size={19} />
              )}
            </button>
          </div>

          <div
            className="border-t"
            style={{
              borderColor: `${gold}25`,
            }}
          />

          <SummaryRow
            label="Maximum demo transfer"
            value={formatMoney(
              maximum,
              currency,
              privacyMode
            )}
            color={gold}
            strong
          />
        </div>

        <div className="flex items-center gap-2">
          <ShieldCheck
            size={17}
            style={{ color: gold }}
          />

          <span className="app-muted text-[10px]">
            No actual balance movement.
          </span>
        </div>
      </div>
    </section>
  );
}

// =============================================
// 11. ACCOUNT SELECTION CARD
// =============================================

function AccountCard({
  account,
  selected,
  onSelect,
  disabled,
  gold,
  warning,
  dark,
  animationsEnabled,
}) {
  const Icon = account.icon;

  return (
    <motion.button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      onClick={onSelect}
      whileTap={
        animationsEnabled && !disabled
          ? { scale: 0.985 }
          : undefined
      }
      className="flex min-h-[100px] w-full items-center gap-3 rounded-2xl border p-4 text-left disabled:opacity-50"
      style={{
        background: selected
          ? `${gold}12`
          : dark
            ? "#191a1d"
            : "#ffffff",

        borderColor: selected
          ? gold
          : `${gold}25`,
      }}
    >
      <div
        className="flex size-12 shrink-0 items-center justify-center rounded-2xl border"
        style={{
          color: gold,
          background: `${gold}10`,
          borderColor: `${gold}25`,
        }}
      >
        <Icon size={25} strokeWidth={1.7} />
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <h3 className="text-sm font-semibold">
          {account.name}
        </h3>

        <p className="app-muted text-[11px] leading-relaxed">
          {account.description}
        </p>

        <Status color={warning}>
          Preview only
        </Status>
      </div>

      <div
        className="flex size-6 shrink-0 items-center justify-center rounded-full border"
        style={{
          color: gold,

          borderColor: selected
            ? gold
            : `${gold}40`,

          background: selected
            ? `${gold}15`
            : "transparent",
        }}
      >
        {selected && (
          <CheckCircle2 size={18} />
        )}
      </div>
    </motion.button>
  );
}

// =============================================
// 12. TRANSFER BREAKDOWN
// =============================================

function TransferBreakdown({
  quote,
  currency,
  privacyMode,
  gold,
  green,
  cardStyle,
}) {
  const money = (value) =>
    formatMoney(
      value,
      currency,
      privacyMode
    );

  return (
    <section
      className="space-y-5 rounded-[24px] border p-5"
      style={cardStyle}
    >
      <div className="flex items-center gap-3">
        <Receipt
          size={25}
          style={{ color: gold }}
        />

        <div className="space-y-1">
          <h2 className="text-sm font-semibold">
            Transfer Breakdown
          </h2>

          <p className="app-muted text-[11px]">
            Illustrative financial calculation
          </p>
        </div>
      </div>

      <div
        className="space-y-3 rounded-xl border p-4"
        style={{
          background: `${gold}05`,
          borderColor: `${gold}20`,
        }}
      >
        <SummaryRow
          label="Demo transfer fee"
          value={formatMoney(
            CONFIG.transferFee,
            currency
          )}
          color={green}
        />

        <SummaryRow
          label="Currency conversion"
          value="Not required"
        />
      </div>

      {quote ? (
        <div className="space-y-4">
          <SummaryRow
            label="Transfer amount"
            value={money(quote.amount)}
          />

          <SummaryRow
            label="Transfer fee"
            value={money(quote.fee)}
          />

          <div
            className="border-t"
            style={{
              borderColor: `${gold}25`,
            }}
          />

          <SummaryRow
            label="Estimated wallet debit"
            value={money(quote.totalDebit)}
            color={gold}
            strong
          />

          <div
            className="space-y-3 rounded-xl border p-4"
            style={{
              background: `${green}08`,
              borderColor: `${green}25`,
            }}
          >
            <SummaryRow
              label="Estimated account credit"
              value={money(
                quote.estimatedCredit
              )}
              color={green}
              strong
            />

            <p className="app-muted text-[10px]">
              No destination balance will
              actually be credited.
            </p>
          </div>

          <div
            className="space-y-3 rounded-xl border p-4"
            style={{
              background: `${gold}05`,
              borderColor: `${gold}25`,
            }}
          >
            <SummaryRow
              label="Estimated remaining funding balance"
              value={money(
                quote.estimatedRemainingBalance
              )}
              color={gold}
              strong
            />
          </div>
        </div>
      ) : (
        <div className="space-y-3 py-5 text-center">
          <CircleDollarSign
            size={35}
            className="mx-auto"
            style={{ color: gold }}
          />

          <p className="app-muted text-xs">
            Enter a valid amount to preview
            your transfer calculation.
          </p>
        </div>
      )}
    </section>
  );
}

// =============================================
// 13. SECURITY INFORMATION
// =============================================

function TransferSecurity({
  gold,
  warning,
  cardStyle,
}) {
  const items = [
    [
      ShieldCheck,
      "Verified account access",
      "A verified authenticated session is required.",
    ],
    [
      Wallet,
      "Available balance validation",
      "The demonstration checks the funding balance before preparing a draft.",
    ],
    [
      Layers,
      "Atomic ledger requirement",
      "Real transfers require matching debit and credit entries in one database transaction.",
    ],
    [
      LockKeyhole,
      "Server authorization",
      "Financial permissions and account ownership must be enforced by the backend.",
    ],
    [
      Clock3,
      "Duplicate transfer protection",
      "Production transfers require persistent idempotency controls.",
    ],
  ];

  return (
    <section
      className="space-y-5 rounded-[24px] border p-5"
      style={cardStyle}
    >
      <div className="flex items-center gap-3">
        <ShieldCheck
          size={25}
          style={{ color: gold }}
        />

        <h2 className="text-sm font-semibold">
          Transfer Security
        </h2>
      </div>

      {items.map(
        ([Icon, title, description]) => (
          <div
            key={title}
            className="flex items-start gap-3"
          >
            <div
              className="flex size-10 shrink-0 items-center justify-center rounded-xl"
              style={{
                color: gold,
                background: `${gold}10`,
              }}
            >
              <Icon size={20} />
            </div>

            <div className="space-y-1">
              <h3 className="text-xs font-semibold">
                {title}
              </h3>

              <p className="app-muted text-[11px] leading-relaxed">
                {description}
              </p>
            </div>
          </div>
        )
      )}

      <Notice
        icon={ShieldAlert}
        title="Financial execution disabled"
        color={warning}
      >
        The current page does not debit,
        credit, reserve or transfer funds.
      </Notice>
    </section>
  );
}

// =============================================
// 14. TRANSFER REVIEW
// =============================================

function TransferReview({
  quote,
  source,
  destination,
  currency,
  privacyMode,
  accepted,
  setAccepted,
  canPrepare,
  onEdit,
  onPrepare,
  gold,
  green,
  warning,
  cardStyle,
}) {
  if (!quote || !source || !destination) {
    return (
      <section
        className="space-y-4 rounded-3xl border p-5"
        style={cardStyle}
      >
        <Notice
          icon={AlertCircle}
          color={warning}
        >
          The transfer quote is unavailable.
          Review the transfer details again.
        </Notice>

        <button
          type="button"
          onClick={onEdit}
          className="gold-button min-h-12 w-full rounded-xl"
        >
          Edit Transfer
        </button>
      </section>
    );
  }

  const SourceIcon = source.icon;
  const DestinationIcon = destination.icon;

  const money = (value) =>
    formatMoney(
      value,
      currency,
      privacyMode
    );

  return (
    <section
      className="space-y-6 rounded-[28px] border p-5"
      style={cardStyle}
    >
      <div className="space-y-3 text-center">
        <div
          className="mx-auto flex size-16 items-center justify-center rounded-2xl border"
          style={{
            color: gold,
            background: `${gold}10`,
            borderColor: `${gold}30`,
          }}
        >
          <FileText size={32} />
        </div>

        <h2 className="text-xl font-bold">
          Review Transfer
        </h2>

        <p className="app-muted text-xs leading-relaxed">
          Verify the transfer details before
          preparing your demonstration draft.
        </p>
      </div>

      <div
        className="space-y-3 rounded-2xl border p-5 text-center"
        style={{
          background: `${gold}08`,
          borderColor: `${gold}25`,
        }}
      >
        <p className="app-muted text-[11px]">
          Transfer Amount
        </p>

        <p
          className="break-words text-3xl font-bold tabular-nums"
          style={{ color: gold }}
        >
          {money(quote.amount)}
        </p>

        <Status color={warning}>
          Demonstration only
        </Status>
      </div>

      <div
        className="space-y-4 rounded-2xl border p-4"
        style={{
          background: `${gold}05`,
          borderColor: `${gold}25`,
        }}
      >
        <div className="flex items-center gap-3">
          <SourceIcon
            size={25}
            style={{ color: gold }}
          />

          <div className="space-y-1">
            <p className="app-muted text-[10px]">
              Transfer from
            </p>

            <p className="text-sm font-semibold">
              {source.name}
            </p>
          </div>
        </div>

        <ArrowDown
          size={22}
          className="ml-1"
          style={{ color: gold }}
        />

        <div className="flex items-center gap-3">
          <DestinationIcon
            size={25}
            style={{ color: gold }}
          />

          <div className="space-y-1">
            <p className="app-muted text-[10px]">
              Transfer to
            </p>

            <p className="text-sm font-semibold">
              {destination.name}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <SummaryRow
          label="Ledger currency"
          value={currency}
        />

        <SummaryRow
          label="Transfer amount"
          value={money(quote.amount)}
        />

        <SummaryRow
          label="Transfer fee"
          value={money(quote.fee)}
          color={green}
        />

        <SummaryRow
          label="Estimated debit"
          value={money(quote.totalDebit)}
          color={gold}
          strong
        />

        <SummaryRow
          label="Estimated credit"
          value={money(
            quote.estimatedCredit
          )}
          color={green}
          strong
        />

        <SummaryRow
          label="Estimated remaining balance"
          value={money(
            quote.estimatedRemainingBalance
          )}
        />

        <SummaryRow
          label="Execution status"
          value="Disabled"
          color={warning}
        />
      </div>

      <Notice
        icon={Info}
        title="Account destination preview"
        color={gold}
      >
        The destination represents a future
        trading account category. No real
        trading subaccount is connected.
      </Notice>

      <label
        className="flex cursor-pointer items-start gap-3 rounded-2xl border p-4"
        style={{
          background: `${gold}05`,
          borderColor: `${gold}25`,
        }}
      >
        <input
          type="checkbox"
          checked={accepted}
          disabled={privacyMode || !canPrepare}
          onChange={(event) =>
            setAccepted(event.target.checked)
          }
          className="mt-1 size-5 shrink-0"
          style={{ accentColor: gold }}
        />

        <span className="text-xs leading-relaxed">
          I understand that this is a local
          demonstration draft and that no
          account balance will be changed.
        </span>
      </label>

      <button
        type="button"
        disabled={
          !accepted ||
          !canPrepare ||
          privacyMode
        }
        onClick={onPrepare}
        className="gold-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
      >
        <FileText size={19} />
        Prepare Demo Transfer
        <ArrowRight size={18} />
      </button>

      <button
        type="button"
        onClick={onEdit}
        className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm"
      >
        <ArrowLeft size={17} />
        Edit Transfer Details
      </button>
    </section>
  );
}

// =============================================
// 15. PREPARED TRANSFER DRAFT
// =============================================

function TransferResult({
  draft,
  currency,
  privacyMode,
  onReset,
  gold,
  green,
  warning,
  cardStyle,
  feedback,
  animationsEnabled,
}) {
  return (
    <section
      role="status"
      className="space-y-6 rounded-[28px] border p-6 text-center"
      style={cardStyle}
    >
      <motion.div
        initial={
          animationsEnabled
            ? { scale: 0.8, opacity: 0 }
            : false
        }
        animate={{
          scale: 1,
          opacity: 1,
        }}
        transition={{
          duration:
            animationsEnabled ? 0.3 : 0,
        }}
        className="mx-auto flex size-20 items-center justify-center rounded-[26px] border"
        style={{
          color: green,
          background: `${green}10`,
          borderColor: `${green}30`,
        }}
      >
        <CheckCircle2 size={43} />
      </motion.div>

      <div className="space-y-3">
        <h2 className="text-xl font-bold">
          Demo Draft Prepared
        </h2>

        <p className="app-muted text-xs leading-relaxed">
          Your internal transfer draft has
          been prepared locally. No financial
          transaction has been executed.
        </p>

        <Status color={warning}>
          Not submitted
        </Status>
      </div>

      <div
        className="space-y-3 rounded-2xl border p-5"
        style={{
          background: `${gold}08`,
          borderColor: `${gold}25`,
        }}
      >
        <p className="app-muted text-[11px]">
          Draft Transfer Amount
        </p>

        <p
          className="break-words text-3xl font-bold tabular-nums"
          style={{ color: gold }}
        >
          {formatMoney(
            draft.amount,
            currency,
            privacyMode
          )}
        </p>
      </div>

      <div
        className="space-y-4 rounded-2xl border p-4 text-left"
        style={{
          background: `${gold}05`,
          borderColor: `${gold}25`,
        }}
      >
        <SummaryRow
          label="Source"
          value={draft.sourceName}
        />

        <SummaryRow
          label="Destination"
          value={draft.destinationName}
        />

        <SummaryRow
          label="Transfer fee"
          value={formatMoney(
            draft.fee,
            currency,
            privacyMode
          )}
        />

        <SummaryRow
          label="Actual wallet debit"
          value="None"
        />

        <SummaryRow
          label="Actual account credit"
          value="None"
        />

        <SummaryRow
          label="Ledger transaction"
          value="Not created"
        />

        <SummaryRow
          label="Status"
          value="Local draft"
          color={warning}
        />
      </div>

      <Notice
        icon={Info}
        title="Not a financial receipt"
        color={gold}
      >
        This draft is not proof of payment
        or a completed internal transfer.
        It is not saved to a financial ledger.
      </Notice>

      <Link
        href="/wallet"
        onClick={() =>
          void feedback("navigation")
        }
        className="gold-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold"
      >
        <Wallet size={19} />
        Return to My Wallet
      </Link>

      <button
        type="button"
        onClick={onReset}
        className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm"
      >
        <RefreshCw size={17} />
        Prepare Another Transfer
      </button>
    </section>
  );
}

// =============================================
// 16. MAIN TRANSFER PAGE
// =============================================

export default function TransferPage() {
  const router = useRouter();

  const auth = useAuth();
  const wallet = useWallet();

  const {
    preferences,
    animationsEnabled,
    togglePrivacyMode,
    toggleTheme,
    setSound,
    feedback,
  } = useAppPreferences();

  const [amount, setAmount] =
    useState("");

  const [destinationId, setDestinationId] =
    useState("crypto");

  const [step, setStep] =
    useState(0);

  const [accepted, setAccepted] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [draft, setDraft] =
    useState(null);

  const [formOwner, setFormOwner] =
    useState(null);

  const [reviewKey, setReviewKey] =
    useState("");

  const operationLock = useRef(false);

  const dark =
    preferences.theme === "dark";

  const privacyMode =
    preferences.privacyMode === true;

  const soundEnabled =
    preferences.sound === true;

  const gold = dark
    ? "#efc872"
    : "#94651d";

  const green = dark
    ? "#4ade80"
    : "#15803d";

  const warning = dark
    ? "#fbbf24"
    : "#b45309";

  const red = dark
    ? "#f87171"
    : "#b91c1c";

  const cardStyle = {
    background: dark
      ? "#191a1d"
      : "#ffffff",

    borderColor: `${gold}30`,

    boxShadow: dark
      ? "0 8px 30px rgba(0,0,0,0.18)"
      : "0 8px 30px rgba(148,101,29,0.05)",
  };

  // ===========================================
  // 17. VERIFIED ACCOUNT PROTECTION
  // ===========================================

  const verified = Boolean(
    auth.ready &&
    auth.isAuthenticated &&
    auth.hasVerifiedIdentity &&
    auth.canAccessAccount &&
    auth.emailVerified &&
    auth.userId &&
    !auth.requiresMfa &&
    !auth.requiresEmailVerification &&
    !auth.recoveryMode
  );

  const accountScoped = Boolean(
    auth.userId &&
    formOwner === auth.userId
  );

  const demoAvailable = Boolean(
    wallet.ready &&
    wallet.isDemo === true &&
    wallet.realTransfersEnabled === false &&
    CONFIG.realTransfersEnabled === false
  );

  // ===========================================
  // 18. WALLET DATA
  // ===========================================

  const currency =
    wallet.ledgerCurrency || "USD";

  const displayCurrency =
    preferences.currency || "USD";

  const availableBalance =
    wallet.wallet?.availableBalance ??
    wallet.walletSummary?.availableBalance ??
    null;

  const maximumTransfer =
    getMaximumTransfer(
      availableBalance
    );

  const sourceId = "funding";

  const source = ACCOUNTS.find(
    (item) => item.id === sourceId
  );

  const destination = ACCOUNTS.find(
    (item) => item.id === destinationId
  );

  const validation = validateTransfer({
    amount,
    sourceId,
    destinationId,
    availableBalance,
  });

  const quote = validation.success
    ? validation.quote
    : null;

  const currentQuoteKey = quote
    ? JSON.stringify([
        auth.userId,
        currency,
        quote.amount,
        quote.fee,
        quote.totalDebit,
        quote.estimatedCredit,
        quote.estimatedRemainingBalance,
        quote.sourceId,
        quote.destinationId,
      ])
    : "";

  const canEdit = Boolean(
    verified &&
    accountScoped &&
    demoAvailable &&
    parseMoney(availableBalance) &&
    !privacyMode &&
    !auth.isBusy &&
    !auth.isVerifying
  );

  const canContinue = Boolean(
    canEdit &&
    validation.success &&
    quote &&
    currency === "USD"
  );

  const canPrepare = Boolean(
    canContinue &&
    step === 1 &&
    reviewKey &&
    reviewKey === currentQuoteKey
  );

  // ===========================================
  // 19. AUTHENTICATION REDIRECT
  // ===========================================

  useEffect(() => {
    if (
      !auth.ready ||
      auth.isBusy ||
      auth.isVerifying
    ) {
      return;
    }

    if (
      auth.hasVerifiedIdentity &&
      auth.requiresMfa
    ) {
      router.replace("/auth/mfa");
      return;
    }

    if (
      auth.hasVerifiedIdentity &&
      auth.recoveryMode
    ) {
      router.replace("/reset-password");
      return;
    }

    if (
      auth.hasVerifiedIdentity &&
      auth.requiresEmailVerification
    ) {
      router.replace("/verify-email");
      return;
    }

    if (
      auth.configured &&
      auth.online &&
      auth.status === "unauthenticated"
    ) {
      router.replace("/login");
    }
  }, [
    auth.ready,
    auth.isBusy,
    auth.isVerifying,
    auth.hasVerifiedIdentity,
    auth.requiresMfa,
    auth.recoveryMode,
    auth.requiresEmailVerification,
    auth.configured,
    auth.online,
    auth.status,
    router,
  ]);

  // ===========================================
  // 20. ACCOUNT-SCOPED CLEANUP
  // ===========================================

  useEffect(() => {
    operationLock.current = false;

    setAmount("");
    setDestinationId("crypto");
    setStep(0);
    setAccepted(false);
    setMessage("");
    setDraft(null);
    setReviewKey("");
    setFormOwner(auth.userId || null);
  }, [auth.userId]);

  // ===========================================
  // 21. PRIVACY PROTECTION
  // ===========================================

  useEffect(() => {
    if (privacyMode) {
      setAccepted(false);
      setMessage("");
    }
  }, [privacyMode]);

  // ===========================================
  // 22. STALE QUOTE PROTECTION
  // ===========================================

  useEffect(() => {
    if (
      step === 1 &&
      reviewKey !== currentQuoteKey
    ) {
      setAccepted(false);

      setMessage(
        "Transfer details have changed. Return to the form and review a new quote."
      );
    }
  }, [
    step,
    reviewKey,
    currentQuoteKey,
  ]);

  // ===========================================
  // 23. FORM STATE MANAGEMENT
  // ===========================================

  function clearReview() {
    setAccepted(false);
    setMessage("");
    setDraft(null);
    setReviewKey("");
  }

  function handleAmount(value) {
    if (!canEdit) {
      return;
    }

    if (
      typeof value !== "string" ||
      value.length > 16 ||
      !/^\d*(?:\.\d{0,2})?$/.test(value)
    ) {
      return;
    }

    setAmount(value);
    clearReview();
  }

  function handleMaximum() {
    if (
      !canEdit ||
      !maximumTransfer ||
      !new Money(maximumTransfer).gt(0)
    ) {
      return;
    }

    handleAmount(maximumTransfer);

    void feedback("click");
  }

  function handleQuickAmount(value) {
    if (!canEdit) {
      return;
    }

    handleAmount(value);

    void feedback("click");
  }

  function handleDestination(id) {
    if (!canEdit) {
      return;
    }

    const account = ACCOUNTS.find(
      (item) => item.id === id
    );

    if (
      !account ||
      !account.destinationEnabled ||
      id === sourceId
    ) {
      setMessage(
        "This destination is unavailable."
      );

      return;
    }

    setDestinationId(id);
    clearReview();

    void feedback("click");
  }

  // ===========================================
  // 24. REVIEW TRANSFER
  // ===========================================

  function handleReview(event) {
    event.preventDefault();

    if (
      !canContinue ||
      step !== 0 ||
      !quote
    ) {
      setMessage(
        validation.message ||
        "Unable to review this transfer."
      );

      void feedback("error");

      return;
    }

    setReviewKey(currentQuoteKey);
    setAccepted(false);
    setMessage("");
    setStep(1);

    void feedback("navigation");
  }

  // ===========================================
  // 25. PREPARE LOCAL DEMO DRAFT
  //
  // IMPORTANT:
  // Does not call submitTransfer.
  // Does not modify wallet or trading state.
  // Does not create a financial transaction.
  // ===========================================

  function handlePrepare() {
    if (
      operationLock.current ||
      !canPrepare ||
      !accepted ||
      !source ||
      !destination ||
      CONFIG.realTransfersEnabled
    ) {
      return;
    }

    operationLock.current = true;

    try {
      const latestValidation =
        validateTransfer({
          amount,
          sourceId,
          destinationId,
          availableBalance,
        });

      if (
        !latestValidation.success ||
        !latestValidation.quote
      ) {
        setMessage(
          latestValidation.message ||
          "Transfer validation failed."
        );

        void feedback("error");

        return;
      }

      const prepared = {
        ...latestValidation.quote,

        ownerId: auth.userId,

        sourceName: source.name,
        destinationName: destination.name,

        currency,

        status: "local_draft",
        mode: "demo",

        createdAt:
          new Date().toISOString(),

        submitted: false,
        executed: false,
        persisted: false,

        actualDebit: "0.00",
        actualCredit: "0.00",

        financialTransactionCreated: false,
      };

      setDraft(prepared);
      setAccepted(false);
      setMessage("");
      setStep(2);

      void feedback("success");
    } catch {
      setMessage(
        "Unable to prepare the demo transfer."
      );

      void feedback("error");
    } finally {
      operationLock.current = false;
    }
  }

  // ===========================================
  // 26. EDIT AND RESET
  // ===========================================

  function handleEdit() {
    if (
      !verified ||
      !accountScoped ||
      operationLock.current
    ) {
      return;
    }

    clearReview();
    setStep(0);

    void feedback("navigation");
  }

  function handleReset() {
    if (
      !verified ||
      !accountScoped ||
      operationLock.current
    ) {
      return;
    }

    setAmount("");
    setDestinationId("crypto");

    clearReview();
    setStep(0);

    void feedback("click");
  }

  // ===========================================
  // 27. AUTHENTICATION LOADING
  // ===========================================

  if (
    !auth.ready ||
    auth.isInitializing ||
    auth.isVerifying
  ) {
    return (
      <main className="app-page flex min-h-[60vh] items-center justify-center p-5">
        <section
          role="status"
          className="w-full max-w-sm space-y-5 rounded-3xl border p-7 text-center"
          style={cardStyle}
        >
          <ArrowLeftRight
            size={44}
            className="mx-auto"
            style={{ color: gold }}
          />

          <LoaderCircle
            size={27}
            className="mx-auto motion-safe:animate-spin"
            style={{ color: gold }}
          />

          <h1 className="text-lg font-bold">
            Loading Transfer Center
          </h1>

          <p className="app-muted text-xs">
            Verifying your account session...
          </p>
        </section>
      </main>
    );
  }

  // ===========================================
  // 28. ACCOUNT ACCESS FALLBACK
  // ===========================================

  if (!verified) {
    return (
      <main className="app-page mx-auto max-w-lg p-5">
        <section
          className="space-y-5 rounded-3xl border p-6 text-center"
          style={cardStyle}
        >
          <ShieldAlert
            size={46}
            className="mx-auto"
            style={{ color: gold }}
          />

          <h1 className="text-xl font-bold">
            Account Verification Required
          </h1>

          <p className="app-muted text-sm leading-relaxed">
            A verified account session is
            required to access the transfer
            center.
          </p>

          <Link
            href="/login"
            className="gold-button flex min-h-12 items-center justify-center rounded-xl"
          >
            Return to Sign In
          </Link>
        </section>
      </main>
    );
  }

  // ===========================================
  // 29. WALLET LOADING
  // ===========================================

  if (
    wallet.loading ||
    !wallet.ready ||
    !accountScoped
  ) {
    return (
      <main className="app-page flex min-h-[60vh] items-center justify-center p-5">
        <section
          role="status"
          className="w-full max-w-sm space-y-5 rounded-3xl border p-7 text-center"
          style={cardStyle}
        >
          <LoaderCircle
            size={32}
            className="mx-auto motion-safe:animate-spin"
            style={{ color: gold }}
          />

          <h1 className="text-lg font-bold">
            Loading Funding Wallet
          </h1>

          <p className="app-muted text-xs">
            Preparing transfer information.
          </p>

          <Link
            href="/wallet"
            className="glass-button flex min-h-12 items-center justify-center rounded-xl"
          >
            Return to Wallet
          </Link>
        </section>
      </main>
    );
  }

  // ===========================================
  // 30. FINANCIAL ENVIRONMENT GUARD
  // ===========================================

  if (
    !demoAvailable ||
    !parseMoney(availableBalance) ||
    currency !== "USD"
  ) {
    return (
      <main className="app-page mx-auto max-w-lg p-5">
        <section
          className="space-y-5 rounded-3xl border p-6"
          style={cardStyle}
        >
          <Notice
            icon={ShieldAlert}
            title="Transfer service unavailable"
            color={warning}
          >
            This page requires a supported
            USD demonstration wallet with
            available balance information.
            Real transfers are not enabled.
          </Notice>

          <Link
            href="/wallet"
            className="gold-button flex min-h-12 items-center justify-center rounded-xl"
          >
            Return to Wallet
          </Link>
        </section>
      </main>
    );
  }

  // ===========================================
  // 31. MAIN PREMIUM INTERFACE
  // ===========================================

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled
          ? "user"
          : "always"
      }
    >
      <main className="app-page relative isolate min-h-[75vh] overflow-hidden px-4 pb-12 pt-5 sm:px-6">

        {/* PREMIUM BACKGROUND */}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 size-[400px] rounded-full blur-[130px]"
          style={{
            background: `${gold}15`,
          }}
        />

        <motion.div
          initial={
            animationsEnabled
              ? { opacity: 0, y: 10 }
              : false
          }
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration:
              animationsEnabled ? 0.3 : 0,
          }}
          className="relative mx-auto max-w-4xl space-y-6"
        >

          {/* PAGE HEADER */}

          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href="/wallet"
                aria-label="Back to wallet"
                onClick={() =>
                  void feedback("navigation")
                }
                className="glass-button flex size-11 shrink-0 items-center justify-center rounded-xl"
              >
                <ArrowLeft size={20} />
              </Link>

              <div className="space-y-1">
                <h1 className="text-2xl font-bold">
                  Transfer
                </h1>

                <p className="app-muted text-[11px]">
                  Internal Financial Control
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Change theme"
                onClick={() => {
                  toggleTheme();
                  void feedback("click");
                }}
                className="glass-button flex size-9 items-center justify-center rounded-xl"
                style={{ color: gold }}
              >
                {dark ? (
                  <Sun size={17} />
                ) : (
                  <Moon size={17} />
                )}
              </button>

              <button
                type="button"
                aria-label="Toggle sound"
                aria-pressed={soundEnabled}
                onClick={() => {
                  setSound(!soundEnabled);

                  if (soundEnabled) {
                    void feedback("click");
                  }
                }}
                className="glass-button flex size-9 items-center justify-center rounded-xl"
                style={{ color: gold }}
              >
                {soundEnabled ? (
                  <Volume2 size={17} />
                ) : (
                  <VolumeX size={17} />
                )}
              </button>

              <Status color={warning}>
                Demo
              </Status>
            </div>
          </header>

          {/* NETWORK STATUS */}

          {!auth.online && (
            <Notice
              icon={WifiOff}
              color={warning}
              title="Network unavailable"
            >
              Online account services may
              be unavailable. Financial
              execution remains disabled.
            </Notice>
          )}

          {/* TRANSFER HERO */}

          <TransferHero
            balance={availableBalance}
            maximum={maximumTransfer}
            currency={currency}
            privacyMode={privacyMode}
            togglePrivacyMode={
              togglePrivacyMode
            }
            gold={gold}
            dark={dark}
            warning={warning}
            feedback={feedback}
          />

          {/* DEMO DISCLOSURE */}

          <Notice
            icon={ShieldAlert}
            title="Demonstration Transfer Center"
            color={warning}
          >
            Preview internal fund movements
            without modifying your wallet
            or paper trading balances.
          </Notice>

          {/* PROGRESS TRACKER */}

          <section
            className="rounded-2xl border p-5"
            style={cardStyle}
          >
            <TransferProgress
              step={step}
              gold={gold}
              green={green}
              dark={dark}
            />
          </section>

          {/* ERROR MESSAGE */}

          {message && (
            <div
              role="alert"
              className="rounded-2xl border p-4 text-xs"
              style={{
                color: red,
                background: `${red}08`,
                borderColor: `${red}25`,
              }}
            >
              {message}
            </div>
          )}

          {/* PRIVACY NOTICE */}

          {privacyMode && step !== 2 && (
            <Notice
              icon={EyeOff}
              color={gold}
              title="Privacy mode enabled"
            >
              Financial amounts are hidden.
              Disable privacy mode to prepare
              or review a transfer.

              <button
                type="button"
                onClick={() => {
                  togglePrivacyMode();
                  void feedback("click");
                }}
                className="mt-3 block text-xs font-semibold underline"
                style={{ color: gold }}
              >
                Show financial amounts
              </button>
            </Notice>
          )}

          {/* ANIMATED WORKSPACE */}

          <AnimatePresence mode="wait">

            {/* STEP ONE — TRANSFER FORM */}

            {step === 0 && (
              <motion.div
                key="transfer-form"
                initial={
                  animationsEnabled
                    ? { opacity: 0, y: 8 }
                    : false
                }
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                exit={{
                  opacity:
                    animationsEnabled ? 0 : 1,
                }}
                transition={{
                  duration:
                    animationsEnabled ? 0.2 : 0,
                }}
                className="grid items-start gap-6 lg:grid-cols-[1.2fr_1fr]"
              >
                <form
                  onSubmit={handleReview}
                  className="space-y-6"
                >

                  {/* SOURCE ACCOUNT */}

                  <section
                    className="space-y-5 rounded-[26px] border p-5"
                    style={cardStyle}
                  >
                    <SectionHeader
                      number="01"
                      title="Transfer From"
                      description="Your demonstration funding wallet."
                      gold={gold}
                    />

                    <div
                      className="flex items-center gap-3 rounded-2xl border p-4"
                      style={{
                        background: `${gold}08`,
                        borderColor: `${gold}40`,
                      }}
                    >
                      <div
                        className="flex size-12 shrink-0 items-center justify-center rounded-2xl border"
                        style={{
                          color: gold,
                          background: `${gold}10`,
                          borderColor: `${gold}25`,
                        }}
                      >
                        <Wallet size={26} />
                      </div>

                      <div className="min-w-0 flex-1 space-y-2">
                        <h3 className="text-sm font-semibold">
                          Funding Wallet
                        </h3>

                        <p className="app-muted text-[10px]">
                          Available demo balance
                        </p>

                        <p
                          className="break-words text-lg font-bold tabular-nums"
                          style={{ color: gold }}
                        >
                          {formatMoney(
                            availableBalance,
                            currency,
                            privacyMode
                          )}
                        </p>
                      </div>

                      <LockKeyhole
                        size={18}
                        style={{ color: gold }}
                      />
                    </div>

                    <p className="app-muted text-[10px] leading-relaxed">
                      Other source accounts require
                      separate financial subaccount
                      integration.
                    </p>

                    {/* TRANSFER DIRECTION */}

                    <div className="flex justify-center">
                      <motion.div
                        initial={false}
                        animate={
                          animationsEnabled
                            ? { y: [0, 4, 0] }
                            : { y: 0 }
                        }
                        transition={
                          animationsEnabled
                            ? {
                                duration: 0.6,
                              }
                            : { duration: 0 }
                        }
                        className="flex size-11 items-center justify-center rounded-full border"
                        style={{
                          color: gold,
                          background: `${gold}10`,
                          borderColor: `${gold}30`,
                        }}
                      >
                        <ArrowDown size={23} />
                      </motion.div>
                    </div>

                    {/* DESTINATION ACCOUNTS */}

                    <SectionHeader
                      number="02"
                      title="Transfer To"
                      description="Choose an illustrative trading account destination."
                      gold={gold}
                    />

                    <div
                      role="group"
                      aria-label="Destination account"
                      className="space-y-3"
                    >
                      {ACCOUNTS.filter(
                        (item) =>
                          item.destinationEnabled
                      ).map((account) => (
                        <AccountCard
                          key={account.id}
                          account={account}
                          selected={
                            destinationId ===
                            account.id
                          }
                          onSelect={() =>
                            handleDestination(
                              account.id
                            )
                          }
                          disabled={!canEdit}
                          gold={gold}
                          warning={warning}
                          dark={dark}
                          animationsEnabled={
                            animationsEnabled
                          }
                        />
                      ))}
                    </div>

                    <Notice
                      icon={LockKeyhole}
                      title="Account integration pending"
                      color={gold}
                    >
                      Reverse transfers and real
                      trading account balances
                      require a connected
                      financial ledger.
                    </Notice>
                  </section>

                  {/* TRANSFER AMOUNT */}

                  <section
                    className="space-y-5 rounded-[26px] border p-5"
                    style={cardStyle}
                  >
                    <SectionHeader
                      number="03"
                      title="Transfer Amount"
                      description="Enter the amount to preview."
                      gold={gold}
                    />

                    {/* CURRENCY */}

                    <div
                      className="flex items-center gap-3 rounded-xl border p-3"
                      style={{
                        background: `${gold}05`,
                        borderColor: `${gold}25`,
                      }}
                    >
                      <Globe
                        size={21}
                        style={{ color: gold }}
                      />

                      <div className="flex-1 space-y-1">
                        <p className="app-muted text-[10px]">
                          Ledger Currency
                        </p>

                        <p className="text-sm font-semibold">
                          {currency} — US Dollar
                        </p>
                      </div>

                      <LockKeyhole
                        size={15}
                        style={{ color: gold }}
                      />
                    </div>

                    {displayCurrency !== currency && (
                      <Notice
                        icon={Globe}
                        color={gold}
                      >
                        Your display preference is
                        {" "}{displayCurrency}.
                        This demo transfer remains
                        denominated in {currency}.

                        <Link
                          href="/settings"
                          className="mt-2 block font-semibold underline"
                          style={{ color: gold }}
                        >
                          Manage Display Currency
                        </Link>
                      </Notice>
                    )}

                    {/* AMOUNT INPUT */}

                    <div className="space-y-3">
                      <label
                        htmlFor="transfer-amount"
                        className="app-muted text-xs"
                      >
                        Enter amount
                      </label>

                      <div
                        className="flex items-center gap-3 rounded-2xl border px-4 py-5"
                        style={{
                          background: `${gold}05`,

                          borderColor:
                            amount &&
                            !validation.success &&
                            !privacyMode
                              ? red
                              : `${gold}40`,
                        }}
                      >
                        <CircleDollarSign
                          size={27}
                          className="shrink-0"
                          style={{ color: gold }}
                        />

                        <input
                          id="transfer-amount"
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          maxLength={16}
                          placeholder="0.00"
                          value={
                            privacyMode
                              ? "••••••"
                              : amount
                          }
                          disabled={!canEdit}
                          aria-invalid={Boolean(
                            amount &&
                            !validation.success &&
                            !privacyMode
                          )}
                          aria-describedby="transfer-limits transfer-error"
                          onChange={(event) =>
                            handleAmount(
                              event.target.value
                            )
                          }
                          className="min-w-0 flex-1 bg-transparent text-2xl font-bold tabular-nums outline-none sm:text-3xl"
                          style={{ color: gold }}
                        />

                        <span
                          className="text-xs font-semibold"
                          style={{ color: gold }}
                        >
                          {currency}
                        </span>

                        <button
                          type="button"
                          disabled={
                            !canEdit ||
                            !maximumTransfer ||
                            !new Money(
                              maximumTransfer
                            ).gt(0)
                          }
                          onClick={handleMaximum}
                          className="rounded-lg border px-3 py-2 text-[10px] font-bold disabled:opacity-40"
                          style={{
                            color: gold,
                            background: `${gold}12`,
                            borderColor: `${gold}30`,
                          }}
                        >
                          MAX
                        </button>
                      </div>

                      <div
                        id="transfer-limits"
                        className="flex flex-wrap justify-between gap-2"
                      >
                        <span className="app-muted text-[10px]">
                          Min: {formatMoney(
                            CONFIG.minimumAmount,
                            currency
                          )}
                        </span>

                        <span className="app-muted text-[10px]">
                          Limit: {formatMoney(
                            CONFIG.maximumAmount,
                            currency
                          )}
                        </span>
                      </div>

                      <p
                        id="transfer-error"
                        aria-live="polite"
                        className="text-xs"
                        style={{ color: red }}
                      >
                        {amount &&
                        !validation.success &&
                        !privacyMode
                          ? validation.message
                          : ""}
                      </p>
                    </div>

                    {/* QUICK AMOUNTS */}

                    <div className="space-y-3">
                      <p className="app-muted text-xs">
                        Quick Amount
                      </p>

                      <div className="grid grid-cols-3 gap-2">
                        {CONFIG.quickAmounts.map(
                          (value) => {
                            const selected =
                              !privacyMode &&
                              parseMoney(amount)
                                ?.eq(value) === true;

                            const exceedsMaximum =
                              !maximumTransfer ||
                              new Money(value).gt(
                                maximumTransfer
                              );

                            return (
                              <motion.button
                                key={value}
                                type="button"
                                aria-pressed={
                                  selected
                                }
                                disabled={
                                  !canEdit ||
                                  exceedsMaximum
                                }
                                whileTap={
                                  animationsEnabled &&
                                  canEdit &&
                                  !exceedsMaximum
                                    ? { scale: 0.96 }
                                    : undefined
                                }
                                onClick={() =>
                                  handleQuickAmount(
                                    value
                                  )
                                }
                                className="min-h-12 rounded-xl border px-2 text-xs font-semibold disabled:opacity-40"
                                style={{
                                  color: selected
                                    ? gold
                                    : undefined,

                                  background: selected
                                    ? `${gold}15`
                                    : `${gold}04`,

                                  borderColor: selected
                                    ? gold
                                    : `${gold}25`,
                                }}
                              >
                                {formatMoney(
                                  value,
                                  currency
                                )}
                              </motion.button>
                            );
                          }
                        )}
                      </div>
                    </div>

                    {/* DEMO FEE */}

                    <div
                      className="rounded-xl border p-4"
                      style={{
                        background: `${green}08`,
                        borderColor: `${green}25`,
                      }}
                    >
                      <SummaryRow
                        label="Demo transfer fee"
                        value={formatMoney(
                          CONFIG.transferFee,
                          currency
                        )}
                        color={green}
                        strong
                      />
                    </div>
                  </section>

                  {/* REVIEW BUTTON */}

                  <motion.button
                    type="submit"
                    disabled={!canContinue}
                    whileTap={
                      animationsEnabled &&
                      canContinue
                        ? { scale: 0.985 }
                        : undefined
                    }
                    className="gold-button flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl px-4 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Continue to Review
                    <ArrowRight size={20} />
                  </motion.button>

                  <p className="app-muted text-center text-[10px]">
                    No actual funds will be moved.
                  </p>
                </form>

                {/* FINANCIAL SUMMARY COLUMN */}

                <div className="space-y-6">
                  <TransferBreakdown
                    quote={quote}
                    currency={currency}
                    privacyMode={privacyMode}
                    gold={gold}
                    green={green}
                    cardStyle={cardStyle}
                  />

                  <TransferSecurity
                    gold={gold}
                    warning={warning}
                    cardStyle={cardStyle}
                  />
                </div>
              </motion.div>
            )}

            {/* STEP TWO — REVIEW */}

            {step === 1 && (
              <motion.div
                key="transfer-review"
                initial={
                  animationsEnabled
                    ? { opacity: 0, x: 10 }
                    : false
                }
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                transition={{
                  duration:
                    animationsEnabled ? 0.2 : 0,
                }}
                className="mx-auto max-w-xl"
              >
                <TransferReview
                  quote={quote}
                  source={source}
                  destination={destination}
                  currency={currency}
                  privacyMode={privacyMode}
                  accepted={accepted}
                  setAccepted={setAccepted}
                  canPrepare={canPrepare}
                  onEdit={handleEdit}
                  onPrepare={handlePrepare}
                  gold={gold}
                  green={green}
                  warning={warning}
                  cardStyle={cardStyle}
                />
              </motion.div>
            )}

            {/* STEP THREE — DRAFT RESULT */}

            {step === 2 &&
              draft &&
              draft.ownerId === auth.userId && (
                <motion.div
                  key="transfer-result"
                  initial={
                    animationsEnabled
                      ? { opacity: 0, y: 8 }
                      : false
                  }
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  transition={{
                    duration:
                      animationsEnabled ? 0.2 : 0,
                  }}
                  className="mx-auto max-w-xl"
                >
                  <TransferResult
                    draft={draft}
                    currency={currency}
                    privacyMode={privacyMode}
                    onReset={handleReset}
                    gold={gold}
                    green={green}
                    warning={warning}
                    cardStyle={cardStyle}
                    feedback={feedback}
                    animationsEnabled={
                      animationsEnabled
                    }
                  />
                </motion.div>
              )}

          </AnimatePresence>

          {/* ADDITIONAL WALLET SERVICES */}

          <section
            className="space-y-4 rounded-[24px] border p-5"
            style={cardStyle}
          >
            <h2 className="text-sm font-semibold">
              Other Wallet Services
            </h2>

            {[
              [
                Wallet,
                "My Wallet",
                "View your wallet overview",
                "/wallet",
              ],
              [
                CircleDollarSign,
                "Deposit Funds",
                "Open deposit center",
                "/wallet/deposit",
              ],
              [
                ArrowRight,
                "Withdraw Funds",
                "Open withdrawal center",
                "/wallet/withdrawal",
              ],
            ].map(
              ([Icon, title, description, href]) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() =>
                    void feedback("navigation")
                  }
                  className="glass-button flex items-center gap-3 rounded-2xl p-4"
                >
                  <div
                    className="flex size-11 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      color: gold,
                      background: `${gold}10`,
                    }}
                  >
                    <Icon size={22} />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="text-xs font-semibold">
                      {title}
                    </h3>

                    <p className="app-muted text-[10px]">
                      {description}
                    </p>
                  </div>

                  <ChevronRight
                    size={18}
                    style={{ color: gold }}
                  />
                </Link>
              )
            )}
          </section>

          {/* FINANCIAL PROTECTION */}

          <Notice
            icon={LockKeyhole}
            title="Financial Ledger Protection"
            color={gold}
          >
            Production internal transfers
            require verified account ownership,
            server-side authorization,
            atomic debit and credit operations,
            persistent duplicate protection,
            audit records and reconciliation.
          </Notice>

          {/* PREMIUM FOOTER */}

          <footer className="space-y-3 py-6 text-center">
            <ShieldCheck
              size={29}
              className="mx-auto"
              style={{ color: gold }}
            />

            <p
              className="text-xs font-bold tracking-widest"
              style={{ color: gold }}
            >
              SPL TRADEX PRO
            </p>

            <p className="app-muted text-[10px]">
              Advanced Financial Control Center
            </p>

            <div className="flex justify-center gap-4">
              <Link
                href="/terms"
                className="app-muted text-[10px] underline"
              >
                Terms
              </Link>

              <Link
                href="/privacy"
                className="app-muted text-[10px] underline"
              >
                Privacy
              </Link>
            </div>

            <p className="app-muted text-[10px]">
              Transfer Center V{CONFIG.version}
            </p>
          </footer>
        </motion.div>
      </main>
    </MotionConfig>
  );
}

// =============================================
// END — SPL TRADEX PRO
// ADVANCED INTERNAL TRANSFER CENTER V1.0
// =============================================

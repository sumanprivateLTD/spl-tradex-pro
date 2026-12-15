
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED PREMIUM WITHDRAWAL CENTER
// VERSION 1.0
// ==========================================

import {
  useEffect,
  useState,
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
  ArrowUpRight,
  Wallet,
  Landmark,
  Bitcoin,
  ShieldCheck,
  ShieldAlert,
  LockKeyhole,
  ChevronRight,
  CheckCircle2,
  CircleDollarSign,
  AlertCircle,
  Clock3,
  Globe,
  Eye,
  EyeOff,
  Receipt,
  RefreshCw,
  LoaderCircle,
  ChartCandlestick,
  Info,
  WifiOff,
  FileText,
  Calculator,
  Layers,
  CreditCard,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import {
  useWallet,
  useWalletWithdrawal,
} from "@/context/WalletContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. WITHDRAWAL CONFIGURATION
// ==========================================

const CONFIG = Object.freeze({
  version: "1.0",

  mode: "demo",

  walletPageReady: true,
  paymentMethodsPageReady: true,

  bankWithdrawalReady: false,
  digitalWalletWithdrawalReady: false,
  cryptoWithdrawalReady: false,

  paymentGatewayConnected: false,
  financialDatabaseConnected: false,
  serverAuthorizationEnabled: false,
  withdrawalApprovalEnabled: false,
  reconciliationEnabled: false,
  realWithdrawalsEnabled: false,

  quickAmounts: [
    "100",
    "250",
    "500",
    "1000",
    "2500",
    "5000",
  ],
});

// ==========================================
// 02. PAYMENT METHOD ICONS
// ==========================================

const PAYMENT_ICONS = {
  bank: Landmark,
  wallet: Wallet,
  card: CreditCard,
  crypto: Bitcoin,
};

// ==========================================
// 03. FINANCIAL DISPLAY UTILITIES
// ==========================================

function formatAmount(
  value,
  currency = "USD"
) {
  if (
    value === null ||
    value === undefined ||
    String(value).trim() === ""
  ) {
    return "Unavailable";
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "Unavailable";
  }

  try {
    return new Intl.NumberFormat(
      "en-US",
      {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }
    ).format(amount);
  } catch {
    return `${value} ${currency}`;
  }
}

function displayAmount(
  value,
  currency,
  privacyMode
) {
  if (privacyMode) {
    return "••••••";
  }

  return formatAmount(
    value,
    currency
  );
}

function formatPercentage(value) {
  if (
    value === null ||
    value === undefined ||
    String(value).trim() === ""
  ) {
    return "Unavailable";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "Unavailable";
  }

  return `${number.toFixed(2)}%`;
}

// ==========================================
// 04. PREMIUM STATUS COMPONENT
// ==========================================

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

// ==========================================
// 05. PREMIUM SECTION HEADER
// ==========================================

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

        {description && (
          <p className="app-muted text-xs leading-relaxed">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 06. PREMIUM INFORMATION NOTICE
// ==========================================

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
        size={20}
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

// ==========================================
// 07. WITHDRAWAL PROGRESS TRACKER
// ==========================================

function WithdrawalProgress({
  step,
  gold,
  green,
  dark,
}) {
  const steps = [
    "Amount",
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
                className="absolute left-1/2 top-[17px] h-px w-full"
                style={{
                  background: completed
                    ? green
                    : `${gold}25`,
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

                borderColor: completed
                  ? green
                  : `${gold}50`,

                color:
                  completed || active
                    ? "#111111"
                    : gold,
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

// ==========================================
// 08. WITHDRAWAL HERO CARD
// ==========================================

function WithdrawalHero({
  availableBalance,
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
        className="pointer-events-none absolute -bottom-14 -right-10 opacity-[0.06]"
        style={{ color: gold }}
      >
        <ArrowUpRight size={230} />
      </div>

      <div className="relative space-y-6">

        {/* BRAND */}

        <div className="flex items-center justify-between gap-3">
          <div
            className="flex items-center gap-2"
            style={{ color: gold }}
          >
            <ChartCandlestick size={22} />

            <span className="text-[10px] font-bold tracking-widest">
              SPL FINANCIAL SERVICES
            </span>
          </div>

          <Status color={warning}>
            DEMO
          </Status>
        </div>

        {/* WITHDRAWAL TITLE */}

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
            <ArrowUpRight
              size={35}
              strokeWidth={1.8}
            />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold">
              Withdraw Funds
            </h2>

            <p className="app-muted text-xs leading-relaxed">
              Prepare and review a demonstration
              withdrawal request.
            </p>
          </div>
        </div>

        {/* AVAILABLE BALANCE */}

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
                Available Demo Balance
              </p>

              <p
                className="break-words text-3xl font-bold tabular-nums"
                style={{ color: gold }}
              >
                {displayAmount(
                  availableBalance,
                  currency,
                  privacyMode
                )}
              </p>

              <p className="app-muted text-[10px]">
                {currency} · Demo wallet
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

          <div className="space-y-2">
            <p className="app-muted text-[10px]">
              Maximum withdrawable
            </p>

            <p className="break-words text-lg font-semibold tabular-nums">
              {displayAmount(
                maximum,
                currency,
                privacyMode
              )}
            </p>

            <p className="app-muted text-[10px]">
              Includes applicable demo fees
              and withdrawal limits.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ShieldCheck
            size={17}
            style={{ color: gold }}
          />

          <span className="app-muted text-[10px]">
            No actual funds will be debited.
          </span>
        </div>
      </div>
    </section>
  );
}

// ==========================================
// 09. WITHDRAWAL METHOD CARD
// ==========================================

function PaymentMethodCard({
  method,
  selected,
  onSelect,
  disabled,
  gold,
  warning,
  dark,
  animationsEnabled,
}) {
  const Icon =
    PAYMENT_ICONS[method.category] ||
    Wallet;

  const enabled =
    !disabled &&
    method.enabled === true &&
    method.withdrawal === true &&
    method.live === false;

  return (
    <motion.button
      type="button"
      aria-pressed={selected}
      disabled={!enabled}
      onClick={onSelect}
      whileTap={
        animationsEnabled && enabled
          ? { scale: 0.985 }
          : undefined
      }
      className="flex min-h-[95px] w-full items-center gap-3 rounded-2xl border p-4 text-left disabled:opacity-50"
      style={{
        background: selected
          ? `${gold}12`
          : dark
            ? "#191a1d"
            : "#ffffff",

        borderColor: selected
          ? gold
          : `${gold}25`,

        boxShadow: selected
          ? `0 0 18px ${gold}10`
          : "none",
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
          {method.name}
        </h3>

        <p className="app-muted text-[11px] leading-relaxed">
          {method.description}
        </p>

        <Status color={warning}>
          Demo method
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

// ==========================================
// 10. CRYPTO WITHDRAWAL PLACEHOLDER
// ==========================================

function CryptoWithdrawalCard({
  gold,
  warning,
  cardStyle,
}) {
  return (
    <div
      aria-disabled="true"
      className="flex items-center gap-3 rounded-2xl border p-4"
      style={cardStyle}
    >
      <div
        className="flex size-12 shrink-0 items-center justify-center rounded-2xl border"
        style={{
          color: gold,
          background: `${gold}10`,
          borderColor: `${gold}25`,
        }}
      >
        <Bitcoin size={25} />
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <h3 className="text-sm font-semibold">
          Crypto Withdrawal
        </h3>

        <p className="app-muted text-[11px]">
          Custody, blockchain network and
          address verification required.
        </p>

        <Status color={warning}>
          Coming soon
        </Status>
      </div>

      <LockKeyhole
        size={18}
        style={{ color: gold }}
      />
    </div>
  );
}

// ==========================================
// 11. FINANCIAL SUMMARY ROW
// ==========================================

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

// ==========================================
// 12. WITHDRAWAL FEE BREAKDOWN
// ==========================================

function FeeBreakdown({
  quote,
  policy,
  currency,
  privacyMode,
  gold,
  green,
  cardStyle,
}) {
  function amount(value) {
    return displayAmount(
      value,
      currency,
      privacyMode
    );
  }

  return (
    <section
      className="space-y-5 rounded-[24px] border p-5"
      style={cardStyle}
    >
      <div className="flex items-center gap-3">
        <Calculator
          size={23}
          style={{ color: gold }}
        />

        <div className="space-y-1">
          <h2 className="text-sm font-semibold">
            Withdrawal Breakdown
          </h2>

          <p className="app-muted text-[11px]">
            Calculated by the demo wallet engine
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
          label="Fixed processing fee"
          value={formatAmount(
            policy?.fixedFee,
            currency
          )}
        />

        <SummaryRow
          label="Percentage fee"
          value={formatPercentage(
            policy?.percentageFee
          )}
        />
      </div>

      {quote ? (
        <div className="space-y-4">
          <SummaryRow
            label="Withdrawal amount"
            value={amount(quote.amount)}
          />

          <SummaryRow
            label="Total processing fee"
            value={amount(quote.fee)}
          />

          <div
            className="border-t"
            style={{
              borderColor: `${gold}25`,
            }}
          />

          <SummaryRow
            label="Total wallet debit"
            value={amount(quote.totalDebit)}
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
              label="Estimated payout"
              value={amount(quote.netPayout)}
              color={green}
              strong
            />

            <p className="app-muted text-[10px]">
              Illustrative payout only.
              No money will be transferred.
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
              label="Estimated remaining balance"
              value={amount(
                quote.estimatedRemainingBalance
              )}
              color={gold}
              strong
            />

            <p className="app-muted text-[10px]">
              Your actual demo balance
              will remain unchanged.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3 py-4 text-center">
          <CircleDollarSign
            size={32}
            className="mx-auto"
            style={{ color: gold }}
          />

          <p className="app-muted text-xs">
            Enter a valid withdrawal amount
            to calculate fees and estimated
            remaining balance.
          </p>
        </div>
      )}
    </section>
  );
}

// ==========================================
// 13. WITHDRAWAL SECURITY INFORMATION
// ==========================================

function SecurityInformation({
  gold,
  warning,
  cardStyle,
}) {
  const items = [
    [
      ShieldCheck,
      "Verified account session",
      "Account authentication is required to access this page.",
    ],
    [
      LockKeyhole,
      "Destination protection",
      "No bank account numbers, passwords or private keys are collected.",
    ],
    [
      Layers,
      "Balance protection",
      "The demo engine validates available balance, fees and withdrawal limits.",
    ],
    [
      Clock3,
      "Withdrawal authorization",
      "Real payout approval and provider settlement are not connected.",
    ],
    [
      Receipt,
      "Financial reconciliation",
      "Real withdrawals require a protected server-side financial ledger.",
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
          Withdrawal Security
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
        title="Real withdrawals unavailable"
        color={warning}
      >
        This demonstration does not reserve,
        debit or transfer real funds.
      </Notice>
    </section>
  );
}

// ==========================================
// 14. WITHDRAWAL REVIEW CARD
// ==========================================

function WithdrawalReview({
  quote,
  selectedMethod,
  currency,
  privacyMode,
  accepted,
  setAccepted,
  canPrepare,
  onEdit,
  onConfirm,
  gold,
  green,
  warning,
  cardStyle,
}) {
  if (!quote || !selectedMethod) {
    return (
      <section
        className="space-y-4 rounded-3xl border p-5"
        style={cardStyle}
      >
        <Notice
          icon={AlertCircle}
          color={warning}
        >
          The withdrawal quote is no longer
          available. Review your amount
          and payment method.
        </Notice>

        <button
          type="button"
          onClick={onEdit}
          className="gold-button min-h-12 w-full rounded-xl"
        >
          Edit withdrawal
        </button>
      </section>
    );
  }

  function amount(value) {
    return displayAmount(
      value,
      currency,
      privacyMode
    );
  }

  return (
    <section
      className="space-y-6 rounded-[26px] border p-5"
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
          Review Withdrawal
        </h2>

        <p className="app-muted text-xs">
          Review the amount, fees and
          estimated payout before preparing
          your demonstration draft.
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
          Estimated Demo Payout
        </p>

        <p
          className="break-words text-3xl font-bold tabular-nums"
          style={{ color: gold }}
        >
          {amount(quote.netPayout)}
        </p>

        <Status color={warning}>
          No actual payout
        </Status>
      </div>

      <div className="space-y-4">
        <SummaryRow
          label="Withdrawal method"
          value={selectedMethod.name}
        />

        <SummaryRow
          label="Settlement currency"
          value={currency}
        />

        <SummaryRow
          label="Withdrawal amount"
          value={amount(quote.amount)}
        />

        <SummaryRow
          label="Processing fee"
          value={amount(quote.fee)}
        />

        <SummaryRow
          label="Total wallet debit"
          value={amount(quote.totalDebit)}
          color={gold}
          strong
        />

        <SummaryRow
          label="Estimated payout"
          value={amount(quote.netPayout)}
          color={green}
          strong
        />

        <SummaryRow
          label="Estimated remaining balance"
          value={amount(
            quote.estimatedRemainingBalance
          )}
        />

        <SummaryRow
          label="Payout processing"
          value="Disabled"
          color={warning}
        />
      </div>

      <Notice
        icon={Info}
        color={gold}
        title="Demo destination"
      >
        No actual bank account or wallet
        address is associated with this
        demonstration request.
      </Notice>

      <label
        className="flex cursor-pointer items-start gap-3 rounded-2xl border p-4"
        style={{
          borderColor: `${gold}25`,
          background: `${gold}05`,
        }}
      >
        <input
          type="checkbox"
          checked={accepted}
          disabled={privacyMode}
          onChange={(event) =>
            setAccepted(event.target.checked)
          }
          className="mt-1 size-5 shrink-0"
          style={{
            accentColor: gold,
          }}
        />

        <span className="text-xs leading-relaxed">
          I understand that this is a
          demonstration withdrawal draft.
          No funds will be reserved,
          debited or transferred.
        </span>
      </label>

      <button
        type="button"
        disabled={
          !accepted ||
          !canPrepare ||
          privacyMode
        }
        onClick={onConfirm}
        className="gold-button flex min-h-13 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40"
      >
        <FileText size={19} />
        Prepare Demo Withdrawal
        <ArrowRight size={18} />
      </button>

      <button
        type="button"
        onClick={onEdit}
        className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm"
      >
        <ArrowLeft size={17} />
        Edit withdrawal details
      </button>
    </section>
  );
}

// ==========================================
// 15. DEMO WITHDRAWAL DRAFT RESULT
// ==========================================

function DraftResult({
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
          Your demonstration withdrawal
          draft has been prepared locally.
          No payout request has been submitted.
        </p>

        <Status color={warning}>
          Not submitted
        </Status>
      </div>

      <div
        className="space-y-4 rounded-2xl border p-4 text-left"
        style={{
          background: `${gold}06`,
          borderColor: `${gold}25`,
        }}
      >
        <SummaryRow
          label="Draft amount"
          value={displayAmount(
            draft?.amount,
            currency,
            privacyMode
          )}
          color={gold}
          strong
        />

        <SummaryRow
          label="Currency"
          value={currency}
        />

        <SummaryRow
          label="Payout status"
          value="Not initiated"
          color={warning}
        />

        <SummaryRow
          label="Funds reserved"
          value="None"
        />

        <SummaryRow
          label="Wallet debit"
          value="None"
        />

        <SummaryRow
          label="Financial transaction"
          value="Not created"
        />
      </div>

      <Notice
        icon={Info}
        color={gold}
        title="Local demonstration only"
      >
        This draft is not a withdrawal receipt
        or proof of payment. It is not recorded
        as a completed financial transaction.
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
        Prepare Another Withdrawal
      </button>
    </section>
  );
}

// ==========================================
// 16. MAIN WITHDRAWAL PAGE
// ==========================================

export default function WithdrawalPage() {
  const router = useRouter();

  const auth = useAuth();
  const wallet = useWallet();

  const withdrawal =
    useWalletWithdrawal();

  const {
    preferences,
    animationsEnabled,
    togglePrivacyMode,
    feedback,
  } = useAppPreferences();

  const [step, setStep] =
    useState(0);

  const [accepted, setAccepted] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [preparedDraft, setPreparedDraft] =
    useState(null);

  const [draftOwner, setDraftOwner] =
    useState(null);

  const [formOwner, setFormOwner] =
    useState(null);

  const operationLock =
    useRef(false);

  const dark =
    preferences.theme === "dark";

  const privacyMode =
    preferences.privacyMode === true;

  const currency =
    withdrawal.currency || "USD";

  const displayCurrency =
    preferences.currency || "USD";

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

  // ========================================
  // 17. VERIFIED ACCOUNT PROTECTION
  // ========================================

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

  const demoAvailable = Boolean(
    wallet.ready &&
    wallet.isDemo === true &&
    withdrawal.ready &&
    withdrawal.enabled === false &&
    !CONFIG.realWithdrawalsEnabled
  );

  const accountScoped = Boolean(
    auth.userId &&
    formOwner === auth.userId
  );

  const canEdit = Boolean(
    verified &&
    demoAvailable &&
    accountScoped &&
    !privacyMode &&
    !auth.isBusy &&
    !auth.isVerifying
  );

  const canContinue = Boolean(
    canEdit &&
    withdrawal.canPrepare &&
    withdrawal.validation?.success === true &&
    withdrawal.quote &&
    withdrawal.selectedMethod?.live === false
  );

  // ========================================
  // 18. AUTHENTICATION ROUTE PROTECTION
  // ========================================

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

  // ========================================
  // 19. ACCOUNT-SCOPED FORM CLEANUP
  // ========================================

  const resetWithdrawal =
    withdrawal.reset;

  useEffect(() => {
    resetWithdrawal();

    operationLock.current = false;

    setStep(0);
    setAccepted(false);
    setMessage("");
    setPreparedDraft(null);
    setDraftOwner(null);
    setFormOwner(auth.userId || null);

    return () => {
      resetWithdrawal();
    };
  }, [
    auth.userId,
    resetWithdrawal,
  ]);

  // ========================================
  // 20. PRIVACY PROTECTION
  // ========================================

  useEffect(() => {
    if (privacyMode) {
      setAccepted(false);
      setMessage("");
    }
  }, [privacyMode]);

  // ========================================
  // 21. WITHDRAWAL FORM VALIDATION
  // ========================================

  const amount =
    withdrawal.form?.amount || "";

  const validationError =
    amount &&
    withdrawal.validation?.success === false
      ? withdrawal.validation.error?.message ||
        "Enter a valid withdrawal amount."
      : "";

  const quote =
    withdrawal.validation?.success === true
      ? withdrawal.quote
      : null;

  const minimum =
    withdrawal.policy?.minimum;

  const maximumLimit =
    withdrawal.policy?.maximum;

  const maximumWithdrawable =
    withdrawal.maximum;

  const maximumAvailable = Boolean(
    Number.isFinite(
      Number(maximumWithdrawable)
    ) &&
    Number(maximumWithdrawable) > 0
  );

  // ========================================
  // 22. CLEAR LOCAL REVIEW STATE
  // ========================================

  function clearReviewState() {
    setAccepted(false);
    setMessage("");
    setPreparedDraft(null);
    setDraftOwner(null);
  }

  // ========================================
  // 23. UPDATE WITHDRAWAL AMOUNT
  // ========================================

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

    withdrawal.setAmount(value);

    clearReviewState();
  }

  // ========================================
  // 24. QUICK AMOUNT SELECTION
  // ========================================

  function handleQuickAmount(value) {
    if (!canEdit) {
      return;
    }

    handleAmount(value);

    void feedback("click");
  }

  // ========================================
  // 25. MAXIMUM WITHDRAWAL
  //
  // Uses the existing financial engine.
  // No duplicate fee calculations.
  // ========================================

  function handleMaximum() {
    if (
      !canEdit ||
      !maximumAvailable
    ) {
      return;
    }

    withdrawal.setMaximum();

    clearReviewState();

    void feedback("click");
  }

  // ========================================
  // 26. WITHDRAWAL METHOD SELECTION
  // ========================================

  function handleMethod(methodId) {
    if (!canEdit) {
      return;
    }

    const method =
      withdrawal.methods?.find(
        (item) => item.id === methodId
      );

    if (
      !method ||
      method.enabled !== true ||
      method.withdrawal !== true ||
      method.live !== false
    ) {
      setMessage(
        "This withdrawal method is unavailable."
      );

      return;
    }

    const selected =
      withdrawal.setMethod(methodId);

    if (!selected) {
      setMessage(
        "Unable to select this withdrawal method."
      );

      return;
    }

    clearReviewState();

    void feedback("click");
  }

  // ========================================
  // 27. OPEN WITHDRAWAL REVIEW
  // ========================================

  function handleReview(event) {
    event.preventDefault();

    if (
      !canContinue ||
      !quote ||
      step !== 0
    ) {
      setMessage(
        "Enter a valid withdrawal amount and select a demo payment method."
      );

      void feedback("error");

      return;
    }

    setMessage("");
    setAccepted(false);
    setStep(1);

    void feedback("navigation");
  }

  // ========================================
  // 28. PREPARE DEMO WITHDRAWAL
  //
  // No real withdrawal is submitted.
  // No balance is debited or reserved.
  // ========================================

  function handlePrepare() {
    if (
      operationLock.current ||
      !canContinue ||
      !accepted ||
      step !== 1 ||
      !quote ||
      CONFIG.realWithdrawalsEnabled
    ) {
      return;
    }

    operationLock.current = true;

    try {
      const result =
        withdrawal.prepare();

      if (
        result?.success !== true ||
        !result.data
      ) {
        setMessage(
          result?.error?.message ||
          "Unable to prepare the demo withdrawal."
        );

        void feedback("error");

        return;
      }

      setPreparedDraft(result.data);
      setDraftOwner(auth.userId);

      setMessage("");
      setAccepted(false);
      setStep(2);

      void feedback("success");
    } catch {
      setMessage(
        "Unable to prepare the demo withdrawal."
      );

      void feedback("error");
    } finally {
      operationLock.current = false;
    }
  }

  // ========================================
  // 29. EDIT OR RESET WITHDRAWAL
  // ========================================

  function handleEdit() {
    if (
      !verified ||
      !accountScoped ||
      operationLock.current
    ) {
      return;
    }

    withdrawal.clearDraft();

    clearReviewState();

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

    withdrawal.reset();

    clearReviewState();

    setStep(0);

    void feedback("click");
  }

  // ========================================
  // 30. AUTHENTICATION LOADING
  // ========================================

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
          <Wallet
            size={44}
            className="mx-auto"
            style={{ color: gold }}
          />

          <LoaderCircle
            size={26}
            className="mx-auto motion-safe:animate-spin"
            style={{ color: gold }}
          />

          <h1 className="text-lg font-bold">
            Loading Withdrawal Center
          </h1>

          <p className="app-muted text-xs">
            Verifying your account session...
          </p>
        </section>
      </main>
    );
  }

  // ========================================
  // 31. PROTECTED ACCOUNT FALLBACK
  // ========================================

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
            required to access the
            withdrawal center.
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

  // ========================================
  // 32. WALLET LOADING STATE
  // ========================================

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
            Loading Wallet
          </h1>

          <p className="app-muted text-xs">
            Preparing withdrawal information.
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

  // ========================================
  // 33. DEMO ENVIRONMENT GUARD
  // ========================================

  if (!demoAvailable) {
    return (
      <main className="app-page mx-auto max-w-lg p-5">
        <section
          className="space-y-5 rounded-3xl border p-6"
          style={cardStyle}
        >
          <Notice
            icon={ShieldAlert}
            title="Withdrawal service unavailable"
            color={warning}
          >
            This page supports demonstration
            withdrawals only. The current
            wallet environment is unsupported.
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

  // ========================================
  // 34. MAIN PREMIUM INTERFACE
  // ========================================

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

          <header className="flex items-center justify-between gap-3">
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
                  Withdrawal
                </h1>

                <p className="app-muted text-[11px]">
                  Financial Control Center
                </p>
              </div>
            </div>

            <Status color={warning}>
              Demo mode
            </Status>
          </header>

          {/* NETWORK STATUS */}

          {!auth.online && (
            <Notice
              icon={WifiOff}
              color={warning}
              title="Network unavailable"
            >
              Online account services may
              be unavailable. No real
              withdrawals can be processed.
            </Notice>
          )}

          {/* PREMIUM HERO */}

          <WithdrawalHero
            availableBalance={
              withdrawal.availableBalance
            }
            maximum={
              maximumWithdrawable
            }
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
            title="Demonstration Withdrawal Center"
            color={warning}
          >
            This page prepares local demo
            drafts only. It does not reserve,
            debit or transfer real funds.
          </Notice>

          {/* PROGRESS TRACKER */}

          <section
            className="rounded-2xl border p-5"
            style={cardStyle}
          >
            <WithdrawalProgress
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

          {/* PRIVACY MODE NOTICE */}

          {privacyMode && step !== 2 && (
            <Notice
              icon={EyeOff}
              color={gold}
              title="Privacy mode enabled"
            >
              Financial amounts are hidden.
              Disable privacy mode to enter
              and review withdrawal amounts.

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

          {/* ANIMATED WITHDRAWAL WORKSPACE */}

          <AnimatePresence mode="wait">

            {/* STEP ONE — WITHDRAWAL FORM */}

            {step === 0 && (
              <motion.div
                key="withdrawal-form"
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

                  {/* WITHDRAWAL AMOUNT CARD */}

                  <section
                    className="space-y-5 rounded-[26px] border p-5"
                    style={cardStyle}
                  >
                    <SectionHeader
                      number="01"
                      title="Withdrawal Amount"
                      description="Enter the amount you want to withdraw in this demonstration."
                      gold={gold}
                    />

                    {/* SETTLEMENT CURRENCY */}

                    <div className="space-y-2">
                      <label
                        htmlFor="withdrawal-currency"
                        className="app-muted text-xs"
                      >
                        Settlement currency
                      </label>

                      <div
                        className="flex items-center gap-3 rounded-xl border p-3"
                        style={{
                          borderColor: `${gold}25`,
                          background: `${gold}05`,
                        }}
                      >
                        <Globe
                          size={21}
                          style={{ color: gold }}
                        />

                        <select
                          id="withdrawal-currency"
                          value={currency}
                          disabled
                          className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none"
                        >
                          <option value={currency}>
                            {currency} — Demo ledger
                          </option>
                        </select>

                        <LockKeyhole
                          size={15}
                          style={{ color: gold }}
                        />
                      </div>
                    </div>

                    {/* DISPLAY CURRENCY */}

                    {displayCurrency !== currency && (
                      <Notice
                        icon={Globe}
                        color={gold}
                      >
                        Your display preference is
                        {" "}{displayCurrency}.
                        Withdrawal calculations
                        remain denominated in
                        {" "}{currency}.

                        <Link
                          href="/settings"
                          className="mt-2 block font-semibold underline"
                          style={{ color: gold }}
                        >
                          Manage display currency
                        </Link>
                      </Notice>
                    )}

                    {/* PREMIUM AMOUNT INPUT */}

                    <div className="space-y-3">
                      <label
                        htmlFor="withdrawal-amount"
                        className="app-muted text-xs"
                      >
                        Enter amount
                      </label>

                      <div
                        className="flex items-center gap-3 rounded-2xl border px-4 py-5"
                        style={{
                          background: `${gold}05`,

                          borderColor:
                            validationError &&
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
                          id="withdrawal-amount"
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
                          aria-invalid={
                            Boolean(
                              validationError &&
                              !privacyMode
                            )
                          }
                          aria-describedby="withdrawal-limits withdrawal-error"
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
                            !maximumAvailable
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
                        id="withdrawal-limits"
                        className="flex flex-wrap justify-between gap-2"
                      >
                        <span className="app-muted text-[10px]">
                          Min: {formatAmount(
                            minimum,
                            currency
                          )}
                        </span>

                        <span className="app-muted text-[10px]">
                          Limit: {formatAmount(
                            maximumLimit,
                            currency
                          )}
                        </span>
                      </div>

                      <div
                        className="space-y-2 rounded-xl border p-3"
                        style={{
                          background: `${gold}05`,
                          borderColor: `${gold}20`,
                        }}
                      >
                        <SummaryRow
                          label="Maximum withdrawable"
                          value={displayAmount(
                            maximumWithdrawable,
                            currency,
                            privacyMode
                          )}
                          color={gold}
                        />

                        <p className="app-muted text-[10px]">
                          Calculated after applicable
                          fees and available balance.
                        </p>
                      </div>

                      {!maximumAvailable && (
                        <Notice
                          icon={AlertCircle}
                          color={warning}
                          title="No eligible withdrawal amount"
                        >
                          The available balance
                          or current wallet limits
                          do not support a withdrawal.
                        </Notice>
                      )}

                      <p
                        id="withdrawal-error"
                        aria-live="polite"
                        className="text-xs"
                        style={{ color: red }}
                      >
                        {!privacyMode
                          ? validationError
                          : ""}
                      </p>
                    </div>

                    {/* QUICK AMOUNT GRID */}

                    <div className="space-y-3">
                      <p className="app-muted text-xs">
                        Quick Amount
                      </p>

                      <div className="grid grid-cols-3 gap-2">
                        {CONFIG.quickAmounts.map(
                          (value) => {
                            const selected =
                              !privacyMode &&
                              amount !== "" &&
                              Number(amount) ===
                                Number(value);

                            const exceedsMaximum =
                              !maximumAvailable ||
                              Number(value) >
                                Number(
                                  maximumWithdrawable
                                );

                            return (
                              <motion.button
                                key={value}
                                type="button"
                                disabled={
                                  !canEdit ||
                                  exceedsMaximum
                                }
                                aria-pressed={selected}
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
                                {formatAmount(
                                  value,
                                  currency
                                )}
                              </motion.button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  </section>

                  {/* WITHDRAWAL METHOD SELECTION */}

                  <section
                    className="space-y-5 rounded-[26px] border p-5"
                    style={cardStyle}
                  >
                    <SectionHeader
                      number="02"
                      title="Withdrawal Method"
                      description="Choose a demonstration payout category."
                      gold={gold}
                    />

                    <div
                      role="group"
                      aria-label="Withdrawal payment methods"
                      className="space-y-3"
                    >
                      {(withdrawal.methods || [])
                        .filter(
                          (method) =>
                            method.withdrawal === true
                        )
                        .map((method) => (
                          <PaymentMethodCard
                            key={method.id}
                            method={method}
                            selected={
                              withdrawal.form
                                ?.methodId ===
                              method.id
                            }
                            onSelect={() =>
                              handleMethod(
                                method.id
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

                    <CryptoWithdrawalCard
                      gold={gold}
                      warning={warning}
                      cardStyle={cardStyle}
                    />

                    <Notice
                      icon={LockKeyhole}
                      color={gold}
                      title="Payout destination"
                    >
                      No verified bank account
                      or crypto destination is
                      connected to this demo.
                    </Notice>

                    <Link
                      href="/profile/payment-methods"
                      onClick={() =>
                        void feedback("navigation")
                      }
                      className="glass-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs font-semibold"
                      style={{ color: gold }}
                    >
                      <Landmark size={17} />
                      Manage Payment Methods
                      <ChevronRight size={16} />
                    </Link>
                  </section>

                  {/* CONTINUE BUTTON */}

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
                    No actual payout will be initiated.
                  </p>
                </form>

                {/* DESKTOP SUMMARY COLUMN */}

                <div className="space-y-6">
                  <FeeBreakdown
                    quote={quote}
                    policy={withdrawal.policy}
                    currency={currency}
                    privacyMode={privacyMode}
                    gold={gold}
                    green={green}
                    cardStyle={cardStyle}
                  />

                  <SecurityInformation
                    gold={gold}
                    warning={warning}
                    cardStyle={cardStyle}
                  />
                </div>
              </motion.div>
            )}

            {/* STEP TWO — WITHDRAWAL REVIEW */}

            {step === 1 && (
              <motion.div
                key="withdrawal-review"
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
                <WithdrawalReview
                  quote={quote}
                  selectedMethod={
                    withdrawal.selectedMethod
                  }
                  currency={currency}
                  privacyMode={privacyMode}
                  accepted={accepted}
                  setAccepted={setAccepted}
                  canPrepare={canContinue}
                  onEdit={handleEdit}
                  onConfirm={handlePrepare}
                  gold={gold}
                  green={green}
                  warning={warning}
                  cardStyle={cardStyle}
                />
              </motion.div>
            )}

            {/* STEP THREE — LOCAL DRAFT */}

            {step === 2 &&
              preparedDraft &&
              draftOwner === auth.userId && (
                <motion.div
                  key="withdrawal-prepared"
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
                  <DraftResult
                    draft={preparedDraft}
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

          {/* FINANCIAL PROCESSING PROTECTION */}

          <Notice
            icon={LockKeyhole}
            color={gold}
            title="Financial Processing Protection"
          >
            Real withdrawals require verified
            payout destinations, server-side
            authorization, secure balance
            reservations, compliance checks,
            provider verification and
            transaction reconciliation.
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
              Withdrawal Center V{CONFIG.version}
            </p>
          </footer>
        </motion.div>
      </main>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED PREMIUM WITHDRAWAL CENTER V1.0
// ==========================================

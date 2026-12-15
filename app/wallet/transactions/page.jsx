
"use client";

// SPL TRADEX PRO
// ADVANCED TRANSACTION DETAILS CENTER V1.0

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { motion, MotionConfig } from "motion/react";

import {
  ArrowLeft,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Wallet,
  Receipt,
  Copy,
  CheckCircle2,
  Clock3,
  ShieldCheck,
  ShieldAlert,
  LockKeyhole,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  FileText,
  LoaderCircle,
  ChartCandlestick,
  ChevronRight,
  CalendarDays,
  CreditCard,
  Info,
  Inbox,
  CircleDollarSign,
  Fingerprint,
  Download,
} from "lucide-react";

import {
  useWallet,
  useWalletTransaction,
} from "@/context/WalletContext";

import { useAuth } from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

const CONFIG = Object.freeze({
  version: "1.0",
  realLedgerConnected: false,
  officialReceiptsEnabled: false,
  verifiedAuditTrailEnabled: false,
  paymentTrackingEnabled: false,
});

const PENDING_STATUSES = [
  "created",
  "pending",
  "under_review",
  "approved",
  "processing",
];

function formatLabel(value) {
  return String(value || "Unavailable")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

function formatDate(value) {
  if (!value) return "Unavailable";

  try {
    return new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "UTC",
    }).format(new Date(value)) + " UTC";
  } catch {
    return "Unavailable";
  }
}

function masked(value, privacy) {
  if (privacy) return "••••••";
  return value || "Unavailable";
}

function getStatusColor(status, colors) {
  if (status === "completed") {
    return colors.green;
  }

  if (PENDING_STATUSES.includes(status)) {
    return colors.warning;
  }

  if (
    ["failed", "rejected", "cancelled"]
      .includes(status)
  ) {
    return colors.red;
  }

  return colors.gold;
}

function DetailRow({ title, value, color }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="app-muted text-xs leading-relaxed">
        {title}
      </span>

      <span
        className="max-w-[65%] break-words text-right text-xs font-semibold tabular-nums"
        style={{ color }}
      >
        {value ?? "Unavailable"}
      </span>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  children,
  colors,
  cardStyle,
}) {
  return (
    <section
      className="space-y-5 rounded-[26px] border p-5"
      style={cardStyle}
    >
      <div className="flex items-center gap-3">
        <div
          className="flex size-10 shrink-0 items-center justify-center rounded-xl"
          style={{
            background: `${colors.gold}12`,
            color: colors.gold,
          }}
        >
          <Icon size={22} />
        </div>

        <h2 className="text-sm font-bold">
          {title}
        </h2>
      </div>

      {children}
    </section>
  );
}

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
        borderColor: `${color}30`,
      }}
    >
      <Icon
        size={21}
        className="shrink-0"
        style={{ color }}
      />

      <div className="space-y-2">
        <h3
          className="text-xs font-bold"
          style={{ color }}
        >
          {title}
        </h3>

        <p className="app-muted text-xs leading-relaxed">
          {children}
        </p>
      </div>
    </div>
  );
}

function TimelineItem({
  icon: Icon,
  title,
  description,
  date,
  color,
  last = false,
}) {
  return (
    <div className="relative flex items-start gap-4 pb-6">
      {!last && (
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-[19px] top-10 w-px"
          style={{ background: `${color}35` }}
        />
      )}

      <div
        className="relative flex size-10 shrink-0 items-center justify-center rounded-full border"
        style={{
          background: `${color}12`,
          borderColor: `${color}40`,
          color,
        }}
      >
        <Icon size={19} />
      </div>

      <div className="min-w-0 flex-1 space-y-2 pt-1">
        <h3 className="text-xs font-bold">
          {title}
        </h3>

        <p className="app-muted text-[11px] leading-relaxed">
          {description}
        </p>

        {date && (
          <p
            className="text-[10px]"
            style={{ color }}
          >
            {formatDate(date)}
          </p>
        )}
      </div>
    </div>
  );
}

function TransactionDetailsWorkspace({
  transaction,
  details,
  receipt,
  ui,
}) {
  const {
    colors,
    cardStyle,
    privacy,
    animationsEnabled,
    feedback,
  } = ui;

  const [copied, setCopied] = useState("");
  const [showReceipt, setShowReceipt] = useState(false);
  const [message, setMessage] = useState("");

  const mounted = useRef(false);
  const privacyRef = useRef(privacy);

  privacyRef.current = privacy;

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (privacy) {
      setCopied("");
      setShowReceipt(false);
      setMessage("");
    }
  }, [privacy]);

  const statusColor = getStatusColor(
    transaction.status,
    colors
  );

  const TransactionIcon =
    details.direction === "credit"
      ? ArrowDownLeft
      : details.direction === "debit"
        ? ArrowUpRight
        : ArrowLeftRight;

  const StatusIcon =
    transaction.status === "completed"
      ? CheckCircle2
      : PENDING_STATUSES.includes(transaction.status)
        ? Clock3
        : ShieldAlert;

  const amountColor =
    details.direction === "credit"
      ? colors.green
      : details.direction === "debit"
        ? colors.red
        : colors.gold;

  function displayMoney(value) {
    if (value == null) return "Not applicable";
    return privacy ? "••••••" : value;
  }

  async function copyValue(value, field) {
    if (
      privacyRef.current ||
      !value ||
      !navigator.clipboard
    ) return;

    try {
      await navigator.clipboard.writeText(
        String(value)
      );

      if (
        !mounted.current ||
        privacyRef.current
      ) return;

      setCopied(field);
      setMessage("");
      void feedback("success");
    } catch {
      if (
        mounted.current &&
        !privacyRef.current
      ) {
        setMessage("Unable to copy information.");
        void feedback("error");
      }
    }
  }

  function copySummary() {
    if (privacy || !receipt) return;

    const content = [
      "SPL TRADEX PRO",
      "DEMO — NOT PROOF OF PAYMENT",
      "",
      `Reference: ${transaction.reference}`,
      `Type: ${details.title}`,
      `Status: ${details.statusLabel}`,
      `Amount: ${details.formatted.amount}`,
      `Fee: ${details.formatted.fee}`,
      `Currency: ${transaction.currency}`,
      `Created: ${formatDate(transaction.createdAt)}`,
      `Updated: ${formatDate(transaction.updatedAt)}`,
      "",
      "Sample transaction only.",
      "No real financial transaction is verified.",
    ].join("\n");

    void copyValue(content, "summary");
  }

  return (
    <div className="space-y-6">

      {/* ULTRA GOLD TRANSACTION CARD */}

      <section
        className="relative isolate overflow-hidden rounded-[30px] border p-6"
        style={{
          background: ui.dark
            ? "linear-gradient(135deg,#3b2d16,#211d16,#101113)"
            : "linear-gradient(135deg,#fff0b8,#f9e8bd,#ffffff)",
          borderColor: `${colors.gold}55`,
        }}
      >
        <Receipt
          size={240}
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 -right-12 opacity-[0.06]"
          style={{ color: colors.gold }}
        />

        <div className="relative space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="flex items-center gap-2 text-[10px] font-bold tracking-widest"
              style={{ color: colors.gold }}
            >
              <ChartCandlestick size={22} />
              SPL TRADEX PRO
            </div>

            <span
              className="rounded-full border px-3 py-1 text-[10px] font-bold"
              style={{
                color: colors.warning,
                borderColor: `${colors.warning}40`,
                background: `${colors.warning}10`,
              }}
            >
              DEMO TRANSACTION
            </span>
          </div>

          <motion.div
            initial={
              animationsEnabled
                ? { scale: 0.9, opacity: 0 }
                : false
            }
            animate={{ scale: 1, opacity: 1 }}
            className="flex flex-col items-center gap-4 py-4 text-center"
          >
            <div
              className="flex size-20 items-center justify-center rounded-[26px]"
              style={{
                background:
                  "linear-gradient(145deg,#fff0b0,#d4af37,#94651d)",
                color: "#17130b",
                boxShadow: "0 10px 35px #d4af3730",
              }}
            >
              <TransactionIcon size={40} />
            </div>

            <h2 className="text-lg font-bold">
              {details.title}
            </h2>

            <p
              className="max-w-full break-all text-4xl font-bold tabular-nums"
              style={{ color: amountColor }}
            >
              {displayMoney(details.formatted.amount)}
            </p>

            <div
              className="flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold"
              style={{
                color: statusColor,
                borderColor: `${statusColor}40`,
                background: `${statusColor}10`,
              }}
            >
              <StatusIcon size={17} />
              {details.statusLabel}
            </div>

            <p className="app-muted text-[11px]">
              {formatDate(transaction.createdAt)}
            </p>
          </motion.div>

          <div
            className="space-y-4 rounded-2xl border p-4"
            style={{
              background: `${colors.gold}08`,
              borderColor: `${colors.gold}30`,
            }}
          >
            <DetailRow
              title="Transaction reference"
              value={masked(transaction.reference, privacy)}
              color={colors.gold}
            />

            <DetailRow
              title="Transaction currency"
              value={transaction.currency}
            />

            <DetailRow
              title="Financial verification"
              value="Demo only"
              color={colors.warning}
            />
          </div>

          <button
            type="button"
            disabled={privacy}
            onClick={() =>
              copyValue(
                transaction.reference,
                "reference"
              )
            }
            className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold disabled:opacity-40"
          >
            {copied === "reference"
              ? <CheckCircle2 size={17} />
              : <Copy size={17} />}

            {copied === "reference"
              ? "Reference Copied"
              : "Copy Transaction Reference"}
          </button>
        </div>
      </section>

      <Notice
        icon={ShieldAlert}
        title="Sample financial record"
        color={colors.warning}
      >
        This transaction is illustrative demo data.
        It does not represent a real deposit,
        withdrawal or completed payment.
      </Notice>

      {message && (
        <p
          role="status"
          className="rounded-xl border p-4 text-xs"
          style={{
            color: colors.warning,
            borderColor: `${colors.warning}30`,
          }}
        >
          {message}
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-2">

        {/* AMOUNT BREAKDOWN */}

        <Section
          icon={CircleDollarSign}
          title="Amount Breakdown"
          colors={colors}
          cardStyle={cardStyle}
        >
          <DetailRow
            title="Transaction amount"
            value={displayMoney(
              details.formatted.amount
            )}
            color={colors.gold}
          />

          <DetailRow
            title="Transaction fee"
            value={displayMoney(
              details.formatted.fee
            )}
          />

          {details.formatted.netCredit != null && (
            <DetailRow
              title="Calculated net credit"
              value={displayMoney(
                details.formatted.netCredit
              )}
              color={colors.green}
            />
          )}

          {details.formatted.totalDebit != null && (
            <DetailRow
              title="Calculated total debit"
              value={displayMoney(
                details.formatted.totalDebit
              )}
              color={colors.red}
            />
          )}

          {details.formatted.netPayout != null && (
            <DetailRow
              title="Calculated net payout"
              value={displayMoney(
                details.formatted.netPayout
              )}
              color={colors.gold}
            />
          )}

          <div
            className="border-t"
            style={{ borderColor: `${colors.gold}25` }}
          />

          <DetailRow
            title="Original currency"
            value={transaction.currency}
          />

          <DetailRow
            title="Actual funds moved"
            value="Not verified — demo only"
            color={colors.warning}
          />

          <p className="app-muted text-[10px] leading-relaxed">
            Amounts use the original transaction
            currency and existing wallet calculation
            engine. Calculated values do not establish
            that funds were transferred.
          </p>
        </Section>

        {/* PAYMENT INFORMATION */}

        <Section
          icon={CreditCard}
          title="Payment Information"
          colors={colors}
          cardStyle={cardStyle}
        >
          <DetailRow
            title="Payment method"
            value={masked(transaction.method, privacy)}
          />

          <DetailRow
            title="Destination"
            value={masked(
              transaction.destinationLabel,
              privacy
            )}
          />

          <DetailRow
            title="Payment provider"
            value="Not connected"
          />

          <DetailRow
            title="Provider reference"
            value="Unavailable"
          />

          <DetailRow
            title="Payment reconciliation"
            value="Unavailable"
          />

          <Notice
            icon={LockKeyhole}
            title="Payment tracking unavailable"
            color={colors.gold}
          >
            Verified bank and payment provider
            information requires secure backend
            integration.
          </Notice>
        </Section>

        {/* TRANSACTION IDENTIFIERS */}

        <Section
          icon={Fingerprint}
          title="Transaction Identification"
          colors={colors}
          cardStyle={cardStyle}
        >
          <DetailRow
            title="Transaction ID"
            value={masked(transaction.id, privacy)}
          />

          <button
            type="button"
            disabled={privacy}
            onClick={() =>
              copyValue(transaction.id, "id")
            }
            className="glass-button flex min-h-10 w-full items-center justify-center gap-2 rounded-xl text-xs disabled:opacity-40"
          >
            {copied === "id"
              ? <CheckCircle2 size={15} />
              : <Copy size={15} />}

            {copied === "id"
              ? "Transaction ID Copied"
              : "Copy Transaction ID"}
          </button>

          <DetailRow
            title="Wallet ID"
            value={masked(transaction.walletId, privacy)}
          />

          <DetailRow
            title="Reference number"
            value={masked(transaction.reference, privacy)}
          />

          <DetailRow
            title="Transaction type"
            value={details.title}
          />

          <DetailRow
            title="Direction"
            value={formatLabel(details.direction)}
          />

          <DetailRow
            title="Record mode"
            value="Demo"
            color={colors.warning}
          />
        </Section>

        {/* STATUS TIMELINE */}

        <Section
          icon={CalendarDays}
          title="Transaction Status Overview"
          colors={colors}
          cardStyle={cardStyle}
        >
          <TimelineItem
            icon={FileText}
            title="Record Created"
            description="Sample transaction creation timestamp."
            date={transaction.createdAt}
            color={colors.gold}
          />

          <TimelineItem
            icon={StatusIcon}
            title={details.statusLabel}
            description="Current status recorded in the demo transaction."
            date={transaction.updatedAt}
            color={statusColor}
            last
          />

          <Notice
            title="Timeline information"
            color={colors.gold}
          >
            Only available creation and update
            timestamps are shown. Intermediate
            processing events are not recorded.
          </Notice>

          <DetailRow
            title="Verified audit trail"
            value="Unavailable"
          />
        </Section>

        {/* ADDITIONAL INFORMATION */}

        <Section
          icon={Info}
          title="Additional Information"
          colors={colors}
          cardStyle={cardStyle}
        >
          <DetailRow
            title="Description"
            value={masked(
              transaction.description,
              privacy
            )}
          />

          <DetailRow
            title="Created at"
            value={formatDate(transaction.createdAt)}
          />

          <DetailRow
            title="Last updated"
            value={formatDate(transaction.updatedAt)}
          />

          <DetailRow
            title="Current status"
            value={details.statusLabel}
            color={statusColor}
          />

          {transaction.failureReason && (
            <Notice
              icon={ShieldAlert}
              title="Recorded Failure Reason"
              color={colors.red}
            >
              {masked(
                transaction.failureReason,
                privacy
              )}
            </Notice>
          )}
        </Section>

        {/* SECURITY INFORMATION */}

        <Section
          icon={ShieldCheck}
          title="Transaction Security"
          colors={colors}
          cardStyle={cardStyle}
        >
          <DetailRow
            title="Account session"
            value="Verified"
            color={colors.green}
          />

          <DetailRow
            title="Financial ledger"
            value="Not connected"
          />

          <DetailRow
            title="Server authorization"
            value="Not verified for financial records"
          />

          <DetailRow
            title="Payment confirmation"
            value="Unavailable"
          />

          <DetailRow
            title="Official receipt"
            value="Disabled"
            color={colors.warning}
          />

          <Link
            href="/profile/security"
            onClick={() => void feedback("navigation")}
            className="glass-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs"
          >
            <ShieldCheck size={17} />
            Open Security Center
            <ChevronRight size={16} />
          </Link>
        </Section>
      </div>

      {/* RECEIPT PREVIEW */}

      <Section
        icon={Receipt}
        title="Transaction Summary"
        colors={colors}
        cardStyle={cardStyle}
      >
        <Notice
          icon={FileText}
          title="Unofficial demo summary"
          color={colors.warning}
        >
          This summary is for interface testing.
          It is not a bank receipt, payment
          confirmation or proof of funds.
        </Notice>

        <button
          type="button"
          disabled={privacy || !receipt}
          aria-expanded={showReceipt && !privacy}
          onClick={() => {
            setShowReceipt(!showReceipt);
            void feedback("click");
          }}
          className="gold-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs font-bold disabled:opacity-40"
        >
          <Receipt size={18} />

          {showReceipt
            ? "Hide Summary Preview"
            : "View Summary Preview"}
        </button>

        {showReceipt && !privacy && receipt && (
          <motion.div
            initial={
              animationsEnabled
                ? { opacity: 0, y: 6 }
                : false
            }
            animate={{ opacity: 1, y: 0 }}
            className="relative isolate overflow-hidden rounded-2xl border p-5"
            style={{
              background: `${colors.gold}05`,
              borderColor: `${colors.gold}40`,
            }}
          >
            <div className="relative space-y-5">
              <div className="space-y-3 text-center">
                <ChartCandlestick
                  size={34}
                  className="mx-auto"
                  style={{ color: colors.gold }}
                />

                <h3
                  className="text-sm font-bold tracking-widest"
                  style={{ color: colors.gold }}
                >
                  SPL TRADEX PRO
                </h3>

                <p className="text-xs font-bold">
                  Transaction Summary
                </p>

                <p
                  className="rounded-lg border p-3 text-[10px] font-bold"
                  style={{
                    color: colors.warning,
                    borderColor: `${colors.warning}40`,
                  }}
                >
                  DEMO — NOT PROOF OF PAYMENT
                </p>
              </div>

              <div
                className="border-t border-dashed"
                style={{
                  borderColor: `${colors.gold}40`,
                }}
              />

              <DetailRow
                title="Reference"
                value={transaction.reference}
              />

              <DetailRow
                title="Type"
                value={details.title}
              />

              <DetailRow
                title="Amount"
                value={details.formatted.amount}
                color={colors.gold}
              />

              <DetailRow
                title="Fee"
                value={details.formatted.fee}
              />

              <DetailRow
                title="Status"
                value={details.statusLabel}
                color={statusColor}
              />

              <DetailRow
                title="Created"
                value={formatDate(transaction.createdAt)}
              />

              <DetailRow
                title="Updated"
                value={formatDate(transaction.updatedAt)}
              />

              <div
                className="border-t border-dashed"
                style={{
                  borderColor: `${colors.gold}40`,
                }}
              />

              <p className="app-muted text-center text-[10px] leading-relaxed">
                Illustrative record only.
                No actual payment is verified.
              </p>
            </div>
          </motion.div>
        )}

        <button
          type="button"
          disabled={privacy || !receipt}
          onClick={copySummary}
          className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs disabled:opacity-40"
        >
          {copied === "summary"
            ? <CheckCircle2 size={17} />
            : <Copy size={17} />}

          {copied === "summary"
            ? "Summary Copied"
            : "Copy Demo Summary"}
        </button>

        <button
          type="button"
          disabled
          className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs opacity-40"
        >
          <Download size={17} />
          Download Official Receipt
          <LockKeyhole size={14} />
        </button>
      </Section>

      {/* NAVIGATION */}

      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/wallet/transactions"
          onClick={() => void feedback("navigation")}
          className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl text-xs font-bold"
        >
          <Receipt size={20} />
          All Transactions
        </Link>

        <Link
          href="/wallet"
          onClick={() => void feedback("navigation")}
          className="glass-button flex min-h-14 items-center justify-center gap-2 rounded-2xl text-xs font-bold"
        >
          <Wallet size={20} />
          Return to Wallet
        </Link>
      </div>
    </div>
  );
}

export default function TransactionDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const auth = useAuth();
  const wallet = useWallet();

  const {
    preferences,
    animationsEnabled,
    toggleTheme,
    togglePrivacyMode,
    setSound,
    feedback,
  } = useAppPreferences();

  const rawId = params?.transactionId;

  const transactionId =
    typeof rawId === "string" &&
    /^[a-zA-Z0-9_-]{1,128}$/.test(rawId)
      ? rawId
      : null;

  const record = useWalletTransaction(
    transactionId
  );

  const dark = preferences.theme === "dark";
  const privacy = preferences.privacyMode === true;
  const sound = preferences.sound === true;

  const colors = {
    gold: dark ? "#efc872" : "#94651d",
    green: dark ? "#4ade80" : "#15803d",
    red: dark ? "#f87171" : "#b91c1c",
    warning: dark ? "#fbbf24" : "#b45309",
    surface: dark ? "#191a1d" : "#ffffff",
    text: dark ? "#f6f4ef" : "#17191f",
  };

  const cardStyle = {
    background: colors.surface,
    borderColor: `${colors.gold}30`,
    boxShadow: dark
      ? "0 8px 30px rgba(0,0,0,.18)"
      : "0 8px 30px rgba(148,101,29,.06)",
  };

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

  const validDemoRecord = Boolean(
    transactionId &&
    wallet.isDemo === true &&
    record.found &&
    record.transaction?.mode === "demo" &&
    record.transaction?.walletId === wallet.wallet?.id &&
    record.details?.formatted
  );

  useEffect(() => {
    if (
      !auth.ready ||
      auth.isBusy ||
      auth.isVerifying
    ) return;

    if (
      auth.hasVerifiedIdentity &&
      auth.requiresMfa
    ) {
      router.replace("/auth/mfa");
    } else if (
      auth.hasVerifiedIdentity &&
      auth.recoveryMode
    ) {
      router.replace("/reset-password");
    } else if (
      auth.hasVerifiedIdentity &&
      auth.requiresEmailVerification
    ) {
      router.replace("/verify-email");
    } else if (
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

  if (
    !auth.ready ||
    auth.isInitializing ||
    auth.isVerifying
  ) {
    return (
      <main className="app-page flex min-h-[60vh] items-center justify-center p-5">
        <div className="space-y-4 text-center">
          <LoaderCircle
            size={36}
            className="mx-auto motion-safe:animate-spin"
            style={{ color: colors.gold }}
          />

          <h1 className="font-bold">
            Loading Transaction Details
          </h1>

          <p className="app-muted text-xs">
            Verifying account session...
          </p>
        </div>
      </main>
    );
  }

  if (!verified) {
    return (
      <main className="app-page mx-auto max-w-lg space-y-5 p-5">
        <Notice
          icon={ShieldAlert}
          title="Verified account required"
          color={colors.warning}
        >
          Sign in with a verified account
          to access transaction information.
        </Notice>

        <Link
          href="/login"
          className="gold-button flex min-h-12 items-center justify-center rounded-xl"
        >
          Return to Sign In
        </Link>
      </main>
    );
  }

  if (!wallet.ready || !record.ready) {
    return (
      <main className="app-page space-y-4 p-10 text-center">
        <LoaderCircle
          size={32}
          className="mx-auto motion-safe:animate-spin"
          style={{ color: colors.gold }}
        />

        <p className="app-muted text-xs">
          Preparing transaction information...
        </p>
      </main>
    );
  }

  if (!validDemoRecord) {
    return (
      <main className="app-page mx-auto max-w-lg p-5">
        <section
          className="space-y-5 rounded-[26px] border p-8 text-center"
          style={cardStyle}
        >
          <Inbox
            size={52}
            className="mx-auto"
            style={{ color: colors.gold }}
          />

          <h1 className="text-lg font-bold">
            Transaction Unavailable
          </h1>

          <p className="app-muted text-xs leading-relaxed">
            The requested transaction could not
            be found in the available demo records.
            Verified financial records are not
            connected yet.
          </p>

          <Link
            href="/wallet/transactions"
            className="gold-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs font-bold"
          >
            <ArrowLeft size={18} />
            Return to Transaction History
          </Link>
        </section>
      </main>
    );
  }

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled ? "user" : "always"
      }
    >
      <main className="app-page relative isolate min-h-[75vh] overflow-hidden px-4 pb-12 pt-5 sm:px-6">

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 size-[400px] rounded-full blur-[130px]"
          style={{
            background: `${colors.gold}15`,
          }}
        />

        <motion.div
          initial={
            animationsEnabled
              ? { opacity: 0, y: 10 }
              : false
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: animationsEnabled ? 0.3 : 0,
          }}
          className="relative mx-auto max-w-4xl space-y-6"
        >

          {/* PAGE HEADER */}

          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                href="/wallet/transactions"
                aria-label="Back to transaction history"
                className="glass-button flex size-11 items-center justify-center rounded-xl"
              >
                <ArrowLeft size={21} />
              </Link>

              <div>
                <h1 className="text-lg font-bold sm:text-2xl">
                  Transaction Details
                </h1>

                <p className="app-muted text-[11px]">
                  Financial Record Center
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Toggle privacy"
                aria-pressed={privacy}
                onClick={togglePrivacyMode}
                className="glass-button flex size-10 items-center justify-center rounded-xl"
                style={{ color: colors.gold }}
              >
                {privacy
                  ? <EyeOff size={18} />
                  : <Eye size={18} />}
              </button>

              <button
                type="button"
                aria-label="Change theme"
                onClick={() => {
                  toggleTheme();
                  void feedback("click");
                }}
                className="glass-button flex size-10 items-center justify-center rounded-xl"
                style={{ color: colors.gold }}
              >
                {dark
                  ? <Sun size={18} />
                  : <Moon size={18} />}
              </button>

              <button
                type="button"
                aria-label="Toggle sound"
                aria-pressed={sound}
                onClick={() => setSound(!sound)}
                className="glass-button flex size-10 items-center justify-center rounded-xl"
                style={{ color: colors.gold }}
              >
                {sound
                  ? <Volume2 size={18} />
                  : <VolumeX size={18} />}
              </button>
            </div>
          </header>

          {privacy && (
            <Notice
              icon={EyeOff}
              title="Financial Privacy Enabled"
              color={colors.gold}
            >
              Amounts, identifiers, payment details
              and summary copying are restricted
              while privacy mode is enabled.
            </Notice>
          )}

          {/* ACCOUNT-SCOPED DETAILS */}

          <TransactionDetailsWorkspace
            key={`${auth.userId}:${transactionId}`}
            transaction={record.transaction}
            details={record.details}
            receipt={record.receipt}
            ui={{
              dark,
              privacy,
              colors,
              cardStyle,
              animationsEnabled,
              feedback,
            }}
          />

          {/* PREMIUM FOOTER */}

          <footer className="space-y-3 py-6 text-center">
            <ShieldCheck
              size={30}
              className="mx-auto"
              style={{ color: colors.gold }}
            />

            <p
              className="text-xs font-bold tracking-widest"
              style={{ color: colors.gold }}
            >
              SPL TRADEX PRO
            </p>

            <p className="app-muted text-[10px]">
              Advanced Transaction Details Center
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
              Transaction Details V{CONFIG.version}
            </p>
          </footer>
        </motion.div>
      </main>
    </MotionConfig>
  );
}

// END — SPL TRADEX PRO
// TRANSACTION DETAILS CENTER V1.0

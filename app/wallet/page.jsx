
"use client";

// SPL TRADEX PRO
// ADVANCED PREMIUM WALLET V1.0

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, MotionConfig } from "motion/react";

import {
  ArrowLeft,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Wallet,
  Landmark,
  CreditCard,
  Bitcoin,
  ShieldCheck,
  ShieldAlert,
  LockKeyhole,
  ChevronRight,
  Eye,
  EyeOff,
  RefreshCw,
  LoaderCircle,
  ChartCandlestick,
  Clock3,
  Receipt,
  History,
  Globe,
  AlertCircle,
  CheckCircle2,
  Layers,
  FileText,
  WifiOff,
  CircleDollarSign,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useWallet } from "@/context/WalletContext";
import { useCurrency } from "@/context/CurrencyContext";
import { useAppPreferences } from "@/context/AppPreferencesContext";

// ==========================================
// 01. WALLET CONFIGURATION
// ==========================================

const CONFIG = Object.freeze({
  version: "1.0",

  depositPageReady: false,
  withdrawalPageReady: false,
  transferPageReady: false,
  conversionPageReady: false,

  transactionsPageReady: false,
  transactionDetailsReady: false,

  paymentMethodsReady: true,
  statementsPageReady: false,

  realWalletEnabled: false,
  realDepositsEnabled: false,
  realWithdrawalsEnabled: false,
  realTransfersEnabled: false,
  realConversionEnabled: false,
});

// ==========================================
// 02. WALLET ACTIONS
// ==========================================

const ACTIONS = [
  {
    icon: ArrowDownLeft,
    title: "Deposit",
    description: "Add funds",
    href: "/wallet/deposit",
    ready: CONFIG.depositPageReady,
  },
  {
    icon: ArrowUpRight,
    title: "Withdraw",
    description: "Withdraw funds",
    href: "/wallet/withdrawal",
    ready: CONFIG.withdrawalPageReady,
  },
  {
    icon: ArrowLeftRight,
    title: "Transfer",
    description: "Move funds",
    href: "/wallet/transfer",
    ready: CONFIG.transferPageReady,
  },
  {
    icon: CircleDollarSign,
    title: "Convert",
    description: "Exchange assets",
    href: "/wallet/convert",
    ready: CONFIG.conversionPageReady,
  },
];

// ==========================================
// 03. DISPLAY UTILITIES
// ==========================================

function formatDate(value) {
  if (!value) return "Unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatAmount(amount, currency) {
  if (
    amount === null ||
    amount === undefined ||
    String(amount).trim() === ""
  ) {
    return "Unavailable";
  }

  const number = Number(amount);

  if (!Number.isFinite(number)) {
    return "Unavailable";
  }

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 2,
    }).format(number);
  } catch {
    return `${amount} ${currency || ""}`;
  }
}

function readable(value) {
  return String(value || "Unavailable")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

// ==========================================
// 04. STATUS LABEL
// ==========================================

function Status({ children, color }) {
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
// 05. SECTION HEADER
// ==========================================

function SectionHeader({
  title,
  description,
  gold,
  children,
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0 space-y-2">
        <h2
          className="text-xs font-semibold uppercase tracking-widest"
          style={{ color: gold }}
        >
          {title}
        </h2>

        {description && (
          <p className="app-muted text-xs leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {children}
    </div>
  );
}

// ==========================================
// 06. BALANCE INFORMATION TILE
// ==========================================

function BalanceTile({
  icon: Icon,
  title,
  value,
  description,
  gold,
  color,
  cardStyle,
}) {
  return (
    <div
      className="min-w-0 space-y-3 rounded-2xl border p-4"
      style={cardStyle}
    >
      <div
        className="flex size-10 items-center justify-center rounded-xl"
        style={{
          background: `${gold}10`,
          color: color || gold,
        }}
      >
        <Icon size={21} />
      </div>

      <p className="app-muted text-[11px]">
        {title}
      </p>

      <p
        className="break-words text-base font-bold tabular-nums"
        style={{ color: color || undefined }}
      >
        {value}
      </p>

      <p className="app-muted text-[10px] leading-relaxed">
        {description}
      </p>
    </div>
  );
}

// ==========================================
// 07. LIQUID GLASS ACTION BUTTON
// ==========================================

function WalletAction({
  action,
  gold,
  cardStyle,
  animationsEnabled,
  feedback,
}) {
  const Icon = action.icon;

  const content = (
    <>
      <div
        className="flex size-12 items-center justify-center rounded-2xl border"
        style={{
          color: gold,
          background: `${gold}12`,
          borderColor: `${gold}30`,
        }}
      >
        <Icon size={24} strokeWidth={1.8} />
      </div>

      <span className="text-xs font-semibold">
        {action.title}
      </span>

      <span className="app-muted text-[10px]">
        {action.ready
          ? action.description
          : "Coming soon"}
      </span>

      {!action.ready && (
        <LockKeyhole
          size={12}
          className="app-muted"
        />
      )}
    </>
  );

  const className =
    "flex min-h-[130px] w-full flex-col items-center justify-center gap-2 rounded-2xl border p-3 text-center";

  if (!action.ready) {
    return (
      <button
        type="button"
        disabled
        className={`${className} cursor-not-allowed`}
        style={cardStyle}
      >
        {content}
      </button>
    );
  }

  return (
    <motion.div
      whileTap={
        animationsEnabled
          ? { scale: 0.96 }
          : undefined
      }
    >
      <Link
        href={action.href}
        className={className}
        style={cardStyle}
        onClick={() => void feedback("navigation")}
      >
        {content}
      </Link>
    </motion.div>
  );
}

// ==========================================
// 08. TRANSACTION STATUS COLOR
// ==========================================

function getStatusColor(
  status,
  green,
  warning,
  red,
  gold
) {
  const value = String(status || "").toLowerCase();

  if (
    value === "completed" ||
    value === "successful"
  ) {
    return green;
  }

  if (
    value === "failed" ||
    value === "rejected" ||
    value === "cancelled"
  ) {
    return red;
  }

  if (
    value === "pending" ||
    value === "processing"
  ) {
    return warning;
  }

  return gold;
}

// ==========================================
// 09. TRANSACTION HISTORY ROW
// ==========================================

function TransactionRow({
  transaction,
  privacyMode,
  displayAmount,
  gold,
  green,
  warning,
  red,
  cardStyle,
  feedback,
}) {
  const type = String(
    transaction.type || ""
  ).toLowerCase();

  const isDeposit = type === "deposit";
  const isWithdrawal = type === "withdrawal";

  const Icon = isDeposit
    ? ArrowDownLeft
    : isWithdrawal
      ? ArrowUpRight
      : ArrowLeftRight;

  const color = isDeposit
    ? green
    : isWithdrawal
      ? red
      : gold;

  let amount = "Unavailable";

  if (privacyMode) {
    amount = "••••••";
  } else {
    try {
      const converted = displayAmount(
        transaction.amount,
        transaction.currency
      );

      amount =
        converted?.formatted ||
        formatAmount(
          transaction.amount,
          transaction.currency
        );
    } catch {
      amount = formatAmount(
        transaction.amount,
        transaction.currency
      );
    }
  }

  const content = (
    <>
      <div
        className="flex size-11 shrink-0 items-center justify-center rounded-xl"
        style={{
          color,
          background: `${color}10`,
        }}
      >
        <Icon size={22} />
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <h3 className="text-xs font-semibold">
          {readable(transaction.type)}
        </h3>

        <p className="app-muted text-[10px]">
          {privacyMode
            ? "Date hidden"
            : formatDate(transaction.createdAt)}
        </p>

        <Status
          color={getStatusColor(
            transaction.status,
            green,
            warning,
            red,
            gold
          )}
        >
          {readable(transaction.status)}
        </Status>
      </div>

      <div className="max-w-[45%] space-y-2 text-right">
        <p
          className="break-words text-sm font-bold tabular-nums"
          style={{ color }}
        >
          {amount}
        </p>

        <p className="app-muted text-[10px]">
          Demo transaction
        </p>
      </div>

      {CONFIG.transactionDetailsReady && (
        <ChevronRight
          size={16}
          className="shrink-0"
          style={{ color: gold }}
        />
      )}
    </>
  );

  const className =
    "flex min-h-[90px] items-center gap-3 rounded-2xl border p-3";

  if (
    CONFIG.transactionDetailsReady &&
    transaction.id
  ) {
    return (
      <Link
        href={`/wallet/transactions/${encodeURIComponent(
          transaction.id
        )}`}
        className={className}
        style={cardStyle}
        onClick={() => void feedback("navigation")}
      >
        {content}
      </Link>
    );
  }

  return (
    <div className={className} style={cardStyle}>
      {content}
    </div>
  );
}

// ==========================================
// 10. WALLET SERVICE CARD
// ==========================================

function ServiceCard({
  icon: Icon,
  title,
  description,
  href,
  ready,
  gold,
  cardStyle,
  feedback,
}) {
  const content = (
    <>
      <div
        className="flex size-12 shrink-0 items-center justify-center rounded-2xl border"
        style={{
          background: `${gold}10`,
          borderColor: `${gold}25`,
          color: gold,
        }}
      >
        <Icon size={23} />
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <h3 className="text-sm font-semibold">
          {title}
        </h3>

        <p className="app-muted text-[11px] leading-relaxed">
          {description}
        </p>

        {!ready && (
          <p className="app-muted text-[10px]">
            Coming soon
          </p>
        )}
      </div>

      {ready ? (
        <ChevronRight
          size={18}
          style={{ color: gold }}
        />
      ) : (
        <LockKeyhole
          size={15}
          className="app-muted"
        />
      )}
    </>
  );

  const className =
    "flex min-h-[88px] items-center gap-3 rounded-2xl border p-4";

  return ready ? (
    <Link
      href={href}
      className={className}
      style={cardStyle}
      onClick={() => void feedback("navigation")}
    >
      {content}
    </Link>
  ) : (
    <div
      aria-disabled="true"
      className={className}
      style={cardStyle}
    >
      {content}
    </div>
  );
}

// ==========================================
// 11. MAIN WALLET PAGE
// ==========================================

export default function WalletPage() {
  const auth = useAuth();
  const wallet = useWallet();
  const currency = useCurrency();

  const {
    preferences,
    animationsEnabled,
    togglePrivacyMode,
    feedback,
  } = useAppPreferences();

  const [message, setMessage] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const mounted = useRef(false);
  const refreshLock = useRef(false);
  const accountRef = useRef(auth.userId);

  const dark = preferences.theme === "dark";
  const privacyMode = preferences.privacyMode;

  const gold = dark ? "#efc872" : "#94651d";
  const green = dark ? "#4ade80" : "#15803d";
  const warning = dark ? "#fbbf24" : "#b45309";
  const red = dark ? "#f87171" : "#b91c1c";

  const cardStyle = {
    background: dark ? "#191a1d" : "#ffffff",
    borderColor: `${gold}30`,
    boxShadow: dark
      ? "0 8px 30px rgba(0,0,0,0.20)"
      : "0 8px 30px rgba(148,101,29,0.06)",
  };

  // ========================================
  // 12. ACCOUNT SESSION PROTECTION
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

  const walletReady = Boolean(
    wallet.ready &&
    wallet.wallet &&
    wallet.isDemo === true
  );

  const busy = Boolean(
    refreshing ||
    wallet.refreshing ||
    auth.isBusy ||
    auth.isVerifying
  );

  const ledgerCurrency =
    wallet.ledgerCurrency || "USD";

  const displayCurrency =
    preferences.currency || ledgerCurrency;

  // ========================================
  // 13. ACCOUNT LIFECYCLE
  // ========================================

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    accountRef.current = auth.userId;

    setMessage(null);
    setShowAll(false);
  }, [auth.userId]);

  useEffect(() => {
    if (privacyMode) {
      setMessage(null);
      setShowAll(false);
    }
  }, [privacyMode]);

  // ========================================
  // 14. GLOBAL CURRENCY BALANCES
  // ========================================

  function getBalance(key, originalKey) {
    if (privacyMode) {
      return "••••••";
    }

    if (!walletReady) {
      return "Unavailable";
    }

    const converted =
      wallet.displayBalances?.[key];

    if (
      typeof converted?.formatted === "string" &&
      converted.formatted !== "—" &&
      converted.formatted.trim()
    ) {
      return converted.formatted;
    }

    return formatAmount(
      wallet.wallet?.[originalKey],
      ledgerCurrency
    );
  }

  const totalBalance = getBalance(
    "total",
    "totalBalance"
  );

  const availableBalance = getBalance(
    "available",
    "availableBalance"
  );

  const lockedBalance = getBalance(
    "locked",
    "lockedBalance"
  );

  const pendingDeposits = getBalance(
    "pendingDeposits",
    "pendingDeposits"
  );

  const pendingWithdrawals = getBalance(
    "pendingWithdrawals",
    "pendingWithdrawals"
  );

  const displayedBalanceCurrency =
    wallet.displayBalances?.total?.currency ||
    ledgerCurrency;

  const currencyFallback =
    displayedBalanceCurrency !== displayCurrency;

  // ========================================
  // 15. TRANSACTION DIRECTORY
  // ========================================

  const transactions = walletReady &&
    Array.isArray(wallet.transactions)
      ? wallet.transactions
          .filter(Boolean)
          .slice()
          .sort(
            (a, b) =>
              (Date.parse(b.createdAt) || 0) -
              (Date.parse(a.createdAt) || 0)
          )
      : [];

  const visibleTransactions = showAll
    ? transactions.slice(0, 50)
    : transactions.slice(0, 5);

  // ========================================
  // 16. REFRESH DEMO WALLET
  // ========================================

  async function handleRefresh() {
    if (
      !verified ||
      busy ||
      refreshLock.current
    ) {
      return;
    }

    refreshLock.current = true;

    const requestedUserId = auth.userId;

    setRefreshing(true);
    setMessage(null);

    try {
      const result = await wallet.refreshWallet({
        playFeedback: false,
      });

      if (
        !mounted.current ||
        accountRef.current !== requestedUserId
      ) {
        return;
      }

      if (result?.success !== true) {
        throw new Error("Wallet refresh failed");
      }

      setMessage({
        type: "success",
        text: "Demo wallet information refreshed.",
      });

      void feedback("success");

    } catch {
      if (
        mounted.current &&
        accountRef.current === requestedUserId
      ) {
        setMessage({
          type: "error",
          text: "Unable to refresh wallet information.",
        });

        void feedback("error");
      }
    } finally {
      refreshLock.current = false;

      if (mounted.current) {
        setRefreshing(false);
      }
    }
  }

  // ========================================
  // 17. LOADING SCREEN
  // ========================================

  if (
    !auth.ready ||
    auth.isInitializing ||
    (auth.isVerifying && !verified)
  ) {
    return (
      <main className="app-page flex min-h-[60vh] items-center justify-center p-5">
        <section
          role="status"
          className="w-full max-w-sm space-y-5 rounded-3xl border p-8 text-center"
          style={cardStyle}
        >
          <Wallet
            size={48}
            className="mx-auto"
            style={{ color: gold }}
          />

          <LoaderCircle
            size={25}
            className="mx-auto motion-safe:animate-spin"
            style={{ color: gold }}
          />

          <h1 className="text-xl font-bold">
            SPL Wallet
          </h1>

          <p className="app-muted text-xs">
            Verifying account session...
          </p>
        </section>
      </main>
    );
  }

  // ========================================
  // 18. PROTECTED ACCOUNT FALLBACK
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
            Verification required
          </h1>

          <p className="app-muted text-xs leading-relaxed">
            A verified account session is required
            to access the wallet.
          </p>

          <Link
            href="/profile"
            className="gold-button flex min-h-12 items-center justify-center rounded-xl"
          >
            Return to Profile
          </Link>
        </section>
      </main>
    );
  }

  // ========================================
  // 19. SHARED COMPONENT PROPERTIES
  // ========================================

  const sharedProps = {
    gold,
    cardStyle,
    feedback,
  };

  // ========================================
  // 20. PREMIUM WALLET INTERFACE
  // ========================================

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled ? "user" : "always"
      }
    >
      <main className="app-page relative isolate min-h-[75vh] overflow-hidden px-4 pb-12 pt-5 sm:px-6">

        {/* PREMIUM BACKGROUND */}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 size-[400px] rounded-full blur-[130px]"
          style={{ background: `${gold}18` }}
        />

        <motion.div
          initial={
            animationsEnabled
              ? { opacity: 0, y: 10 }
              : false
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: animationsEnabled ? 0.35 : 0,
          }}
          className="relative mx-auto max-w-5xl space-y-7"
        >

          {/* PAGE HEADER */}

          <header className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href="/"
                aria-label="Back to dashboard"
                onClick={() =>
                  void feedback("navigation")
                }
                className="glass-button flex size-11 shrink-0 items-center justify-center rounded-xl"
              >
                <ArrowLeft size={20} />
              </Link>

              <div className="min-w-0">
                <h1 className="text-2xl font-bold">
                  My Wallet
                </h1>

                <p className="app-muted text-[11px]">
                  Financial Control Center
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Toggle balance visibility"
                aria-pressed={privacyMode}
                onClick={() => {
                  togglePrivacyMode();
                  void feedback("click");
                }}
                className="glass-button flex size-10 items-center justify-center rounded-xl"
                style={{ color: gold }}
              >
                {privacyMode
                  ? <EyeOff size={19} />
                  : <Eye size={19} />}
              </button>

              <button
                type="button"
                aria-label="Refresh demo wallet"
                disabled={busy}
                onClick={handleRefresh}
                className="glass-button flex size-10 items-center justify-center rounded-xl disabled:opacity-40"
                style={{ color: gold }}
              >
                <RefreshCw
                  size={19}
                  className={
                    refreshing || wallet.refreshing
                      ? "motion-safe:animate-spin"
                      : ""
                  }
                />
              </button>
            </div>
          </header>

          {/* DEMO MODE NOTICE */}

          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border p-4"
            style={{
              background: `${warning}08`,
              borderColor: `${warning}30`,
            }}
          >
            <AlertCircle
              size={21}
              className="shrink-0"
              style={{ color: warning }}
            />

            <div className="space-y-2">
              <h2
                className="text-xs font-semibold"
                style={{ color: warning }}
              >
                DEMO WALLET
              </h2>

              <p className="app-muted text-[11px] leading-relaxed">
                All balances and transaction records on
                this page are demonstration data, not
                actual account funds.
              </p>
            </div>
          </div>

          {/* NETWORK STATUS */}

          {!auth.online && (
            <div className="flex items-center gap-3 rounded-xl border border-amber-500/30 p-3">
              <WifiOff
                size={20}
                style={{ color: warning }}
              />

              <p className="app-muted text-xs">
                Offline — local demo data only.
              </p>
            </div>
          )}

          {/* REFRESH MESSAGE */}

          {message && (
            <div
              role={
                message.type === "error"
                  ? "alert"
                  : "status"
              }
              className="rounded-xl border p-4 text-xs"
              style={{
                color:
                  message.type === "error"
                    ? red
                    : green,
                borderColor: `${gold}25`,
              }}
            >
              {message.text}
            </div>
          )}

          {/* WALLET ERROR */}

          {wallet.error && (
            <p
              role="alert"
              className="rounded-xl border border-red-500/25 p-4 text-xs"
              style={{ color: red }}
            >
              Demo wallet data could not be loaded
              or refreshed. Please try again.
            </p>
          )}

          {/* ULTRA GOLD BALANCE CARD */}

          <motion.section
            initial={false}
            className="relative isolate overflow-hidden rounded-[30px] border p-5 sm:p-7"
            style={{
              background: dark
                ? "linear-gradient(135deg,#3c2d15,#241e15 40%,#101113 85%)"
                : "linear-gradient(135deg,#fff0b9,#f8e5b0 40%,#ffffff 90%)",
              borderColor: `${gold}60`,
              boxShadow: dark
                ? "0 16px 45px rgba(212,175,55,0.12)"
                : "0 16px 45px rgba(148,101,29,0.10)",
            }}
          >

            {/* GOLD EDGE LIGHT */}

            <div
              aria-hidden="true"
              className="absolute left-8 right-8 top-0 h-px"
              style={{
                background:
                  "linear-gradient(90deg,transparent,#f6dc92,transparent)",
              }}
            />

            {/* DECORATIVE GOLD ORBITS */}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-20 size-[280px] rounded-full border"
              style={{ borderColor: `${gold}20` }}
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-12 size-[220px] rounded-full border"
              style={{ borderColor: `${gold}15` }}
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 -right-10 opacity-[0.06]"
              style={{ color: gold }}
            >
              <Wallet size={230} />
            </div>

            <div className="relative space-y-7">

              {/* BRAND */}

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

                <Status color={gold}>
                  <Wallet size={12} />
                  DEMO
                </Status>
              </div>

              {/* TOTAL BALANCE */}

              <div className="space-y-3">
                <p className="app-muted text-[11px] uppercase tracking-widest">
                  Total Wallet Balance
                </p>

                {wallet.loading && !walletReady ? (
                  <LoaderCircle
                    size={32}
                    className="motion-safe:animate-spin"
                    style={{ color: gold }}
                  />
                ) : (
                  <motion.h2
                    key={totalBalance}
                    initial={
                      animationsEnabled
                        ? { opacity: 0.6 }
                        : false
                    }
                    animate={{ opacity: 1 }}
                    className="break-words text-3xl font-bold tracking-tight tabular-nums sm:text-5xl"
                    style={{ color: gold }}
                  >
                    {totalBalance}
                  </motion.h2>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <Status color={gold}>
                    {displayedBalanceCurrency}
                  </Status>

                  <span className="app-muted text-[10px]">
                    Demonstration balance
                  </span>
                </div>
              </div>

              {/* AVAILABLE & LOCKED */}

              <div
                className="grid grid-cols-2 gap-4 border-t pt-5"
                style={{ borderColor: `${gold}30` }}
              >
                <div className="min-w-0 space-y-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      size={15}
                      style={{ color: green }}
                    />

                    <p className="app-muted text-[10px]">
                      Available Balance
                    </p>
                  </div>

                  <p className="break-words text-base font-bold tabular-nums">
                    {availableBalance}
                  </p>
                </div>

                <div className="min-w-0 space-y-3">
                  <div className="flex items-center gap-2">
                    <LockKeyhole
                      size={15}
                      style={{ color: gold }}
                    />

                    <p className="app-muted text-[10px]">
                      Locked Balance
                    </p>
                  </div>

                  <p className="break-words text-base font-bold tabular-nums">
                    {lockedBalance}
                  </p>
                </div>
              </div>

              {/* CARD ACTION BUTTONS */}

              <div className="grid grid-cols-2 gap-3">
                {ACTIONS.slice(0, 2).map((action) => {
                  const Icon = action.icon;

                  const content = (
                    <>
                      <Icon size={20} />
                      {action.title}

                      {!action.ready && (
                        <LockKeyhole size={12} />
                      )}
                    </>
                  );

                  const className =
                    "flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold";

                  return action.ready ? (
                    <Link
                      key={action.title}
                      href={action.href}
                      onClick={() =>
                        void feedback("navigation")
                      }
                      className={`${
                        action.title === "Deposit"
                          ? "gold-button"
                          : "glass-button"
                      } ${className}`}
                    >
                      {content}
                    </Link>
                  ) : (
                    <button
                      key={action.title}
                      type="button"
                      disabled
                      className={`${
                        action.title === "Deposit"
                          ? "gold-button"
                          : "glass-button"
                      } ${className} cursor-not-allowed opacity-60`}
                    >
                      {content}
                    </button>
                  );
                })}
              </div>

              {/* CARD FOOTER */}

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    size={15}
                    style={{ color: gold }}
                  />

                  <span className="app-muted text-[10px]">
                    Authenticated account
                  </span>
                </div>

                <span
                  className="text-[10px] font-semibold tracking-widest"
                  style={{ color: gold }}
                >
                  SPL WALLET
                </span>
              </div>
            </div>
          </motion.section>

          {/* BALANCE OVERVIEW */}

          <section className="space-y-4">
            <SectionHeader
              title="Balance Overview"
              description="Demonstration wallet balance breakdown."
              gold={gold}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <BalanceTile
                icon={Wallet}
                title="Available Balance"
                value={availableBalance}
                description="Demo available funds"
                color={green}
                {...sharedProps}
              />

              <BalanceTile
                icon={LockKeyhole}
                title="Locked Balance"
                value={lockedBalance}
                description="Demo reserved funds"
                {...sharedProps}
              />

              <BalanceTile
                icon={ArrowDownLeft}
                title="Pending Deposits"
                value={pendingDeposits}
                description="Sample incoming payments"
                color={warning}
                {...sharedProps}
              />

              <BalanceTile
                icon={ArrowUpRight}
                title="Pending Withdrawals"
                value={pendingWithdrawals}
                description="Sample outgoing payments"
                color={warning}
                {...sharedProps}
              />
            </div>
          </section>

          {/* QUICK FINANCIAL ACTIONS */}

          <section className="space-y-4">
            <SectionHeader
              title="Quick Actions"
              description="Dedicated financial service pages."
              gold={gold}
            />

            <div className="grid grid-cols-4 gap-2 sm:gap-4">
              {ACTIONS.map((action) => (
                <WalletAction
                  key={action.title}
                  action={action}
                  animationsEnabled={animationsEnabled}
                  {...sharedProps}
                />
              ))}
            </div>
          </section>

          {/* GLOBAL CURRENCY CENTER */}

          <section
            className="space-y-5 rounded-3xl border p-5"
            style={cardStyle}
          >
            <div className="flex items-center gap-3">
              <Globe
                size={26}
                style={{ color: gold }}
              />

              <div>
                <h2 className="text-base font-bold">
                  Global Currency
                </h2>

                <p className="app-muted mt-1 text-xs">
                  Application-wide display preferences.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                ["Display preference", displayCurrency],
                ["Ledger currency", ledgerCurrency],
                ["Displayed balance", displayedBalanceCurrency],
                [
                  "Rate source",
                  currency.isSample
                    ? "Sample rates"
                    : currency.isStale
                      ? "Stale rates"
                      : currency.isLive
                        ? "Live source"
                        : "Unavailable",
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="min-w-0 space-y-3 rounded-xl border p-3"
                  style={{
                    borderColor: `${gold}25`,
                    background: `${gold}05`,
                  }}
                >
                  <p className="app-muted text-[10px]">
                    {label}
                  </p>

                  <p className="break-words text-sm font-semibold">
                    {value}
                  </p>
                </div>
              ))}
            </div>

            {currencyFallback && (
              <p
                className="text-xs leading-relaxed"
                style={{ color: warning }}
              >
                Conversion unavailable. The original
                ledger currency is displayed instead.
              </p>
            )}

            <p className="app-muted text-[11px] leading-relaxed">
              Currency conversion is for display only.
              It does not exchange or transfer funds.
              Sample exchange rates are not executable
              market quotes.
            </p>

            <Link
              href="/settings"
              onClick={() => void feedback("navigation")}
              className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold"
              style={{ color: gold }}
            >
              <Globe size={18} />
              Change Display Currency
              <ChevronRight size={16} />
            </Link>
          </section>

          {/* ASSET DIRECTORY */}

          <section className="space-y-4">
            <SectionHeader
              title="Wallet Assets"
              description="Asset categories and balance availability."
              gold={gold}
            />

            <div className="grid gap-3 md:grid-cols-2">

              {/* FIAT ASSET */}

              <div
                className="space-y-4 rounded-2xl border p-4"
                style={cardStyle}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex size-12 items-center justify-center rounded-2xl"
                    style={{
                      background: `${gold}12`,
                      color: gold,
                    }}
                  >
                    <CircleDollarSign size={27} />
                  </div>

                  <div className="flex-1">
                    <h3 className="text-sm font-semibold">
                      Fiat Wallet
                    </h3>

                    <p className="app-muted mt-1 text-[11px]">
                      {ledgerCurrency} · Demo ledger
                    </p>
                  </div>

                  <Status color={gold}>
                    Demo
                  </Status>
                </div>

                <p className="app-muted text-[11px]">
                  Total demonstration balance
                </p>

                <p className="break-words text-xl font-bold">
                  {totalBalance}
                </p>
              </div>

              {/* CRYPTO ASSET */}

              <div
                className="space-y-4 rounded-2xl border p-4"
                style={cardStyle}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex size-12 items-center justify-center rounded-2xl"
                    style={{
                      background: `${gold}12`,
                      color: gold,
                    }}
                  >
                    <Bitcoin size={27} />
                  </div>

                  <div className="flex-1">
                    <h3 className="text-sm font-semibold">
                      Crypto Wallet
                    </h3>

                    <p className="app-muted mt-1 text-[11px]">
                      Digital asset balances
                    </p>
                  </div>

                  <LockKeyhole
                    size={16}
                    className="app-muted"
                  />
                </div>

                <p className="text-lg font-bold">
                  Unavailable
                </p>

                <p className="app-muted text-[11px] leading-relaxed">
                  Individual crypto holdings require
                  verified asset ledger integration.
                </p>
              </div>
            </div>
          </section>

          {/* TRANSACTION HISTORY */}

          <section className="space-y-4">
            <SectionHeader
              title="Transaction History"
              description="Sample wallet transaction records."
              gold={gold}
            >
              {CONFIG.transactionsPageReady && (
                <Link
                  href="/wallet/transactions"
                  onClick={() =>
                    void feedback("navigation")
                  }
                  className="text-xs font-semibold"
                  style={{ color: gold }}
                >
                  View All
                </Link>
              )}
            </SectionHeader>

            {privacyMode ? (
              <div
                className="space-y-3 rounded-3xl border p-7 text-center"
                style={cardStyle}
              >
                <EyeOff
                  size={36}
                  className="mx-auto"
                  style={{ color: gold }}
                />

                <h3 className="text-sm font-semibold">
                  Transactions hidden
                </h3>

                <p className="app-muted text-xs">
                  Privacy protection is enabled.
                </p>
              </div>
            ) : wallet.loading ? (
              <div
                role="status"
                className="space-y-3 rounded-3xl border p-7 text-center"
                style={cardStyle}
              >
                <LoaderCircle
                  size={28}
                  className="mx-auto motion-safe:animate-spin"
                  style={{ color: gold }}
                />

                <p className="app-muted text-xs">
                  Loading demonstration records...
                </p>
              </div>
            ) : visibleTransactions.length === 0 ? (
              <div
                className="space-y-3 rounded-3xl border p-7 text-center"
                style={cardStyle}
              >
                <History
                  size={38}
                  className="mx-auto"
                  style={{ color: gold }}
                />

                <h3 className="text-sm font-semibold">
                  No demo records available
                </h3>

                <p className="app-muted text-xs">
                  Wallet records could not be displayed.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleTransactions.map(
                  (transaction, index) => (
                    <TransactionRow
                      key={
                        transaction.id ||
                        `transaction-${index}`
                      }
                      transaction={transaction}
                      privacyMode={privacyMode}
                      displayAmount={currency.displayAmount}
                      green={green}
                      warning={warning}
                      red={red}
                      {...sharedProps}
                    />
                  )
                )}
              </div>
            )}

            {!privacyMode &&
              transactions.length > 5 && (
                <button
                  type="button"
                  onClick={() => {
                    setShowAll((current) => !current);
                    void feedback("click");
                  }}
                  className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold"
                  style={{ color: gold }}
                >
                  <History size={18} />

                  {showAll
                    ? "Show Less"
                    : "Show More Transactions"}
                </button>
              )}

            {!CONFIG.transactionDetailsReady && (
              <p className="app-muted text-[10px]">
                Individual transaction detail pages
                will be available in a future update.
              </p>
            )}
          </section>

          {/* WALLET SERVICES */}

          <section className="space-y-4">
            <SectionHeader
              title="Wallet Services"
              gold={gold}
            />

            <ServiceCard
              icon={Landmark}
              title="Bank & Payment Methods"
              description="Explore bank accounts and planned payment integrations."
              href="/profile/payment-methods"
              ready={CONFIG.paymentMethodsReady}
              {...sharedProps}
            />

            <ServiceCard
              icon={Receipt}
              title="Full Transaction History"
              description="Search and filter wallet transaction records."
              href="/wallet/transactions"
              ready={CONFIG.transactionsPageReady}
              {...sharedProps}
            />

            <ServiceCard
              icon={FileText}
              title="Account Statements"
              description="Financial statements and wallet reports."
              href="/profile/statements"
              ready={CONFIG.statementsPageReady}
              {...sharedProps}
            />

            <ServiceCard
              icon={ShieldCheck}
              title="Wallet Security"
              description="Review account authentication and security controls."
              href="/profile/security"
              ready={true}
              {...sharedProps}
            />
          </section>

          {/* PRIVACY PROTECTION */}

          <section
            className="rounded-3xl border p-5"
            style={cardStyle}
          >
            <div className="flex items-center gap-4">
              <div
                className="flex size-12 shrink-0 items-center justify-center rounded-xl"
                style={{
                  background: `${gold}12`,
                  color: gold,
                }}
              >
                {privacyMode
                  ? <EyeOff size={24} />
                  : <Eye size={24} />}
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold">
                  Balance Privacy
                </h2>

                <p className="app-muted mt-1 text-xs">
                  Hide wallet balances and transaction history.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-label="Balance privacy"
                aria-checked={privacyMode}
                onClick={() => {
                  togglePrivacyMode();
                  void feedback("click");
                }}
                className="relative h-7 w-12 shrink-0 rounded-full"
                style={{
                  background: privacyMode
                    ? gold
                    : "#71717a",
                }}
              >
                <motion.span
                  initial={false}
                  animate={{
                    x: privacyMode ? 24 : 4,
                  }}
                  transition={{
                    duration:
                      animationsEnabled ? 0.2 : 0,
                  }}
                  className="absolute left-0 top-1 size-5 rounded-full bg-white shadow"
                />
              </button>
            </div>
          </section>

          {/* WALLET CONNECTION STATUS */}

          <section
            className="space-y-4 rounded-3xl border p-5"
            style={cardStyle}
          >
            <div className="flex items-center gap-3">
              <Layers
                size={25}
                style={{ color: gold }}
              />

              <h2 className="text-base font-bold">
                Wallet Infrastructure
              </h2>
            </div>

            {[
              ["Wallet mode", "Demo"],
              ["Financial database", "Not connected"],
              ["Real deposits", "Disabled"],
              ["Real withdrawals", "Disabled"],
              ["Asset transfers", "Disabled"],
              ["Asset conversion", "Disabled"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3 border-b pb-3"
                style={{ borderColor: `${gold}15` }}
              >
                <span className="app-muted text-xs">
                  {label}
                </span>

                <Status color={warning}>
                  {value}
                </Status>
              </div>
            ))}

            <div className="space-y-2">
              <p className="app-muted text-[11px]">
                Last demo wallet refresh
              </p>

              <p className="text-xs font-semibold">
                {privacyMode
                  ? "Hidden"
                  : formatDate(wallet.lastRefreshAt)}
              </p>
            </div>
          </section>

          {/* FINANCIAL SECURITY NOTICE */}

          <div
            className="flex items-start gap-3 rounded-2xl border p-4"
            style={{
              background: `${gold}08`,
              borderColor: `${gold}25`,
            }}
          >
            <ShieldAlert
              size={23}
              className="shrink-0"
              style={{ color: gold }}
            />

            <div className="space-y-2">
              <h3 className="text-sm font-semibold">
                Financial Protection
              </h3>

              <p className="app-muted text-xs leading-relaxed">
                Real funds cannot be deposited,
                withdrawn, transferred or exchanged
                through this demo wallet.
              </p>

              <p className="app-muted text-[11px] leading-relaxed">
                Financial activation requires a secure
                server-side ledger, verified payment
                providers, transaction reconciliation,
                financial authorization and applicable
                regulatory compliance.
              </p>
            </div>
          </div>

          {/* REFRESH WALLET */}

          <button
            type="button"
            disabled={busy}
            onClick={handleRefresh}
            className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold disabled:opacity-40"
            style={{ color: gold }}
          >
            <RefreshCw
              size={19}
              className={
                refreshing || wallet.refreshing
                  ? "motion-safe:animate-spin"
                  : ""
              }
            />

            {refreshing || wallet.refreshing
              ? "Refreshing Wallet..."
              : "Refresh Demo Wallet"}
          </button>

          {/* RETURN BUTTON */}

          <Link
            href="/profile"
            onClick={() => void feedback("navigation")}
            className="gold-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold"
          >
            <ArrowLeft size={18} />
            Return to Profile
          </Link>

          {/* PREMIUM FOOTER */}

          <footer className="space-y-3 py-6 text-center">
            <Wallet
              size={30}
              className="mx-auto"
              style={{ color: gold }}
            />

            <p
              className="text-xs font-semibold tracking-widest"
              style={{ color: gold }}
            >
              SPL TRADEX PRO
            </p>

            <p className="app-muted text-[10px]">
              Professional Financial Control Center
            </p>

            <p className="app-muted text-[10px]">
              Wallet V{CONFIG.version} · Demo Mode
            </p>
          </footer>
        </motion.div>
      </main>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED PREMIUM WALLET V1.0
// ==========================================

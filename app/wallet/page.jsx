
"use client";

// SPL TRADEX PRO
// ADVANCED PREMIUM WALLET V2.0
// COMPLETE WALLET NAVIGATION INTEGRATION

import { useState, useEffect, useRef } from "react";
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
  CheckCircle2,
  Layers,
  FileText,
  WifiOff,
  CircleDollarSign,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Settings,
  Inbox,
  Info,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useWallet } from "@/context/WalletContext";
import { useCurrency } from "@/context/CurrencyContext";
import { useAppPreferences } from "@/context/AppPreferencesContext";

const CONFIG = Object.freeze({
  version: "2.0",

  depositPageReady: true,
  withdrawalPageReady: true,
  transferPageReady: true,
  conversionPageReady: true,

  transactionsPageReady: true,
  transactionDetailsReady: true,

  paymentMethodsReady: true,
  statementsPageReady: false,

  realWalletEnabled: false,
  realDepositsEnabled: false,
  realWithdrawalsEnabled: false,
  realTransfersEnabled: false,
  realConversionEnabled: false,
});

const ACTIONS = [
  {
    icon: ArrowDownLeft,
    title: "Deposit",
    description: "Deposit preview",
    href: "/wallet/deposit",
    ready: CONFIG.depositPageReady,
  },
  {
    icon: ArrowUpRight,
    title: "Withdraw",
    description: "Withdrawal preview",
    href: "/wallet/withdrawal",
    ready: CONFIG.withdrawalPageReady,
  },
  {
    icon: ArrowLeftRight,
    title: "Transfer",
    description: "Transfer preview",
    href: "/wallet/transfer",
    ready: CONFIG.transferPageReady,
  },
  {
    icon: CircleDollarSign,
    title: "Convert",
    description: "Currency calculator",
    href: "/wallet/convert",
    ready: CONFIG.conversionPageReady,
  },
];

const SERVICES = [
  {
    icon: History,
    title: "Transaction History",
    description: "Search and review transactions",
    href: "/wallet/transactions",
    ready: CONFIG.transactionsPageReady,
  },
  {
    icon: Landmark,
    title: "Bank & Payment Methods",
    description: "Manage financial service preferences",
    href: "/profile/payment-methods",
    ready: CONFIG.paymentMethodsReady,
  },
  {
    icon: FileText,
    title: "Financial Statements",
    description: "Verified statement export unavailable",
    ready: CONFIG.statementsPageReady,
  },
  {
    icon: ShieldCheck,
    title: "Financial Security",
    description: "Account security and protection",
    href: "/profile/security",
    ready: true,
  },
  {
    icon: Settings,
    title: "Wallet Preferences",
    description: "Currency, privacy and appearance",
    href: "/settings",
    ready: true,
  },
];

function readable(value) {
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

function originalMoney(value, code) {
  if (
    value == null ||
    value === "" ||
    !Number.isFinite(Number(value))
  ) return "Unavailable";

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code || "USD",
    }).format(value);
  } catch {
    return "Unavailable";
  }
}

function Status({ children, color }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold"
      style={{
        color,
        background: `${color}10`,
        borderColor: `${color}30`,
      }}
    >
      <span
        className="size-1.5 rounded-full"
        style={{ background: color }}
      />

      {children}
    </span>
  );
}

function DetailRow({ title, value, color }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="app-muted text-xs">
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

function SectionHeader({
  title,
  description,
  gold,
  children,
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <h2
          className="text-xs font-bold uppercase tracking-widest"
          style={{ color: gold }}
        >
          {title}
        </h2>

        {description && (
          <p className="app-muted text-[11px] leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {children}
    </div>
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
        size={22}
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

function BalanceTile({
  icon: Icon,
  title,
  value,
  description,
  color,
  cardStyle,
}) {
  return (
    <section
      className="min-w-0 space-y-3 rounded-[22px] border p-4"
      style={cardStyle}
    >
      <div
        className="flex size-10 items-center justify-center rounded-xl"
        style={{
          color,
          background: `${color}12`,
        }}
      >
        <Icon size={21} />
      </div>

      <p className="app-muted text-[11px]">
        {title}
      </p>

      <p
        className="break-words text-lg font-bold tabular-nums"
        style={{ color }}
      >
        {value}
      </p>

      <p className="app-muted text-[10px]">
        {description}
      </p>
    </section>
  );
}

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
          borderColor: `${gold}35`,
        }}
      >
        <Icon size={25} strokeWidth={1.8} />
      </div>

      <span className="text-xs font-bold">
        {action.title}
      </span>

      <span className="app-muted text-[10px]">
        {action.description}
      </span>
    </>
  );

  const className =
    "flex min-h-[135px] w-full flex-col items-center justify-center gap-3 rounded-[22px] border p-3 text-center";

  if (!action.ready) {
    return (
      <button
        type="button"
        disabled
        className={`${className} opacity-40`}
        style={cardStyle}
      >
        {content}
        <LockKeyhole size={13} />
      </button>
    );
  }

  return (
    <motion.div
      whileHover={
        animationsEnabled ? { y: -3 } : undefined
      }
      whileTap={
        animationsEnabled ? { scale: 0.96 } : undefined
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

function ServiceCard({
  service,
  gold,
  cardStyle,
  feedback,
}) {
  const Icon = service.icon;

  const content = (
    <>
      <div
        className="flex size-12 shrink-0 items-center justify-center rounded-2xl"
        style={{
          color: gold,
          background: `${gold}12`,
        }}
      >
        <Icon size={23} />
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <h3 className="text-xs font-bold">
          {service.title}
        </h3>

        <p className="app-muted text-[10px] leading-relaxed">
          {service.description}
        </p>
      </div>

      {service.ready
        ? <ChevronRight size={18} style={{ color: gold }} />
        : <LockKeyhole size={17} className="app-muted" />}
    </>
  );

  const className =
    "flex w-full items-center gap-3 rounded-2xl border p-4 text-left";

  if (!service.ready || !service.href) {
    return (
      <button
        type="button"
        disabled
        className={`${className} opacity-60`}
        style={cardStyle}
      >
        {content}
      </button>
    );
  }

  return (
    <Link
      href={service.href}
      onClick={() => void feedback("navigation")}
      className={className}
      style={cardStyle}
    >
      {content}
    </Link>
  );
}

function TransactionRow({
  transaction,
  colors,
  cardStyle,
  feedback,
  displayAmount,
}) {
  const credit = [
    "deposit",
    "transfer_in",
    "trade_sell",
    "refund",
  ].includes(transaction.type);

  const debit = [
    "withdrawal",
    "transfer_out",
    "trade_buy",
    "fee",
  ].includes(transaction.type);

  const Icon = credit
    ? ArrowDownLeft
    : debit
      ? ArrowUpRight
      : ArrowLeftRight;

  const color = credit
    ? colors.green
    : debit
      ? colors.red
      : colors.gold;

  const statusColor =
    transaction.status === "completed"
      ? colors.green
      : ["failed", "rejected", "cancelled"]
          .includes(transaction.status)
        ? colors.red
        : colors.warning;

  let amount = originalMoney(
    transaction.amount,
    transaction.currency
  );

  let convertedLabel = "";

  try {
    const converted = displayAmount(
      transaction.amount,
      transaction.currency
    );

    if (
      converted?.formatted &&
      converted.currency &&
      converted.currency !== transaction.currency &&
      !converted.fallback
    ) {
      convertedLabel = converted.formatted;
    }
  } catch {
    convertedLabel = "";
  }

  const content = (
    <>
      <div
        className="flex size-11 shrink-0 items-center justify-center rounded-xl"
        style={{
          background: `${color}12`,
          color,
        }}
      >
        <Icon size={23} />
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <h3 className="text-xs font-bold">
          {readable(transaction.type)}
        </h3>

        <p className="app-muted text-[10px]">
          {formatDate(transaction.createdAt)}
        </p>

        <Status color={statusColor}>
          {readable(transaction.status)}
        </Status>
      </div>

      <div className="min-w-0 space-y-1 text-right">
        <p
          className="break-words text-xs font-bold tabular-nums"
          style={{ color }}
        >
          {amount}
        </p>

        {convertedLabel && (
          <p className="app-muted text-[10px]">
            ≈ {convertedLabel}
          </p>
        )}

        <p className="app-muted text-[10px]">
          Demo record
        </p>
      </div>

      <ChevronRight
        size={17}
        className="shrink-0"
        style={{ color: colors.gold }}
      />
    </>
  );

  const validId =
    typeof transaction.id === "string" &&
    /^[a-zA-Z0-9_-]{1,128}$/.test(transaction.id);

  const className =
    "flex w-full items-center gap-3 rounded-2xl border p-4 text-left";

  if (!CONFIG.transactionDetailsReady || !validId) {
    return (
      <div className={className} style={cardStyle}>
        {content}
      </div>
    );
  }

  return (
    <Link
      href={`/wallet/transactions/${encodeURIComponent(transaction.id)}`}
      className={className}
      style={cardStyle}
      onClick={() => void feedback("navigation")}
    >
      {content}
    </Link>
  );
}

function WalletWorkspace({ auth, wallet, currency, ui }) {
  const {
    dark,
    privacy,
    colors,
    cardStyle,
    preferences,
    animationsEnabled,
    feedback,
    togglePrivacyMode,
  } = ui;

  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState("");

  const mounted = useRef(false);
  const refreshLock = useRef(false);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const demoAvailable =
    wallet.isDemo === true &&
    wallet.wallet?.mode === "demo";

  const data = demoAvailable ? wallet.wallet : null;

  const ledgerCurrency =
    data?.currency || "USD";

  const busy =
    refreshing ||
    wallet.refreshing ||
    wallet.loading ||
    auth.isBusy ||
    auth.isVerifying;

  const rateStatus = !currency.hasUsableRates
    ? "Unavailable"
    : currency.isSample
      ? "Sample rates"
      : currency.isStale
        ? "Stale indicative rates"
        : currency.isLive
          ? "Live indicative rates"
          : "Indicative rates";

  function balance(key, originalValue) {
    if (privacy) return "••••••";
    if (!demoAvailable) return "Unavailable";

    const converted = wallet.displayBalances?.[key];

    if (
      converted?.formatted &&
      !converted.fallback
    ) {
      return converted.formatted;
    }

    return originalMoney(
      originalValue,
      ledgerCurrency
    );
  }

  const totalBalance = balance(
    "total",
    data?.totalBalance
  );

  const availableBalance = balance(
    "available",
    data?.availableBalance
  );

  const lockedBalance = balance(
    "locked",
    data?.lockedBalance
  );

  const pendingDeposits = balance(
    "pendingDeposits",
    data?.pendingDeposits
  );

  const pendingWithdrawals = balance(
    "pendingWithdrawals",
    data?.pendingWithdrawals
  );

  const recentTransactions =
    demoAvailable &&
    Array.isArray(wallet.transactions)
      ? wallet.transactions
          .filter((item) =>
            item.mode === "demo" &&
            item.walletId === data.id
          )
          .slice()
          .sort((a, b) =>
            Date.parse(b.createdAt) -
            Date.parse(a.createdAt)
          )
          .slice(0, 5)
      : [];

  async function refreshWallet() {
    if (
      refreshLock.current ||
      busy ||
      !auth.online
    ) return;

    refreshLock.current = true;
    setRefreshing(true);
    setMessage("");

    try {
      const result = await wallet.refreshWallet({
        playFeedback: false,
      });

      if (!mounted.current) return;

      setMessage(
        result?.success
          ? "Demo wallet refreshed successfully."
          : "Unable to refresh demo wallet."
      );

      void feedback(
        result?.success ? "success" : "error"
      );
    } catch {
      if (mounted.current) {
        setMessage("Wallet service unavailable.");
        void feedback("error");
      }
    } finally {
      refreshLock.current = false;

      if (mounted.current) {
        setRefreshing(false);
      }
    }
  }

  return (
    <div className="space-y-6">

      {/* PREMIUM ULTRA GOLD WALLET CARD */}

      <section
        className="relative isolate overflow-hidden rounded-[32px] border p-6"
        style={{
          background: dark
            ? "linear-gradient(135deg,#493617,#292318,#101113)"
            : "linear-gradient(135deg,#fff2bc,#f5e1ac,#ffffff)",
          borderColor: `${colors.gold}65`,
          boxShadow: `0 15px 45px ${colors.gold}12`,
        }}
      >
        <Wallet
          size={260}
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -right-12 opacity-[0.06]"
          style={{ color: colors.gold }}
        />

        <div className="relative space-y-6">

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="flex items-center gap-2 text-[10px] font-bold tracking-widest"
              style={{ color: colors.gold }}
            >
              <ChartCandlestick size={23} />
              SPL TRADEX PRO
            </div>

            <Status color={colors.warning}>
              DEMO WALLET
            </Status>
          </div>

          <div className="flex items-center justify-between">
            <div
              className="flex size-14 items-center justify-center rounded-[20px]"
              style={{
                background:
                  "linear-gradient(145deg,#fff0b0,#d4af37,#94651d)",
                color: "#17130b",
              }}
            >
              <Wallet size={30} />
            </div>

            <button
              type="button"
              aria-label="Toggle balance privacy"
              aria-pressed={privacy}
              onClick={togglePrivacyMode}
              className="glass-button flex size-11 items-center justify-center rounded-xl"
              style={{ color: colors.gold }}
            >
              {privacy
                ? <EyeOff size={21} />
                : <Eye size={21} />}
            </button>
          </div>

          <div className="space-y-3">
            <p className="app-muted text-[11px] uppercase tracking-widest">
              Total Demo Balance
            </p>

            <p
              className="break-words text-4xl font-bold tabular-nums sm:text-5xl"
              style={{ color: colors.gold }}
            >
              {totalBalance}
            </p>

            {!privacy && data && (
              <p className="app-muted text-xs">
                Original balance:{" "}
                {originalMoney(
                  data.totalBalance,
                  ledgerCurrency
                )}
              </p>
            )}
          </div>

          <div
            className="grid grid-cols-2 gap-4 rounded-2xl border p-4"
            style={{
              background: `${colors.gold}08`,
              borderColor: `${colors.gold}30`,
            }}
          >
            <div className="min-w-0 space-y-2">
              <p className="app-muted text-[10px]">
                Available Demo Funds
              </p>

              <p
                className="break-words text-sm font-bold"
                style={{ color: colors.green }}
              >
                {availableBalance}
              </p>
            </div>

            <div className="min-w-0 space-y-2">
              <p className="app-muted text-[10px]">
                Locked Demo Funds
              </p>

              <p
                className="break-words text-sm font-bold"
                style={{ color: colors.warning }}
              >
                {lockedBalance}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ShieldCheck
              size={18}
              style={{ color: colors.gold }}
            />

            <span className="app-muted text-[10px]">
              Verified account · Illustrative balances
            </span>
          </div>
        </div>
      </section>

      <Notice
        icon={ShieldAlert}
        title="Demo financial environment"
        color={colors.warning}
      >
        Wallet balances and transactions are sample
        data. Real funds cannot be deposited,
        withdrawn, transferred or exchanged yet.
      </Notice>

      {/* WALLET QUICK ACTIONS */}

      <section className="space-y-4">
        <SectionHeader
          title="Quick Actions"
          description="Access your wallet service pages"
          gold={colors.gold}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {ACTIONS.map((action) => (
            <WalletAction
              key={action.title}
              action={action}
              gold={colors.gold}
              cardStyle={cardStyle}
              animationsEnabled={animationsEnabled}
              feedback={feedback}
            />
          ))}
        </div>
      </section>

      {/* BALANCE BREAKDOWN */}

      <section className="space-y-4">
        <SectionHeader
          title="Balance Overview"
          description="Illustrative wallet breakdown"
          gold={colors.gold}
        />

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <BalanceTile
            icon={Wallet}
            title="Available Balance"
            value={availableBalance}
            description="Demo usable balance"
            color={colors.green}
            cardStyle={cardStyle}
          />

          <BalanceTile
            icon={LockKeyhole}
            title="Locked Balance"
            value={lockedBalance}
            description="Demo reserved funds"
            color={colors.gold}
            cardStyle={cardStyle}
          />

          <BalanceTile
            icon={ArrowDownLeft}
            title="Pending Deposits"
            value={pendingDeposits}
            description="Illustrative incoming funds"
            color={colors.warning}
            cardStyle={cardStyle}
          />

          <BalanceTile
            icon={ArrowUpRight}
            title="Pending Withdrawals"
            value={pendingWithdrawals}
            description="Illustrative outgoing funds"
            color={colors.warning}
            cardStyle={cardStyle}
          />
        </div>
      </section>

      {/* GLOBAL CURRENCY CENTER */}

      <section
        className="space-y-5 rounded-[26px] border p-5"
        style={cardStyle}
      >
        <div className="flex items-center gap-3">
          <Globe
            size={27}
            style={{ color: colors.gold }}
          />

          <div className="space-y-1">
            <h2 className="text-sm font-bold">
              Global Currency Center
            </h2>

            <p className="app-muted text-[11px]">
              Synchronized currency preferences
            </p>
          </div>
        </div>

        <DetailRow
          title="Preferred display currency"
          value={preferences.currency || "USD"}
          color={colors.gold}
        />

        <DetailRow
          title="Original wallet currency"
          value={ledgerCurrency}
        />

        <DetailRow
          title="Exchange rate status"
          value={rateStatus}
          color={
            currency.isLive &&
            !currency.isSample &&
            !currency.isStale
              ? colors.green
              : colors.warning
          }
        />

        <DetailRow
          title="Rate provider"
          value={currency.rateProvider || "Unavailable"}
        />

        <DetailRow
          title="Rate timestamp"
          value={formatDate(currency.rateTimestamp)}
        />

        <p className="app-muted text-[10px] leading-relaxed">
          Display currency conversion is indicative.
          It does not exchange actual wallet funds.
          Original currency is retained when
          conversion is unavailable.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            href="/settings"
            className="glass-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs"
            onClick={() => void feedback("navigation")}
          >
            <Settings size={17} />
            Currency Settings
          </Link>

          <Link
            href="/wallet/convert"
            className="gold-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs font-bold"
            onClick={() => void feedback("navigation")}
          >
            <ArrowLeftRight size={17} />
            Convert Currency
          </Link>
        </div>
      </section>

      {/* ASSET BALANCES */}

      <section className="space-y-4">
        <SectionHeader
          title="Asset Balances"
          description="Fiat and crypto wallet overview"
          gold={colors.gold}
        />

        <div
          className="space-y-5 rounded-[26px] border p-5"
          style={cardStyle}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex size-12 items-center justify-center rounded-2xl"
              style={{
                background: `${colors.gold}12`,
                color: colors.gold,
              }}
            >
              <CircleDollarSign size={26} />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <h3 className="text-sm font-bold">
                {ledgerCurrency} Wallet
              </h3>

              <p className="app-muted text-[10px]">
                Demo fiat account
              </p>
            </div>

            <div className="max-w-[45%] text-right">
              <p
                className="break-words text-sm font-bold"
                style={{ color: colors.gold }}
              >
                {privacy
                  ? "••••••"
                  : originalMoney(
                      data?.totalBalance,
                      ledgerCurrency
                    )}
              </p>
            </div>
          </div>

          <div
            className="border-t"
            style={{ borderColor: `${colors.gold}25` }}
          />

          <div className="flex items-center gap-3">
            <div
              className="flex size-12 items-center justify-center rounded-2xl"
              style={{
                background: `${colors.gold}12`,
                color: colors.gold,
              }}
            >
              <Bitcoin size={26} />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <h3 className="text-sm font-bold">
                Crypto Assets
              </h3>

              <p className="app-muted text-[10px]">
                Custody integration pending
              </p>
            </div>

            <LockKeyhole
              size={19}
              className="app-muted"
            />
          </div>

          <Notice
            title="Real asset balances unavailable"
            color={colors.gold}
          >
            No verified fiat or cryptocurrency
            holdings are connected to this wallet.
          </Notice>
        </div>
      </section>

      {/* RECENT TRANSACTION HISTORY */}

      <section className="space-y-4">
        <SectionHeader
          title="Recent Transactions"
          description="Illustrative transaction records"
          gold={colors.gold}
        >
          {!privacy && (
            <Link
              href="/wallet/transactions"
              className="flex shrink-0 items-center gap-1 text-[11px] font-bold"
              style={{ color: colors.gold }}
              onClick={() => void feedback("navigation")}
            >
              View All
              <ChevronRight size={16} />
            </Link>
          )}
        </SectionHeader>

        {privacy ? (
          <Notice
            icon={EyeOff}
            title="Transaction history hidden"
            color={colors.gold}
          >
            Disable privacy mode to view
            recent transaction records.
          </Notice>
        ) : wallet.loading ? (
          <div
            className="rounded-2xl border p-8 text-center"
            style={cardStyle}
          >
            <LoaderCircle
              className="mx-auto motion-safe:animate-spin"
              style={{ color: colors.gold }}
            />
          </div>
        ) : recentTransactions.length > 0 ? (
          recentTransactions.map((transaction) => (
            <TransactionRow
              key={transaction.id}
              transaction={transaction}
              colors={colors}
              cardStyle={cardStyle}
              feedback={feedback}
              displayAmount={currency.displayAmount}
            />
          ))
        ) : (
          <div
            className="space-y-3 rounded-2xl border p-8 text-center"
            style={cardStyle}
          >
            <Inbox
              size={40}
              className="mx-auto"
              style={{ color: colors.gold }}
            />

            <h3 className="text-sm font-bold">
              No Demo Records Available
            </h3>

            <p className="app-muted text-xs">
              Refresh the wallet to reload sample data.
            </p>
          </div>
        )}

        {!privacy && (
          <Link
            href="/wallet/transactions"
            className="glass-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs font-semibold"
            onClick={() => void feedback("navigation")}
          >
            <History size={18} />
            Open Transaction History
            <ChevronRight size={16} />
          </Link>
        )}
      </section>

      {/* WALLET SERVICE DIRECTORY */}

      <section className="space-y-4">
        <SectionHeader
          title="Wallet Services"
          description="Financial management center"
          gold={colors.gold}
        />

        {SERVICES.map((service) => (
          <ServiceCard
            key={service.title}
            service={service}
            gold={colors.gold}
            cardStyle={cardStyle}
            feedback={feedback}
          />
        ))}
      </section>

      {/* WALLET SYSTEM STATUS */}

      <section
        className="space-y-5 rounded-[26px] border p-5"
        style={cardStyle}
      >
        <div className="flex items-center gap-3">
          <ShieldCheck
            size={26}
            style={{ color: colors.gold }}
          />

          <h2 className="text-sm font-bold">
            Financial System Status
          </h2>
        </div>

        <DetailRow
          title="Account authentication"
          value="Verified"
          color={colors.green}
        />

        <DetailRow
          title="Wallet environment"
          value="Demo"
          color={colors.warning}
        />

        <DetailRow
          title="Wallet navigation"
          value="Integrated"
          color={colors.green}
        />

        <DetailRow
          title="Real financial ledger"
          value="Not connected"
        />

        <DetailRow
          title="Real deposits"
          value="Disabled"
        />

        <DetailRow
          title="Real withdrawals"
          value="Disabled"
        />

        <DetailRow
          title="Real transfers"
          value="Disabled"
        />

        <DetailRow
          title="Real currency exchange"
          value="Disabled"
        />

        <DetailRow
          title="Payment reconciliation"
          value="Unavailable"
        />

        <DetailRow
          title="Last demo refresh"
          value={
            privacy
              ? "Hidden"
              : formatDate(wallet.lastRefreshAt)
          }
        />
      </section>

      {wallet.error && (
        <Notice
          icon={ShieldAlert}
          title="Wallet service error"
          color={colors.warning}
        >
          The wallet service could not complete
          its latest operation. Try refreshing.
        </Notice>
      )}

      {!auth.online && (
        <Notice
          icon={WifiOff}
          title="Connection unavailable"
          color={colors.warning}
        >
          Reconnect to the internet before
          refreshing wallet services.
        </Notice>
      )}

      {message && (
        <p
          role="status"
          className="rounded-xl border p-4 text-xs"
          style={{
            color: colors.gold,
            borderColor: `${colors.gold}30`,
          }}
        >
          {message}
        </p>
      )}

      <button
        type="button"
        disabled={busy || !auth.online}
        onClick={refreshWallet}
        className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold disabled:opacity-40"
        style={{ color: colors.gold }}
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

      <Notice
        icon={ShieldCheck}
        title="Financial Protection"
        color={colors.gold}
      >
        Real financial operations require a secure
        server-side ledger, verified payment providers,
        transaction reconciliation, financial
        authorization and regulatory compliance.
      </Notice>

      <Link
        href="/profile"
        className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl text-sm font-bold"
        onClick={() => void feedback("navigation")}
      >
        <ArrowLeft size={18} />
        Return to Profile
      </Link>
    </div>
  );
}

export default function WalletPage() {
  const auth = useAuth();
  const wallet = useWallet();
  const currency = useCurrency();

  const {
    preferences,
    animationsEnabled,
    toggleTheme,
    togglePrivacyMode,
    setSound,
    feedback,
  } = useAppPreferences();

  const dark = preferences.theme === "dark";
  const privacy = preferences.privacyMode === true;
  const sound = preferences.sound === true;

  const colors = {
    gold: dark ? "#efc872" : "#94651d",
    green: dark ? "#4ade80" : "#15803d",
    red: dark ? "#f87171" : "#b91c1c",
    warning: dark ? "#fbbf24" : "#b45309",
    surface: dark ? "#191a1d" : "#ffffff",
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
            Loading Premium Wallet
          </h1>

          <p className="app-muted text-xs">
            Verifying account session...
          </p>
        </div>
      </main>
    );
  }

  if (!verified) {
    const requiredRoute =
      auth.hasVerifiedIdentity && auth.requiresMfa
        ? "/auth/mfa"
        : auth.hasVerifiedIdentity && auth.recoveryMode
          ? "/reset-password"
          : auth.hasVerifiedIdentity &&
              auth.requiresEmailVerification
            ? "/verify-email"
            : "/login";

    return (
      <main className="app-page mx-auto max-w-lg space-y-5 p-5">
        <Notice
          icon={ShieldAlert}
          title="Account verification required"
          color={colors.warning}
        >
          Complete account authentication
          to access your wallet.
        </Notice>

        <Link
          href={requiredRoute}
          className="gold-button flex min-h-12 items-center justify-center rounded-xl"
        >
          Continue Account Verification
        </Link>
      </main>
    );
  }

  if (!wallet.ready) {
    return (
      <main className="app-page space-y-4 p-10 text-center">
        <LoaderCircle
          size={32}
          className="mx-auto motion-safe:animate-spin"
          style={{ color: colors.gold }}
        />

        <p className="app-muted text-xs">
          Preparing wallet services...
        </p>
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
          className="relative mx-auto max-w-5xl space-y-6"
        >

          {/* PREMIUM HEADER */}

          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                href="/profile"
                aria-label="Back to profile"
                className="glass-button flex size-11 items-center justify-center rounded-xl"
              >
                <ArrowLeft size={21} />
              </Link>

              <div>
                <h1 className="text-2xl font-bold">
                  My Wallet
                </h1>

                <p className="app-muted text-[11px]">
                  Premium Financial Center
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

          {/* ACCOUNT-SCOPED WALLET */}

          <WalletWorkspace
            key={auth.userId}
            auth={auth}
            wallet={wallet}
            currency={currency}
            ui={{
              dark,
              privacy,
              colors,
              cardStyle,
              preferences,
              animationsEnabled,
              feedback,
              togglePrivacyMode,
            }}
          />

          {/* PREMIUM FOOTER */}

          <footer className="space-y-3 py-6 text-center">
            <Wallet
              size={32}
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
              Professional Financial Control Center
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
              Wallet V{CONFIG.version} · Demo Mode
            </p>
          </footer>
        </motion.div>
      </main>
    </MotionConfig>
  );
}

// END — SPL TRADEX PRO
// ADVANCED PREMIUM WALLET V2.0

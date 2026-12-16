
"use client";

// SPL TRADEX PRO
// ADVANCED PREMIUM WALLET V2.1
// COMPLETE WALLET SERVICE NAVIGATION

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
  Receipt,
  History,
  Globe,
  FileText,
  WifiOff,
  CircleDollarSign,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Settings,
  Inbox,
  Layers,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useWallet } from "@/context/WalletContext";
import { useCurrency } from "@/context/CurrencyContext";
import { useAppPreferences } from "@/context/AppPreferencesContext";

const CONFIG = Object.freeze({
  version: "2.1",
  depositPageReady: true,
  withdrawalPageReady: true,
  transferPageReady: true,
  conversionPageReady: true,
  transactionsPageReady: true,
  transactionDetailsReady: true,
  paymentMethodsReady: true,
  statementsPageReady: true,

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
    description: "Internal transfer preview",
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
    description: "Search and review financial records",
    href: "/wallet/transactions",
    ready: CONFIG.transactionsPageReady,
  },
  {
    icon: FileText,
    title: "Financial Statements",
    description: "Generate statements and export demo CSV",
    href: "/wallet/statements",
    ready: CONFIG.statementsPageReady,
  },
  {
    icon: Landmark,
    title: "Bank & Payment Methods",
    description: "Financial service preferences",
    href: "/profile/payment-methods",
    ready: CONFIG.paymentMethodsReady,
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

function originalMoney(value, currency) {
  if (
    value == null ||
    value === "" ||
    !Number.isFinite(Number(value))
  ) {
    return "Unavailable";
  }

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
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
  icon: Icon = ShieldAlert,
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

function IconButton({
  icon: Icon,
  title,
  onClick,
  pressed,
  disabled,
  gold,
}) {
  return (
    <button
      type="button"
      aria-label={title}
      aria-pressed={pressed}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className="glass-button flex size-10 items-center justify-center rounded-xl disabled:opacity-40"
      style={{ color: gold }}
    >
      <Icon size={19} />
    </button>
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
        className="flex size-11 items-center justify-center rounded-xl"
        style={{
          color,
          background: `${color}12`,
        }}
      >
        <Icon size={22} />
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

function WalletAction({ action, ui }) {
  const Icon = action.icon;

  const content = (
    <>
      <div
        className="flex size-12 items-center justify-center rounded-2xl border"
        style={{
          color: ui.gold,
          background: `${ui.gold}12`,
          borderColor: `${ui.gold}35`,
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
    "flex min-h-[140px] w-full flex-col items-center justify-center gap-3 rounded-[22px] border p-3 text-center";

  if (!action.ready || !action.href) {
    return (
      <button
        type="button"
        disabled
        className={`${className} opacity-40`}
        style={ui.cardStyle}
      >
        {content}
        <LockKeyhole size={14} />
      </button>
    );
  }

  return (
    <motion.div
      whileHover={
        ui.animationsEnabled
          ? { y: -3 }
          : undefined
      }
      whileTap={
        ui.animationsEnabled
          ? { scale: 0.97 }
          : undefined
      }
    >
      <Link
        href={action.href}
        className={className}
        style={ui.cardStyle}
        onClick={() =>
          void ui.feedback("navigation")
        }
      >
        {content}
      </Link>
    </motion.div>
  );
}

function ServiceCard({ service, ui }) {
  const Icon = service.icon;

  const content = (
    <>
      <div
        className="flex size-12 shrink-0 items-center justify-center rounded-2xl"
        style={{
          color: ui.gold,
          background: `${ui.gold}12`,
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

      {service.ready ? (
        <ChevronRight
          size={19}
          style={{ color: ui.gold }}
        />
      ) : (
        <LockKeyhole
          size={17}
          className="app-muted"
        />
      )}
    </>
  );

  const className =
    "flex w-full items-center gap-3 rounded-2xl border p-4 text-left";

  if (!service.ready || !service.href) {
    return (
      <button
        type="button"
        disabled
        className={`${className} opacity-50`}
        style={ui.cardStyle}
      >
        {content}
      </button>
    );
  }

  return (
    <motion.div
      whileHover={
        ui.animationsEnabled
          ? { y: -2 }
          : undefined
      }
      whileTap={
        ui.animationsEnabled
          ? { scale: 0.99 }
          : undefined
      }
    >
      <Link
        href={service.href}
        className={className}
        style={ui.cardStyle}
        onClick={() =>
          void ui.feedback("navigation")
        }
      >
        {content}
      </Link>
    </motion.div>
  );
}

function TransactionRow({
  transaction,
  currency,
  ui,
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
    ? ui.green
    : debit
      ? ui.red
      : ui.gold;

  const statusColor =
    transaction.status === "completed"
      ? ui.green
      : ["failed", "rejected", "cancelled"]
          .includes(transaction.status)
        ? ui.red
        : ui.warning;

  const amount = originalMoney(
    transaction.amount,
    transaction.currency
  );

  let convertedLabel = "";

  try {
    const result = currency.displayAmount(
      transaction.amount,
      transaction.currency
    );

    if (
      result?.formatted &&
      result.currency &&
      result.currency !== transaction.currency &&
      !result.fallback
    ) {
      convertedLabel = result.formatted;
    }
  } catch {
    convertedLabel = "";
  }

  const validId =
    typeof transaction.id === "string" &&
    /^[a-zA-Z0-9_-]{1,128}$/.test(
      transaction.id
    );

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

      {validId && CONFIG.transactionDetailsReady && (
        <ChevronRight
          size={17}
          className="shrink-0"
          style={{ color: ui.gold }}
        />
      )}
    </>
  );

  const className =
    "flex w-full items-center gap-3 rounded-2xl border p-4 text-left";

  if (!validId || !CONFIG.transactionDetailsReady) {
    return (
      <div
        className={className}
        style={ui.cardStyle}
      >
        {content}
      </div>
    );
  }

  return (
    <Link
      href={`/wallet/transactions/${encodeURIComponent(transaction.id)}`}
      className={className}
      style={ui.cardStyle}
      onClick={() =>
        void ui.feedback("navigation")
      }
    >
      {content}
    </Link>
  );
}

function WalletWorkspace({
  auth,
  wallet,
  currency,
  ui,
}) {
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

  const data = demoAvailable
    ? wallet.wallet
    : null;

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
    if (ui.privacy) return "••••••";

    if (!demoAvailable) {
      return "Unavailable";
    }

    const converted =
      wallet.displayBalances?.[key];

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
          .filter(
            (item) =>
              item.mode === "demo" &&
              item.walletId === data.id
          )
          .slice()
          .sort(
            (a, b) =>
              (Date.parse(b.createdAt) || 0) -
              (Date.parse(a.createdAt) || 0)
          )
          .slice(0, 5)
      : [];

  async function refreshWallet() {
    if (
      refreshLock.current ||
      busy ||
      !auth.online
    ) {
      return;
    }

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

      void ui.feedback(
        result?.success ? "success" : "error"
      );
    } catch {
      if (mounted.current) {
        setMessage("Wallet service unavailable.");
        void ui.feedback("error");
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

      {/* OFFLINE STATUS */}

      {!auth.online && (
        <Notice
          icon={WifiOff}
          title="Offline connection"
          color={ui.warning}
        >
          Some wallet services may be unavailable.
          Reconnect to refresh your account.
        </Notice>
      )}

      {/* PREMIUM GOLD WALLET CARD */}

      <section
        className="relative isolate overflow-hidden rounded-[32px] border p-6"
        style={{
          background: ui.dark
            ? "linear-gradient(135deg,#493617,#292318,#101113)"
            : "linear-gradient(135deg,#fff2bc,#f5e1ac,#ffffff)",
          borderColor: `${ui.gold}65`,
          boxShadow: `0 15px 45px ${ui.gold}12`,
        }}
      >
        <Wallet
          size={260}
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -right-12 opacity-[0.06]"
          style={{ color: ui.gold }}
        />

        <div className="relative space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="flex items-center gap-2 text-[10px] font-bold tracking-widest"
              style={{ color: ui.gold }}
            >
              <ChartCandlestick size={24} />
              SPL TRADEX PRO
            </div>

            <Status color={ui.warning}>
              DEMO WALLET
            </Status>
          </div>

          <div className="flex items-center justify-between">
            <div
              className="flex size-16 items-center justify-center rounded-[22px]"
              style={{
                background:
                  "linear-gradient(145deg,#fff0b0,#d4af37,#94651d)",
                color: "#17130b",
              }}
            >
              <Wallet size={32} />
            </div>

            <IconButton
              icon={ui.privacy ? EyeOff : Eye}
              title="Toggle balance privacy"
              pressed={ui.privacy}
              onClick={ui.togglePrivacyMode}
              gold={ui.gold}
            />
          </div>

          <div className="space-y-3">
            <p className="app-muted text-[11px] uppercase tracking-widest">
              Total Demo Balance
            </p>

            <p
              className="break-words text-4xl font-bold tabular-nums sm:text-5xl"
              style={{ color: ui.gold }}
            >
              {totalBalance}
            </p>

            {!ui.privacy && data && (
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
              background: `${ui.gold}08`,
              borderColor: `${ui.gold}30`,
            }}
          >
            <div className="min-w-0 space-y-2">
              <p className="app-muted text-[10px]">
                Available Demo Funds
              </p>

              <p
                className="break-words text-sm font-bold"
                style={{ color: ui.green }}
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
                style={{ color: ui.warning }}
              >
                {lockedBalance}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ShieldCheck
              size={18}
              style={{ color: ui.gold }}
            />

            <span className="app-muted text-[10px]">
              Verified account · Illustrative balances
            </span>
          </div>
        </div>
      </section>

      <Notice
        title="Demo financial environment"
        color={ui.warning}
      >
        Wallet balances and transactions are sample data.
        Real funds cannot be deposited, withdrawn,
        transferred or exchanged yet.
      </Notice>

      {/* QUICK ACTIONS */}

      <section className="space-y-4">
        <SectionHeader
          title="Quick Actions"
          description="Access your wallet service pages"
          gold={ui.gold}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {ACTIONS.map((action) => (
            <WalletAction
              key={action.title}
              action={action}
              ui={ui}
            />
          ))}
        </div>
      </section>

      {/* BALANCE OVERVIEW */}

      <section className="space-y-4">
        <SectionHeader
          title="Balance Overview"
          description="Detailed demo wallet breakdown"
          gold={ui.gold}
        />

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <BalanceTile
            icon={Wallet}
            title="Available Balance"
            value={availableBalance}
            description="Demo usable balance"
            color={ui.green}
            cardStyle={ui.cardStyle}
          />

          <BalanceTile
            icon={LockKeyhole}
            title="Locked Balance"
            value={lockedBalance}
            description="Demo reserved funds"
            color={ui.gold}
            cardStyle={ui.cardStyle}
          />

          <BalanceTile
            icon={ArrowDownLeft}
            title="Pending Deposits"
            value={pendingDeposits}
            description="Illustrative incoming funds"
            color={ui.warning}
            cardStyle={ui.cardStyle}
          />

          <BalanceTile
            icon={ArrowUpRight}
            title="Pending Withdrawals"
            value={pendingWithdrawals}
            description="Illustrative outgoing funds"
            color={ui.warning}
            cardStyle={ui.cardStyle}
          />
        </div>
      </section>

      {/* GLOBAL CURRENCY CENTER */}

      <section
        className="space-y-5 rounded-[26px] border p-5"
        style={ui.cardStyle}
      >
        <div className="flex items-center gap-3">
          <Globe
            size={28}
            style={{ color: ui.gold }}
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
          value={ui.preferences.currency || "USD"}
          color={ui.gold}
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
              ? ui.green
              : ui.warning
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

        <p className="app-muted text-[11px] leading-relaxed">
          Currency conversion is indicative and does not
          exchange actual wallet funds. Original currency
          is retained when conversion is unavailable.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            href="/settings"
            onClick={() =>
              void ui.feedback("navigation")
            }
            className="glass-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs"
          >
            <Settings size={17} />
            Currency Settings
          </Link>

          <Link
            href="/wallet/convert"
            onClick={() =>
              void ui.feedback("navigation")
            }
            className="gold-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs font-bold"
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
          description="Fiat and cryptocurrency overview"
          gold={ui.gold}
        />

        <div
          className="space-y-5 rounded-[26px] border p-5"
          style={ui.cardStyle}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex size-12 items-center justify-center rounded-2xl"
              style={{
                color: ui.gold,
                background: `${ui.gold}12`,
              }}
            >
              <CircleDollarSign size={26} />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <h3 className="text-sm font-bold">
                Fiat Wallet
              </h3>

              <p className="app-muted text-[10px]">
                {ledgerCurrency} · Demo balance
              </p>
            </div>

            <p
              className="break-words text-sm font-bold"
              style={{ color: ui.gold }}
            >
              {availableBalance}
            </p>
          </div>

          <div
            className="border-t pt-5"
            style={{
              borderColor: `${ui.gold}20`,
            }}
          >
            <div className="flex items-center gap-3">
              <div
                className="flex size-12 items-center justify-center rounded-2xl"
                style={{
                  color: ui.gold,
                  background: `${ui.gold}12`,
                }}
              >
                <Bitcoin size={26} />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="text-sm font-bold">
                  Cryptocurrency Wallet
                </h3>

                <p className="app-muted text-[10px]">
                  Custody integration required
                </p>
              </div>

              <LockKeyhole
                size={19}
                className="app-muted"
              />
            </div>
          </div>
        </div>
      </section>

      {/* FINANCIAL STATEMENTS SHORTCUT */}

      <motion.section
        initial={
          ui.animationsEnabled
            ? { opacity: 0, y: 8 }
            : false
        }
        animate={{ opacity: 1, y: 0 }}
        className="relative isolate overflow-hidden rounded-[28px] border p-5"
        style={{
          background: ui.dark
            ? "linear-gradient(135deg,#322719,#191a1d)"
            : "linear-gradient(135deg,#fff4d7,#ffffff)",
          borderColor: `${ui.gold}50`,
        }}
      >
        <FileText
          size={180}
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -right-10 opacity-[0.06]"
          style={{ color: ui.gold }}
        />

        <div className="relative space-y-5">
          <div className="flex items-center gap-3">
            <div
              className="flex size-14 items-center justify-center rounded-2xl"
              style={{
                background:
                  "linear-gradient(145deg,#fff0b0,#d4af37,#94651d)",
                color: "#17130b",
              }}
            >
              <FileText size={28} />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <h2 className="text-sm font-bold">
                Financial Statements
              </h2>

              <p className="app-muted text-[11px]">
                Advanced reporting center
              </p>
            </div>
          </div>

          <div
            className="space-y-4 rounded-2xl border p-4"
            style={{
              borderColor: `${ui.gold}25`,
              background: `${ui.gold}05`,
            }}
          >
            <DetailRow
              title="Statement preview"
              value="Available"
              color={ui.green}
            />

            <DetailRow
              title="Demo CSV export"
              value="Available"
              color={ui.green}
            />

            <DetailRow
              title="Custom date filters"
              value="Available"
              color={ui.green}
            />

            <DetailRow
              title="Official PDF statements"
              value="Not connected"
              color={ui.warning}
            />
          </div>

          <Link
            href="/wallet/statements"
            onClick={() =>
              void ui.feedback("navigation")
            }
            className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl text-xs font-bold"
          >
            <FileText size={20} />
            Open Statement Center
            <ChevronRight size={18} />
          </Link>

          <p className="app-muted text-[10px] leading-relaxed">
            Export illustrative transaction reports.
            Official financial documents require a
            verified financial ledger.
          </p>
        </div>
      </motion.section>

      {/* RECENT TRANSACTIONS */}

      <section className="space-y-4">
        <SectionHeader
          title="Recent Transactions"
          description="Latest demo financial records"
          gold={ui.gold}
        >
          <Link
            href="/wallet/transactions"
            onClick={() =>
              void ui.feedback("navigation")
            }
            className="flex shrink-0 items-center gap-1 text-[11px] font-semibold"
            style={{ color: ui.gold }}
          >
            View All
            <ChevronRight size={16} />
          </Link>
        </SectionHeader>

        {ui.privacy ? (
          <div
            className="space-y-4 rounded-[26px] border p-7 text-center"
            style={ui.cardStyle}
          >
            <EyeOff
              size={40}
              className="mx-auto"
              style={{ color: ui.gold }}
            />

            <h3 className="text-sm font-bold">
              Financial Privacy Enabled
            </h3>

            <p className="app-muted text-xs">
              Transaction records and amounts are hidden.
            </p>

            <button
              type="button"
              onClick={ui.togglePrivacyMode}
              className="glass-button min-h-11 rounded-xl px-5 text-xs"
            >
              Show Financial Records
            </button>
          </div>
        ) : wallet.loading ? (
          <div
            className="rounded-2xl border p-7 text-center"
            style={ui.cardStyle}
          >
            <LoaderCircle
              size={30}
              className="mx-auto motion-safe:animate-spin"
              style={{ color: ui.gold }}
            />
          </div>
        ) : recentTransactions.length ? (
          recentTransactions.map((transaction) => (
            <TransactionRow
              key={transaction.id}
              transaction={transaction}
              currency={currency}
              ui={ui}
            />
          ))
        ) : (
          <div
            className="space-y-3 rounded-[26px] border p-7 text-center"
            style={ui.cardStyle}
          >
            <Inbox
              size={40}
              className="mx-auto"
              style={{ color: ui.gold }}
            />

            <h3 className="text-sm font-bold">
              No Demo Records Available
            </h3>

            <p className="app-muted text-xs">
              Transaction records will appear here
              when available.
            </p>
          </div>
        )}

        <Link
          href="/wallet/transactions"
          onClick={() =>
            void ui.feedback("navigation")
          }
          className="glass-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs font-semibold"
        >
          <History size={19} />
          Complete Transaction History
          <ChevronRight size={17} />
        </Link>
      </section>

      {/* WALLET SERVICE DIRECTORY */}

      <section className="space-y-4">
        <SectionHeader
          title="Wallet Services"
          description="Complete financial service directory"
          gold={ui.gold}
        />

        {SERVICES.map((service) => (
          <ServiceCard
            key={service.title}
            service={service}
            ui={ui}
          />
        ))}
      </section>

      {/* FINANCIAL INFRASTRUCTURE */}

      <section
        className="space-y-5 rounded-[26px] border p-5"
        style={ui.cardStyle}
      >
        <div className="flex items-center gap-3">
          <Layers
            size={26}
            style={{ color: ui.gold }}
          />

          <h2 className="text-sm font-bold">
            Financial Infrastructure
          </h2>
        </div>

        <DetailRow
          title="Wallet environment"
          value="Demo"
          color={ui.warning}
        />

        <DetailRow
          title="Account authentication"
          value="Verified"
          color={ui.green}
        />

        <DetailRow
          title="Wallet service pages"
          value="Available"
          color={ui.green}
        />

        <DetailRow
          title="Financial database"
          value="Not connected"
        />

        <DetailRow
          title="Double-entry ledger"
          value="Not connected"
        />

        <DetailRow
          title="Payment processing"
          value="Disabled"
        />

        <DetailRow
          title="Real currency exchange"
          value="Disabled"
        />

        <DetailRow
          title="Official statements"
          value="Disabled"
        />

        <Notice
          icon={ShieldCheck}
          title="Financial execution protection"
          color={ui.gold}
        >
          Real financial operations remain disabled
          until the required backend, authorization,
          ledger and payment integrations are ready.
        </Notice>
      </section>

      {/* WALLET REFRESH */}

      <section
        className="space-y-4 rounded-[26px] border p-5"
        style={ui.cardStyle}
      >
        <DetailRow
          title="Last wallet refresh"
          value={formatDate(wallet.lastRefreshAt)}
        />

        <DetailRow
          title="Connection"
          value={auth.online ? "Online" : "Offline"}
          color={
            auth.online
              ? ui.green
              : ui.warning
          }
        />

        <button
          type="button"
          disabled={busy || !auth.online}
          onClick={refreshWallet}
          className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold disabled:opacity-40"
        >
          <RefreshCw
            size={19}
            className={
              busy
                ? "motion-safe:animate-spin"
                : ""
            }
          />

          {busy
            ? "Refreshing Wallet..."
            : "Refresh Demo Wallet"}
        </button>

        {message && (
          <p
            role="status"
            className="rounded-xl border p-3 text-xs"
            style={{
              color: ui.gold,
              borderColor: `${ui.gold}30`,
            }}
          >
            {message}
          </p>
        )}
      </section>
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

  const dark =
    preferences.theme === "dark";

  const privacy =
    preferences.privacyMode === true;

  const sound =
    preferences.sound === true;

  const gold =
    dark ? "#efc872" : "#94651d";

  const surface =
    dark ? "#191a1d" : "#ffffff";

  const ui = {
    dark,
    privacy,
    sound,
    gold,
    surface,
    preferences,
    animationsEnabled,
    feedback,
    togglePrivacyMode,

    text: dark ? "#f6f4ef" : "#17191f",
    green: dark ? "#4ade80" : "#15803d",
    red: dark ? "#f87171" : "#b91c1c",
    warning: dark ? "#fbbf24" : "#b45309",

    cardStyle: {
      background: surface,
      borderColor: `${gold}30`,
      boxShadow: dark
        ? "0 8px 30px rgba(0,0,0,.18)"
        : "0 8px 30px rgba(148,101,29,.06)",
    },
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
            style={{ color: gold }}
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
          title="Verified account required"
          color={ui.warning}
        >
          Complete account authentication to access
          your wallet and financial services.
        </Notice>

        <Link
          href={requiredRoute}
          className="gold-button flex min-h-12 items-center justify-center rounded-xl text-xs font-bold"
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
          style={{ color: gold }}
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

        {/* PREMIUM AMBIENT BACKGROUND */}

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
                href="/"
                aria-label="Return to dashboard"
                onClick={() =>
                  void feedback("navigation")
                }
                className="glass-button flex size-11 items-center justify-center rounded-xl"
              >
                <ArrowLeft size={21} />
              </Link>

              <div>
                <h1 className="text-xl font-bold">
                  My Wallet
                </h1>

                <p className="app-muted text-[11px]">
                  Premium Financial Center
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <IconButton
                icon={privacy ? EyeOff : Eye}
                title="Toggle financial privacy"
                pressed={privacy}
                onClick={togglePrivacyMode}
                gold={gold}
              />

              <IconButton
                icon={dark ? Sun : Moon}
                title="Change theme"
                onClick={() => {
                  toggleTheme();
                  void feedback("click");
                }}
                gold={gold}
              />

              <IconButton
                icon={sound ? Volume2 : VolumeX}
                title="Toggle sound"
                pressed={sound}
                onClick={() => setSound(!sound)}
                gold={gold}
              />
            </div>
          </header>

          {/* WALLET WORKSPACE */}

          <WalletWorkspace
            key={auth.userId}
            auth={auth}
            wallet={wallet}
            currency={currency}
            ui={ui}
          />

          {/* PREMIUM FOOTER */}

          <footer className="space-y-3 py-6 text-center">
            <Wallet
              size={34}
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
              Advanced Premium Financial Center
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

// END — SPL TRADEX PRO
// ADVANCED PREMIUM WALLET V2.1

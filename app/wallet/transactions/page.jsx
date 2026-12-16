
"use client";

// SPL TRADEX PRO
// ADVANCED TRANSACTION HISTORY V2.1
// FINANCIAL STATEMENTS INTEGRATION

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import Decimal from "decimal.js";
import { motion, MotionConfig } from "motion/react";

import {
  ArrowLeft,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Wallet,
  Receipt,
  Search,
  SlidersHorizontal,
  CalendarDays,
  ChevronRight,
  ChevronLeft,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  LockKeyhole,
  CheckCircle2,
  Clock3,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  FileText,
  LoaderCircle,
  ChartCandlestick,
  Inbox,
  X,
  Download,
  WifiOff,
} from "lucide-react";

import { useWallet } from "@/context/WalletContext";
import { useAuth } from "@/context/AuthContext";
import { useCurrency } from "@/context/CurrencyContext";
import { useAppPreferences } from "@/context/AppPreferencesContext";

const CONFIG = Object.freeze({
  version: "2.1",
  pageSize: 10,
  statementsReady: true,
  transactionDetailsReady: true,
  realTransactionsEnabled: false,
  officialStatementsEnabled: false,
});

const INITIAL_FILTERS = {
  search: "",
  type: "all",
  status: "all",
  sort: "newest",
  startDate: "",
  endDate: "",
};

const PENDING = [
  "created",
  "pending",
  "under_review",
  "approved",
  "processing",
];

const FAILED = [
  "failed",
  "rejected",
  "cancelled",
];

const TYPES = [
  ["all", "All"],
  ["deposit", "Deposits"],
  ["withdrawal", "Withdrawals"],
  ["transfer", "Transfers"],
  ["conversion", "Conversions"],
  ["trade", "Trading"],
  ["fee", "Fees"],
  ["refund", "Refunds"],
  ["adjustment", "Adjustments"],
];

function label(value) {
  return String(value || "Unavailable")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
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

function formatMoney(value, currency) {
  if (value == null || value === "" || !currency) {
    return "Unavailable";
  }

  try {
    const amount = new Decimal(value);

    if (!amount.isFinite()) {
      return "Unavailable";
    }

    const digits = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    }).resolvedOptions().maximumFractionDigits;

    const fixed = amount.toFixed(digits);
    const parts = fixed.split(".");

    parts[0] = parts[0].replace(
      /\B(?=(\d{3})+(?!\d))/g,
      ","
    );

    return `${currency} ${parts.join(".")}`;
  } catch {
    return "Unavailable";
  }
}

function matchesType(transaction, type) {
  if (type === "all") return true;

  if (type === "transfer") {
    return [
      "transfer",
      "transfer_in",
      "transfer_out",
    ].includes(transaction.type);
  }

  if (type === "trade") {
    return [
      "trade",
      "trade_buy",
      "trade_sell",
    ].includes(transaction.type);
  }

  return transaction.type === type;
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
  gold,
}) {
  return (
    <button
      type="button"
      aria-label={title}
      aria-pressed={pressed}
      title={title}
      onClick={onClick}
      className="glass-button flex size-10 items-center justify-center rounded-xl"
      style={{ color: gold }}
    >
      <Icon size={19} />
    </button>
  );
}

function StatCard({
  icon: Icon,
  title,
  value,
  color,
  cardStyle,
}) {
  return (
    <div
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
        <Icon size={23} />
      </div>

      <p className="app-muted text-[11px]">
        {title}
      </p>

      <p
        className="break-words text-2xl font-bold tabular-nums"
        style={{ color }}
      >
        {value}
      </p>
    </div>
  );
}

function TransactionCard({
  transaction,
  currency,
  ui,
  expanded,
  onToggle,
}) {
  const {
    colors,
    cardStyle,
    animationsEnabled,
    feedback,
  } = ui;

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

  const amountColor = credit
    ? colors.green
    : debit
      ? colors.red
      : colors.gold;

  const statusColor =
    transaction.status === "completed"
      ? colors.green
      : FAILED.includes(transaction.status)
        ? colors.red
        : colors.warning;

  const validId =
    typeof transaction.id === "string" &&
    /^[a-zA-Z0-9_-]{1,128}$/.test(transaction.id);

  const amount = formatMoney(
    transaction.amount,
    transaction.currency
  );

  let convertedAmount = null;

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
      convertedAmount = result.formatted;
    }
  } catch {
    convertedAmount = null;
  }

  return (
    <motion.article
      initial={
        animationsEnabled
          ? { opacity: 0, y: 6 }
          : false
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: animationsEnabled ? 0.2 : 0,
      }}
      className="overflow-hidden rounded-[24px] border"
      style={cardStyle}
    >
      <div className="flex items-center gap-3 p-4">
        <div
          className="flex size-12 shrink-0 items-center justify-center rounded-2xl border"
          style={{
            color: amountColor,
            background: `${amountColor}10`,
            borderColor: `${amountColor}25`,
          }}
        >
          <Icon size={25} />
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <h3 className="text-sm font-bold">
            {label(transaction.type)}
          </h3>

          <p className="app-muted text-[10px]">
            {formatDate(transaction.createdAt)}
          </p>

          <span
            className="inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold"
            style={{
              color: statusColor,
              background: `${statusColor}10`,
              borderColor: `${statusColor}30`,
            }}
          >
            {label(transaction.status)}
          </span>
        </div>

        <div className="min-w-0 space-y-2 text-right">
          <p
            className="break-all text-sm font-bold tabular-nums"
            style={{ color: amountColor }}
          >
            {amount}
          </p>

          {convertedAmount && (
            <p className="app-muted text-[10px]">
              ≈ {convertedAmount}
            </p>
          )}

          <p className="app-muted text-[10px]">
            Demo record
          </p>
        </div>
      </div>

      {/* TRANSACTION ACTIONS */}

      <div
        className="grid grid-cols-2 gap-3 border-t p-3"
        style={{
          borderColor: `${colors.gold}20`,
        }}
      >
        <button
          type="button"
          aria-expanded={expanded}
          onClick={onToggle}
          className="glass-button flex min-h-11 items-center justify-center gap-2 rounded-xl text-[11px]"
        >
          <Receipt size={16} />

          {expanded
            ? "Hide Preview"
            : "Quick Preview"}
        </button>

        {validId && CONFIG.transactionDetailsReady ? (
          <Link
            href={`/wallet/transactions/${encodeURIComponent(transaction.id)}`}
            onClick={() => void feedback("navigation")}
            className="gold-button flex min-h-11 items-center justify-center gap-2 rounded-xl text-[11px] font-bold"
          >
            Full Details
            <ChevronRight size={16} />
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className="glass-button flex min-h-11 items-center justify-center gap-2 rounded-xl text-[11px] opacity-40"
          >
            <LockKeyhole size={15} />
            Full Details
          </button>
        )}
      </div>

      {/* QUICK TRANSACTION PREVIEW */}

      {expanded && (
        <motion.div
          initial={
            animationsEnabled
              ? { opacity: 0 }
              : false
          }
          animate={{ opacity: 1 }}
          className="space-y-4 border-t p-5"
          style={{
            borderColor: `${colors.gold}25`,
          }}
        >
          <DetailRow
            title="Reference"
            value={transaction.reference}
          />

          <DetailRow
            title="Transaction ID"
            value={transaction.id}
          />

          <DetailRow
            title="Original currency"
            value={transaction.currency}
          />

          <DetailRow
            title="Transaction amount"
            value={amount}
          />

          <DetailRow
            title="Transaction fee"
            value={formatMoney(
              transaction.fee,
              transaction.currency
            )}
          />

          <DetailRow
            title="Payment method"
            value={label(transaction.method)}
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
            title="Financial verification"
            value="Demo only"
            color={colors.warning}
          />
        </motion.div>
      )}
    </motion.article>
  );
}

function StatementShortcut({ ui }) {
  const {
    colors,
    dark,
    animationsEnabled,
    feedback,
  } = ui;

  return (
    <motion.section
      initial={
        animationsEnabled
          ? { opacity: 0, y: 8 }
          : false
      }
      animate={{ opacity: 1, y: 0 }}
      className="relative isolate overflow-hidden rounded-[28px] border p-5"
      style={{
        background: dark
          ? "linear-gradient(135deg,#382b18,#191a1d)"
          : "linear-gradient(135deg,#fff1c7,#ffffff)",
        borderColor: `${colors.gold}50`,
        boxShadow: `0 12px 35px ${colors.gold}10`,
      }}
    >
      <FileText
        size={190}
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-12 -right-10 opacity-[0.06]"
        style={{ color: colors.gold }}
      />

      <div className="relative space-y-5">
        <div className="flex items-center gap-3">
          <div
            className="flex size-14 shrink-0 items-center justify-center rounded-2xl"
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
              Premium reporting and export center
            </p>
          </div>
        </div>

        <div
          className="space-y-4 rounded-2xl border p-4"
          style={{
            background: `${colors.gold}06`,
            borderColor: `${colors.gold}25`,
          }}
        >
          <DetailRow
            title="Statement generation"
            value="Demo"
            color={colors.gold}
          />

          <DetailRow
            title="Custom reporting period"
            value="Supported"
            color={colors.green}
          />

          <DetailRow
            title="Transaction filters"
            value="Supported"
            color={colors.green}
          />

          <DetailRow
            title="Statement preview"
            value="Supported"
            color={colors.green}
          />

          <DetailRow
            title="CSV export"
            value="Demo records"
            color={colors.gold}
          />

          <DetailRow
            title="Official financial documents"
            value="Unavailable"
            color={colors.warning}
          />
        </div>

        {CONFIG.statementsReady ? (
          <Link
            href="/wallet/statements"
            onClick={() => void feedback("navigation")}
            className="gold-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl text-xs font-bold"
          >
            <Download size={20} />
            Open Financial Statements
            <ChevronRight size={18} />
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs opacity-40"
          >
            <LockKeyhole size={18} />
            Statement Center Unavailable
          </button>
        )}

        <p className="app-muted text-[11px] leading-relaxed">
          Configure reporting dates and export illustrative
          transaction records. Official financial statements
          require verified ledger and backend integration.
        </p>
      </div>
    </motion.section>
  );
}

function HistoryWorkspace({
  wallet,
  currency,
  auth,
  ui,
}) {
  const {
    colors,
    cardStyle,
    feedback,
  } = ui;

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [page, setPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState("");

  const refreshLock = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const records = useMemo(() => {
    if (
      wallet.isDemo !== true ||
      !wallet.wallet?.id ||
      !Array.isArray(wallet.transactions)
    ) {
      return [];
    }

    return wallet.transactions.filter(
      (item) =>
        item.mode === "demo" &&
        item.walletId === wallet.wallet.id
    );
  }, [
    wallet.isDemo,
    wallet.wallet?.id,
    wallet.transactions,
  ]);

  const invalidDates = Boolean(
    (
      filters.startDate &&
      !Number.isFinite(Date.parse(filters.startDate))
    ) ||
    (
      filters.endDate &&
      !Number.isFinite(Date.parse(filters.endDate))
    ) ||
    (
      filters.startDate &&
      filters.endDate &&
      filters.startDate > filters.endDate
    )
  );

  const filtered = useMemo(() => {
    if (invalidDates) return [];

    const query = filters.search.trim().toLowerCase();

    return records
      .filter((item) => {
        if (!matchesType(item, filters.type)) {
          return false;
        }

        if (
          filters.status !== "all" &&
          item.status !== filters.status
        ) {
          return false;
        }

        const date = Date.parse(item.createdAt);

        if (
          (filters.startDate || filters.endDate) &&
          !Number.isFinite(date)
        ) {
          return false;
        }

        if (
          filters.startDate &&
          date < Date.parse(
            `${filters.startDate}T00:00:00Z`
          )
        ) {
          return false;
        }

        if (
          filters.endDate &&
          date >= Date.parse(
            `${filters.endDate}T00:00:00Z`
          ) + 86400000
        ) {
          return false;
        }

        if (query) {
          const searchable = [
            item.id,
            item.reference,
            item.type,
            item.status,
            item.currency,
            item.method,
            label(item.type),
            label(item.status),
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

          if (!searchable.includes(query)) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        const difference =
          (Date.parse(b.createdAt) || 0) -
          (Date.parse(a.createdAt) || 0);

        return filters.sort === "oldest"
          ? -difference
          : difference;
      });
  }, [
    records,
    filters,
    invalidDates,
  ]);

  const statuses = [
    "all",
    ...new Set(
      records.map((item) => item.status).filter(Boolean)
    ),
  ];

  const completedCount = records.filter(
    (item) => item.status === "completed"
  ).length;

  const pendingCount = records.filter(
    (item) => PENDING.includes(item.status)
  ).length;

  const failedCount = records.filter(
    (item) => FAILED.includes(item.status)
  ).length;

  const pageCount = Math.max(
    1,
    Math.ceil(filtered.length / CONFIG.pageSize)
  );

  const currentPage = Math.min(page, pageCount);

  const visibleRecords = filtered.slice(
    (currentPage - 1) * CONFIG.pageSize,
    currentPage * CONFIG.pageSize
  );

  const activeFilterCount = [
    Boolean(filters.search.trim()),
    filters.type !== "all",
    filters.status !== "all",
    filters.sort !== "newest",
    Boolean(filters.startDate),
    Boolean(filters.endDate),
  ].filter(Boolean).length;

  const busy =
    refreshing ||
    wallet.refreshing ||
    wallet.loading ||
    auth.isBusy ||
    auth.isVerifying;

  function updateFilter(key, value) {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));

    setPage(1);
    setExpanded(null);
  }

  function resetFilters() {
    setFilters(INITIAL_FILTERS);
    setPage(1);
    setExpanded(null);
    setMessage("");

    void feedback("click");
  }

  async function refreshHistory() {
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
          ? "Demo history refreshed successfully."
          : "Unable to refresh transaction history."
      );

      void feedback(
        result?.success ? "success" : "error"
      );
    } catch {
      if (mounted.current) {
        setMessage("Transaction service unavailable.");
        void feedback("error");
      }
    } finally {
      refreshLock.current = false;

      if (mounted.current) {
        setRefreshing(false);
      }
    }
  }

  const inputStyle = {
    background: colors.surface,
    borderColor: `${colors.gold}30`,
    color: colors.text,
  };

  const inputClass =
    "min-h-12 w-full rounded-xl border p-3 text-xs outline-none";

  return (
    <div className="space-y-6">

      {/* OFFLINE CONNECTION STATUS */}

      {!auth.online && (
        <Notice
          icon={WifiOff}
          title="Offline connection"
          color={colors.warning}
        >
          Reconnect to refresh transaction history.
          Currently available demo records may still
          be displayed.
        </Notice>
      )}

      {/* PREMIUM HISTORY SUMMARY */}

      <section
        className="relative isolate overflow-hidden rounded-[30px] border p-6"
        style={{
          background: ui.dark
            ? "linear-gradient(135deg,#3b2d16,#211d16,#101113)"
            : "linear-gradient(135deg,#fff0b8,#f9e8bd,#ffffff)",
          borderColor: `${colors.gold}55`,
          boxShadow: `0 15px 45px ${colors.gold}12`,
        }}
      >
        <Receipt
          size={220}
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 -right-12 opacity-[0.07]"
          style={{ color: colors.gold }}
        />

        <div className="relative space-y-5">
          <div
            className="flex items-center gap-2 text-[10px] font-bold tracking-widest"
            style={{ color: colors.gold }}
          >
            <ChartCandlestick size={24} />
            SPL TRADEX PRO
          </div>

          <div
            className="flex size-16 items-center justify-center rounded-[22px]"
            style={{
              background:
                "linear-gradient(145deg,#fff0b0,#d4af37,#94651d)",
              color: "#17130b",
            }}
          >
            <Receipt size={32} />
          </div>

          <h2 className="text-xl font-bold">
            Financial Transaction History
          </h2>

          <p className="app-muted text-xs leading-relaxed">
            Review, search and manage your illustrative
            financial transaction records.
          </p>

          <p
            className="text-4xl font-bold tabular-nums"
            style={{ color: colors.gold }}
          >
            {records.length}
          </p>

          <p className="app-muted text-[11px]">
            Total demo transactions
          </p>

          <span
            className="inline-flex rounded-full border px-3 py-1.5 text-[10px] font-bold"
            style={{
              color: colors.warning,
              borderColor: `${colors.warning}40`,
            }}
          >
            DEMO FINANCIAL RECORDS
          </span>

          <div
            className="space-y-4 rounded-2xl border p-4"
            style={{
              background: `${colors.gold}08`,
              borderColor: `${colors.gold}25`,
            }}
          >
            <DetailRow
              title="Account authentication"
              value="Verified"
              color={colors.green}
            />

            <DetailRow
              title="Display currency"
              value={currency.activeCurrency || "Unavailable"}
              color={colors.gold}
            />

            <DetailRow
              title="Financial environment"
              value="Demo"
              color={colors.warning}
            />
          </div>
        </div>
      </section>

      <Notice
        title="Demo financial environment"
        color={colors.warning}
      >
        These records are illustrative. They do not
        represent actual payments or verified financial
        activity. Converted amounts are indicative.
      </Notice>

      {/* TRANSACTION STATISTICS */}

      <section className="space-y-4">
        <h2
          className="text-xs font-bold uppercase tracking-widest"
          style={{ color: colors.gold }}
        >
          Transaction Overview
        </h2>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            icon={Receipt}
            title="Total Records"
            value={records.length}
            color={colors.gold}
            cardStyle={cardStyle}
          />

          <StatCard
            icon={CheckCircle2}
            title="Completed"
            value={completedCount}
            color={colors.green}
            cardStyle={cardStyle}
          />

          <StatCard
            icon={Clock3}
            title="Pending"
            value={pendingCount}
            color={colors.warning}
            cardStyle={cardStyle}
          />

          <StatCard
            icon={ShieldAlert}
            title="Unsuccessful"
            value={failedCount}
            color={colors.red}
            cardStyle={cardStyle}
          />
        </div>
      </section>

      {/* SEARCH AND ADVANCED FILTERS */}

      <section
        className="space-y-5 rounded-[26px] border p-5"
        style={cardStyle}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-sm font-bold">
              Search & Filters
            </h2>

            <p className="app-muted text-[10px]">
              {activeFilterCount} active filters
            </p>
          </div>

          <button
            type="button"
            aria-expanded={showFilters}
            onClick={() => {
              setShowFilters((previous) => !previous);
              void feedback("click");
            }}
            className="glass-button flex items-center gap-2 rounded-xl px-3 py-2 text-xs"
            style={{ color: colors.gold }}
          >
            <SlidersHorizontal size={17} />
            Filters
          </button>
        </div>

        <div
          className="flex items-center gap-3 rounded-xl border p-3"
          style={inputStyle}
        >
          <Search
            size={20}
            className="shrink-0"
            style={{ color: colors.gold }}
          />

          <input
            type="search"
            aria-label="Search transactions"
            maxLength={150}
            value={filters.search}
            onChange={(event) =>
              updateFilter(
                "search",
                event.target.value
              )
            }
            placeholder="Search transaction or reference..."
            className="min-w-0 flex-1 bg-transparent text-xs outline-none"
          />

          {filters.search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => updateFilter("search", "")}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* TRANSACTION TYPE FILTER */}

        <div className="flex gap-2 overflow-x-auto pb-2">
          {TYPES.map(([value, title]) => (
            <motion.button
              key={value}
              type="button"
              aria-pressed={filters.type === value}
              whileTap={
                ui.animationsEnabled
                  ? { scale: 0.97 }
                  : undefined
              }
              onClick={() => {
                updateFilter("type", value);
                void feedback("click");
              }}
              className="shrink-0 rounded-xl border px-4 py-3 text-[11px] font-semibold"
              style={{
                color:
                  filters.type === value
                    ? colors.gold
                    : colors.text,
                background:
                  filters.type === value
                    ? `${colors.gold}15`
                    : "transparent",
                borderColor:
                  filters.type === value
                    ? colors.gold
                    : `${colors.gold}25`,
              }}
            >
              {title}
            </motion.button>
          ))}
        </div>

        {/* ADVANCED FILTER PANEL */}

        {showFilters && (
          <motion.div
            initial={
              ui.animationsEnabled
                ? { opacity: 0, y: -4 }
                : false
            }
            animate={{ opacity: 1, y: 0 }}
            className="grid gap-4 sm:grid-cols-2"
          >
            <label className="space-y-2">
              <span className="app-muted text-xs">
                Transaction Status
              </span>

              <select
                value={filters.status}
                onChange={(event) =>
                  updateFilter(
                    "status",
                    event.target.value
                  )
                }
                className={inputClass}
                style={inputStyle}
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status === "all"
                      ? "All Statuses"
                      : label(status)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2">
              <span className="app-muted text-xs">
                Sort Transactions
              </span>

              <select
                value={filters.sort}
                onChange={(event) =>
                  updateFilter(
                    "sort",
                    event.target.value
                  )
                }
                className={inputClass}
                style={inputStyle}
              >
                <option value="newest">
                  Newest First
                </option>

                <option value="oldest">
                  Oldest First
                </option>
              </select>
            </label>

            <label className="space-y-2">
              <span className="app-muted flex items-center gap-2 text-xs">
                <CalendarDays size={15} />
                Start Date (UTC)
              </span>

              <input
                type="date"
                value={filters.startDate}
                max={filters.endDate || undefined}
                onChange={(event) =>
                  updateFilter(
                    "startDate",
                    event.target.value
                  )
                }
                className={inputClass}
                style={inputStyle}
              />
            </label>

            <label className="space-y-2">
              <span className="app-muted flex items-center gap-2 text-xs">
                <CalendarDays size={15} />
                End Date (UTC)
              </span>

              <input
                type="date"
                value={filters.endDate}
                min={filters.startDate || undefined}
                onChange={(event) =>
                  updateFilter(
                    "endDate",
                    event.target.value
                  )
                }
                className={inputClass}
                style={inputStyle}
              />
            </label>
          </motion.div>
        )}

        {invalidDates && (
          <p
            role="alert"
            className="text-xs"
            style={{ color: colors.red }}
          >
            Select a valid transaction date range.
          </p>
        )}

        <button
          type="button"
          onClick={resetFilters}
          className="glass-button flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-xs"
        >
          <RefreshCw size={16} />
          Reset All Filters
        </button>
      </section>

      {/* TRANSACTION LIST */}

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-sm font-bold">
              Transaction Records
            </h2>

            <p className="app-muted text-[10px]">
              Open a transaction to review its details
            </p>
          </div>

          <span
            className="shrink-0 text-xs font-semibold"
            style={{ color: colors.gold }}
          >
            {filtered.length} records
          </span>
        </div>

        {wallet.loading ? (
          <div
            className="space-y-3 rounded-2xl border p-8 text-center"
            style={cardStyle}
          >
            <LoaderCircle
              size={30}
              className="mx-auto motion-safe:animate-spin"
              style={{ color: colors.gold }}
            />

            <p className="app-muted text-xs">
              Loading demo transactions...
            </p>
          </div>
        ) : visibleRecords.length > 0 ? (
          visibleRecords.map((transaction) => (
            <TransactionCard
              key={transaction.id}
              transaction={transaction}
              currency={currency}
              ui={ui}
              expanded={expanded === transaction.id}
              onToggle={() => {
                setExpanded((previous) =>
                  previous === transaction.id
                    ? null
                    : transaction.id
                );

                void feedback("click");
              }}
            />
          ))
        ) : (
          <div
            className="space-y-4 rounded-[26px] border p-8 text-center"
            style={cardStyle}
          >
            <Inbox
              size={45}
              className="mx-auto"
              style={{ color: colors.gold }}
            />

            <h3 className="text-sm font-bold">
              No Matching Transactions
            </h3>

            <p className="app-muted text-xs">
              Change your search or reset the filters.
            </p>

            <button
              type="button"
              onClick={resetFilters}
              className="glass-button min-h-11 rounded-xl px-5 text-xs"
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* PAGINATION */}

        {filtered.length > 0 && (
          <div
            className="space-y-3 rounded-2xl border p-3"
            style={cardStyle}
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                aria-label="Previous page"
                disabled={currentPage <= 1}
                onClick={() => {
                  setPage(currentPage - 1);
                  setExpanded(null);
                  void feedback("click");
                }}
                className="glass-button flex size-10 items-center justify-center rounded-xl disabled:opacity-30"
              >
                <ChevronLeft size={19} />
              </button>

              <span className="app-muted text-xs">
                Page {currentPage} of {pageCount}
              </span>

              <button
                type="button"
                aria-label="Next page"
                disabled={currentPage >= pageCount}
                onClick={() => {
                  setPage(currentPage + 1);
                  setExpanded(null);
                  void feedback("click");
                }}
                className="glass-button flex size-10 items-center justify-center rounded-xl disabled:opacity-30"
              >
                <ChevronRight size={19} />
              </button>
            </div>

            <p className="app-muted text-center text-[10px]">
              Showing{" "}
              {(currentPage - 1) * CONFIG.pageSize + 1}
              {" – "}
              {Math.min(
                currentPage * CONFIG.pageSize,
                filtered.length
              )}
              {" of "}
              {filtered.length} records
            </p>
          </div>
        )}
      </section>

      {/* FINANCIAL STATEMENTS INTEGRATION */}

      <StatementShortcut ui={ui} />

      {/* CURRENCY INFORMATION */}

      <section
        className="space-y-4 rounded-[26px] border p-5"
        style={cardStyle}
      >
        <div className="flex items-center gap-3">
          <ArrowLeftRight
            size={25}
            style={{ color: colors.gold }}
          />

          <h2 className="text-sm font-bold">
            Currency Information
          </h2>
        </div>

        <DetailRow
          title="Preferred display currency"
          value={currency.activeCurrency || "Unavailable"}
          color={colors.gold}
        />

        <DetailRow
          title="Exchange rate status"
          value={
            !currency.hasUsableRates
              ? "Unavailable"
              : currency.isSample
                ? "Sample rates"
                : currency.isStale
                  ? "Stale indicative rates"
                  : currency.isLive
                    ? "Live indicative rates"
                    : "Indicative rates"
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
          Original transaction amounts remain unchanged.
          Converted amounts are display estimates only
          and do not represent currency exchanges.
        </p>

        <Link
          href="/settings"
          onClick={() => void feedback("navigation")}
          className="glass-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs"
        >
          Currency Settings
          <ChevronRight size={17} />
        </Link>
      </section>

      {/* REFRESH HISTORY */}

      <section
        className="space-y-4 rounded-[26px] border p-5"
        style={cardStyle}
      >
        <DetailRow
          title="Last wallet refresh"
          value={formatDate(wallet.lastRefreshAt)}
        />

        <DetailRow
          title="Connection status"
          value={auth.online ? "Online" : "Offline"}
          color={
            auth.online
              ? colors.green
              : colors.warning
          }
        />

        <button
          type="button"
          disabled={busy || !auth.online}
          onClick={refreshHistory}
          className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold disabled:opacity-40"
        >
          <RefreshCw
            size={18}
            className={
              refreshing || wallet.refreshing
                ? "motion-safe:animate-spin"
                : ""
            }
          />

          {refreshing || wallet.refreshing
            ? "Refreshing History..."
            : "Refresh Demo History"}
        </button>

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
      </section>
    </div>
  );
}

export default function TransactionHistoryPage() {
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
    text: dark ? "#f6f4ef" : "#17191f",
  };

  const cardStyle = {
    background: colors.surface,
    borderColor: `${colors.gold}30`,
    boxShadow: dark
      ? "0 8px 30px rgba(0,0,0,.18)"
      : "0 8px 30px rgba(148,101,29,.06)",
  };

  const ui = {
    dark,
    colors,
    cardStyle,
    animationsEnabled,
    feedback,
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

  /* ACCOUNT INITIALIZATION */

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
            Loading Transaction History
          </h1>

          <p className="app-muted text-xs">
            Verifying account session...
          </p>
        </div>
      </main>
    );
  }

  /* ACCOUNT AUTHENTICATION GATE */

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
          color={colors.warning}
        >
          Complete account verification to access
          your transaction history.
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

  /* WALLET INITIALIZATION */

  if (!wallet.ready) {
    return (
      <main className="app-page space-y-4 p-10 text-center">
        <LoaderCircle
          size={32}
          className="mx-auto motion-safe:animate-spin"
          style={{ color: colors.gold }}
        />

        <p className="app-muted text-xs">
          Preparing transaction records...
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

          {/* PREMIUM HEADER */}

          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                href="/wallet"
                aria-label="Return to wallet"
                onClick={() => void feedback("navigation")}
                className="glass-button flex size-11 items-center justify-center rounded-xl"
              >
                <ArrowLeft size={21} />
              </Link>

              <div>
                <h1 className="text-xl font-bold">
                  Transactions
                </h1>

                <p className="app-muted text-[11px]">
                  Premium Financial History
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <IconButton
                icon={privacy ? EyeOff : Eye}
                title="Toggle financial privacy"
                pressed={privacy}
                onClick={togglePrivacyMode}
                gold={colors.gold}
              />

              <IconButton
                icon={dark ? Sun : Moon}
                title="Change theme"
                onClick={() => {
                  toggleTheme();
                  void feedback("click");
                }}
                gold={colors.gold}
              />

              <IconButton
                icon={sound ? Volume2 : VolumeX}
                title="Toggle sound"
                pressed={sound}
                onClick={() => setSound(!sound)}
                gold={colors.gold}
              />
            </div>
          </header>

          {/* FINANCIAL PRIVACY PROTECTION */}

          {privacy ? (
            <section
              className="space-y-5 rounded-[26px] border p-8 text-center"
              style={cardStyle}
            >
              <EyeOff
                size={45}
                className="mx-auto"
                style={{ color: colors.gold }}
              />

              <h2 className="text-sm font-bold">
                Financial Privacy Enabled
              </h2>

              <p className="app-muted text-xs leading-relaxed">
                Transaction records, amounts, identifiers,
                statistics, statement shortcuts and search
                information are hidden.
              </p>

              <button
                type="button"
                onClick={togglePrivacyMode}
                className="gold-button min-h-12 w-full rounded-xl text-xs font-bold"
              >
                Show Transaction History
              </button>
            </section>
          ) : (
            <HistoryWorkspace
              key={auth.userId}
              wallet={wallet}
              currency={currency}
              auth={auth}
              ui={ui}
            />
          )}

          {/* FINANCIAL SECURITY CENTER */}

          <section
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
                <ShieldCheck size={26} />
              </div>

              <div className="space-y-1">
                <h2 className="text-sm font-bold">
                  Transaction Security
                </h2>

                <p className="app-muted text-[10px]">
                  Financial protection and verification
                </p>
              </div>
            </div>

            <DetailRow
              title="Account authentication"
              value="Verified"
              color={colors.green}
            />

            <DetailRow
              title="Transaction details"
              value="Demo navigation enabled"
              color={colors.gold}
            />

            <DetailRow
              title="Financial statements"
              value="Demo navigation enabled"
              color={colors.gold}
            />

            <DetailRow
              title="Financial ledger"
              value="Not connected"
            />

            <DetailRow
              title="Payment reconciliation"
              value="Unavailable"
            />

            <DetailRow
              title="Verified financial audit trail"
              value="Unavailable"
            />

            <DetailRow
              title="Real financial execution"
              value="Disabled"
              color={colors.warning}
            />

            <Notice
              icon={ShieldCheck}
              title="Financial execution protection"
              color={colors.gold}
            >
              Real transactions and official financial
              documents remain disabled until the
              required financial database, authorization,
              reconciliation and provider integrations
              are implemented and verified.
            </Notice>

            <Link
              href="/profile/security"
              onClick={() => void feedback("navigation")}
              className="glass-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs"
            >
              <ShieldCheck size={18} />
              Open Security Center
              <ChevronRight size={16} />
            </Link>
          </section>

          {/* RETURN TO WALLET */}

          <Link
            href="/wallet"
            onClick={() => void feedback("navigation")}
            className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl text-sm font-bold"
          >
            <Wallet size={21} />
            Return to Wallet
          </Link>

          {/* PREMIUM FOOTER */}

          <footer className="space-y-3 py-6 text-center">
            <Receipt
              size={34}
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
              Advanced Financial History Center
            </p>

            <p className="app-muted text-[10px]">
              Transaction History V{CONFIG.version}
              {" · Demo Mode"}
            </p>
          </footer>
        </motion.div>
      </main>
    </MotionConfig>
  );
}

// END — SPL TRADEX PRO
// ADVANCED TRANSACTION HISTORY V2.1

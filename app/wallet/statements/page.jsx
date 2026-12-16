
"use client";

// SPL TRADEX PRO
// FINANCIAL STATEMENTS CENTER V1.0

import { useState, useMemo } from "react";
import Link from "next/link";
import Decimal from "decimal.js";
import { motion, MotionConfig } from "motion/react";

import {
  ArrowLeft,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  FileText,
  CalendarDays,
  Download,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  ShieldCheck,
  ShieldAlert,
  LockKeyhole,
  ChevronRight,
  Receipt,
  LoaderCircle,
  ChartCandlestick,
  RefreshCw,
  CheckCircle2,
  Inbox,
  ListFilter,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useWallet } from "@/context/WalletContext";
import { useAppPreferences } from "@/context/AppPreferencesContext";

const PERIODS = [
  ["all", "All Time"],
  ["7", "Last 7 Days"],
  ["30", "Last 30 Days"],
  ["90", "Last 90 Days"],
  ["custom", "Custom Range"],
];

const INITIAL_FILTERS = {
  period: "all",
  start: "",
  end: "",
  type: "all",
  status: "all",
};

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

function money(value, currency) {
  try {
    const amount = new Decimal(value);

    if (!amount.isFinite()) return "Unavailable";

    return `${currency} ${amount.toFixed(2)}`;
  } catch {
    return "Unavailable";
  }
}

function sumAmounts(records) {
  try {
    return records.reduce((total, item) => {
      const amount = new Decimal(item.amount);

      if (!amount.isFinite() || amount.isNegative()) {
        throw new Error("Invalid amount");
      }

      return total.plus(amount);
    }, new Decimal(0)).toFixed(2);
  } catch {
    return null;
  }
}

function csvCell(value) {
  let text = String(value ?? "");

  // Protect against spreadsheet formula injection.
  if (/^\s*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text)) {
    text = "'" + text;
  }

  return `"${text.replaceAll('"', '""')}"`;
}

function Section({ title, icon: Icon, ui, children }) {
  return (
    <section
      className="space-y-5 rounded-[26px] border p-5"
      style={ui.cardStyle}
    >
      <div className="flex items-center gap-3">
        <div
          className="flex size-11 shrink-0 items-center justify-center rounded-xl"
          style={{
            background: `${ui.gold}12`,
            color: ui.gold,
          }}
        >
          <Icon size={23} />
        </div>

        <h2 className="text-sm font-bold">
          {title}
        </h2>
      </div>

      {children}
    </section>
  );
}

function Notice({ title, children, color, icon: Icon = ShieldAlert }) {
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
        <h3 className="text-xs font-bold" style={{ color }}>
          {title}
        </h3>

        <p className="app-muted text-xs leading-relaxed">
          {children}
        </p>
      </div>
    </div>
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

function StatCard({ title, value, icon: Icon, color, ui }) {
  return (
    <div
      className="min-w-0 space-y-3 rounded-[22px] border p-4"
      style={ui.cardStyle}
    >
      <div
        className="flex size-11 items-center justify-center rounded-xl"
        style={{
          background: `${color}12`,
          color,
        }}
      >
        <Icon size={23} />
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
    </div>
  );
}

function IconButton({ icon: Icon, title, onClick, pressed, ui }) {
  return (
    <button
      type="button"
      aria-label={title}
      aria-pressed={pressed}
      title={title}
      onClick={onClick}
      className="glass-button flex size-10 items-center justify-center rounded-xl"
      style={{ color: ui.gold }}
    >
      <Icon size={19} />
    </button>
  );
}

function StatementsWorkspace({ wallet, ui }) {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [preview, setPreview] = useState(false);
  const [message, setMessage] = useState("");
  const [page, setPage] = useState(1);

  const currency = wallet.wallet?.currency || "USD";

  const records = useMemo(() => {
    if (
      wallet.isDemo !== true ||
      !wallet.wallet?.id ||
      !Array.isArray(wallet.transactions)
    ) return [];

    return wallet.transactions.filter(
      (item) =>
        item.mode === "demo" &&
        item.walletId === wallet.wallet.id &&
        item.currency === currency
    );
  }, [
    wallet.isDemo,
    wallet.wallet?.id,
    wallet.transactions,
    currency,
  ]);

  const invalidDates =
    filters.period === "custom" &&
    (
      !filters.start ||
      !filters.end ||
      filters.start > filters.end ||
      !Number.isFinite(Date.parse(filters.start)) ||
      !Number.isFinite(Date.parse(filters.end))
    );

  const filtered = useMemo(() => {
    if (invalidDates) return [];

    const now = Date.now();

    return records
      .filter((item) => {
        if (
          filters.type !== "all" &&
          item.type !== filters.type
        ) return false;

        if (
          filters.status !== "all" &&
          item.status !== filters.status
        ) return false;

        const date = Date.parse(item.createdAt);

        if (!Number.isFinite(date)) return false;

        if (filters.period === "custom") {
          const start = Date.parse(
            `${filters.start}T00:00:00Z`
          );

          const end = Date.parse(
            `${filters.end}T00:00:00Z`
          ) + 86400000;

          return date >= start && date < end;
        }

        if (filters.period !== "all") {
          return (
            date >= now - Number(filters.period) * 86400000 &&
            date <= now
          );
        }

        return true;
      })
      .sort(
        (a, b) =>
          Date.parse(b.createdAt) -
          Date.parse(a.createdAt)
      );
  }, [records, filters, invalidDates]);

  const completed = filtered.filter(
    (item) => item.status === "completed"
  );

  const deposits = sumAmounts(
    completed.filter(
      (item) => item.type === "deposit"
    )
  );

  const withdrawals = sumAmounts(
    completed.filter(
      (item) => item.type === "withdrawal"
    )
  );

  const types = [
    "all",
    ...new Set(records.map((item) => item.type).filter(Boolean)),
  ];

  const statuses = [
    "all",
    ...new Set(records.map((item) => item.status).filter(Boolean)),
  ];

  const periodLabel =
    filters.period === "custom"
      ? `${filters.start} to ${filters.end} (UTC)`
      : PERIODS.find(([value]) => value === filters.period)?.[1];

  const canExport =
    !invalidDates &&
    !wallet.loading &&
    !wallet.refreshing &&
    wallet.isDemo === true &&
    filtered.length > 0;

  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);

  const visibleRecords = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  function updateFilter(key, value) {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));

    setPreview(false);
    setPage(1);
    setMessage("");
  }

  function resetFilters() {
    setFilters(INITIAL_FILTERS);
    setPreview(false);
    setPage(1);
    setMessage("");

    void ui.feedback("click");
  }

  function exportCSV() {
    if (!canExport || !preview) return;

    let url = null;
    let anchor = null;

    try {
      const rows = [
        [
          "SPL TRADEX PRO",
          "DEMO - NOT AN OFFICIAL FINANCIAL STATEMENT",
        ],
        ["Period", periodLabel],
        ["Currency", currency],
        ["Generated UTC", new Date().toISOString()],
        ["Record Count", filtered.length],
        [],
        [
          "Transaction ID",
          "Reference",
          "Type",
          "Status",
          "Currency",
          "Amount",
          "Fee",
          "Created UTC",
          "Updated UTC",
          "Mode",
        ],
        ...filtered.map((item) => [
          item.id,
          item.reference,
          item.type,
          item.status,
          item.currency,
          item.amount,
          item.fee,
          item.createdAt,
          item.updatedAt,
          "DEMO",
        ]),
      ];

      const content = rows
        .map((row) => row.map(csvCell).join(","))
        .join("\r\n");

      const blob = new Blob(
        ["\uFEFF", content],
        { type: "text/csv;charset=utf-8;" }
      );

      url = URL.createObjectURL(blob);
      anchor = document.createElement("a");

      anchor.href = url;

      anchor.download =
        `SPL-TRADEX-DEMO-STATEMENT-${new Date()
          .toISOString()
          .slice(0, 10)}.csv`;

      document.body.appendChild(anchor);
      anchor.click();

      setMessage("Demo CSV download requested.");
      void ui.feedback("success");
    } catch {
      setMessage("Unable to export demo statement.");
      void ui.feedback("error");
    } finally {
      anchor?.remove();

      if (url) {
        const objectUrl = url;

        window.setTimeout(
          () => URL.revokeObjectURL(objectUrl),
          1000
        );
      }
    }
  }

  const inputStyle = {
    background: ui.surface,
    color: ui.text,
    borderColor: `${ui.gold}35`,
  };

  const inputClass =
    "min-h-12 w-full rounded-xl border px-3 text-xs outline-none";

  return (
    <div className="space-y-6">

      {/* PREMIUM GOLD STATEMENT CARD */}

      <section
        className="relative isolate overflow-hidden rounded-[30px] border p-6"
        style={{
          background: ui.dark
            ? "linear-gradient(135deg,#493617,#292318,#101113)"
            : "linear-gradient(135deg,#fff2bc,#f5e1ac,#ffffff)",
          borderColor: `${ui.gold}60`,
          boxShadow: `0 15px 45px ${ui.gold}12`,
        }}
      >
        <FileText
          size={240}
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 -right-12 opacity-[0.07]"
          style={{ color: ui.gold }}
        />

        <div className="relative space-y-5">
          <div
            className="flex items-center gap-2 text-[10px] font-bold tracking-widest"
            style={{ color: ui.gold }}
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
            <FileText size={32} />
          </div>

          <h2 className="text-2xl font-bold">
            Financial Statements
          </h2>

          <p className="app-muted max-w-md text-xs leading-relaxed">
            Review, filter and export illustrative
            transaction records from your demo wallet.
          </p>

          <span
            className="inline-flex rounded-full border px-3 py-1.5 text-[10px] font-bold"
            style={{
              color: ui.warning,
              borderColor: `${ui.warning}40`,
            }}
          >
            DEMO STATEMENT CENTER
          </span>

          <div
            className="space-y-4 rounded-2xl border p-4"
            style={{
              background: `${ui.gold}08`,
              borderColor: `${ui.gold}25`,
            }}
          >
            <DetailRow
              title="Account authentication"
              value="Verified"
              color={ui.green}
            />

            <DetailRow
              title="Statement currency"
              value={currency}
              color={ui.gold}
            />

            <DetailRow
              title="Available demo records"
              value={records.length}
            />

            <DetailRow
              title="Official statement service"
              value="Not connected"
              color={ui.warning}
            />
          </div>
        </div>
      </section>

      <Notice
        title="Demo financial statements"
        color={ui.warning}
      >
        These records are illustrative and are not
        suitable for tax reporting, proof of funds,
        banking or official financial verification.
      </Notice>

      {/* STATEMENT FILTER CENTER */}

      <Section
        title="Statement Configuration"
        icon={ListFilter}
        ui={ui}
      >
        <p className="app-muted text-xs">
          Select the reporting period.
        </p>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {PERIODS.map(([value, title]) => (
            <motion.button
              key={value}
              type="button"
              aria-pressed={filters.period === value}
              whileTap={
                ui.animationsEnabled
                  ? { scale: 0.97 }
                  : undefined
              }
              onClick={() => {
                updateFilter("period", value);
                void ui.feedback("click");
              }}
              className="min-h-12 rounded-xl border p-3 text-xs font-semibold"
              style={{
                color:
                  filters.period === value
                    ? ui.gold
                    : ui.text,
                background:
                  filters.period === value
                    ? `${ui.gold}15`
                    : "transparent",
                borderColor:
                  filters.period === value
                    ? ui.gold
                    : `${ui.gold}25`,
              }}
            >
              {title}
            </motion.button>
          ))}
        </div>

        {filters.period === "custom" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-2">
              <span className="app-muted flex items-center gap-2 text-xs">
                <CalendarDays size={16} />
                Start Date (UTC)
              </span>

              <input
                type="date"
                value={filters.start}
                max={filters.end || undefined}
                onChange={(event) =>
                  updateFilter("start", event.target.value)
                }
                className={inputClass}
                style={inputStyle}
              />
            </label>

            <label className="space-y-2">
              <span className="app-muted flex items-center gap-2 text-xs">
                <CalendarDays size={16} />
                End Date (UTC)
              </span>

              <input
                type="date"
                value={filters.end}
                min={filters.start || undefined}
                onChange={(event) =>
                  updateFilter("end", event.target.value)
                }
                className={inputClass}
                style={inputStyle}
              />
            </label>
          </div>
        )}

        {invalidDates && (
          <p
            role="alert"
            className="text-xs"
            style={{ color: ui.red }}
          >
            Select a valid start date and end date.
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-2">
            <span className="app-muted text-xs">
              Transaction Type
            </span>

            <select
              value={filters.type}
              onChange={(event) =>
                updateFilter("type", event.target.value)
              }
              className={inputClass}
              style={inputStyle}
            >
              {types.map((type) => (
                <option key={type} value={type}>
                  {type === "all" ? "All Types" : label(type)}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-2">
            <span className="app-muted text-xs">
              Transaction Status
            </span>

            <select
              value={filters.status}
              onChange={(event) =>
                updateFilter("status", event.target.value)
              }
              className={inputClass}
              style={inputStyle}
            >
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status === "all" ? "All Statuses" : label(status)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <button
          type="button"
          onClick={resetFilters}
          className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs"
        >
          <RefreshCw size={17} />
          Reset Statement Filters
        </button>
      </Section>

      {/* FINANCIAL SUMMARY */}

      <section className="space-y-4">
        <h2
          className="text-xs font-bold uppercase tracking-widest"
          style={{ color: ui.gold }}
        >
          Statement Summary
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <StatCard
            title="Matching Records"
            value={invalidDates ? "—" : filtered.length}
            icon={Receipt}
            color={ui.gold}
            ui={ui}
          />

          <StatCard
            title="Completed Records"
            value={invalidDates ? "—" : completed.length}
            icon={CheckCircle2}
            color={ui.green}
            ui={ui}
          />

          <StatCard
            title="Completed Deposits"
            value={
              invalidDates
                ? "—"
                : money(deposits, currency)
            }
            icon={ArrowDownLeft}
            color={ui.green}
            ui={ui}
          />

          <StatCard
            title="Completed Withdrawals"
            value={
              invalidDates
                ? "—"
                : money(withdrawals, currency)
            }
            icon={ArrowUpRight}
            color={ui.red}
            ui={ui}
          />
        </div>

        <p className="app-muted text-[11px] leading-relaxed">
          Totals reflect matching demo transaction amounts,
          excluding separate fees. They are not reconciled
          opening or closing account balances.
        </p>
      </section>

      {/* GENERATE STATEMENT PREVIEW */}

      <Section
        title="Generate Statement"
        icon={FileText}
        ui={ui}
      >
        <DetailRow
          title="Selected period"
          value={invalidDates ? "Invalid range" : periodLabel}
        />

        <DetailRow
          title="Original currency"
          value={currency}
        />

        <DetailRow
          title="Matching records"
          value={filtered.length}
        />

        <DetailRow
          title="Export format"
          value="CSV"
        />

        <DetailRow
          title="Statement classification"
          value="Demo only"
          color={ui.warning}
        />

        <motion.button
          type="button"
          disabled={!canExport}
          whileTap={
            ui.animationsEnabled && canExport
              ? { scale: 0.98 }
              : undefined
          }
          onClick={() => {
            setPreview(true);
            setPage(1);
            setMessage("");
            void ui.feedback("success");
          }}
          className="gold-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold disabled:opacity-40"
        >
          <FileText size={21} />
          Generate Demo Statement
        </motion.button>

        {!invalidDates && filtered.length === 0 && (
          <Notice
            title="No matching records"
            icon={Inbox}
            color={ui.gold}
          >
            Select another reporting period or reset
            the transaction filters.
          </Notice>
        )}
      </Section>

      {/* STATEMENT PREVIEW */}

      {preview && canExport && (
        <motion.section
          initial={
            ui.animationsEnabled
              ? { opacity: 0, y: 8 }
              : false
          }
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5 rounded-[26px] border p-5"
          style={ui.cardStyle}
        >
          <div className="space-y-3 text-center">
            <FileText
              size={38}
              className="mx-auto"
              style={{ color: ui.gold }}
            />

            <h2
              className="text-sm font-bold tracking-widest"
              style={{ color: ui.gold }}
            >
              SPL TRADEX PRO
            </h2>

            <p className="text-sm font-semibold">
              Demo Transaction Statement
            </p>

            <p
              className="text-[10px] font-bold"
              style={{ color: ui.warning }}
            >
              NOT AN OFFICIAL FINANCIAL STATEMENT
            </p>

            <p className="app-muted text-xs">
              {periodLabel}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[550px] text-left text-xs">
              <thead>
                <tr
                  className="border-b"
                  style={{ borderColor: `${ui.gold}30` }}
                >
                  {[
                    "Transaction",
                    "Date (UTC)",
                    "Status",
                    "Amount",
                  ].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="p-3 font-semibold"
                      style={{ color: ui.gold }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {visibleRecords.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b"
                    style={{ borderColor: `${ui.gold}15` }}
                  >
                    <td className="p-3">
                      <p className="font-semibold">
                        {label(item.type)}
                      </p>

                      <p className="app-muted mt-1 text-[10px]">
                        {item.reference || "Unavailable"}
                      </p>
                    </td>

                    <td className="p-3 text-[11px]">
                      {formatDate(item.createdAt)}
                    </td>

                    <td className="p-3">
                      <span
                        style={{
                          color:
                            item.status === "completed"
                              ? ui.green
                              : ui.warning,
                        }}
                      >
                        {label(item.status)}
                      </span>
                    </td>

                    <td className="whitespace-nowrap p-3 font-semibold tabular-nums">
                      {money(item.amount, item.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
              className="glass-button min-h-10 rounded-xl px-4 text-xs disabled:opacity-30"
            >
              Previous
            </button>

            <span className="app-muted text-xs">
              {currentPage} / {pageCount}
            </span>

            <button
              type="button"
              disabled={currentPage >= pageCount}
              onClick={() => setPage(currentPage + 1)}
              className="glass-button min-h-10 rounded-xl px-4 text-xs disabled:opacity-30"
            >
              Next
            </button>
          </div>

          <p className="app-muted text-center text-[11px]">
            CSV export includes all {filtered.length} matching
            records, not just the current preview page.
          </p>

          <button
            type="button"
            onClick={exportCSV}
            className="gold-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold"
          >
            <Download size={21} />
            Download Demo CSV
          </button>

          <button
            type="button"
            onClick={() => {
              setPreview(false);
              setMessage("");
            }}
            className="glass-button min-h-12 w-full rounded-xl text-xs"
          >
            Close Statement Preview
          </button>
        </motion.section>
      )}

      {message && (
        <p
          role="status"
          className="rounded-xl border p-4 text-xs"
          style={{
            color: ui.gold,
            borderColor: `${ui.gold}30`,
          }}
        >
          {message}
        </p>
      )}

      {/* OFFICIAL FINANCIAL DOCUMENTS */}

      <Section
        title="Official Financial Documents"
        icon={ShieldCheck}
        ui={ui}
      >
        {[
          "Official Account Statement",
          "Deposit & Withdrawal Report",
          "Trading Profit & Loss Report",
          "Tax Statement",
          "Verified Proof of Funds",
          "Certified Transaction Report",
        ].map((title) => (
          <div
            key={title}
            className="flex items-center gap-3 rounded-2xl border p-4"
            style={{
              borderColor: `${ui.gold}20`,
            }}
          >
            <FileText
              size={22}
              style={{ color: ui.gold }}
            />

            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-semibold">
                {title}
              </p>

              <p className="app-muted text-[10px]">
                Backend integration required
              </p>
            </div>

            <LockKeyhole
              size={18}
              className="app-muted shrink-0"
            />
          </div>
        ))}

        <Notice
          title="Verified ledger required"
          color={ui.warning}
        >
          Official documents remain unavailable until
          the financial database, ledger reconciliation
          and authorized statement generation service
          are connected.
        </Notice>
      </Section>
    </div>
  );
}

export default function FinancialStatementsPage() {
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

  const dark = preferences.theme === "dark";
  const privacy = preferences.privacyMode === true;
  const sound = preferences.sound === true;

  const gold = dark ? "#efc872" : "#94651d";
  const surface = dark ? "#191a1d" : "#ffffff";

  const ui = {
    dark,
    gold,
    surface,
    text: dark ? "#f6f4ef" : "#17191f",
    green: dark ? "#4ade80" : "#15803d",
    red: dark ? "#f87171" : "#b91c1c",
    warning: dark ? "#fbbf24" : "#b45309",
    animationsEnabled,
    feedback,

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
            Loading Statement Center
          </h1>

          <p className="app-muted text-xs">
            Verifying account session...
          </p>
        </div>
      </main>
    );
  }

  if (!verified) {
    const route =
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
          financial statements.
        </Notice>

        <Link
          href={route}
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
          Preparing statement services...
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
          style={{ background: `${gold}15` }}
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
                  Statements
                </h1>

                <p className="app-muted text-[11px]">
                  Premium Financial Reports
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <IconButton
                icon={privacy ? EyeOff : Eye}
                title="Toggle financial privacy"
                pressed={privacy}
                onClick={togglePrivacyMode}
                ui={ui}
              />

              <IconButton
                icon={dark ? Sun : Moon}
                title="Change theme"
                onClick={() => {
                  toggleTheme();
                  void feedback("click");
                }}
                ui={ui}
              />

              <IconButton
                icon={sound ? Volume2 : VolumeX}
                title="Toggle sound"
                pressed={sound}
                onClick={() => setSound(!sound)}
                ui={ui}
              />
            </div>
          </header>

          {/* PRIVACY PROTECTION */}

          {privacy ? (
            <section
              className="space-y-5 rounded-[26px] border p-8 text-center"
              style={ui.cardStyle}
            >
              <EyeOff
                size={45}
                className="mx-auto"
                style={{ color: gold }}
              />

              <h2 className="text-sm font-bold">
                Financial Privacy Enabled
              </h2>

              <p className="app-muted text-xs leading-relaxed">
                Statement records, financial amounts,
                previews and downloads are hidden.
              </p>

              <button
                type="button"
                onClick={togglePrivacyMode}
                className="gold-button min-h-12 w-full rounded-xl text-xs font-bold"
              >
                Show Financial Statements
              </button>
            </section>
          ) : (
            <StatementsWorkspace
              key={auth.userId}
              wallet={wallet}
              ui={ui}
            />
          )}

          {/* FINANCIAL SECURITY */}

          <Section
            title="Statement Security"
            icon={ShieldCheck}
            ui={ui}
          >
            <DetailRow
              title="Account authentication"
              value="Verified"
              color={ui.green}
            />

            <DetailRow
              title="Statement processing"
              value="Local demo processing"
            />

            <DetailRow
              title="Verified financial ledger"
              value="Not connected"
            />

            <DetailRow
              title="Official document signing"
              value="Unavailable"
            />

            <DetailRow
              title="Server-side statement archive"
              value="Unavailable"
            />

            <Link
              href="/profile/security"
              onClick={() => void feedback("navigation")}
              className="glass-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs"
            >
              <ShieldCheck size={18} />
              Open Security Center
              <ChevronRight size={16} />
            </Link>
          </Section>

          {/* NAVIGATION */}

          <Link
            href="/wallet/transactions"
            onClick={() => void feedback("navigation")}
            className="glass-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs font-semibold"
          >
            <Receipt size={19} />
            View Transaction History
            <ChevronRight size={17} />
          </Link>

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
            <FileText
              size={32}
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
              Professional Financial Reporting Center
            </p>

            <p className="app-muted text-[10px]">
              Statements V1.0 · Demo Mode
            </p>
          </footer>
        </motion.div>
      </main>
    </MotionConfig>
  );
}

// END — SPL TRADEX PRO
// FINANCIAL STATEMENTS CENTER V1.0

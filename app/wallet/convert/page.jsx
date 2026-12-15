
"use client";

// SPL TRADEX PRO
// ADVANCED CURRENCY CONVERSION CENTER V1.0

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, MotionConfig } from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  ArrowDownUp,
  ArrowLeftRight,
  Wallet,
  Globe,
  ShieldCheck,
  ShieldAlert,
  LockKeyhole,
  CheckCircle2,
  RefreshCw,
  LoaderCircle,
  Eye,
  EyeOff,
  Info,
  Receipt,
  FileText,
  ChevronRight,
  ChartCandlestick,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Copy,
  Calculator,
  CircleDollarSign,
} from "lucide-react";

import Decimal from "decimal.js";
import { useAuth } from "@/context/AuthContext";
import { useCurrency } from "@/context/CurrencyContext";
import { useAppPreferences } from "@/context/AppPreferencesContext";

const CONFIG = Object.freeze({
  version: "1.0",
  minimumAmount: "1",
  maximumAmount: "1000000",
  previewFee: "0",
  realConversionsEnabled: false,
  financialLedgerConnected: false,
});

const Money = Decimal.clone({
  precision: 50,
  rounding: Decimal.ROUND_HALF_EVEN,
});

const CURRENCIES = [
  ["USD", "US Dollar", "🇺🇸", 2],
  ["EUR", "Euro", "🇪🇺", 2],
  ["GBP", "British Pound", "🇬🇧", 2],
  ["INR", "Indian Rupee", "🇮🇳", 2],
  ["JPY", "Japanese Yen", "🇯🇵", 0],
  ["AUD", "Australian Dollar", "🇦🇺", 2],
  ["CAD", "Canadian Dollar", "🇨🇦", 2],
  ["CHF", "Swiss Franc", "🇨🇭", 2],
  ["SGD", "Singapore Dollar", "🇸🇬", 2],
  ["AED", "UAE Dirham", "🇦🇪", 2],
];

const QUICK_AMOUNTS = [
  "100", "250", "500",
  "1000", "2500", "5000",
];

function details(code) {
  return CURRENCIES.find(
    (item) => item[0] === code
  ) || CURRENCIES[0];
}

function money(value, code, privacy = false) {
  if (privacy) return "••••••";
  if (value == null || value === "") return "—";

  try {
    const amount = new Money(value);

    if (!amount.isFinite()) return "—";

    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
    }).format(
      amount.toFixed(details(code)[3])
    );
  } catch {
    return "—";
  }
}

function rateText(value) {
  try {
    return new Money(value)
      .toSignificantDigits(8)
      .toString();
  } catch {
    return "Unavailable";
  }
}

function dateText(value) {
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

function validate(amount, from, to) {
  if (from === to) {
    return "Select different currencies.";
  }

  if (!/^\d+(?:\.\d{1,2})?$/.test(amount)) {
    return "Enter a valid amount.";
  }

  try {
    const value = new Money(amount);

    if (
      value.lt(CONFIG.minimumAmount) ||
      value.gt(CONFIG.maximumAmount)
    ) {
      return "Amount must be between 1 and 1,000,000.";
    }

    if (value.decimalPlaces() > details(from)[3]) {
      return "Invalid currency decimal precision.";
    }

    return "";
  } catch {
    return "Invalid amount.";
  }
}

function SummaryRow({ label, value, color }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="app-muted text-xs">
        {label}
      </span>

      <span
        className="max-w-[65%] break-words text-right text-xs font-semibold tabular-nums"
        style={{ color }}
      >
        {value}
      </span>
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

        <div className="app-muted text-xs leading-relaxed">
          {children}
        </div>
      </div>
    </div>
  );
}

function CurrencySelector({
  label,
  id,
  value,
  excluded,
  supported,
  disabled,
  onChange,
  gold,
  dark,
}) {
  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="app-muted text-xs"
      >
        {label}
      </label>

      <div
        className="flex items-center gap-3 rounded-2xl border p-4"
        style={{
          background: `${gold}08`,
          borderColor: `${gold}30`,
        }}
      >
        <span className="text-3xl">
          {details(value)[2]}
        </span>

        <select
          id={id}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none"
          style={{ color: gold }}
        >
          {CURRENCIES.map(([code, name]) => (
            <option
              key={code}
              value={code}
              disabled={
                code === excluded ||
                !supported.includes(code)
              }
              style={{
                background: dark
                  ? "#191a1d"
                  : "#ffffff",
                color: dark
                  ? "#f6f4ef"
                  : "#17191f",
              }}
            >
              {code} — {name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export default function ConvertPage() {
  const router = useRouter();
  const auth = useAuth();
  const currency = useCurrency();

  const {
    preferences,
    animationsEnabled,
    toggleTheme,
    togglePrivacyMode,
    setSound,
    feedback,
  } = useAppPreferences();

  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("EUR");
  const [amount, setAmount] = useState("");
  const [step, setStep] = useState(0);
  const [accepted, setAccepted] = useState(false);
  const [draft, setDraft] = useState(null);
  const [reviewKey, setReviewKey] = useState("");
  const [owner, setOwner] = useState(null);
  const [message, setMessage] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);

  const refreshLock = useRef(false);
  const prepareLock = useRef(false);
  const mounted = useRef(false);
  const accountRef = useRef(auth.userId);

  accountRef.current = auth.userId;

  const dark = preferences.theme === "dark";
  const privacy = preferences.privacyMode === true;
  const sound = preferences.sound === true;

  const gold = dark ? "#efc872" : "#94651d";
  const green = dark ? "#4ade80" : "#15803d";
  const warning = dark ? "#fbbf24" : "#b45309";
  const red = dark ? "#f87171" : "#b91c1c";

  const cardStyle = {
    background: dark ? "#191a1d" : "#ffffff",
    borderColor: `${gold}30`,
    boxShadow: dark
      ? "0 8px 30px rgba(0,0,0,.2)"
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

  const scoped = Boolean(
    auth.userId && owner === auth.userId
  );

  const supported = Array.isArray(
    currency.supportedCurrencies
  ) ? currency.supportedCurrencies : [];

  const rateLabel = !currency.hasUsableRates
    ? "Rates unavailable"
    : currency.isSample
      ? "Sample rates"
      : currency.isStale
        ? "Stale rates"
        : currency.isLive
          ? "Live indicative rates"
          : "Indicative rates";

  const rateColor =
    currency.isLive &&
    !currency.isSample &&
    !currency.isStale
      ? green
      : warning;

  const validationError = validate(
    amount, from, to
  );

  const pairSupported =
    supported.includes(from) &&
    supported.includes(to);

  let quote = null;

  if (
    verified &&
    scoped &&
    currency.ready &&
    currency.hasUsableRates &&
    pairSupported &&
    !validationError
  ) {
    try {
      const result = currency.tryConvert(
        amount, from, to
      );

      if (result?.success) {
        quote = result.data;
      }
    } catch {
      quote = null;
    }
  }

  const quoteKey = quote
    ? JSON.stringify([
        auth.userId,
        quote.originalAmount,
        quote.originalCurrency,
        quote.convertedAmount,
        quote.currency,
        quote.exchangeRate,
        quote.rateTimestamp,
        quote.rateSource,
        quote.stale,
      ])
    : "";

  const canEdit = Boolean(
    verified &&
    scoped &&
    currency.ready &&
    !privacy &&
    !refreshing &&
    !auth.isBusy &&
    !auth.isVerifying
  );

  const canReview = Boolean(
    canEdit &&
    quote &&
    !validationError &&
    !currency.loading &&
    (
      currency.isSample ||
      (!currency.isStale && currency.online)
    )
  );

  const canPrepare = Boolean(
    canReview &&
    step === 1 &&
    reviewKey &&
    reviewKey === quoteKey &&
    !CONFIG.realConversionsEnabled
  );

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    setOwner(auth.userId || null);
    setFrom("USD");
    setTo("EUR");
    setAmount("");
    setStep(0);
    setAccepted(false);
    setDraft(null);
    setReviewKey("");
    setMessage("");
    setCopied(false);
  }, [auth.userId]);

  useEffect(() => {
    if (
      !auth.ready ||
      auth.isBusy ||
      auth.isVerifying
    ) return;

    if (auth.hasVerifiedIdentity && auth.requiresMfa) {
      router.replace("/auth/mfa");
    } else if (
      auth.hasVerifiedIdentity && auth.recoveryMode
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

  useEffect(() => {
    if (privacy) {
      setAccepted(false);
      setCopied(false);
    }
  }, [privacy]);

  useEffect(() => {
    if (step === 1 && reviewKey !== quoteKey) {
      setAccepted(false);
      setMessage(
        "Rates changed. Review the updated calculation."
      );
    }
  }, [step, reviewKey, quoteKey]);

  function clearReview() {
    setAccepted(false);
    setDraft(null);
    setReviewKey("");
    setMessage("");
    setCopied(false);
  }

  function changeAmount(value) {
    if (!canEdit || step !== 0) return;

    const pattern = details(from)[3] === 0
      ? /^\d*$/
      : /^\d*(?:\.\d{0,2})?$/;

    if (
      value.length <= 16 &&
      pattern.test(value)
    ) {
      setAmount(value);
      clearReview();
    }
  }

  function changeFrom(code) {
    if (
      !canEdit ||
      step !== 0 ||
      code === to ||
      !supported.includes(code)
    ) return;

    setFrom(code);
    setAmount("");
    clearReview();
    void feedback("click");
  }

  function changeTo(code) {
    if (
      !canEdit ||
      step !== 0 ||
      code === from ||
      !supported.includes(code)
    ) return;

    setTo(code);
    clearReview();
    void feedback("click");
  }

  function swapCurrencies() {
    if (!canEdit || step !== 0) return;

    const nextAmount =
      quote?.convertedAmount || "";

    setFrom(to);
    setTo(from);

    setAmount(
      validate(nextAmount, to, from)
        ? ""
        : nextAmount
    );

    clearReview();
    void feedback("click");
  }

  async function refreshRates() {
    if (
      !verified ||
      !scoped ||
      refreshLock.current ||
      currency.loading
    ) return;

    const currentOwner = auth.userId;

    refreshLock.current = true;
    setRefreshing(true);
    setMessage("");

    try {
      const result = await currency.refreshRates({
        force: true,
      });

      if (
        !mounted.current ||
        accountRef.current !== currentOwner
      ) return;

      setMessage(
        result?.success
          ? "Rate refresh completed. Check the source and timestamp."
          : "Unable to refresh exchange rates."
      );

      void feedback(
        result?.success ? "success" : "error"
      );
    } catch {
      if (
        mounted.current &&
        accountRef.current === currentOwner
      ) {
        setMessage("Exchange rate service unavailable.");
        void feedback("error");
      }
    } finally {
      refreshLock.current = false;

      if (mounted.current) {
        setRefreshing(false);
      }
    }
  }

  function reviewConversion(event) {
    event.preventDefault();

    if (!canReview || step !== 0) return;

    setReviewKey(quoteKey);
    setAccepted(false);
    setMessage("");
    setStep(1);

    void feedback("navigation");
  }

  function prepareDraft() {
    if (
      prepareLock.current ||
      !canPrepare ||
      !accepted ||
      !quote
    ) return;

    prepareLock.current = true;

    try {
      setDraft({
        ...quote,
        ownerId: auth.userId,
        createdAt: new Date().toISOString(),
        status: "local_draft",
        executed: false,
        persisted: false,
      });

      setAccepted(false);
      setMessage("");
      setStep(2);

      void feedback("success");
    } finally {
      prepareLock.current = false;
    }
  }

  function resetConversion(clearAmount = false) {
    if (!verified || !scoped) return;

    if (clearAmount) setAmount("");

    clearReview();
    setStep(0);

    void feedback("click");
  }

  async function copyCalculation() {
    if (
      privacy ||
      !verified ||
      !scoped ||
      !draft ||
      draft.ownerId !== auth.userId
    ) return;

    const currentOwner = auth.userId;

    try {
      await navigator.clipboard.writeText([
        "SPL TRADEX PRO",
        "Currency Calculation — Preview Only",
        `${draft.originalAmount} ${draft.originalCurrency}`,
        `${draft.convertedAmount} ${draft.currency}`,
        `Rate: ${draft.exchangeRate}`,
        `Source: ${draft.rateSource}`,
        `Timestamp: ${dateText(draft.rateTimestamp)}`,
        "Not executed. No funds exchanged.",
      ].join("\n"));

      if (
        mounted.current &&
        accountRef.current === currentOwner
      ) {
        setCopied(true);
        void feedback("success");
      }
    } catch {
      if (
        mounted.current &&
        accountRef.current === currentOwner
      ) {
        setMessage("Unable to copy calculation.");
      }
    }
  }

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
            Loading Conversion Center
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
      <main className="app-page mx-auto max-w-lg p-5">
        <section
          className="space-y-5 rounded-3xl border p-6"
          style={cardStyle}
        >
          <Notice
            icon={ShieldAlert}
            title="Account verification required"
            color={warning}
          >
            Sign in with a verified account
            to access this page.
          </Notice>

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

  if (!scoped || !currency.ready) {
    return (
      <main className="app-page p-8 text-center">
        <LoaderCircle
          className="mx-auto motion-safe:animate-spin"
          style={{ color: gold }}
        />
        <p className="app-muted mt-4 text-xs">
          Preparing currency services...
        </p>
      </main>
    );
  }

  const displayedQuote =
    step === 2 && draft ? draft : quote;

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

          {/* PAGE HEADER */}

          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                href="/wallet"
                aria-label="Back to wallet"
                className="glass-button flex size-11 items-center justify-center rounded-xl"
              >
                <ArrowLeft size={20} />
              </Link>

              <div>
                <h1 className="text-2xl font-bold">
                  Convert
                </h1>
                <p className="app-muted text-[11px]">
                  Global Currency Center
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
                style={{ color: gold }}
              >
                {dark ? <Sun size={18} /> : <Moon size={18} />}
              </button>

              <button
                type="button"
                aria-label="Toggle sound"
                aria-pressed={sound}
                onClick={() => setSound(!sound)}
                className="glass-button flex size-10 items-center justify-center rounded-xl"
                style={{ color: gold }}
              >
                {sound
                  ? <Volume2 size={18} />
                  : <VolumeX size={18} />}
              </button>
            </div>
          </header>

          {/* ULTRA GOLD HERO CARD */}

          <section
            className="relative isolate overflow-hidden rounded-[30px] border p-6"
            style={{
              background: dark
                ? "linear-gradient(135deg,#3b2d16,#211d16,#101113)"
                : "linear-gradient(135deg,#fff0b8,#f9e8bd,#ffffff)",
              borderColor: `${gold}55`,
            }}
          >
            <Globe
              size={230}
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-12 -right-12 opacity-[0.06]"
              style={{ color: gold }}
            />

            <div className="relative space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  className="flex items-center gap-2 text-[10px] font-bold tracking-widest"
                  style={{ color: gold }}
                >
                  <ChartCandlestick size={21} />
                  SPL TRADEX PRO
                </div>

                <span
                  className="rounded-full border px-3 py-1 text-[10px]"
                  style={{
                    color: rateColor,
                    borderColor: `${rateColor}40`,
                  }}
                >
                  {rateLabel}
                </span>
              </div>

              <div className="flex items-center gap-4">
                <div
                  className="flex size-16 shrink-0 items-center justify-center rounded-[22px]"
                  style={{
                    background:
                      "linear-gradient(145deg,#fff0b0,#d4af37,#94651d)",
                    color: "#17130b",
                  }}
                >
                  <ArrowLeftRight size={34} />
                </div>

                <div>
                  <h2 className="text-xl font-bold">
                    Currency Conversion
                  </h2>
                  <p className="app-muted mt-2 text-xs">
                    Global exchange rate calculator
                  </p>
                </div>
              </div>

              <div
                className="space-y-4 rounded-2xl border p-4"
                style={{
                  background: `${gold}08`,
                  borderColor: `${gold}30`,
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 text-3xl">
                    {details(from)[2]}
                    <ArrowLeftRight
                      size={20}
                      style={{ color: gold }}
                    />
                    {details(to)[2]}
                  </div>

                  <button
                    type="button"
                    aria-label="Toggle financial privacy"
                    aria-pressed={privacy}
                    onClick={togglePrivacyMode}
                    className="glass-button flex size-10 items-center justify-center rounded-xl"
                  >
                    {privacy
                      ? <EyeOff size={19} />
                      : <Eye size={19} />}
                  </button>
                </div>

                <p className="app-muted text-[10px] uppercase tracking-wider">
                  Estimated Converted Amount
                </p>

                <p
                  className="break-words text-4xl font-bold tabular-nums"
                  style={{ color: gold }}
                >
                  {money(
                    displayedQuote?.convertedAmount,
                    displayedQuote?.currency || to,
                    privacy
                  )}
                </p>

                <SummaryRow
                  label="Currency pair"
                  value={`${from} / ${to}`}
                  color={gold}
                />
              </div>

              <div className="flex items-center gap-2">
                <ShieldCheck
                  size={18}
                  style={{ color: gold }}
                />
                <span className="app-muted text-[10px]">
                  Calculation only. No funds exchanged.
                </span>
              </div>
            </div>
          </section>

          <Notice
            icon={ShieldAlert}
            title="Indicative conversion preview"
            color={warning}
          >
            Actual currency exchange is disabled.
            This calculator does not debit or credit
            your wallet.
          </Notice>

          {/* PROGRESS TRACKER */}

          <section
            className="flex rounded-2xl border p-5"
            style={cardStyle}
          >
            {["Convert", "Review", "Prepared"].map(
              (label, index) => (
                <div
                  key={label}
                  aria-current={
                    index === step ? "step" : undefined
                  }
                  className="flex flex-1 flex-col items-center gap-2"
                >
                  <div
                    className="flex size-9 items-center justify-center rounded-full border text-xs font-bold"
                    style={{
                      background: index < step
                        ? green
                        : index === step
                          ? gold
                          : "transparent",
                      color: index <= step
                        ? "#17130b"
                        : gold,
                      borderColor: `${gold}40`,
                    }}
                  >
                    {index < step
                      ? <CheckCircle2 size={19} />
                      : index + 1}
                  </div>

                  <span className="text-[10px]">
                    {label}
                  </span>
                </div>
              )
            )}
          </section>

          {message && (
            <div
              role="status"
              className="rounded-xl border p-4 text-xs"
              style={{
                color: gold,
                borderColor: `${gold}30`,
                background: `${gold}08`,
              }}
            >
              {message}
            </div>
          )}

          {privacy && (
            <Notice
              icon={EyeOff}
              title="Privacy mode enabled"
              color={gold}
            >
              Financial amounts are hidden.
              Disable privacy mode to edit or prepare
              a conversion.
            </Notice>
          )}

          {/* MAIN WORKSPACE */}

          <div className="grid items-start gap-6 lg:grid-cols-2">

            <div className="space-y-6">

              {step === 0 && (
                <form
                  onSubmit={reviewConversion}
                  className="space-y-6 rounded-[26px] border p-5"
                  style={cardStyle}
                >
                  <h2 className="font-bold">
                    Currency Calculator
                  </h2>

                  <CurrencySelector
                    id="from-currency"
                    label="Convert From"
                    value={from}
                    excluded={to}
                    supported={supported}
                    disabled={!canEdit}
                    onChange={changeFrom}
                    gold={gold}
                    dark={dark}
                  />

                  <div className="flex justify-center">
                    <motion.button
                      type="button"
                      disabled={!canEdit}
                      aria-label="Swap currencies"
                      onClick={swapCurrencies}
                      whileTap={
                        animationsEnabled
                          ? { rotate: 180, scale: 0.95 }
                          : undefined
                      }
                      className="flex size-12 items-center justify-center rounded-full border disabled:opacity-40"
                      style={{
                        color: gold,
                        background: `${gold}12`,
                        borderColor: `${gold}40`,
                      }}
                    >
                      <ArrowDownUp size={23} />
                    </motion.button>
                  </div>

                  <CurrencySelector
                    id="to-currency"
                    label="Convert To"
                    value={to}
                    excluded={from}
                    supported={supported}
                    disabled={!canEdit}
                    onChange={changeTo}
                    gold={gold}
                    dark={dark}
                  />

                  <div className="space-y-3">
                    <label
                      htmlFor="convert-amount"
                      className="app-muted text-xs"
                    >
                      Enter Amount
                    </label>

                    <div
                      className="flex items-center gap-3 rounded-2xl border p-4"
                      style={{
                        background: `${gold}05`,
                        borderColor: `${gold}40`,
                      }}
                    >
                      <CircleDollarSign
                        size={26}
                        style={{ color: gold }}
                      />

                      <input
                        id="convert-amount"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder="0.00"
                        value={privacy ? "••••••" : amount}
                        disabled={!canEdit}
                        onChange={(e) =>
                          changeAmount(e.target.value)
                        }
                        className="min-w-0 flex-1 bg-transparent text-2xl font-bold outline-none"
                        style={{ color: gold }}
                      />

                      <span
                        className="text-xs font-bold"
                        style={{ color: gold }}
                      >
                        {from}
                      </span>
                    </div>

                    {amount && validationError && !privacy && (
                      <p
                        role="alert"
                        className="text-xs"
                        style={{ color: red }}
                      >
                        {validationError}
                      </p>
                    )}

                    <p className="app-muted text-[10px]">
                      Preview limits: 1 – 1,000,000 {from}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {QUICK_AMOUNTS.map((value) => (
                      <button
                        key={value}
                        type="button"
                        disabled={!canEdit}
                        onClick={() => {
                          changeAmount(value);
                          void feedback("click");
                        }}
                        className="min-h-11 rounded-xl border px-2 text-xs font-semibold disabled:opacity-40"
                        style={{
                          background:
                            !privacy && amount === value
                              ? `${gold}15`
                              : "transparent",
                          borderColor:
                            !privacy && amount === value
                              ? gold
                              : `${gold}25`,
                        }}
                      >
                        {value} {from}
                      </button>
                    ))}
                  </div>

                  <div
                    className="space-y-3 rounded-2xl border p-4"
                    style={{
                      background: `${green}08`,
                      borderColor: `${green}25`,
                    }}
                  >
                    <p className="app-muted text-xs">
                      Estimated Amount
                    </p>

                    <p
                      className="break-words text-3xl font-bold"
                      style={{ color: green }}
                    >
                      {money(
                        quote?.convertedAmount,
                        to,
                        privacy
                      )}
                    </p>

                    <p className="app-muted text-[10px]">
                      Before actual provider charges.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={!canReview}
                    className="gold-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold disabled:opacity-40"
                  >
                    Continue to Review
                    <ArrowRight size={19} />
                  </button>
                </form>
              )}

              {/* REVIEW SCREEN */}

              {step === 1 && (
                <section
                  className="space-y-6 rounded-[26px] border p-5"
                  style={cardStyle}
                >
                  <FileText
                    size={38}
                    className="mx-auto"
                    style={{ color: gold }}
                  />

                  <h2 className="text-center text-xl font-bold">
                    Review Conversion
                  </h2>

                  <SummaryRow
                    label="Original amount"
                    value={money(
                      quote?.originalAmount,
                      from,
                      privacy
                    )}
                  />

                  <SummaryRow
                    label="Estimated converted amount"
                    value={money(
                      quote?.convertedAmount,
                      to,
                      privacy
                    )}
                    color={green}
                  />

                  <SummaryRow
                    label="Exchange rate"
                    value={rateText(quote?.exchangeRate)}
                  />

                  <SummaryRow
                    label="Actual execution"
                    value="Disabled"
                    color={warning}
                  />

                  <label
                    className="flex items-start gap-3 rounded-xl border p-4"
                    style={{ borderColor: `${gold}30` }}
                  >
                    <input
                      type="checkbox"
                      checked={accepted}
                      disabled={!canPrepare}
                      onChange={(e) =>
                        setAccepted(e.target.checked)
                      }
                      className="mt-1 size-5 shrink-0"
                      style={{ accentColor: gold }}
                    />

                    <span className="text-xs leading-relaxed">
                      I understand that this is a currency
                      calculation only and no actual funds
                      will be exchanged.
                    </span>
                  </label>

                  <button
                    type="button"
                    disabled={!canPrepare || !accepted}
                    onClick={prepareDraft}
                    className="gold-button flex min-h-14 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold disabled:opacity-40"
                  >
                    <FileText size={18} />
                    Prepare Conversion Draft
                  </button>

                  <button
                    type="button"
                    onClick={() => resetConversion()}
                    className="glass-button min-h-12 w-full rounded-xl text-sm"
                  >
                    Edit Conversion
                  </button>
                </section>
              )}

              {/* PREPARED RESULT */}

              {step === 2 &&
                draft &&
                draft.ownerId === auth.userId && (
                <section
                  className="space-y-6 rounded-[26px] border p-6 text-center"
                  style={cardStyle}
                >
                  <motion.div
                    initial={
                      animationsEnabled
                        ? { scale: 0.8, opacity: 0 }
                        : false
                    }
                    animate={{ scale: 1, opacity: 1 }}
                  >
                    <CheckCircle2
                      size={65}
                      className="mx-auto"
                      style={{ color: green }}
                    />
                  </motion.div>

                  <h2 className="text-xl font-bold">
                    Conversion Draft Prepared
                  </h2>

                  <p
                    className="break-words text-3xl font-bold"
                    style={{ color: gold }}
                  >
                    {money(
                      draft.convertedAmount,
                      draft.currency,
                      privacy
                    )}
                  </p>

                  <p className="app-muted text-xs">
                    Not executed. No wallet balance changed.
                  </p>

                  <div className="space-y-4 text-left">
                    <SummaryRow
                      label="Original amount"
                      value={money(
                        draft.originalAmount,
                        draft.originalCurrency,
                        privacy
                      )}
                    />

                    <SummaryRow
                      label="Rate source"
                      value={draft.rateSource}
                    />

                    <SummaryRow
                      label="Rate timestamp"
                      value={dateText(draft.rateTimestamp)}
                    />

                    <SummaryRow
                      label="Prepared at"
                      value={dateText(draft.createdAt)}
                    />

                    <SummaryRow
                      label="Financial transaction"
                      value="Not created"
                      color={warning}
                    />
                  </div>

                  <Notice
                    title="Not a financial receipt"
                    color={gold}
                  >
                    This local calculation is not proof
                    of a completed currency exchange.
                  </Notice>

                  <button
                    type="button"
                    disabled={privacy}
                    onClick={copyCalculation}
                    className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:opacity-40"
                  >
                    {copied
                      ? <CheckCircle2 size={18} />
                      : <Copy size={18} />}
                    {copied
                      ? "Calculation Copied"
                      : "Copy Calculation"}
                  </button>

                  <button
                    type="button"
                    onClick={() => resetConversion(true)}
                    className="gold-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl font-bold"
                  >
                    <RefreshCw size={18} />
                    New Conversion
                  </button>
                </section>
              )}
            </div>

            {/* RATE AND SECURITY COLUMN */}

            <div className="space-y-6">
              <section
                className="space-y-5 rounded-[26px] border p-5"
                style={cardStyle}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Globe
                      size={24}
                      style={{ color: gold }}
                    />
                    <h2 className="text-sm font-bold">
                      Exchange Rate Information
                    </h2>
                  </div>

                  <button
                    type="button"
                    aria-label="Refresh rates"
                    disabled={
                      refreshing || currency.loading
                    }
                    onClick={refreshRates}
                    className="glass-button flex size-10 shrink-0 items-center justify-center rounded-xl disabled:opacity-40"
                  >
                    <RefreshCw
                      size={18}
                      className={
                        refreshing || currency.loading
                          ? "motion-safe:animate-spin"
                          : ""
                      }
                      style={{ color: gold }}
                    />
                  </button>
                </div>

                <SummaryRow
                  label="Rate status"
                  value={rateLabel}
                  color={rateColor}
                />

                <SummaryRow
                  label="Exchange rate"
                  value={
                    displayedQuote
                      ? `1 ${from} = ${rateText(
                          displayedQuote.exchangeRate
                        )} ${to}`
                      : "Unavailable"
                  }
                  color={gold}
                />

                <SummaryRow
                  label="Data provider"
                  value={
                    currency.rateProvider || "Unavailable"
                  }
                />

                <SummaryRow
                  label="Rate timestamp"
                  value={dateText(currency.rateTimestamp)}
                />

                <SummaryRow
                  label="Display preference"
                  value={preferences.currency || "USD"}
                />

                <p className="app-muted text-[10px] leading-relaxed">
                  Indicative rates are not guaranteed
                  financial execution prices.
                </p>
              </section>

              <section
                className="space-y-5 rounded-[26px] border p-5"
                style={cardStyle}
              >
                <div className="flex items-center gap-3">
                  <Receipt
                    size={25}
                    style={{ color: gold }}
                  />
                  <h2 className="text-sm font-bold">
                    Conversion Breakdown
                  </h2>
                </div>

                <SummaryRow
                  label="Original amount"
                  value={money(
                    displayedQuote?.originalAmount,
                    from,
                    privacy
                  )}
                />

                <SummaryRow
                  label="Illustrative fee"
                  value={money(CONFIG.previewFee, from)}
                  color={green}
                />

                <SummaryRow
                  label="Actual provider fee"
                  value="Unavailable"
                />

                <SummaryRow
                  label="Execution spread"
                  value="Unavailable"
                />

                <div
                  className="border-t"
                  style={{ borderColor: `${gold}25` }}
                />

                <SummaryRow
                  label="Estimated converted amount"
                  value={money(
                    displayedQuote?.convertedAmount,
                    to,
                    privacy
                  )}
                  color={green}
                />

                <SummaryRow
                  label="Actual wallet debit"
                  value="None"
                />

                <SummaryRow
                  label="Actual wallet credit"
                  value="None"
                />
              </section>

              <section
                className="space-y-5 rounded-[26px] border p-5"
                style={cardStyle}
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck
                    size={25}
                    style={{ color: gold }}
                  />
                  <h2 className="text-sm font-bold">
                    Conversion Security
                  </h2>
                </div>

                {[
                  [
                    ShieldCheck,
                    "Verified account access",
                    "Authenticated account session required.",
                  ],
                  [
                    Calculator,
                    "Decimal precision",
                    "Decimal-based financial calculations.",
                  ],
                  [
                    Globe,
                    "Rate transparency",
                    "Sample and live rates are identified.",
                  ],
                  [
                    LockKeyhole,
                    "Financial execution disabled",
                    "Secure server ledger integration is pending.",
                  ],
                ].map(([Icon, title, description]) => (
                  <div
                    key={title}
                    className="flex items-start gap-3"
                  >
                    <div
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        background: `${gold}10`,
                        color: gold,
                      }}
                    >
                      <Icon size={20} />
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-xs font-bold">
                        {title}
                      </h3>
                      <p className="app-muted text-[11px] leading-relaxed">
                        {description}
                      </p>
                    </div>
                  </div>
                ))}
              </section>
            </div>
          </div>

          {/* WALLET SERVICES */}

          <section
            className="space-y-4 rounded-[26px] border p-5"
            style={cardStyle}
          >
            <h2 className="text-sm font-bold">
              Other Wallet Services
            </h2>

            {[
              [Wallet, "My Wallet", "/wallet"],
              [
                CircleDollarSign,
                "Deposit Funds",
                "/wallet/deposit",
              ],
              [
                ArrowRight,
                "Withdraw Funds",
                "/wallet/withdrawal",
              ],
              [
                ArrowLeftRight,
                "Internal Transfer",
                "/wallet/transfer",
              ],
            ].map(([Icon, title, href]) => (
              <Link
                key={href}
                href={href}
                onClick={() => void feedback("navigation")}
                className="glass-button flex items-center gap-3 rounded-2xl p-4"
              >
                <div
                  className="flex size-11 items-center justify-center rounded-xl"
                  style={{
                    color: gold,
                    background: `${gold}10`,
                  }}
                >
                  <Icon size={22} />
                </div>

                <span className="flex-1 text-sm font-semibold">
                  {title}
                </span>

                <ChevronRight
                  size={18}
                  style={{ color: gold }}
                />
              </Link>
            ))}
          </section>

          {/* FOOTER */}

          <footer className="space-y-3 py-6 text-center">
            <ShieldCheck
              size={30}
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
              Advanced Global Currency Center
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
              Conversion Center V{CONFIG.version}
            </p>
          </footer>
        </motion.div>
      </main>
    </MotionConfig>
  );
}

// END — SPL TRADEX PRO
// CURRENCY CONVERSION CENTER V1.0

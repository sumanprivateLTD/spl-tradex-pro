
"use client";

// SPL TRADEX PRO
// ADVANCED BANK & PAYMENT METHODS V1.0

import { useState } from "react";
import Link from "next/link";
import { motion, MotionConfig, AnimatePresence } from "motion/react";

import {
  ArrowLeft,
  Landmark,
  CreditCard,
  Wallet,
  ShieldCheck,
  ShieldAlert,
  Plus,
  LockKeyhole,
  ChevronRight,
  ChevronDown,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  Clock3,
  Globe,
  Bitcoin,
  Eye,
  EyeOff,
  RefreshCw,
  LoaderCircle,
  ChartCandlestick,
  WifiOff,
  FileText,
  Info,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useAppPreferences } from "@/context/AppPreferencesContext";

// ==========================================
// 01. PAYMENT CONFIGURATION
// ==========================================

const CONFIG = Object.freeze({
  version: "1.0",
  databaseReady: false,
  bankAccountReady: false,
  bankVerificationReady: false,
  cardPaymentReady: false,
  cryptoPaymentReady: false,
  digitalWalletReady: false,
  depositReady: false,
  withdrawalReady: false,
  paymentHistoryReady: false,
  realPaymentsEnabled: false,
});

// ==========================================
// 02. PAYMENT METHOD DIRECTORY
// ==========================================

const PAYMENT_METHODS = [
  {
    id: "bank",
    icon: Landmark,
    title: "Bank Transfer",
    description:
      "Transfer funds through an eligible verified bank account.",
    features: [
      "Bank account ownership verification",
      "Supported bank and currency validation",
      "Deposit and withdrawal reconciliation",
    ],
  },
  {
    id: "card",
    icon: CreditCard,
    title: "Debit & Credit Cards",
    description:
      "Card payments through an authorized payment provider.",
    features: [
      "Provider-hosted payment checkout",
      "Cardholder authentication",
      "Tokenized payment information",
    ],
  },
  {
    id: "crypto",
    icon: Bitcoin,
    title: "Crypto Payments",
    description:
      "Future supported digital asset payment services.",
    features: [
      "Supported blockchain network validation",
      "Transaction confirmation monitoring",
      "Compliance and transaction screening",
    ],
  },
  {
    id: "digital-wallet",
    icon: Wallet,
    title: "Digital Wallets",
    description:
      "Future supported digital wallet integrations.",
    features: [
      "Authorized payment provider integration",
      "Supported region and currency checks",
      "Payment confirmation and reconciliation",
    ],
  },
];

// ==========================================
// 03. VERIFICATION REQUIREMENTS
// ==========================================

const REQUIREMENTS = [
  {
    icon: ShieldCheck,
    title: "Verified account session",
    description:
      "A valid authenticated account is required.",
  },
  {
    icon: FileText,
    title: "Identity verification",
    description:
      "Identity and eligibility checks must be completed.",
  },
  {
    icon: Landmark,
    title: "Account ownership",
    description:
      "Payment account ownership must be verified.",
  },
  {
    icon: LockKeyhole,
    title: "Secure financial authorization",
    description:
      "Sensitive operations require server-side authorization.",
  },
];

// ==========================================
// 04. FREQUENTLY ASKED QUESTIONS
// ==========================================

const FAQS = [
  {
    question: "Can I add a bank account now?",
    answer:
      "Not yet. Bank account registration will become available after secure database and verification services are integrated.",
  },
  {
    question: "Can I deposit or withdraw funds?",
    answer:
      "Real-money deposits and withdrawals are currently unavailable. Payment processing requires approved provider integrations and applicable compliance checks.",
  },
  {
    question: "Which currencies are supported?",
    answer:
      "The application supports multiple display currency preferences. Actual settlement currencies will depend on approved payment providers and account eligibility.",
  },
  {
    question: "How will my payment information be protected?",
    answer:
      "Future payment services must use restricted server-side access, secure storage, ownership verification and authorized payment providers.",
  },
  {
    question: "Can I use someone else's bank account?",
    answer:
      "The planned payment policy requires verified ownership of eligible payment accounts. Final requirements depend on the payment provider and applicable regulations.",
  },
];

// ==========================================
// 05. STATUS LABEL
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
// 06. SECTION HEADING
// ==========================================

function SectionHeading({
  title,
  description,
  gold,
}) {
  return (
    <div className="space-y-2">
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
  );
}

// ==========================================
// 07. PAYMENT METHOD CARD
// ==========================================

function PaymentMethodCard({
  method,
  expanded,
  onToggle,
  gold,
  warning,
  cardStyle,
  animationsEnabled,
}) {
  const Icon = method.icon;

  return (
    <motion.section
      layout={animationsEnabled}
      className="overflow-hidden rounded-2xl border"
      style={cardStyle}
    >
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={`payment-${method.id}`}
        onClick={onToggle}
        className="flex w-full items-center gap-3 p-4 text-left"
      >
        <div
          className="flex size-12 shrink-0 items-center justify-center rounded-2xl border"
          style={{
            color: gold,
            background: `${gold}10`,
            borderColor: `${gold}25`,
          }}
        >
          <Icon size={24} strokeWidth={1.8} />
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <h3 className="text-sm font-semibold">
            {method.title}
          </h3>

          <p className="app-muted text-[11px] leading-relaxed">
            {method.description}
          </p>

          <Status color={warning}>
            <Clock3 size={11} />
            Integration pending
          </Status>
        </div>

        <motion.div
          animate={{ rotate: expanded ? 180 : 0 }}
          transition={{
            duration: animationsEnabled ? 0.2 : 0,
          }}
        >
          <ChevronDown
            size={20}
            style={{ color: gold }}
          />
        </motion.div>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            id={`payment-${method.id}`}
            initial={
              animationsEnabled
                ? { height: 0, opacity: 0 }
                : false
            }
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{
              duration: animationsEnabled ? 0.25 : 0,
            }}
            className="overflow-hidden"
          >
            <div
              className="space-y-4 border-t p-4"
              style={{ borderColor: `${gold}20` }}
            >
              <p
                className="text-[10px] font-semibold uppercase tracking-widest"
                style={{ color: gold }}
              >
                Planned capabilities
              </p>

              {method.features.map((feature) => (
                <div
                  key={feature}
                  className="flex items-start gap-2"
                >
                  <LockKeyhole
                    size={14}
                    className="mt-0.5 shrink-0"
                    style={{ color: gold }}
                  />

                  <p className="app-muted text-xs leading-relaxed">
                    {feature}
                  </p>
                </div>
              ))}

              <button
                type="button"
                disabled
                className="glass-button flex min-h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl text-xs opacity-50"
              >
                <LockKeyhole size={16} />
                Currently unavailable
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

// ==========================================
// 08. FINANCIAL ACTION CARD
// ==========================================

function ActionCard({
  icon: Icon,
  title,
  description,
  gold,
  cardStyle,
}) {
  return (
    <div
      className="space-y-4 rounded-2xl border p-4"
      style={cardStyle}
    >
      <div
        className="flex size-11 items-center justify-center rounded-xl"
        style={{
          background: `${gold}12`,
          color: gold,
        }}
      >
        <Icon size={23} />
      </div>

      <h3 className="text-sm font-semibold">
        {title}
      </h3>

      <p className="app-muted text-[11px] leading-relaxed">
        {description}
      </p>

      <button
        type="button"
        disabled
        className="glass-button flex min-h-10 w-full items-center justify-center gap-2 rounded-xl text-[11px] opacity-50"
      >
        <LockKeyhole size={13} />
        Unavailable
      </button>
    </div>
  );
}

// ==========================================
// 09. MAIN PAYMENT METHODS PAGE
// ==========================================

export default function PaymentMethodsPage() {
  const auth = useAuth();

  const {
    preferences,
    animationsEnabled,
    togglePrivacyMode,
    feedback,
  } = useAppPreferences();

  const [expandedMethod, setExpandedMethod] =
    useState(null);

  const [expandedFaq, setExpandedFaq] =
    useState(null);

  const dark = preferences.theme === "dark";
  const privacyMode = preferences.privacyMode;

  const gold = dark ? "#efc872" : "#94651d";
  const green = dark ? "#4ade80" : "#15803d";
  const warning = dark ? "#fbbf24" : "#b45309";

  const cardStyle = {
    background: dark ? "#191a1d" : "#ffffff",
    borderColor: `${gold}30`,
    boxShadow: dark
      ? "0 8px 30px rgba(0,0,0,0.20)"
      : "0 8px 30px rgba(148,101,29,0.06)",
  };

  // ========================================
  // 10. ACCOUNT ACCESS PROTECTION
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

  const currency = preferences.currency || "USD";

  function toggleMethod(id) {
    setExpandedMethod((current) =>
      current === id ? null : id
    );

    void feedback("click");
  }

  function toggleFaq(index) {
    setExpandedFaq((current) =>
      current === index ? null : index
    );

    void feedback("click");
  }

  // ========================================
  // 11. LOADING SCREEN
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
          <Landmark
            size={46}
            className="mx-auto"
            style={{ color: gold }}
          />

          <LoaderCircle
            size={25}
            className="mx-auto motion-safe:animate-spin"
            style={{ color: gold }}
          />

          <h1 className="text-lg font-bold">
            Bank & Payment Methods
          </h1>

          <p className="app-muted text-xs">
            Verifying your account...
          </p>
        </section>
      </main>
    );
  }

  // ========================================
  // 12. PROTECTED ACCOUNT FALLBACK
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
            to access payment management.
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
  // 13. PREMIUM PAYMENT INTERFACE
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
          className="relative mx-auto max-w-5xl space-y-7"
        >

          {/* PAGE HEADER */}

          <header className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href="/profile"
                aria-label="Back to profile"
                onClick={() =>
                  void feedback("navigation")
                }
                className="glass-button flex size-11 shrink-0 items-center justify-center rounded-xl"
              >
                <ArrowLeft size={20} />
              </Link>

              <div className="min-w-0">
                <h1 className="text-lg font-bold sm:text-2xl">
                  Bank & Payment Methods
                </h1>

                <p className="app-muted text-[11px]">
                  Financial Account Management
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Toggle privacy protection"
              aria-pressed={privacyMode}
              onClick={() => {
                togglePrivacyMode();
                void feedback("click");
              }}
              className="glass-button flex size-11 shrink-0 items-center justify-center rounded-xl"
              style={{ color: gold }}
            >
              {privacyMode
                ? <EyeOff size={20} />
                : <Eye size={20} />}
            </button>
          </header>

          {/* NETWORK STATUS */}

          {!auth.online && (
            <div
              role="status"
              className="flex items-center gap-3 rounded-2xl border border-amber-500/30 p-4"
            >
              <WifiOff
                size={21}
                style={{ color: warning }}
              />

              <p className="app-muted text-xs">
                Network unavailable.
              </p>
            </div>
          )}

          {/* PREMIUM BANK ACCOUNT CARD */}

          <section
            className="relative overflow-hidden rounded-[30px] border p-5 sm:p-7"
            style={{
              ...cardStyle,
              background: dark
                ? "linear-gradient(135deg,#302719,#191a1d 55%,#0d0e10)"
                : "linear-gradient(135deg,#fff2cf,#ffffff 65%)",
            }}
          >
            <div
              aria-hidden="true"
              className="absolute left-10 right-10 top-0 h-px"
              style={{
                background:
                  "linear-gradient(90deg,transparent,#d4af37,transparent)",
              }}
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 top-10 opacity-[0.05]"
              style={{ color: gold }}
            >
              <Landmark size={230} />
            </div>

            <div className="relative space-y-7">
              <div className="flex items-center justify-between gap-3">
                <div
                  className="flex items-center gap-2"
                  style={{ color: gold }}
                >
                  <ChartCandlestick size={20} />

                  <span className="text-[10px] font-bold tracking-widest">
                    SPL TRADEX PRO
                  </span>
                </div>

                <ShieldCheck
                  size={24}
                  style={{ color: gold }}
                />
              </div>

              <div className="flex items-center gap-4">
                <div
                  className="flex size-16 shrink-0 items-center justify-center rounded-2xl border"
                  style={{
                    background:
                      "linear-gradient(145deg,#fff0ae,#d4af37,#94651d)",
                    borderColor: "#e8c878",
                    color: "#17130b",
                    boxShadow:
                      "0 8px 30px rgba(212,175,55,0.15)",
                  }}
                >
                  <Landmark size={32} />
                </div>

                <div className="space-y-2">
                  <p className="app-muted text-[10px] uppercase tracking-widest">
                    Linked Bank Account
                  </p>

                  <h2 className="text-xl font-bold">
                    Unavailable
                  </h2>

                  <Status color={warning}>
                    <Clock3 size={11} />
                    Integration pending
                  </Status>
                </div>
              </div>

              <div
                className="space-y-4 rounded-2xl border p-4"
                style={{
                  background: `${gold}06`,
                  borderColor: `${gold}25`,
                }}
              >
                {[
                  ["Account holder", "Unavailable"],
                  ["Bank name", "Unavailable"],
                  ["Account number", "•••• •••• ••••"],
                  ["Verification status", "Unavailable"],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="app-muted text-xs">
                      {label}
                    </span>

                    <span className="text-right text-xs font-semibold">
                      {privacyMode ? "Hidden" : value}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled
                className="gold-button flex min-h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold opacity-60"
              >
                <Plus size={20} />
                Add Bank Account
                <LockKeyhole size={15} />
              </button>

              <p className="app-muted text-[11px] leading-relaxed">
                Bank account registration will become
                available after secure backend and
                ownership verification integration.
              </p>
            </div>
          </section>

          {/* PAYMENT OVERVIEW */}

          <section className="space-y-4">
            <SectionHeading
              title="Payment Overview"
              description="Current payment service availability."
              gold={gold}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                {
                  icon: Landmark,
                  label: "Linked accounts",
                  value: "Unavailable",
                },
                {
                  icon: ShieldCheck,
                  label: "Bank verification",
                  value: "Unavailable",
                },
                {
                  icon: Globe,
                  label: "Display currency",
                  value: currency,
                },
                {
                  icon: LockKeyhole,
                  label: "Real payments",
                  value: "Disabled",
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="min-w-0 space-y-3 rounded-2xl border p-4"
                    style={cardStyle}
                  >
                    <Icon
                      size={23}
                      style={{ color: gold }}
                    />

                    <p className="app-muted text-[11px]">
                      {item.label}
                    </p>

                    <p className="break-words text-sm font-semibold">
                      {item.value}
                    </p>
                  </div>
                );
              })}
            </div>

            <p className="app-muted text-[10px]">
              Display currency does not determine
              available payment settlement currencies.
            </p>
          </section>

          {/* FINANCIAL ACTIONS */}

          <section className="space-y-4">
            <SectionHeading
              title="Financial Actions"
              description="Deposit and withdrawal service directory."
              gold={gold}
            />

            <div className="grid grid-cols-2 gap-3">
              <ActionCard
                icon={ArrowDownLeft}
                title="Deposit"
                description="Add funds through eligible payment methods."
                gold={gold}
                cardStyle={cardStyle}
              />

              <ActionCard
                icon={ArrowUpRight}
                title="Withdrawal"
                description="Withdraw eligible available funds."
                gold={gold}
                cardStyle={cardStyle}
              />
            </div>
          </section>

          {/* PAYMENT METHODS DIRECTORY */}

          <section className="space-y-4">
            <SectionHeading
              title="Payment Methods"
              description="Explore planned payment service integrations."
              gold={gold}
            />

            <div className="grid items-start gap-3 md:grid-cols-2">
              {PAYMENT_METHODS.map((method) => (
                <PaymentMethodCard
                  key={method.id}
                  method={method}
                  expanded={
                    expandedMethod === method.id
                  }
                  onToggle={() =>
                    toggleMethod(method.id)
                  }
                  gold={gold}
                  warning={warning}
                  cardStyle={cardStyle}
                  animationsEnabled={animationsEnabled}
                />
              ))}
            </div>
          </section>

          {/* PAYMENT VERIFICATION CENTER */}

          <section
            className="space-y-5 rounded-3xl border p-5"
            style={cardStyle}
          >
            <div className="flex items-start gap-3">
              <ShieldCheck
                size={28}
                className="shrink-0"
                style={{ color: gold }}
              />

              <div>
                <h2 className="text-base font-bold">
                  Payment Verification Center
                </h2>

                <p className="app-muted mt-2 text-xs leading-relaxed">
                  Requirements for future financial
                  account activation.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {REQUIREMENTS.map((item, index) => {
                const Icon = item.icon;
                const completed =
                  index === 0 && verified;

                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3 rounded-xl border p-3"
                    style={{
                      borderColor: `${gold}20`,
                    }}
                  >
                    <Icon
                      size={20}
                      className="mt-1 shrink-0"
                      style={{ color: gold }}
                    />

                    <div className="min-w-0 flex-1 space-y-2">
                      <h3 className="text-xs font-semibold">
                        {item.title}
                      </h3>

                      <p className="app-muted text-[11px] leading-relaxed">
                        {item.description}
                      </p>

                      <Status
                        color={
                          completed ? green : warning
                        }
                      >
                        {completed ? (
                          <CheckCircle2 size={11} />
                        ) : (
                          <Clock3 size={11} />
                        )}

                        {completed
                          ? "Verified session"
                          : "Integration pending"}
                      </Status>
                    </div>
                  </div>
                );
              })}
            </div>

            <Link
              href="/profile/verification"
              onClick={() =>
                void feedback("navigation")
              }
              className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold"
              style={{ color: gold }}
            >
              <ShieldCheck size={18} />
              Open Identity Verification
              <ChevronRight size={17} />
            </Link>
          </section>

          {/* PAYMENT HISTORY */}

          <section
            className="space-y-5 rounded-3xl border p-5"
            style={cardStyle}
          >
            <div className="flex items-center gap-3">
              <FileText
                size={24}
                style={{ color: gold }}
              />

              <h2 className="text-base font-bold">
                Payment History
              </h2>
            </div>

            <div
              className="space-y-3 rounded-2xl border p-7 text-center"
              style={{
                borderColor: `${gold}20`,
              }}
            >
              <FileText
                size={38}
                className="mx-auto"
                style={{ color: gold }}
              />

              <p className="text-sm font-semibold">
                Payment records unavailable
              </p>

              <p className="app-muted text-xs leading-relaxed">
                Transaction records will appear after
                the verified financial database and
                payment services are integrated.
              </p>
            </div>

            <button
              type="button"
              disabled
              className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs opacity-50"
            >
              <RefreshCw size={16} />
              Refresh Payment Records
            </button>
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
                  Privacy Protection
                </h2>

                <p className="app-muted mt-1 text-xs">
                  Hide payment account display details.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-label="Privacy protection"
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

          {/* PAYMENT SECURITY */}

          <section
            className="space-y-5 rounded-3xl border p-5"
            style={cardStyle}
          >
            <div className="flex items-start gap-3">
              <ShieldAlert
                size={27}
                style={{ color: gold }}
                className="shrink-0"
              />

              <div>
                <h2 className="text-base font-bold">
                  Payment Security
                </h2>

                <p className="app-muted mt-1 text-xs">
                  Protect your financial information.
                </p>
              </div>
            </div>

            {[
              "Never share your banking passwords, PINs or verification codes.",
              "Never send funds to unverified payment addresses.",
              "Use only approved payment methods when they become available.",
              "Review payment details before authorizing any future transaction.",
            ].map((item) => (
              <div
                key={item}
                className="flex items-start gap-3"
              >
                <ShieldCheck
                  size={17}
                  className="mt-0.5 shrink-0"
                  style={{ color: gold }}
                />

                <p className="app-muted text-xs leading-relaxed">
                  {item}
                </p>
              </div>
            ))}

            <Link
              href="/profile/security"
              onClick={() =>
                void feedback("navigation")
              }
              className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold"
              style={{ color: gold }}
            >
              <ShieldCheck size={18} />
              Open Security Center
              <ChevronRight size={17} />
            </Link>
          </section>

          {/* FAQ SECTION */}

          <section className="space-y-4">
            <SectionHeading
              title="Frequently Asked Questions"
              gold={gold}
            />

            {FAQS.map((faq, index) => (
              <div
                key={faq.question}
                className="overflow-hidden rounded-2xl border"
                style={cardStyle}
              >
                <button
                  type="button"
                  aria-expanded={expandedFaq === index}
                  onClick={() => toggleFaq(index)}
                  className="flex min-h-16 w-full items-center gap-3 p-4 text-left"
                >
                  <Info
                    size={19}
                    className="shrink-0"
                    style={{ color: gold }}
                  />

                  <span className="flex-1 text-xs font-semibold">
                    {faq.question}
                  </span>

                  <motion.div
                    animate={{
                      rotate:
                        expandedFaq === index ? 180 : 0,
                    }}
                    transition={{
                      duration:
                        animationsEnabled ? 0.2 : 0,
                    }}
                  >
                    <ChevronDown
                      size={18}
                      style={{ color: gold }}
                    />
                  </motion.div>
                </button>

                <AnimatePresence initial={false}>
                  {expandedFaq === index && (
                    <motion.div
                      initial={
                        animationsEnabled
                          ? { height: 0, opacity: 0 }
                          : false
                      }
                      animate={{
                        height: "auto",
                        opacity: 1,
                      }}
                      exit={{
                        height: 0,
                        opacity: 0,
                      }}
                      transition={{
                        duration:
                          animationsEnabled ? 0.2 : 0,
                      }}
                      className="overflow-hidden"
                    >
                      <p
                        className="app-muted border-t p-4 text-xs leading-relaxed"
                        style={{
                          borderColor: `${gold}20`,
                        }}
                      >
                        {faq.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </section>

          {/* FINANCIAL SERVICE NOTICE */}

          <div
            className="flex items-start gap-3 rounded-2xl border p-4"
            style={{
              background: `${gold}08`,
              borderColor: `${gold}25`,
            }}
          >
            <AlertCircle
              size={22}
              className="shrink-0"
              style={{ color: gold }}
            />

            <div className="space-y-2">
              <h3 className="text-sm font-semibold">
                Financial Services Notice
              </h3>

              <p className="app-muted text-xs leading-relaxed">
                Real-money deposits, withdrawals,
                bank account registration and payment
                processing are currently disabled.
              </p>

              <p className="app-muted text-[11px] leading-relaxed">
                Activation requires secure backend
                integration, approved payment providers,
                financial authorization and applicable
                regulatory compliance.
              </p>
            </div>
          </div>

          {/* RETURN TO PROFILE */}

          <Link
            href="/profile"
            onClick={() =>
              void feedback("navigation")
            }
            className="gold-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold"
          >
            <ArrowLeft size={18} />
            Return to Profile
          </Link>

          {/* PREMIUM FOOTER */}

          <footer className="space-y-3 py-6 text-center">
            <Landmark
              size={28}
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
              Professional Payment Management
            </p>

            <p className="app-muted text-[10px]">
              Payment Methods V{CONFIG.version}
            </p>
          </footer>
        </motion.div>
      </main>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED BANK & PAYMENT METHODS V1.0
// ==========================================

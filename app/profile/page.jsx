
"use client";

// SPL TRADEX PRO
// ADVANCED PREMIUM PROFILE V1.6

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, MotionConfig } from "motion/react";

import {
  ArrowLeft,
  UserRound,
  UserRoundPen,
  ShieldCheck,
  ShieldAlert,
  Fingerprint,
  Smartphone,
  Landmark,
  Wallet,
  ChartPie,
  ClipboardList,
  Receipt,
  FileText,
  BellRing,
  Users,
  Gift,
  Headphones,
  Scale,
  Settings,
  Handshake,
  LogOut,
  ChevronRight,
  CheckCircle2,
  LockKeyhole,
  Mail,
  Sun,
  Moon,
  Eye,
  EyeOff,
  Volume2,
  VolumeX,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  Copy,
  Clock3,
  Globe,
  ChartCandlestick,
  CreditCard,
  Bitcoin,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useSecurity } from "@/context/SecurityContext";
import { useWallet } from "@/context/WalletContext";
import { useAppPreferences } from "@/context/AppPreferencesContext";

// ==========================================
// 01. PROFILE CONFIGURATION
// ==========================================

const CONFIG = Object.freeze({
  version: "1.6",

  personalInformationReady: true,
  identityVerificationReady: true,
  securityCenterReady: true,
  devicesReady: true,
  paymentMethodsReady: true,

  walletReady: true,

  portfolioReady: false,
  ordersReady: false,
  transactionsReady: false,
  statementsReady: false,
  priceAlertsReady: false,
  referralReady: false,
  rewardsReady: false,
  supportReady: false,

  settingsReady: true,
  partnerPortalReady: false,
  legalPagesReady: true,

  realTradingEnabled: false,
  realWalletEnabled: false,
  realPaymentsEnabled: false,
});

// ==========================================
// 02. PROFILE FEATURE DIRECTORY
// ==========================================

const SECTIONS = [
  {
    title: "Account Management",
    description: "Manage your identity and account protection.",
    items: [
      [
        UserRoundPen,
        "Personal Information",
        "Manage your registered name and account details",
        "/profile/personal-information",
        CONFIG.personalInformationReady,
      ],
      [
        Fingerprint,
        "Identity Verification",
        "KYC and identity verification requirements",
        "/profile/verification",
        CONFIG.identityVerificationReady,
      ],
      [
        ShieldCheck,
        "Security Center",
        "Account protection and security assessment",
        "/profile/security",
        CONFIG.securityCenterReady,
      ],
      [
        Smartphone,
        "Devices & Sessions",
        "Manage browser information and account sessions",
        "/profile/devices",
        CONFIG.devicesReady,
      ],
      [
        Landmark,
        "Bank & Payment Methods",
        "Explore bank accounts and payment services",
        "/profile/payment-methods",
        CONFIG.paymentMethodsReady,
      ],
    ],
  },
  {
    title: "Trading & Finance",
    description: "Manage your financial and trading workspace.",
    items: [
      [
        Wallet,
        "My Wallet",
        "Demo balances and financial services",
        "/wallet",
        CONFIG.walletReady,
      ],
      [
        ChartPie,
        "My Portfolio",
        "Assets, exposure and performance",
        "/portfolio",
        CONFIG.portfolioReady,
      ],
      [
        ClipboardList,
        "Orders & Positions",
        "Manage your trading activity",
        "/trade/orders",
        CONFIG.ordersReady,
      ],
      [
        Receipt,
        "Transaction History",
        "Deposits, withdrawals and transfers",
        "/wallet/transactions",
        CONFIG.transactionsReady,
      ],
      [
        FileText,
        "Account Statements",
        "Financial records and account reports",
        "/profile/statements",
        CONFIG.statementsReady,
      ],
      [
        BellRing,
        "Price Alerts",
        "Personalized market notifications",
        "/notifications/alerts",
        CONFIG.priceAlertsReady,
      ],
    ],
  },
  {
    title: "Rewards & Services",
    description: "Explore additional account services.",
    items: [
      [
        Users,
        "Refer & Earn",
        "Referral links and referral activity",
        "/profile/referrals",
        CONFIG.referralReady,
      ],
      [
        Gift,
        "Rewards Center",
        "Eligible benefits and reward history",
        "/profile/rewards",
        CONFIG.rewardsReady,
      ],
      [
        Headphones,
        "Help & Support",
        "Support tickets and assistance",
        "/support",
        CONFIG.supportReady,
      ],
      [
        Scale,
        "Terms & Conditions",
        "Platform terms and legal information",
        "/terms",
        CONFIG.legalPagesReady,
      ],
      [
        LockKeyhole,
        "Privacy Policy",
        "Personal information and data protection",
        "/privacy",
        CONFIG.legalPagesReady,
      ],
    ],
  },
];

// ==========================================
// 03. DISPLAY UTILITIES
// ==========================================

function maskEmail(value) {
  const email = String(value || "");
  const index = email.lastIndexOf("@");

  return index > 0
    ? email.slice(0, 1) + "••••" + email.slice(index)
    : "Unavailable";
}

function shortId(value) {
  const id = String(value || "");

  if (!id) return "Unavailable";

  return id.length > 12
    ? id.slice(0, 8) + "…" + id.slice(-4)
    : id;
}

function formatDate(value) {
  if (!value) return "Unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatAmount(value, currency) {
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
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${value} ${currency || ""}`;
  }
}

// ==========================================
// 04. PREMIUM STATUS LABEL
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
// 05. PREMIUM FEATURE CARD
// ==========================================

function FeatureCard({
  item,
  gold,
  cardStyle,
  animationsEnabled,
  feedback,
}) {
  const [Icon, title, description, href, ready] = item;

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
        <Icon size={23} strokeWidth={1.8} />
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <h3 className="text-sm font-semibold">
          {title}
        </h3>

        <p className="app-muted text-[11px] leading-relaxed">
          {description}
        </p>

        {!ready && (
          <span className="app-muted inline-flex items-center gap-1 text-[10px]">
            <Clock3 size={11} />
            Coming soon
          </span>
        )}
      </div>

      {ready ? (
        <ChevronRight
          size={19}
          className="shrink-0"
          style={{ color: gold }}
        />
      ) : (
        <LockKeyhole
          size={15}
          className="app-muted shrink-0"
        />
      )}
    </>
  );

  const className =
    "flex min-h-[88px] items-center gap-3 rounded-2xl border p-4";

  if (!ready) {
    return (
      <div
        aria-disabled="true"
        className={className}
        style={cardStyle}
      >
        {content}
      </div>
    );
  }

  return (
    <motion.div
      whileTap={
        animationsEnabled
          ? { scale: 0.985 }
          : undefined
      }
    >
      <Link
        href={href}
        className={`${className} transition-shadow hover:shadow-lg`}
        style={cardStyle}
        onClick={() => void feedback("navigation")}
      >
        {content}
      </Link>
    </motion.div>
  );
}

// ==========================================
// 06. ACCOUNT OVERVIEW CARD
// ==========================================

function OverviewCard({
  icon: Icon,
  title,
  value,
  description,
  color,
  gold,
  cardStyle,
  href,
  feedback,
}) {
  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <Icon
          size={22}
          style={{ color: color || gold }}
        />

        {href && (
          <ChevronRight
            size={15}
            style={{ color: gold }}
          />
        )}
      </div>

      <p className="app-muted text-[11px]">
        {title}
      </p>

      <p
        className="break-words text-sm font-semibold"
        style={{ color: color || undefined }}
      >
        {value}
      </p>

      <p className="app-muted text-[10px] leading-relaxed">
        {description}
      </p>
    </>
  );

  const className =
    "block min-w-0 space-y-3 rounded-2xl border p-4";

  return href ? (
    <Link
      href={href}
      className={className}
      style={cardStyle}
      onClick={() => void feedback("navigation")}
    >
      {content}
    </Link>
  ) : (
    <div className={className} style={cardStyle}>
      {content}
    </div>
  );
}

// ==========================================
// 07. PREMIUM SHORTCUT CARD
// ==========================================

function ShortcutCard({
  icon: Icon,
  eyebrow,
  title,
  description,
  notice,
  buttonLabel,
  href,
  gold,
  dark,
  cardStyle,
  feedback,
  children,
}) {
  return (
    <section
      className="relative space-y-4 overflow-hidden rounded-[26px] border p-5"
      style={{
        ...cardStyle,
        background: dark
          ? "linear-gradient(145deg,#292218,#191a1d 70%)"
          : "linear-gradient(145deg,#fff7e3,#ffffff 70%)",
      }}
    >
      <div
        aria-hidden="true"
        className="absolute left-8 right-8 top-0 h-px"
        style={{
          background:
            "linear-gradient(90deg,transparent,#d4af37,transparent)",
        }}
      />

      <div className="flex items-start gap-4">
        <div
          className="flex size-14 shrink-0 items-center justify-center rounded-2xl border"
          style={{
            background: `${gold}12`,
            borderColor: `${gold}30`,
            color: gold,
          }}
        >
          <Icon size={30} strokeWidth={1.7} />
        </div>

        <div className="min-w-0 flex-1">
          <p
            className="text-[10px] font-semibold uppercase tracking-widest"
            style={{ color: gold }}
          >
            {eyebrow}
          </p>

          <h2 className="mt-2 text-base font-bold">
            {title}
          </h2>

          <p className="app-muted mt-2 text-xs leading-relaxed">
            {description}
          </p>
        </div>
      </div>

      {children}

      {notice && (
        <div
          className="flex items-start gap-2 rounded-xl border p-3"
          style={{
            background: `${gold}08`,
            borderColor: `${gold}20`,
          }}
        >
          <LockKeyhole
            size={16}
            className="shrink-0"
            style={{ color: gold }}
          />

          <p className="app-muted text-[11px] leading-relaxed">
            {notice}
          </p>
        </div>
      )}

      <Link
        href={href}
        onClick={() => void feedback("navigation")}
        className="gold-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold"
      >
        <Icon size={18} />
        {buttonLabel}
        <ChevronRight size={17} />
      </Link>
    </section>
  );
}

// ==========================================
// 08. INFORMATION TILE
// ==========================================

function InfoTile({
  icon: Icon,
  label,
  value,
  gold,
  color,
}) {
  return (
    <div
      className="min-w-0 space-y-3 rounded-xl border p-3"
      style={{
        background: `${gold}05`,
        borderColor: `${gold}25`,
      }}
    >
      {Icon && (
        <Icon size={21} style={{ color: gold }} />
      )}

      <p className="app-muted text-[10px]">
        {label}
      </p>

      <p
        className="break-words text-sm font-semibold tabular-nums"
        style={{ color: color || undefined }}
      >
        {value}
      </p>
    </div>
  );
}

// ==========================================
// 09. ADVANCED WALLET SHORTCUT V1.6
// ==========================================

function WalletShortcut({
  wallet,
  privacyMode,
  togglePrivacyMode,
  animationsEnabled,
  gold,
  dark,
  green,
  warning,
  cardStyle,
  feedback,
}) {
  const ready = Boolean(
    wallet.ready &&
    wallet.wallet &&
    wallet.isDemo === true
  );

  const ledgerCurrency =
    wallet.ledgerCurrency || "USD";

  function getBalance(key, originalKey) {
    if (privacyMode) {
      return "••••••";
    }

    if (!ready) {
      return "Unavailable";
    }

    const converted =
      wallet.displayBalances?.[key];

    if (
      typeof converted?.formatted === "string" &&
      converted.formatted.trim() &&
      converted.formatted !== "—"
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

  const displayedCurrency =
    wallet.displayBalances?.total?.currency ||
    ledgerCurrency;

  return (
    <ShortcutCard
      icon={Wallet}
      eyebrow="Financial Control Center"
      title="My Wallet"
      description="View demonstration balances, wallet assets and financial services."
      notice="All displayed balances are demonstration data. Real deposits, withdrawals and asset transfers remain disabled."
      buttonLabel="Open My Wallet"
      href="/wallet"
      gold={gold}
      dark={dark}
      cardStyle={cardStyle}
      feedback={feedback}
    >
      <div
        className="relative isolate overflow-hidden rounded-[24px] border p-5"
        style={{
          background: dark
            ? "linear-gradient(135deg,#3c2d15,#241e15 40%,#101113 85%)"
            : "linear-gradient(135deg,#fff0b9,#f8e5b0 40%,#ffffff 90%)",
          borderColor: `${gold}60`,
          boxShadow: `0 12px 30px ${gold}12`,
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-16 size-[200px] rounded-full border"
          style={{ borderColor: `${gold}20` }}
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -right-10 opacity-[0.06]"
          style={{ color: gold }}
        >
          <Wallet size={190} />
        </div>

        <div className="relative space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div
              className="flex items-center gap-2"
              style={{ color: gold }}
            >
              <ChartCandlestick size={20} />

              <span className="text-[10px] font-bold tracking-widest">
                SPL WALLET
              </span>
            </div>

            <Status color={warning}>
              DEMO
            </Status>
          </div>

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-3">
              <p className="app-muted text-[11px] uppercase tracking-wider">
                Total Wallet Balance
              </p>

              {wallet.loading && !ready && !privacyMode ? (
                <LoaderCircle
                  size={28}
                  className="motion-safe:animate-spin"
                  style={{ color: gold }}
                />
              ) : (
                <motion.p
                  key={totalBalance}
                  initial={
                    animationsEnabled
                      ? { opacity: 0.6 }
                      : false
                  }
                  animate={{ opacity: 1 }}
                  className="break-words text-2xl font-bold tabular-nums sm:text-3xl"
                  style={{ color: gold }}
                >
                  {totalBalance}
                </motion.p>
              )}

              <p className="app-muted text-[10px]">
                {displayedCurrency} · Demo balance
              </p>
            </div>

            <button
              type="button"
              aria-label="Toggle wallet balance privacy"
              aria-pressed={privacyMode}
              onClick={() => {
                togglePrivacyMode();
                void feedback("click");
              }}
              className="glass-button flex size-10 shrink-0 items-center justify-center rounded-xl"
              style={{ color: gold }}
            >
              {privacyMode
                ? <EyeOff size={19} />
                : <Eye size={19} />}
            </button>
          </div>

          <div
            className="grid grid-cols-2 gap-4 border-t pt-4"
            style={{ borderColor: `${gold}30` }}
          >
            <div className="min-w-0 space-y-2">
              <p className="app-muted text-[10px]">
                Available Balance
              </p>

              <p
                className="break-words text-sm font-bold tabular-nums"
                style={{ color: green }}
              >
                {availableBalance}
              </p>
            </div>

            <div className="min-w-0 space-y-2">
              <p className="app-muted text-[10px]">
                Locked Balance
              </p>

              <p className="break-words text-sm font-bold tabular-nums">
                {lockedBalance}
              </p>
            </div>
          </div>

          <div
            className="flex items-center gap-2 border-t pt-3"
            style={{ borderColor: `${gold}20` }}
          >
            <ShieldCheck
              size={16}
              style={{ color: gold }}
            />

            <span className="app-muted text-[10px]">
              Demonstration financial workspace
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <InfoTile
          icon={ArrowDownLeft}
          label="Pending Deposits"
          value={getBalance(
            "pendingDeposits",
            "pendingDeposits"
          )}
          gold={gold}
          color={warning}
        />

        <InfoTile
          icon={ArrowUpRight}
          label="Pending Withdrawals"
          value={getBalance(
            "pendingWithdrawals",
            "pendingWithdrawals"
          )}
          gold={gold}
          color={warning}
        />
      </div>

      {wallet.error && (
        <p
          role="status"
          className="text-xs"
          style={{ color: warning }}
        >
          Demo wallet information could not be refreshed.
        </p>
      )}
    </ShortcutCard>
  );
}

// ==========================================
// 10. FINANCIAL MANAGEMENT SHORTCUT
// ==========================================

function FinancialShortcut({
  gold,
  dark,
  warning,
  cardStyle,
  feedback,
  currency,
}) {
  return (
    <ShortcutCard
      icon={Landmark}
      eyebrow="Financial Account Management"
      title="Bank & Payment Methods"
      description="Explore bank account verification, payment categories and future financial services."
      notice="Bank registration and real financial operations require secure backend and approved provider integrations."
      buttonLabel="Manage Bank & Payment Methods"
      href="/profile/payment-methods"
      gold={gold}
      dark={dark}
      cardStyle={cardStyle}
      feedback={feedback}
    >
      <div
        className="relative overflow-hidden rounded-2xl border p-4"
        style={{
          background: dark
            ? "linear-gradient(135deg,#342919,#17181a)"
            : "linear-gradient(135deg,#fff0ca,#ffffff)",
          borderColor: `${gold}35`,
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-5 -bottom-8 opacity-[0.07]"
          style={{ color: gold }}
        >
          <Landmark size={140} />
        </div>

        <div className="relative space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span
              className="text-[10px] font-bold tracking-widest"
              style={{ color: gold }}
            >
              SPL FINANCIAL SERVICES
            </span>

            <ShieldCheck
              size={22}
              style={{ color: gold }}
            />
          </div>

          <p className="app-muted text-[11px]">
            Linked Bank Account
          </p>

          <h3 className="text-xl font-bold">
            Unavailable
          </h3>

          <Status color={warning}>
            <Clock3 size={11} />
            Integration pending
          </Status>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <InfoTile
          icon={ShieldCheck}
          label="Bank verification"
          value="Unavailable"
          gold={gold}
          color={warning}
        />

        <InfoTile
          icon={Globe}
          label="Display currency"
          value={currency}
          gold={gold}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {[
          [ArrowDownLeft, "Deposit"],
          [ArrowUpRight, "Withdrawal"],
        ].map(([Icon, label]) => (
          <div
            key={label}
            aria-disabled="true"
            className="space-y-3 rounded-xl border p-3"
            style={{
              borderColor: `${gold}20`,
              background: `${gold}05`,
            }}
          >
            <Icon size={23} style={{ color: gold }} />

            <p className="text-xs font-semibold">
              {label}
            </p>

            <span className="app-muted flex items-center gap-1 text-[10px]">
              <LockKeyhole size={11} />
              Unavailable
            </span>
          </div>
        ))}
      </div>

      <div
        className="grid grid-cols-4 gap-2 rounded-xl border p-3"
        style={{ borderColor: `${gold}20` }}
      >
        {[
          [Landmark, "Bank"],
          [CreditCard, "Card"],
          [Bitcoin, "Crypto"],
          [Wallet, "Wallet"],
        ].map(([Icon, label]) => (
          <div
            key={label}
            className="flex flex-col items-center gap-2 text-center"
          >
            <Icon size={20} style={{ color: gold }} />

            <span className="app-muted text-[10px]">
              {label}
            </span>
          </div>
        ))}
      </div>

      <p className="app-muted text-[10px] leading-relaxed">
        Payment categories are planned integrations.
        Display currency is not a settlement currency guarantee.
      </p>
    </ShortcutCard>
  );
}

// ==========================================
// 11. QUICK PREFERENCE BUTTON
// ==========================================

function PreferenceButton({
  icon: Icon,
  label,
  pressed,
  onClick,
  gold,
  animationsEnabled,
}) {
  return (
    <motion.button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      whileTap={
        animationsEnabled
          ? { scale: 0.96 }
          : undefined
      }
      className="glass-button flex min-h-[90px] flex-col items-center justify-center gap-3 rounded-2xl p-3"
    >
      <Icon size={23} style={{ color: gold }} />

      <span className="text-[11px]">
        {label}
      </span>
    </motion.button>
  );
}

// ==========================================
// 12. SECURE LOGOUT DIALOG
// ==========================================

function LogoutDialog({
  open,
  busy,
  error,
  onCancel,
  onConfirm,
  gold,
  dark,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    }

    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="logout-title"
      aria-describedby="logout-description"
      onCancel={(event) => {
        event.preventDefault();

        if (!busy) {
          onCancel();
        }
      }}
      className="fixed inset-0 m-auto w-[calc(100%-32px)] max-w-sm rounded-[28px] border p-6 backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      style={{
        background: dark ? "#191a1d" : "#ffffff",
        color: dark ? "#f6f4ef" : "#17191f",
        borderColor: `${gold}40`,
      }}
    >
      <div className="space-y-5 text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl border border-red-500/25 bg-red-500/10">
          <LogOut size={30} className="text-red-500" />
        </div>

        <h2
          id="logout-title"
          className="text-xl font-semibold"
        >
          Sign out?
        </h2>

        <p
          id="logout-description"
          className="app-muted text-sm leading-relaxed"
        >
          You will be signed out of your account.
          You can sign in again using your registered
          credentials.
        </p>

        {error && (
          <p role="alert" className="text-xs text-red-500">
            {error}
          </p>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy ? (
            <LoaderCircle
              size={19}
              className="motion-safe:animate-spin"
            />
          ) : (
            <LogOut size={19} />
          )}

          {busy ? "Signing out..." : "Confirm logout"}
        </button>

        <button
          type="button"
          autoFocus
          disabled={busy}
          onClick={onCancel}
          className="glass-button min-h-12 w-full rounded-xl text-sm"
        >
          Cancel
        </button>
      </div>
    </dialog>
  );
}

// ==========================================
// 13. MAIN PROFILE PAGE
// ==========================================

export default function ProfilePage() {
  const router = useRouter();

  const auth = useAuth();
  const security = useSecurity();
  const wallet = useWallet();

  const {
    preferences,
    animationsEnabled,
    toggleTheme,
    togglePrivacyMode,
    setSound,
    feedback,
  } = useAppPreferences();

  const [message, setMessage] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const mounted = useRef(false);
  const operationLock = useRef(false);
  const accountRef = useRef(auth.userId);

  const dark = preferences.theme === "dark";
  const privacyMode = preferences.privacyMode;
  const currency = preferences.currency || "USD";

  const gold = dark ? "#efc872" : "#94651d";
  const green = dark ? "#4ade80" : "#15803d";
  const warning = dark ? "#fbbf24" : "#b45309";
  const red = dark ? "#f87171" : "#b91c1c";

  const cardStyle = {
    background: dark ? "#191a1d" : "#ffffff",
    borderColor: `${gold}30`,
    boxShadow: dark
      ? "0 8px 30px rgba(0,0,0,0.18)"
      : "0 8px 30px rgba(148,101,29,0.05)",
  };

  const busy = Boolean(
    refreshing ||
    signingOut ||
    auth.loading ||
    auth.isBusy ||
    auth.isVerifying
  );

  // ========================================
  // 14. VERIFIED ACCOUNT PROTECTION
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

  const accountName = privacyMode
    ? "Private account"
    : auth.displayName || "Account holder";

  const accountEmail = privacyMode
    ? "••••••••"
    : maskEmail(auth.user?.email);

  const accountId = privacyMode
    ? "••••••••"
    : shortId(auth.userId);

  const initials = String(
    auth.initials || "SPL"
  ).slice(0, 3);

  // ========================================
  // 15. SECURITY ASSESSMENT
  // ========================================

  const securityComplete =
    security.snapshotComplete === true;

  const securityScore =
    securityComplete &&
    typeof security.securityScore === "number" &&
    Number.isFinite(security.securityScore)
      ? Math.min(
          100,
          Math.max(0, Math.round(security.securityScore))
        )
      : null;

  const mfaEnabled =
    securityComplete &&
    typeof security.mfaEnabled === "boolean"
      ? security.mfaEnabled
      : null;

  const mfaStatus =
    mfaEnabled === true
      ? "Enabled"
      : mfaEnabled === false
        ? "Not enabled"
        : "Unavailable";

  const assurance =
    auth.assuranceLevel === "aal2"
      ? "MFA verified"
      : auth.assuranceLevel === "aal1"
        ? "Standard"
        : "Unavailable";

  // ========================================
  // 16. CURRENT DEVICE INFORMATION
  // ========================================

  const device = security.device;

  const deviceAvailable =
    device?.available === true;

  const browser = privacyMode
    ? "Hidden"
    : deviceAvailable
      ? device.browser || "Unavailable"
      : "Unavailable";

  const operatingSystem = privacyMode
    ? "Hidden"
    : deviceAvailable
      ? device.operatingSystem || "Unavailable"
      : "Unavailable";

  // ========================================
  // 17. ACCOUNT LIFECYCLE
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
    setLogoutOpen(false);
    setLogoutError("");
  }, [auth.userId]);

  useEffect(() => {
    if (privacyMode) {
      setMessage(null);
    }
  }, [privacyMode]);

  useEffect(() => {
    if (!auth.ready || busy) return;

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
    auth.configured,
    auth.online,
    auth.status,
    auth.hasVerifiedIdentity,
    auth.requiresMfa,
    auth.recoveryMode,
    auth.requiresEmailVerification,
    busy,
    router,
  ]);

  // ========================================
  // 18. ACCOUNT REFRESH
  // ========================================

  async function handleRefresh() {
    if (
      busy ||
      operationLock.current ||
      !auth.configured ||
      !auth.online
    ) {
      return;
    }

    operationLock.current = true;

    const requestedUserId = auth.userId;

    setRefreshing(true);
    setMessage(null);

    try {
      const result = await auth.synchronizeAuth({
        force: true,
      });

      if (
        !mounted.current ||
        accountRef.current !== requestedUserId
      ) {
        return;
      }

      if (result?.success === false) {
        throw new Error("Account refresh failed");
      }
    } catch {
      if (
        mounted.current &&
        accountRef.current === requestedUserId
      ) {
        setMessage({
          type: "error",
          text: "Unable to refresh account information.",
        });

        void feedback("error");
      }
    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setRefreshing(false);
      }
    }
  }

  // ========================================
  // 19. COPY ACCOUNT ID
  // ========================================

  async function handleCopy() {
    if (
      privacyMode ||
      !verified ||
      !auth.userId
    ) {
      return;
    }

    const requestedUserId = auth.userId;

    try {
      await navigator.clipboard.writeText(
        requestedUserId
      );

      if (
        mounted.current &&
        accountRef.current === requestedUserId
      ) {
        setMessage({
          type: "success",
          text: "Account ID copied.",
        });

        void feedback("success");
      }
    } catch {
      if (
        mounted.current &&
        accountRef.current === requestedUserId
      ) {
        setMessage({
          type: "error",
          text: "Unable to copy account ID.",
        });
      }
    }
  }

  // ========================================
  // 20. SECURE LOGOUT
  // ========================================

  async function handleLogout() {
    if (
      busy ||
      operationLock.current ||
      !verified ||
      !logoutOpen
    ) {
      return;
    }

    operationLock.current = true;

    const requestedUserId = auth.userId;

    setSigningOut(true);
    setLogoutError("");

    try {
      const result = await auth.logout();

      if (!mounted.current) return;

      if (
        accountRef.current &&
        accountRef.current !== requestedUserId
      ) {
        return;
      }

      if (result?.success !== true) {
        throw new Error("Logout failed");
      }

      setLogoutOpen(false);

      void feedback("success");

      router.replace("/login");
    } catch {
      if (
        mounted.current &&
        accountRef.current === requestedUserId
      ) {
        setLogoutError(
          "Unable to sign out. Please try again."
        );

        void feedback("error");
      }
    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setSigningOut(false);
      }
    }
  }

  // ========================================
  // 21. LOADING SCREEN
  // ========================================

  if (
    !auth.ready ||
    auth.isInitializing ||
    (auth.isVerifying && !verified)
  ) {
    return (
      <main className="app-page flex min-h-[60vh] items-center justify-center p-5">
        <div
          role="status"
          className="w-full max-w-sm space-y-5 rounded-3xl border p-8 text-center"
          style={cardStyle}
        >
          <UserRound
            size={46}
            className="mx-auto"
            style={{ color: gold }}
          />

          <LoaderCircle
            size={25}
            className="mx-auto motion-safe:animate-spin"
            style={{ color: gold }}
          />

          <h1 className="text-xl font-bold">
            Loading your profile
          </h1>

          <p className="app-muted text-xs">
            Verifying account information...
          </p>
        </div>
      </main>
    );
  }

  // ========================================
  // 22. PROTECTED ACCOUNT FALLBACK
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
            Account verification required
          </h1>

          <p className="app-muted text-sm">
            A verified account session is required
            to access personal information.
          </p>

          <button
            type="button"
            disabled={
              busy ||
              !auth.online ||
              !auth.configured
            }
            onClick={handleRefresh}
            className="gold-button min-h-12 w-full rounded-xl disabled:opacity-50"
          >
            Refresh account status
          </button>

          <Link
            href="/login"
            className="glass-button flex min-h-12 items-center justify-center rounded-xl"
          >
            Return to sign in
          </Link>

          {message && (
            <p
              role="alert"
              className="text-xs"
              style={{ color: red }}
            >
              {message.text}
            </p>
          )}
        </section>
      </main>
    );
  }

  // ========================================
  // 23. SHARED COMPONENT PROPERTIES
  // ========================================

  const featureProps = {
    gold,
    cardStyle,
    animationsEnabled,
    feedback,
  };

  const shortcutProps = {
    gold,
    dark,
    cardStyle,
    feedback,
  };

  // ========================================
  // 24. PREMIUM MAIN INTERFACE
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
                href="/"
                aria-label="Back to dashboard"
                onClick={() => void feedback("navigation")}
                className="glass-button flex size-11 shrink-0 items-center justify-center rounded-xl"
              >
                <ArrowLeft size={20} />
              </Link>

              <div>
                <h1 className="text-2xl font-bold">
                  My Profile
                </h1>

                <p className="app-muted text-[11px]">
                  Account Control Center
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Refresh profile"
              disabled={busy || !auth.online}
              onClick={handleRefresh}
              className="glass-button flex size-11 shrink-0 items-center justify-center rounded-xl disabled:opacity-40"
              style={{ color: gold }}
            >
              <RefreshCw
                size={19}
                className={
                  refreshing
                    ? "motion-safe:animate-spin"
                    : ""
                }
              />
            </button>
          </header>

          {/* NETWORK STATUS */}

          {!auth.online && (
            <p
              role="status"
              className="rounded-2xl border p-4 text-xs"
              style={{
                color: warning,
                borderColor: `${warning}30`,
              }}
            >
              Network unavailable. Some account
              operations may be unavailable.
            </p>
          )}

          {/* OPERATION MESSAGE */}

          {message && (
            <p
              role={
                message.type === "error"
                  ? "alert"
                  : "status"
              }
              className="rounded-2xl border p-4 text-xs"
              style={{
                color:
                  message.type === "error"
                    ? red
                    : green,
                borderColor: `${gold}30`,
              }}
            >
              {message.text}
            </p>
          )}

          {/* PREMIUM ACCOUNT CARD */}

          <section
            className="relative overflow-hidden rounded-[30px] border p-5 sm:p-7"
            style={cardStyle}
          >
            <div
              aria-hidden="true"
              className="absolute left-10 right-10 top-0 h-px"
              style={{
                background:
                  "linear-gradient(90deg,transparent,#d4af37,transparent)",
              }}
            />

            <div className="space-y-6">
              <div className="flex items-center justify-between">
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
                  size={23}
                  style={{ color: gold }}
                />
              </div>

              <div className="flex items-center gap-4">
                <Link
                  href="/profile/personal-information"
                  aria-label="Open personal information"
                  onClick={() => void feedback("navigation")}
                  className="flex size-[74px] shrink-0 items-center justify-center rounded-[24px] border text-2xl font-bold"
                  style={{
                    background:
                      "linear-gradient(145deg,#fff0ae,#d4af37,#94651d)",
                    borderColor: "#e8c878",
                    color: "#17130b",
                    boxShadow:
                      "0 8px 30px rgba(212,175,55,0.18)",
                  }}
                >
                  {privacyMode
                    ? <UserRound size={32} />
                    : initials}
                </Link>

                <div className="min-w-0 flex-1 space-y-2">
                  <h2 className="break-words text-xl font-bold">
                    {accountName}
                  </h2>

                  <p className="app-muted break-all text-xs">
                    {accountEmail}
                  </p>

                  <Status color={green}>
                    <CheckCircle2 size={12} />
                    Email verified
                  </Status>
                </div>
              </div>

              <div
                className="flex items-center justify-between gap-3 rounded-2xl border p-4"
                style={{
                  background: `${gold}06`,
                  borderColor: `${gold}25`,
                }}
              >
                <div className="min-w-0 space-y-2">
                  <p className="app-muted text-[10px] uppercase tracking-wider">
                    Account ID
                  </p>

                  <p
                    className="break-all font-mono text-sm font-medium"
                    style={{ color: gold }}
                  >
                    {accountId}
                  </p>
                </div>

                <button
                  type="button"
                  aria-label="Copy full account ID"
                  disabled={privacyMode}
                  onClick={handleCopy}
                  className="glass-button flex size-10 shrink-0 items-center justify-center rounded-xl disabled:opacity-40"
                  style={{ color: gold }}
                >
                  <Copy size={17} />
                </button>
              </div>

              <div
                className="border-t"
                style={{ borderColor: `${gold}20` }}
              />

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="app-muted text-[11px]">
                    Member since
                  </p>

                  <p className="text-sm font-semibold">
                    {privacyMode
                      ? "••••••"
                      : formatDate(auth.user?.createdAt)}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="app-muted text-[11px]">
                    Account session
                  </p>

                  <p
                    className="text-sm font-semibold"
                    style={{ color: green }}
                  >
                    Authenticated
                  </p>
                </div>
              </div>

              <Link
                href="/profile/personal-information"
                onClick={() => void feedback("navigation")}
                className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold"
                style={{ color: gold }}
              >
                <UserRoundPen size={17} />
                View Personal Information
                <ChevronRight size={16} />
              </Link>
            </div>
          </section>

          {/* ACCOUNT OVERVIEW */}

          <section className="space-y-4">
            <h2
              className="text-xs font-semibold uppercase tracking-widest"
              style={{ color: gold }}
            >
              Account Overview
            </h2>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <OverviewCard
                icon={Mail}
                title="Email verification"
                value="Verified"
                description="Registered email confirmed"
                color={green}
                {...shortcutProps}
              />

              <OverviewCard
                icon={Fingerprint}
                title="Identity verification"
                value="Unavailable"
                description="Open KYC & Compliance Center"
                href="/profile/verification"
                {...shortcutProps}
              />

              <OverviewCard
                icon={ShieldCheck}
                title="Session assurance"
                value={assurance}
                description="Open Security Center"
                href="/profile/security"
                {...shortcutProps}
              />

              <OverviewCard
                icon={Globe}
                title="Display currency"
                value={currency}
                description="Application preference"
                {...shortcutProps}
              />
            </div>
          </section>

          {/* NEW PREMIUM WALLET SHORTCUT V1.6 */}

          {CONFIG.walletReady && (
            <WalletShortcut
              wallet={wallet}
              privacyMode={privacyMode}
              togglePrivacyMode={togglePrivacyMode}
              animationsEnabled={animationsEnabled}
              green={green}
              warning={warning}
              {...shortcutProps}
            />
          )}

          {/* IDENTITY VERIFICATION */}

          {CONFIG.identityVerificationReady && (
            <ShortcutCard
              icon={Fingerprint}
              eyebrow="KYC & Compliance"
              title="Identity Verification Center"
              description="Explore identity verification requirements, document categories and account eligibility."
              notice="Verification provider integration pending. Document collection is unavailable."
              buttonLabel="Open Verification Center"
              href="/profile/verification"
              {...shortcutProps}
            />
          )}

          {/* SECURITY CENTER */}

          {CONFIG.securityCenterReady && (
            <ShortcutCard
              icon={ShieldCheck}
              eyebrow="Advanced Account Protection"
              title="Security Center"
              description="Review authentication protection, security assessment and account activity."
              notice="Security assessment is informational. Password and authenticator management require additional pages."
              buttonLabel="Open Security Center"
              href="/profile/security"
              {...shortcutProps}
            >
              <div className="grid grid-cols-2 gap-3">
                <InfoTile
                  icon={ShieldCheck}
                  label="Security assessment"
                  value={
                    securityScore === null
                      ? "Unavailable"
                      : `${securityScore}/100`
                  }
                  gold={gold}
                  color={gold}
                />

                <InfoTile
                  icon={Fingerprint}
                  label="Two-factor authentication"
                  value={mfaStatus}
                  gold={gold}
                  color={
                    mfaEnabled === true
                      ? green
                      : warning
                  }
                />
              </div>
            </ShortcutCard>
          )}

          {/* DEVICES & SESSIONS */}

          {CONFIG.devicesReady && (
            <ShortcutCard
              icon={Smartphone}
              eyebrow="Session Management"
              title="Devices & Sessions"
              description="Review your current browser, authentication session and available session management controls."
              notice="Device information is detected locally. Verified device tracking and individual device history are not yet available."
              buttonLabel="Manage Devices & Sessions"
              href="/profile/devices"
              {...shortcutProps}
            >
              <div className="grid grid-cols-2 gap-3">
                <InfoTile
                  icon={Globe}
                  label="Current browser"
                  value={browser}
                  gold={gold}
                />

                <InfoTile
                  icon={Smartphone}
                  label="Operating system"
                  value={operatingSystem}
                  gold={gold}
                />
              </div>

              <div
                className="flex items-center justify-between gap-3 rounded-xl border p-3"
                style={{ borderColor: `${gold}25` }}
              >
                <span className="app-muted text-xs">
                  Current account session
                </span>

                <Status color={green}>
                  Authenticated
                </Status>
              </div>
            </ShortcutCard>
          )}

          {/* FINANCIAL MANAGEMENT */}

          {CONFIG.paymentMethodsReady && (
            <FinancialShortcut
              {...shortcutProps}
              warning={warning}
              currency={currency}
            />
          )}

          {/* QUICK PREFERENCES */}

          <section
            className="space-y-4 rounded-3xl border p-5"
            style={cardStyle}
          >
            <h2 className="text-sm font-semibold">
              Quick Preferences
            </h2>

            <div className="grid grid-cols-3 gap-3">
              <PreferenceButton
                icon={dark ? Sun : Moon}
                label={dark ? "Light mode" : "Dark mode"}
                gold={gold}
                animationsEnabled={animationsEnabled}
                onClick={() => {
                  toggleTheme();
                  void feedback("click");
                }}
              />

              <PreferenceButton
                icon={privacyMode ? EyeOff : Eye}
                label={
                  privacyMode
                    ? "Privacy on"
                    : "Privacy off"
                }
                pressed={privacyMode}
                gold={gold}
                animationsEnabled={animationsEnabled}
                onClick={() => {
                  togglePrivacyMode();
                  void feedback("click");
                }}
              />

              <PreferenceButton
                icon={
                  preferences.sound ? Volume2 : VolumeX
                }
                label={
                  preferences.sound
                    ? "Sound on"
                    : "Sound off"
                }
                pressed={preferences.sound}
                gold={gold}
                animationsEnabled={animationsEnabled}
                onClick={() => setSound(!preferences.sound)}
              />
            </div>
          </section>

          {/* PROFILE FEATURE DIRECTORY */}

          {SECTIONS.map((section) => (
            <section
              key={section.title}
              className="space-y-4"
            >
              <div className="space-y-1">
                <h2
                  className="text-xs font-semibold uppercase tracking-widest"
                  style={{ color: gold }}
                >
                  {section.title}
                </h2>

                <p className="app-muted text-xs">
                  {section.description}
                </p>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {section.items.map((item) => (
                  <FeatureCard
                    key={item[3]}
                    item={item}
                    {...featureProps}
                  />
                ))}
              </div>
            </section>
          ))}

          {/* ACCOUNT CONTROLS */}

          <section className="space-y-4">
            <h2
              className="text-xs font-semibold uppercase tracking-widest"
              style={{ color: gold }}
            >
              Account Controls
            </h2>

            <FeatureCard
              item={[
                Settings,
                "Settings",
                "Theme, currency, sound and application preferences",
                "/settings",
                CONFIG.settingsReady,
              ]}
              {...featureProps}
            />

            <FeatureCard
              item={[
                Handshake,
                "Partner Login",
                "Authorized partner workspace and commissions",
                "/partner/login",
                CONFIG.partnerPortalReady,
              ]}
              {...featureProps}
            />

            <motion.button
              type="button"
              disabled={busy}
              whileTap={
                animationsEnabled && !busy
                  ? { scale: 0.985 }
                  : undefined
              }
              onClick={() => {
                setLogoutError("");
                setLogoutOpen(true);
                void feedback("click");
              }}
              className="flex min-h-[88px] w-full items-center gap-4 rounded-2xl border border-red-500/25 bg-red-500/5 p-4 text-left disabled:opacity-50"
            >
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
                <LogOut size={23} style={{ color: red }} />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <h3
                  className="text-sm font-semibold"
                  style={{ color: red }}
                >
                  Logout
                </h3>

                <p className="app-muted text-[11px]">
                  Securely sign out of your account
                </p>
              </div>

              <ChevronRight
                size={19}
                style={{ color: red }}
              />
            </motion.button>
          </section>

          {/* PLATFORM PROTECTION NOTICE */}

          <div
            className="flex items-start gap-3 rounded-2xl border p-4"
            style={{
              background: `${gold}08`,
              borderColor: `${gold}25`,
            }}
          >
            <AlertCircle
              size={20}
              className="shrink-0"
              style={{ color: gold }}
            />

            <p className="app-muted text-xs leading-relaxed">
              Wallet balances are demonstration data.
              Real-money trading, deposits, withdrawals,
              bank account registration and identity
              verification processing remain unavailable
              until required backend, provider and
              compliance integrations are completed.
            </p>
          </div>

          {/* PREMIUM FOOTER */}

          <footer className="space-y-3 py-6 text-center">
            <ShieldCheck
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
              Professional Account Control Center
            </p>

            <p className="app-muted text-[10px]">
              Profile V{CONFIG.version}
            </p>
          </footer>
        </motion.div>

        {/* SECURE LOGOUT CONFIRMATION */}

        <LogoutDialog
          open={logoutOpen}
          busy={busy}
          error={logoutError}
          gold={gold}
          dark={dark}
          onCancel={() => {
            if (!operationLock.current) {
              setLogoutOpen(false);
              setLogoutError("");
            }
          }}
          onConfirm={handleLogout}
        />
      </main>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED PREMIUM PROFILE V1.6
// ==========================================

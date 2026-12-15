
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED PREMIUM PROFILE CENTER
// VERSION 1.2
// ==========================================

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
  X,
  Clock3,
  Globe,
  ChartCandlestick,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. CENTRAL PROFILE CONFIGURATION
// ==========================================

const PROFILE_CONFIG = Object.freeze({
  version: "1.2",

  applicationName: "SPL Tradex Pro",

  settingsReady: true,

  personalInformationReady: true,

  identityVerificationReady: true,

  securityCenterReady: false,

  devicesReady: false,

  paymentMethodsReady: false,

  portfolioReady: false,

  ordersReady: false,

  walletReady: false,

  transactionsReady: false,

  statementsReady: false,

  priceAlertsReady: false,

  referralReady: false,

  rewardsReady: false,

  supportReady: false,

  partnerPortalReady: false,

  legalPagesReady: true,

  realTradingEnabled: false,

  realWalletEnabled: false,
});

// ==========================================
// 02. PROFILE FEATURE DIRECTORY
// ==========================================

const PROFILE_SECTIONS = [
  {
    id: "account",

    title: "Account Management",

    description:
      "Manage your identity and account protection.",

    items: [
      {
        id: "personal",

        icon: UserRoundPen,

        title: "Personal Information",

        description:
          "Manage your registered name and account details",

        href: "/profile/personal-information",

        ready:
          PROFILE_CONFIG.personalInformationReady,
      },

      {
        id: "identity",

        icon: Fingerprint,

        title: "Identity Verification",

        description:
          "KYC and identity document verification",

        href: "/profile/verification",

        ready:
          PROFILE_CONFIG.identityVerificationReady,
      },

      {
        id: "security",

        icon: ShieldCheck,

        title: "Security Center",

        description:
          "Password, MFA and account protection",

        href: "/profile/security",

        ready:
          PROFILE_CONFIG.securityCenterReady,
      },

      {
        id: "devices",

        icon: Smartphone,

        title: "Devices & Sessions",

        description:
          "Manage devices and account sessions",

        href: "/profile/devices",

        ready:
          PROFILE_CONFIG.devicesReady,
      },

      {
        id: "payments",

        icon: Landmark,

        title: "Bank & Payment Methods",

        description:
          "Manage verified payment accounts",

        href: "/profile/payment-methods",

        ready:
          PROFILE_CONFIG.paymentMethodsReady,
      },
    ],
  },

  {
    id: "finance",

    title: "Trading & Finance",

    description:
      "Manage your financial and trading workspace.",

    items: [
      {
        id: "wallet",

        icon: Wallet,

        title: "My Wallet",

        description:
          "Balances, deposits and withdrawals",

        href: "/wallet",

        ready:
          PROFILE_CONFIG.walletReady,
      },

      {
        id: "portfolio",

        icon: ChartPie,

        title: "My Portfolio",

        description:
          "Assets, exposure and performance",

        href: "/portfolio",

        ready:
          PROFILE_CONFIG.portfolioReady,
      },

      {
        id: "orders",

        icon: ClipboardList,

        title: "Orders & Positions",

        description:
          "Manage your trading activity",

        href: "/trade/orders",

        ready:
          PROFILE_CONFIG.ordersReady,
      },

      {
        id: "transactions",

        icon: Receipt,

        title: "Transaction History",

        description:
          "Deposits, withdrawals and transfers",

        href: "/wallet/transactions",

        ready:
          PROFILE_CONFIG.transactionsReady,
      },

      {
        id: "statements",

        icon: FileText,

        title: "Account Statements",

        description:
          "Financial records and account reports",

        href: "/profile/statements",

        ready:
          PROFILE_CONFIG.statementsReady,
      },

      {
        id: "alerts",

        icon: BellRing,

        title: "Price Alerts",

        description:
          "Personalized market notifications",

        href: "/notifications/alerts",

        ready:
          PROFILE_CONFIG.priceAlertsReady,
      },
    ],
  },

  {
    id: "services",

    title: "Rewards & Services",

    description:
      "Explore additional account services.",

    items: [
      {
        id: "referral",

        icon: Users,

        title: "Refer & Earn",

        description:
          "Referral links and referral activity",

        href: "/profile/referrals",

        ready:
          PROFILE_CONFIG.referralReady,
      },

      {
        id: "rewards",

        icon: Gift,

        title: "Rewards Center",

        description:
          "Eligible benefits and reward history",

        href: "/profile/rewards",

        ready:
          PROFILE_CONFIG.rewardsReady,
      },

      {
        id: "support",

        icon: Headphones,

        title: "Help & Support",

        description:
          "Support tickets and assistance",

        href: "/support",

        ready:
          PROFILE_CONFIG.supportReady,
      },

      {
        id: "terms",

        icon: Scale,

        title: "Terms & Conditions",

        description:
          "Platform terms and legal information",

        href: "/terms",

        ready:
          PROFILE_CONFIG.legalPagesReady,
      },

      {
        id: "privacy",

        icon: LockKeyhole,

        title: "Privacy Policy",

        description:
          "Personal information and data protection",

        href: "/privacy",

        ready:
          PROFILE_CONFIG.legalPagesReady,
      },
    ],
  },
];

// ==========================================
// 03. SAFE ACCOUNT DISPLAY UTILITIES
// ==========================================

function maskEmail(value) {
  const email = String(value || "");

  const separator = email.lastIndexOf("@");

  if (separator <= 0) {
    return "••••••";
  }

  return (
    email.slice(0, 1) +
    "••••" +
    email.slice(separator)
  );
}

function shortenAccountId(value) {
  const id = String(value || "");

  if (!id) {
    return "Unavailable";
  }

  if (id.length <= 12) {
    return id;
  }

  return (
    id.slice(0, 8) +
    "…" +
    id.slice(-4)
  );
}

function formatAccountDate(value) {
  if (!value) {
    return "Unavailable";
  }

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

// ==========================================
// 04. PREMIUM BACKGROUND ENGINE
// ==========================================

function ProfileBackground({ dark }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div
        className="absolute -right-32 -top-32 size-[380px] rounded-full blur-[130px]"
        style={{
          background: dark
            ? "#efc87212"
            : "#b9954312",
        }}
      />

      <div
        className="absolute -left-32 top-[450px] size-[350px] rounded-full blur-[130px]"
        style={{
          background: "#b9954309",
        }}
      />
    </div>
  );
}

// ==========================================
// 05. PREMIUM STATUS MESSAGE
// ==========================================

function ProfileMessage({
  children,
  type = "info",
  onDismiss,
}) {
  const color =
    type === "error"
      ? "#ef4444"
      : type === "success"
        ? "#10b981"
        : "#b99543";

  const Icon =
    type === "success"
      ? CheckCircle2
      : AlertCircle;

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className="flex items-start gap-3 rounded-2xl border p-4"
      style={{
        background: `${color}09`,
        borderColor: `${color}35`,
      }}
    >
      <Icon
        size={19}
        className="shrink-0"
        style={{ color }}
        aria-hidden="true"
      />

      <p className="app-muted flex-1 text-xs leading-relaxed">
        {children}
      </p>

      {onDismiss && (
        <button
          type="button"
          aria-label="Dismiss message"
          onClick={onDismiss}
          className="shrink-0"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

// ==========================================
// 06. PREMIUM FEATURE CARD
// ==========================================

function ProfileFeatureCard({
  item,
  gold,
  dark,
  animationsEnabled,
  feedback,
}) {
  const Icon = item.icon;

  const style = {
    background: dark
      ? "rgba(25,26,29,0.94)"
      : "rgba(255,255,255,0.96)",

    borderColor: `${gold}28`,

    boxShadow: dark
      ? "0 8px 24px rgba(0,0,0,0.15)"
      : "0 8px 24px rgba(148,101,29,0.04)",
  };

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
        <Icon
          size={23}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <h3 className="text-sm font-semibold">
          {item.title}
        </h3>

        <p className="app-muted text-[11px] leading-relaxed">
          {item.description}
        </p>

        {!item.ready && (
          <span className="app-muted inline-flex items-center gap-1 text-[10px]">
            <Clock3 size={11} />
            Coming soon
          </span>
        )}
      </div>

      {item.ready ? (
        <ChevronRight
          size={19}
          className="shrink-0"
          style={{ color: gold }}
          aria-hidden="true"
        />
      ) : (
        <LockKeyhole
          size={15}
          className="app-muted shrink-0"
          aria-hidden="true"
        />
      )}
    </>
  );

  if (!item.ready) {
    return (
      <div
        aria-disabled="true"
        className="flex min-h-[88px] items-center gap-3 rounded-2xl border p-4"
        style={style}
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
        href={item.href}
        onClick={() => {
          void feedback("navigation");
        }}
        className="flex min-h-[88px] items-center gap-3 rounded-2xl border p-4 transition-shadow hover:shadow-lg focus-visible:outline-2"
        style={style}
      >
        {content}
      </Link>
    </motion.div>
  );
}

// ==========================================
// 07. PREMIUM PROFILE SECTION
// ==========================================

function ProfileSection({
  section,
  gold,
  dark,
  animationsEnabled,
  feedback,
}) {
  return (
    <motion.section
      initial={
        animationsEnabled
          ? { opacity: 0, y: 10 }
          : false
      }
      whileInView={{
        opacity: 1,
        y: 0,
      }}
      viewport={{
        once: true,
        amount: 0.05,
      }}
      transition={{
        duration: animationsEnabled ? 0.25 : 0,
      }}
      className="space-y-4"
    >
      <div className="space-y-1">
        <h2
          className="text-xs font-semibold uppercase tracking-[0.14em]"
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
          <ProfileFeatureCard
            key={item.id}
            item={item}
            gold={gold}
            dark={dark}
            animationsEnabled={animationsEnabled}
            feedback={feedback}
          />
        ))}
      </div>
    </motion.section>
  );
}

// ==========================================
// 08. ACCOUNT STATUS CARD
// ==========================================

function AccountStatusCard({
  icon: Icon,
  title,
  value,
  description,
  color,
  gold,
  dark,
  href,
  feedback,
}) {
  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <Icon
          size={22}
          style={{ color: color || gold }}
          aria-hidden="true"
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

  const style = {
    background: dark ? "#191a1d" : "#ffffff",
    borderColor: `${gold}25`,
  };

  const className =
    "block min-w-0 space-y-3 rounded-2xl border p-4";

  if (href) {
    return (
      <Link
        href={href}
        className={`${className} transition-shadow hover:shadow-lg`}
        style={style}
        onClick={() => {
          void feedback?.("navigation");
        }}
      >
        {content}
      </Link>
    );
  }

  return (
    <div
      className={className}
      style={style}
    >
      {content}
    </div>
  );
}

// ==========================================
// 09. QUICK PREFERENCE BUTTON
// ==========================================

function PreferenceButton({
  icon: Icon,
  label,
  accessibleLabel,
  pressed,
  onClick,
  gold,
  animationsEnabled,
}) {
  return (
    <motion.button
      type="button"
      aria-label={accessibleLabel || label}
      aria-pressed={pressed}
      onClick={onClick}
      whileTap={
        animationsEnabled
          ? { scale: 0.96 }
          : undefined
      }
      className="glass-button flex min-h-[90px] flex-col items-center justify-center gap-3 rounded-2xl p-3"
    >
      <Icon
        size={23}
        style={{ color: gold }}
        aria-hidden="true"
      />

      <span className="text-[11px]">
        {label}
      </span>
    </motion.button>
  );
}

// ==========================================
// 10. SECURE LOGOUT DIALOG
// ==========================================

function LogoutDialog({
  dialogRef,
  open,
  busy,
  error,
  onCancel,
  onConfirm,
  gold,
  dark,
}) {
  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      dialog.showModal();
    }

    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, dialogRef]);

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
        background: dark
          ? "#191a1d"
          : "#ffffff",

        color: dark
          ? "#f6f4ef"
          : "#17191f",

        borderColor: `${gold}40`,
      }}
    >
      <div className="space-y-5 text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl border border-red-500/25 bg-red-500/10">
          <LogOut
            size={30}
            className="text-red-500"
          />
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
          You will be signed out of your
          account session. You can sign in
          again using your registered
          credentials.
        </p>

        {error && (
          <ProfileMessage type="error">
            {error}
          </ProfileMessage>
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

          {busy
            ? "Signing out..."
            : "Confirm logout"}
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
// 11. MAIN PROFILE PAGE
// ==========================================

export default function ProfilePage() {
  const router = useRouter();

  const auth = useAuth();

  const {
    preferences,
    animationsEnabled,
    toggleTheme,
    togglePrivacyMode,
    setSound,
    feedback,
  } = useAppPreferences();

  // ========================================
  // 12. PROFILE STATE
  // ========================================

  const [message, setMessage] =
    useState(null);

  const [refreshing, setRefreshing] =
    useState(false);

  const [signingOut, setSigningOut] =
    useState(false);

  const [logoutOpen, setLogoutOpen] =
    useState(false);

  const [logoutError, setLogoutError] =
    useState("");

  const operationLock = useRef(false);

  const mounted = useRef(false);

  const dialogRef = useRef(null);

  const accountRef = useRef(auth.userId);

  // ========================================
  // 13. PREMIUM THEME CONFIGURATION
  // ========================================

  const dark = preferences.theme === "dark";

  const privacyMode = preferences.privacyMode;

  const gold = dark
    ? "#efc872"
    : "#94651d";

  const cardStyle = {
    background: dark
      ? "rgba(25,26,29,0.96)"
      : "rgba(255,255,255,0.98)",

    borderColor: `${gold}35`,

    boxShadow: dark
      ? "0 18px 55px rgba(0,0,0,0.28)"
      : "0 18px 55px rgba(148,101,29,0.07)",
  };

  // ========================================
  // 14. VERIFIED ACCOUNT STATE
  // ========================================

  const busy = Boolean(
    refreshing ||
    signingOut ||
    auth.loading ||
    auth.isBusy ||
    auth.isVerifying
  );

  const accountVerified = Boolean(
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
    : shortenAccountId(auth.userId);

  const accountInitials = String(
    auth.initials || "SPL"
  ).slice(0, 3);

  // ========================================
  // 15. COMPONENT LIFECYCLE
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

  // ========================================
  // 16. AUTHENTICATION PROTECTION
  // ========================================

  useEffect(() => {
    if (!auth.ready || busy) {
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
  // 17. REFRESH VERIFIED ACCOUNT
  // ========================================

  async function handleRefresh() {
    if (
      operationLock.current ||
      busy ||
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
      const result =
        await auth.synchronizeAuth({
          force: true,
        });

      if (
        !mounted.current ||
        accountRef.current !== requestedUserId
      ) {
        return;
      }

      if (result?.success === false) {
        setMessage({
          type: "error",

          text:
            "Unable to verify your account. Please try again.",
        });

        void feedback("error");
      }
    } catch {
      if (
        mounted.current &&
        accountRef.current === requestedUserId
      ) {
        setMessage({
          type: "error",

          text:
            "Unable to refresh account information.",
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
  // 18. SECURE ACCOUNT ID COPY
  // ========================================

  async function handleCopyAccountId() {
    if (
      privacyMode ||
      !accountVerified ||
      !auth.userId
    ) {
      return;
    }

    const requestedUserId = auth.userId;

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }

      await navigator.clipboard.writeText(
        requestedUserId
      );

      if (
        !mounted.current ||
        accountRef.current !== requestedUserId
      ) {
        return;
      }

      setMessage({
        type: "success",
        text: "Account ID copied.",
      });

      void feedback("success");
    } catch {
      if (
        mounted.current &&
        accountRef.current === requestedUserId
      ) {
        setMessage({
          type: "error",

          text:
            "Unable to copy your account ID.",
        });

        void feedback("error");
      }
    }
  }

  // ========================================
  // 19. REAL SUPABASE LOGOUT
  // ========================================

  async function handleLogout() {
    if (
      operationLock.current ||
      busy ||
      !accountVerified
    ) {
      return;
    }

    operationLock.current = true;

    const requestedUserId = auth.userId;

    setSigningOut(true);

    setLogoutError("");

    try {
      const result = await auth.logout();

      if (!mounted.current) {
        return;
      }

      if (
        accountRef.current &&
        accountRef.current !== requestedUserId
      ) {
        return;
      }

      if (!result?.success) {
        setLogoutError(
          "Unable to sign out. Please try again."
        );

        void feedback("error");

        return;
      }

      setLogoutOpen(false);

      void feedback("success");

      router.replace("/login");
    } catch {
      if (mounted.current) {
        setLogoutError(
          "Sign out could not be completed. Please try again."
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
  // 20. PROFILE LOADING SCREEN
  // ========================================

  if (
    !auth.ready ||
    auth.isInitializing ||
    (auth.isVerifying && !accountVerified)
  ) {
    return (
      <main className="app-page flex min-h-[60dvh] items-center justify-center px-4 py-10">
        <div
          className="w-full max-w-sm space-y-5 rounded-[28px] border p-8 text-center"
          style={cardStyle}
          role="status"
          aria-live="polite"
        >
          <div
            className="mx-auto flex size-16 items-center justify-center rounded-2xl"
            style={{
              background:
                "linear-gradient(145deg,#fff0b5,#d4af37,#9e6e22)",

              color: "#08090b",
            }}
          >
            <UserRound size={32} />
          </div>

          <LoaderCircle
            size={25}
            className="mx-auto motion-safe:animate-spin"
            style={{ color: gold }}
          />

          <h1 className="text-lg font-bold">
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
  // 21. PROTECTED ACCOUNT FALLBACK
  // ========================================

  if (!accountVerified) {
    return (
      <main className="app-page mx-auto max-w-lg space-y-5 px-4 py-10">
        <section
          className="space-y-5 rounded-3xl border p-6 text-center"
          style={cardStyle}
        >
          <ShieldAlert
            size={46}
            className="mx-auto"
            style={{ color: gold }}
          />

          <h1 className="text-xl font-semibold">
            Account verification required
          </h1>

          <p className="app-muted text-sm leading-relaxed">
            Your personal information is
            protected until a verified account
            session is available.
          </p>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={
              busy ||
              !auth.configured ||
              !auth.online
            }
            className="gold-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              className={
                refreshing
                  ? "motion-safe:animate-spin"
                  : ""
              }
            />

            Refresh account status
          </button>

          <Link
            href="/login"
            className="glass-button flex min-h-12 items-center justify-center rounded-xl"
          >
            Return to sign in
          </Link>

          {message && (
            <ProfileMessage type={message.type}>
              {message.text}
            </ProfileMessage>
          )}
        </section>
      </main>
    );
  }

  // ========================================
  // 22. MAIN PREMIUM PROFILE INTERFACE
  // ========================================

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled
          ? "user"
          : "always"
      }
    >
      <main className="app-page relative isolate min-h-[75vh] overflow-hidden px-4 pb-10 pt-5 sm:px-6">

        <ProfileBackground dark={dark} />

        <div className="relative z-10 mx-auto w-full max-w-5xl space-y-8">

          {/* ==============================
              23. PREMIUM PAGE HEADER
          ============================== */}

          <header className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href="/"
                aria-label="Back to dashboard"
                onClick={() => {
                  void feedback("navigation");
                }}
                className="glass-button flex size-11 shrink-0 items-center justify-center rounded-xl"
              >
                <ArrowLeft size={20} />
              </Link>

              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight">
                  My Profile
                </h1>

                <p className="app-muted text-[11px]">
                  Account control center
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Refresh profile"
              disabled={busy || !auth.online}
              onClick={handleRefresh}
              className="glass-button flex size-11 shrink-0 items-center justify-center rounded-xl disabled:opacity-50"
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

          {/* ==============================
              24. CONNECTION STATUS
          ============================== */}

          {!auth.online && (
            <ProfileMessage type="error">
              Network connection unavailable.
              Some account operations may not
              be available.
            </ProfileMessage>
          )}

          {message && (
            <ProfileMessage
              type={message.type}
              onDismiss={() => setMessage(null)}
            >
              {message.text}
            </ProfileMessage>
          )}

          {/* ==============================
              25. PREMIUM ACCOUNT CARD
          ============================== */}

          <motion.section
            initial={
              animationsEnabled
                ? { opacity: 0, y: 12 }
                : false
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: animationsEnabled ? 0.3 : 0,
            }}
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

            <div
              aria-hidden="true"
              className="absolute -right-12 -top-12 size-44 rounded-full blur-[65px]"
              style={{
                background: `${gold}15`,
              }}
            />

            <div className="relative space-y-6">

              {/* PREMIUM BRAND */}

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ChartCandlestick
                    size={19}
                    style={{ color: gold }}
                  />

                  <span
                    className="text-[10px] font-semibold tracking-[0.16em]"
                    style={{ color: gold }}
                  >
                    SPL TRADEX PRO
                  </span>
                </div>

                <ShieldCheck
                  size={21}
                  style={{ color: gold }}
                />
              </div>

              {/* ACCOUNT AVATAR */}

              <div className="flex items-center gap-4">
                <Link
                  href="/profile/personal-information"
                  aria-label="Open personal information"
                  onClick={() => {
                    void feedback("navigation");
                  }}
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
                  {privacyMode ? (
                    <UserRound size={32} />
                  ) : (
                    accountInitials
                  )}
                </Link>

                <div className="min-w-0 flex-1 space-y-2">
                  <h2 className="break-words text-xl font-bold sm:text-2xl">
                    {accountName}
                  </h2>

                  <div className="flex items-center gap-2">
                    <Mail
                      size={14}
                      className="app-muted shrink-0"
                    />

                    <p className="app-muted break-all text-xs">
                      {accountEmail}
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1">
                    <CheckCircle2
                      size={12}
                      className="text-emerald-500"
                    />

                    <span className="text-[10px] font-medium text-emerald-500">
                      Email verified
                    </span>
                  </div>
                </div>
              </div>

              {/* ACCOUNT IDENTIFIER */}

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
                  disabled={privacyMode || !auth.userId}
                  onClick={handleCopyAccountId}
                  className="glass-button flex size-10 shrink-0 items-center justify-center rounded-xl disabled:opacity-40"
                  style={{ color: gold }}
                >
                  <Copy size={17} />
                </button>
              </div>

              <div
                className="border-t"
                style={{
                  borderColor: `${gold}20`,
                }}
              />

              {/* MEMBERSHIP DETAILS */}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="app-muted text-[11px]">
                    Member since
                  </p>

                  <p className="text-sm font-semibold">
                    {privacyMode
                      ? "••••••"
                      : formatAccountDate(
                          auth.user?.createdAt
                        )}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="app-muted text-[11px]">
                    Account session
                  </p>

                  <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-500">
                    <span className="size-2 rounded-full bg-emerald-500" />

                    Authenticated
                  </p>
                </div>
              </div>

              {/* PERSONAL INFORMATION SHORTCUT */}

              <Link
                href="/profile/personal-information"
                onClick={() => {
                  void feedback("navigation");
                }}
                className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold"
                style={{ color: gold }}
              >
                <UserRoundPen size={17} />

                View Personal Information

                <ChevronRight size={16} />
              </Link>
            </div>
          </motion.section>

          {/* ==============================
              26. ACCOUNT SECURITY OVERVIEW
          ============================== */}

          <section className="space-y-4">
            <h2
              className="text-xs font-semibold uppercase tracking-[0.14em]"
              style={{ color: gold }}
            >
              Account Overview
            </h2>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">

              <AccountStatusCard
                icon={Mail}
                title="Email verification"
                value="Verified"
                description="Registered email confirmed"
                color="#10b981"
                gold={gold}
                dark={dark}
              />

              <AccountStatusCard
                icon={Fingerprint}
                title="Identity verification"
                value="Unavailable"
                description="Open KYC & Compliance Center"
                href={
                  PROFILE_CONFIG.identityVerificationReady
                    ? "/profile/verification"
                    : undefined
                }
                feedback={feedback}
                gold={gold}
                dark={dark}
              />

              <AccountStatusCard
                icon={ShieldCheck}
                title="Session assurance"
                value={
                  auth.assuranceLevel === "aal2"
                    ? "MFA verified"
                    : auth.assuranceLevel === "aal1"
                      ? "Standard"
                      : "Unavailable"
                }
                description="Current session security level"
                gold={gold}
                dark={dark}
              />

              <AccountStatusCard
                icon={Globe}
                title="Display currency"
                value={preferences.currency || "USD"}
                description="Your application preference"
                gold={gold}
                dark={dark}
              />
            </div>
          </section>

          {/* ==============================
              27. IDENTITY VERIFICATION CARD
          ============================== */}

          {PROFILE_CONFIG.identityVerificationReady && (
            <motion.section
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
                duration: animationsEnabled ? 0.25 : 0,
              }}
              className="relative overflow-hidden rounded-[26px] border p-5"
              style={{
                ...cardStyle,

                background: dark
                  ? "linear-gradient(145deg,#292218,#191a1d 70%)"
                  : "linear-gradient(145deg,#fff7e3,#ffffff 70%)",
              }}
            >
              <div className="space-y-4">

                <div className="flex items-start gap-4">
                  <div
                    className="flex size-14 shrink-0 items-center justify-center rounded-2xl border"
                    style={{
                      background: `${gold}12`,
                      borderColor: `${gold}30`,
                      color: gold,
                    }}
                  >
                    <Fingerprint
                      size={30}
                      strokeWidth={1.7}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className="text-[10px] font-semibold uppercase tracking-widest"
                      style={{ color: gold }}
                    >
                      KYC & Compliance
                    </p>

                    <h2 className="mt-2 text-base font-bold">
                      Identity Verification Center
                    </h2>

                    <p className="app-muted mt-2 text-xs leading-relaxed">
                      Explore identity verification
                      requirements, document categories
                      and account eligibility.
                    </p>
                  </div>
                </div>

                <div
                  className="flex items-center gap-2 rounded-xl border p-3"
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
                    Verification service integration
                    pending. Document collection
                    is currently unavailable.
                  </p>
                </div>

                <Link
                  href="/profile/verification"
                  onClick={() => {
                    void feedback("navigation");
                  }}
                  className="gold-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold"
                >
                  <Fingerprint size={18} />

                  Open Verification Center

                  <ChevronRight size={17} />
                </Link>
              </div>
            </motion.section>
          )}

          {/* ==============================
              28. QUICK PREFERENCES
          ============================== */}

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
                label={
                  dark
                    ? "Light mode"
                    : "Dark mode"
                }
                accessibleLabel="Switch application theme"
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
                accessibleLabel="Toggle privacy mode"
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
                  preferences.sound
                    ? Volume2
                    : VolumeX
                }
                label={
                  preferences.sound
                    ? "Sound on"
                    : "Sound off"
                }
                accessibleLabel="Toggle sound effects"
                pressed={preferences.sound}
                gold={gold}
                animationsEnabled={animationsEnabled}
                onClick={() => {
                  setSound(!preferences.sound);
                }}
              />
            </div>
          </section>

          {/* ==============================
              29. PLATFORM SERVICE STATUS
          ============================== */}

          <ProfileMessage type="info">
            Account authentication is connected.
            Identity verification, real-money
            wallet services and trading execution
            require additional backend integration.
          </ProfileMessage>

          {/* ==============================
              30. ADVANCED PROFILE DIRECTORY
          ============================== */}

          {PROFILE_SECTIONS.map((section) => (
            <ProfileSection
              key={section.id}
              section={section}
              gold={gold}
              dark={dark}
              animationsEnabled={animationsEnabled}
              feedback={feedback}
            />
          ))}

          {/* ==============================
              31. ACCOUNT CONTROLS
          ============================== */}

          <section className="space-y-4">

            <div
              className="border-t"
              style={{
                borderColor: `${gold}25`,
              }}
            />

            <h2
              className="text-xs font-semibold uppercase tracking-[0.14em]"
              style={{ color: gold }}
            >
              Account Controls
            </h2>

            {/* SETTINGS CARD */}

            <ProfileFeatureCard
              item={{
                id: "settings",

                icon: Settings,

                title: "Settings",

                description:
                  "Theme, currency, sound and application preferences",

                href: "/settings",

                ready:
                  PROFILE_CONFIG.settingsReady,
              }}
              gold={gold}
              dark={dark}
              animationsEnabled={animationsEnabled}
              feedback={feedback}
            />

            {/* PARTNER LOGIN CARD */}

            <ProfileFeatureCard
              item={{
                id: "partner",

                icon: Handshake,

                title: "Partner Login",

                description:
                  "Authorized partner workspace and commissions",

                href: "/partner/login",

                ready:
                  PROFILE_CONFIG.partnerPortalReady,
              }}
              gold={gold}
              dark={dark}
              animationsEnabled={animationsEnabled}
              feedback={feedback}
            />

            {/* SECURE LOGOUT CARD */}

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
                <LogOut
                  size={23}
                  className="text-red-500"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="text-sm font-semibold text-red-500">
                  Logout
                </h3>

                <p className="app-muted text-[11px]">
                  Securely sign out of your account
                </p>
              </div>

              <ChevronRight
                size={19}
                className="text-red-500"
              />
            </motion.button>
          </section>

          {/* ==============================
              32. PREMIUM PROFILE FOOTER
          ============================== */}

          <footer className="space-y-3 pb-8 pt-5 text-center">
            <ShieldCheck
              size={25}
              className="mx-auto"
              style={{ color: gold }}
            />

            <p
              className="text-[11px] font-semibold tracking-[0.18em]"
              style={{ color: gold }}
            >
              SPL TRADEX PRO
            </p>

            <p className="app-muted text-[10px]">
              Professional Account Control Center
            </p>

            <p className="app-muted text-[10px]">
              Profile V{PROFILE_CONFIG.version}
            </p>
          </footer>
        </div>

        {/* ================================
            33. SECURE LOGOUT CONFIRMATION
        ================================ */}

        <LogoutDialog
          dialogRef={dialogRef}
          open={logoutOpen}
          busy={signingOut}
          error={logoutError}
          onCancel={() => {
            if (!signingOut) {
              setLogoutOpen(false);

              setLogoutError("");
            }
          }}
          onConfirm={handleLogout}
          gold={gold}
          dark={dark}
        />
      </main>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED PREMIUM PROFILE CENTER
// VERSION 1.2
// ==========================================

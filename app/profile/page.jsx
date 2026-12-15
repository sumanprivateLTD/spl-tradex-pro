
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED PREMIUM PROFILE CENTER
// VERSION 1.0
// ==========================================

import {
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  motion,
  MotionConfig,
} from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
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
  WifiOff,
} from "lucide-react";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. PROFILE CONFIGURATION
// ==========================================

const PROFILE_CONFIG = Object.freeze({
  version: "1.0",

  applicationName: "SPL Tradex Pro",

  settingsReady: true,

  personalInformationReady: false,
  identityVerificationReady: false,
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
          "Name, profile photo and personal details",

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
// 03. SAFE DISPLAY UTILITIES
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

  return new Intl.DateTimeFormat(
    "en-GB",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }
  ).format(date);
}

// ==========================================
// 04. PREMIUM BACKGROUND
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
      role={
        type === "error"
          ? "alert"
          : "status"
      }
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
        />
      ) : (
        <LockKeyhole
          size={15}
          className="app-muted shrink-0"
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
// 07. PROFILE SECTION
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
        duration:
          animationsEnabled
            ? 0.25
            : 0,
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
}) {
  return (
    <div
      className="min-w-0 space-y-3 rounded-2xl border p-4"
      style={{
        background: dark
          ? "#191a1d"
          : "#ffffff",

        borderColor: `${gold}25`,
      }}
    >
      <Icon
        size={22}
        style={{
          color: color || gold,
        }}
      />

      <p className="app-muted text-[11px]">
        {title}
      </p>

      <p
        className="break-words text-sm font-semibold"
        style={{
          color: color || undefined,
        }}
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
// 09. SECURE LOGOUT DIALOG
// ==========================================

function LogoutDialog({
  dialogRef,
  open,
  busy,
  onCancel,
  onConfirm,
  gold,
  dark,
}) {
  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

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
          You will be signed out of your current
          account session. You can sign in again
          using your registered credentials.
        </p>

        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className="flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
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
// 10. MAIN PROFILE PAGE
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

  const [message, setMessage] =
    useState(null);

  const [refreshing, setRefreshing] =
    useState(false);

  const [signingOut, setSigningOut] =
    useState(false);

  const [logoutOpen, setLogoutOpen] =
    useState(false);

  const operationLock = useRef(false);

  const mounted = useRef(false);

  const dialogRef = useRef(null);

  const dark =
    preferences.theme === "dark";

  const privacyMode =
    preferences.privacyMode;

  const gold = dark
    ? "#efc872"
    : "#94651d";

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

  const accountInitials = privacyMode
    ? "SPL"
    : auth.initials || "SPL";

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
  // 11. PAGE LIFECYCLE
  // ========================================

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    setMessage(null);

    setLogoutOpen(false);
  }, [auth.userId]);

  useEffect(() => {
    if (privacyMode) {
      setMessage(null);
    }
  }, [privacyMode]);

  // ========================================
  // 12. AUTHENTICATION PROTECTION
  // ========================================

  useEffect(() => {
    if (
      !auth.ready ||
      busy
    ) {
      return;
    }

    if (auth.requiresMfa) {
      router.replace("/auth/mfa");

      return;
    }

    if (auth.recoveryMode) {
      router.replace("/reset-password");

      return;
    }

    if (auth.requiresEmailVerification) {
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
    auth.requiresMfa,
    auth.recoveryMode,
    auth.requiresEmailVerification,
    busy,
    router,
  ]);

  // ========================================
  // 13. REFRESH VERIFIED ACCOUNT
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

    setRefreshing(true);

    setMessage(null);

    try {
      await auth.synchronizeAuth({
        force: true,
      });

      if (!mounted.current) return;

      setMessage({
        type: "info",

        text:
          "Account status check completed. Review the current verification status.",
      });

      void feedback("click");
    } catch {
      if (mounted.current) {
        setMessage({
          type: "error",

          text:
            "Unable to refresh account information. Please try again.",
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
  // 14. COPY ACTUAL ACCOUNT ID
  // ========================================

  async function handleCopyAccountId() {
    if (
      privacyMode ||
      !accountVerified ||
      !auth.userId
    ) {
      return;
    }

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error(
          "Clipboard unavailable"
        );
      }

      await navigator.clipboard.writeText(
        auth.userId
      );

      if (!mounted.current) return;

      setMessage({
        type: "success",

        text: "Account ID copied.",
      });

      void feedback("success");
    } catch {
      if (mounted.current) {
        setMessage({
          type: "error",

          text:
            "Unable to copy account ID on this device.",
        });
      }
    }
  }

  // ========================================
  // 15. SECURE LOGOUT
  // ========================================

  async function handleLogout() {
    if (
      operationLock.current ||
      busy
    ) {
      return;
    }

    operationLock.current = true;

    setSigningOut(true);

    setMessage(null);

    try {
      const result = await auth.logout();

      if (!mounted.current) return;

      if (!result?.success) {
        setLogoutOpen(false);

        setMessage({
          type: "error",

          text:
            "Unable to sign out. Please try again.",
        });

        void feedback("error");

        return;
      }

      setLogoutOpen(false);

      void feedback("success");

      router.replace("/login");

      router.refresh();
    } catch {
      if (mounted.current) {
        setLogoutOpen(false);

        setMessage({
          type: "error",

          text:
            "Logout could not be completed.",
        });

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
  // 16. AUTHENTICATION LOADING SCREEN
  // ========================================

  if (
    !auth.ready ||
    auth.isInitializing ||
    auth.isVerifying
  ) {
    return (
      <main className="app-page flex min-h-[65vh] items-center justify-center">

        <div
          role="status"
          className="space-y-4 text-center"
        >
          <LoaderCircle
            size={36}
            className="mx-auto motion-safe:animate-spin"
            style={{ color: gold }}
          />

          <p className="app-muted text-sm">
            Verifying your account...
          </p>
        </div>

      </main>
    );
  }

  // ========================================
  // 17. PROTECTED ACCOUNT FALLBACK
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
            Your personal information is protected
            until a verified account session
            is available.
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
  // 18. MAIN PREMIUM PROFILE INTERFACE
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

          {/* PAGE HEADER */}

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
              disabled={
                busy ||
                !auth.online
              }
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

          {/* CONNECTION STATUS */}

          {!auth.online && (
            <ProfileMessage type="error">
              Network connection unavailable.
              Some account operations may not
              be available.
            </ProfileMessage>
          )}

          {/* PROFILE FEEDBACK */}

          {message && (
            <ProfileMessage
              type={message.type}
              onDismiss={() => {
                setMessage(null);
              }}
            >
              {message.text}
            </ProfileMessage>
          )}

          {/* PREMIUM ACCOUNT IDENTITY CARD */}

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
              duration:
                animationsEnabled
                  ? 0.3
                  : 0,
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

              <div className="flex items-center gap-4">

                {/* ACCOUNT AVATAR */}

                <div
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
                  {accountInitials}
                </div>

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
                  aria-label="Copy account ID"
                  disabled={
                    privacyMode ||
                    !auth.userId
                  }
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

            </div>
          </motion.section>

          {/* ACCOUNT SECURITY OVERVIEW */}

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
                value="Not available"
                description="KYC integration pending"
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
                value={
                  preferences.currency || "USD"
                }
                description="Your application preference"
                gold={gold}
                dark={dark}
              />

            </div>

          </section>

          {/* QUICK PREFERENCES */}

          <section
            className="space-y-4 rounded-3xl border p-5"
            style={cardStyle}
          >
            <h2 className="text-sm font-semibold">
              Quick Preferences
            </h2>

            <div className="grid grid-cols-3 gap-3">

              <button
                type="button"
                aria-label="Switch application theme"
                onClick={() => {
                  toggleTheme();

                  void feedback("click");
                }}
                className="glass-button flex min-h-[90px] flex-col items-center justify-center gap-3 rounded-2xl p-3"
              >
                {dark ? (
                  <Sun
                    size={23}
                    style={{ color: gold }}
                  />
                ) : (
                  <Moon
                    size={23}
                    style={{ color: gold }}
                  />
                )}

                <span className="text-[11px]">
                  {dark
                    ? "Light mode"
                    : "Dark mode"}
                </span>

              </button>

              <button
                type="button"
                aria-label="Toggle privacy mode"
                aria-pressed={privacyMode}
                onClick={() => {
                  togglePrivacyMode();

                  void feedback("click");
                }}
                className="glass-button flex min-h-[90px] flex-col items-center justify-center gap-3 rounded-2xl p-3"
              >
                {privacyMode ? (
                  <EyeOff
                    size={23}
                    style={{ color: gold }}
                  />
                ) : (
                  <Eye
                    size={23}
                    style={{ color: gold }}
                  />
                )}

                <span className="text-[11px]">
                  {privacyMode
                    ? "Privacy on"
                    : "Privacy off"}
                </span>

              </button>

              <button
                type="button"
                aria-label="Toggle sound"
                aria-pressed={preferences.sound}
                onClick={() => {
                  setSound(
                    !preferences.sound
                  );
                }}
                className="glass-button flex min-h-[90px] flex-col items-center justify-center gap-3 rounded-2xl p-3"
              >
                {preferences.sound ? (
                  <Volume2
                    size={23}
                    style={{ color: gold }}
                  />
                ) : (
                  <VolumeX
                    size={23}
                    style={{ color: gold }}
                  />
                )}

                <span className="text-[11px]">
                  {preferences.sound
                    ? "Sound on"
                    : "Sound off"}
                </span>

              </button>

            </div>
          </section>

          {/* DEVELOPMENT STATUS */}

          <ProfileMessage type="info">
            Account authentication is connected.
            Identity verification, real-money wallet
            services and trading execution require
            additional backend integration.
          </ProfileMessage>

          {/* ADVANCED PROFILE FEATURE SECTIONS */}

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

          {/* SETTINGS, PARTNER LOGIN AND LOGOUT */}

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

          {/* PREMIUM FOOTER */}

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

        {/* SECURE LOGOUT CONFIRMATION */}

        <LogoutDialog
          dialogRef={dialogRef}
          open={logoutOpen}
          busy={signingOut}
          onCancel={() => {
            if (!signingOut) {
              setLogoutOpen(false);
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
// ADVANCED PREMIUM PROFILE CENTER V1.0
// ==========================================

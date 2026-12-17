
"use client";

// SPL TRADEX PRO
// ADVANCED SECURITY CENTER V1.3

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, MotionConfig } from "motion/react";

import {
  ArrowLeft,
  ShieldCheck,
  ShieldAlert,
  Fingerprint,
  KeyRound,
  Smartphone,
  LockKeyhole,
  Mail,
  Globe,
  History,
  ScanFace,
  RefreshCw,
  ChevronRight,
  CheckCircle2,
  Clock3,
  AlertCircle,
  LoaderCircle,
  ChartCandlestick,
  Eye,
  EyeOff,
  WifiOff,
  Activity,
  Monitor,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useSecurity } from "@/context/SecurityContext";
import { useAppPreferences } from "@/context/AppPreferencesContext";

// ==========================================
// 01. SECURITY CONFIGURATION
// ==========================================

const CONFIG = Object.freeze({
  version: "1.3",
  passwordReady: false,
  mfaReady: false,
  devicesReady: true,
  recoveryReady: false,
  biometricsReady: false,
  activityReady: false,
  sessionRefreshReady: true,
  sessionMfaExpiryImplemented: false,
  withdrawalMfaImplemented: false,
});

// ==========================================
// 02. DISPLAY UTILITIES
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

function Status({ value, color }) {
  return (
    <span
      className="inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold"
      style={{
        color,
        background: `${color}10`,
        borderColor: `${color}30`,
      }}
    >
      {value}
    </span>
  );
}

function SectionTitle({ children, gold }) {
  return (
    <h2
      className="text-xs font-semibold uppercase tracking-widest"
      style={{ color: gold }}
    >
      {children}
    </h2>
  );
}

// ==========================================
// 03. PREMIUM FEATURE CARD
// ==========================================

function FeatureCard({
  item,
  gold,
  cardStyle,
  animationsEnabled,
  feedback,
}) {
  const Icon = item.icon;

  const content = (
    <>
      <div
        className="flex size-12 shrink-0 items-center justify-center rounded-2xl border"
        style={{
          color: gold,
          background: `${gold}10`,
          borderColor: `${gold}30`,
        }}
      >
        <Icon size={24} strokeWidth={1.8} />
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <h3 className="text-sm font-semibold">
          {item.title}
        </h3>

        <p className="app-muted text-xs leading-relaxed">
          {item.description}
        </p>

        <Status
          value={item.status}
          color={item.color || gold}
        />

        {!item.ready && (
          <p className="app-muted text-[10px]">
            Management page coming soon
          </p>
        )}
      </div>

      {item.ready ? (
        <ChevronRight
          size={19}
          style={{ color: gold }}
        />
      ) : (
        <LockKeyhole
          size={16}
          className="app-muted shrink-0"
        />
      )}
    </>
  );

  const className =
    "flex min-h-[105px] items-center gap-3 rounded-2xl border p-4";

  if (!item.ready) {
    return (
      <div
        className={className}
        style={cardStyle}
        aria-disabled="true"
      >
        {content}
      </div>
    );
  }

  return (
    <motion.div
      whileTap={
        animationsEnabled
          ? { scale: 0.98 }
          : undefined
      }
    >
      <Link
        href={item.href}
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
// 04. SECURITY OVERVIEW CARD
// ==========================================

function OverviewCard({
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
      <Icon
        size={23}
        style={{ color: color || gold }}
      />

      <p className="app-muted text-xs">
        {title}
      </p>

      <p
        className="break-words text-sm font-bold"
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
// 05. ANIMATED SECURITY SCORE
// ==========================================

function ScoreRing({
  score,
  gold,
  dark,
  animationsEnabled,
}) {
  const radius = 60;
  const circumference = 2 * Math.PI * radius;

  return (
    <div
      className="relative mx-auto size-40 shrink-0"
      aria-label={
        score === null
          ? "Security assessment unavailable"
          : `Security assessment ${score} out of 100`
      }
    >
      <svg
        viewBox="0 0 144 144"
        className="size-full -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="72"
          cy="72"
          r={radius}
          fill="none"
          stroke={dark ? "#38383d" : "#e4e4e7"}
          strokeWidth="8"
        />

        {score !== null && (
          <motion.circle
            cx="72"
            cy="72"
            r={radius}
            fill="none"
            stroke={gold}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={
              animationsEnabled
                ? { strokeDashoffset: circumference }
                : false
            }
            animate={{
              strokeDashoffset:
                circumference * (1 - score / 100),
            }}
            transition={{
              duration: animationsEnabled ? 0.8 : 0,
            }}
          />
        )}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
        <ShieldCheck
          size={25}
          style={{ color: gold }}
        />

        <span
          className="text-3xl font-bold"
          style={{ color: gold }}
        >
          {score === null ? "—" : score}
        </span>

        <span className="app-muted text-[10px]">
          {score === null
            ? "UNAVAILABLE"
            : "OUT OF 100"}
        </span>
      </div>
    </div>
  );
}

// ==========================================
// 06. SECURITY CHECK ROW
// ==========================================

function CheckRow({
  title,
  description,
  completed,
  gold,
  green,
  warning,
}) {
  const Icon = completed
    ? CheckCircle2
    : AlertCircle;

  return (
    <div
      className="flex items-start gap-3 rounded-xl border p-3"
      style={{ borderColor: `${gold}20` }}
    >
      <Icon
        size={20}
        className="mt-0.5 shrink-0"
        style={{
          color: completed ? green : warning,
        }}
      />

      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold">
          {title}
        </p>

        <p className="app-muted mt-1 text-[11px] leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  );
}

// ==========================================
// 07. SESSION ACTION BUTTON
// ==========================================

function SessionAction({
  icon: Icon,
  title,
  description,
  loading,
  disabled,
  onClick,
  gold,
  primary = false,
  animationsEnabled,
}) {
  return (
    <motion.button
      type="button"
      disabled={disabled}
      aria-busy={loading}
      onClick={onClick}
      whileTap={
        animationsEnabled && !disabled
          ? { scale: 0.98 }
          : undefined
      }
      className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition-opacity disabled:cursor-not-allowed disabled:opacity-50 ${
        primary ? "gold-button" : "glass-button"
      }`}
      style={
        primary
          ? undefined
          : {
              borderColor: `${gold}35`,
            }
      }
    >
      <div
        className="flex size-11 shrink-0 items-center justify-center rounded-xl"
        style={{
          background: primary
            ? "rgba(0,0,0,0.08)"
            : `${gold}12`,
          color: primary ? undefined : gold,
        }}
      >
        {loading ? (
          <LoaderCircle
            size={22}
            className="motion-safe:animate-spin"
          />
        ) : (
          <Icon size={22} />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {loading ? "Please wait..." : title}
        </p>

        <p
          className={`mt-1 text-[11px] leading-relaxed ${
            primary ? "opacity-80" : "app-muted"
          }`}
        >
          {description}
        </p>
      </div>

      <ChevronRight
        size={18}
        className="shrink-0"
      />
    </motion.button>
  );
}

// ==========================================
// 08. MAIN SECURITY CENTER
// ==========================================

export default function SecurityCenterPage() {
  const auth = useAuth();
  const security = useSecurity();

  const {
    preferences,
    animationsEnabled,
    togglePrivacyMode,
    feedback,
  } = useAppPreferences();

  const [operation, setOperation] = useState(null);
  const [message, setMessage] = useState(null);
  const [showAllEvents, setShowAllEvents] = useState(false);

  const [lastManualSessionRefresh, setLastManualSessionRefresh] =
    useState(null);

  const mounted = useRef(false);
  const operationLock = useRef(false);
  const accountRef = useRef(auth.userId);
  const generationRef = useRef(0);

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
  // 09. VERIFIED ACCOUNT PROTECTION
  // ========================================

  const verified = Boolean(
    auth.ready &&
    auth.isAuthenticated &&
    auth.hasVerifiedIdentity &&
    auth.canAccessAccount &&
    auth.emailVerified &&
    auth.userId &&
    auth.authenticatorEnabled === true &&
    auth.mfaVerified === true &&
    auth.assuranceLevel === "aal2" &&
    !auth.requiresMfa &&
    !auth.requiresEmailVerification &&
    !auth.recoveryMode
  );

  const busy = Boolean(
    operation ||
    auth.isBusy ||
    auth.isVerifying ||
    security.isBusy ||
    security.refreshing
  );

  const canRefresh = Boolean(
    verified &&
    auth.online &&
    auth.configured &&
    !busy
  );

  const canRefreshSession = Boolean(
    canRefresh &&
    CONFIG.sessionRefreshReady &&
    typeof auth.refreshSession === "function"
  );

  const canRefreshSecurity = Boolean(
    canRefresh &&
    typeof security.refreshSecurity === "function"
  );

  const sessionRefreshing =
    operation === "session";

  const securityRefreshing =
    operation === "security" ||
    security.refreshing;

  // ========================================
  // 10. SECURITY ASSESSMENT
  // ========================================

  const complete =
    security.snapshotComplete === true;

  const score =
    complete &&
    typeof security.securityScore === "number" &&
    Number.isFinite(security.securityScore)
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(security.securityScore)
          )
        )
      : null;

  const mfaEnabled =
    complete &&
    typeof security.mfaEnabled === "boolean"
      ? security.mfaEnabled
      : auth.authenticatorEnabled === true
        ? true
        : null;

  const mfaStatus =
    mfaEnabled === true
      ? "Enabled"
      : mfaEnabled === false
        ? "Not enabled"
        : "Unavailable";

  const assurance =
    auth.assuranceLevel === "aal2"
      ? "AAL2"
      : auth.assuranceLevel === "aal1"
        ? "AAL1"
        : "Unavailable";

  const securityLevel =
    complete &&
    typeof security.securityLevel === "string"
      ? security.securityLevel.replace(/_/g, " ")
      : "Unavailable";

  // ========================================
  // 11. DEVICE INFORMATION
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

  const deviceType = privacyMode
    ? "Hidden"
    : deviceAvailable
      ? device.deviceType || "Unavailable"
      : "Unavailable";

  const secureConnection =
    deviceAvailable
      ? device.secureContext === true &&
        device.https === true
      : null;

  // ========================================
  // 12. LOCAL SECURITY ACTIVITY
  // ========================================

  const events = Array.isArray(security.events)
    ? security.events
        .filter(
          (event) =>
            event &&
            typeof event === "object"
        )
        .slice()
        .sort(
          (a, b) =>
            (Date.parse(b.createdAt) || 0) -
            (Date.parse(a.createdAt) || 0)
        )
    : [];

  const visibleEvents = showAllEvents
    ? events.slice(0, 50)
    : events.slice(0, 5);

  // ========================================
  // 13. LIFECYCLE PROTECTION
  // ========================================

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
      generationRef.current += 1;
    };
  }, []);

  useEffect(() => {
    accountRef.current = auth.userId;
    generationRef.current += 1;

    setMessage(null);
    setShowAllEvents(false);
    setLastManualSessionRefresh(null);
  }, [auth.userId]);

  useEffect(() => {
    if (privacyMode) {
      setMessage(null);
      setShowAllEvents(false);
    }
  }, [privacyMode]);

  // ========================================
  // 14. SECURE REFRESH OPERATIONS
  // ========================================

  async function runRefresh(kind) {
    const sessionOperation = kind === "session";

    if (
      operationLock.current ||
      (sessionOperation
        ? !canRefreshSession
        : !canRefreshSecurity)
    ) {
      return;
    }

    operationLock.current = true;

    const requestedUserId = auth.userId;
    const generation = generationRef.current;

    const isCurrent = () =>
      mounted.current &&
      accountRef.current === requestedUserId &&
      generationRef.current === generation;

    setOperation(kind);
    setMessage(null);

    try {
      // ====================================
      // ACTUAL AUTHENTICATION TOKEN REFRESH
      // ====================================

      if (sessionOperation) {
        const result = await auth.refreshSession();

        if (!isCurrent()) return;

        if (result?.success !== true) {
          throw new Error("Session refresh failed");
        }

        // The token refresh may succeed even
        // if subsequent identity verification fails.

        if (
          result.requiresSecurityRefresh === true ||
          result.identityVerified !== true ||
          result.accountAccessConfirmed !== true ||
          result.verification?.success !== true
        ) {
          setMessage({
            type: "warning",
            text:
              "Authentication refresh completed, but secure account access could not be confirmed. Follow any verification instructions before continuing.",
          });

          return;
        }

        // Local display timestamp only.
        // Never used for MFA authorization.

        setLastManualSessionRefresh(
          new Date().toISOString()
        );

        setMessage({
          type: "success",
          text:
            "Authentication session refreshed successfully. This is not a new Authenticator verification.",
        });

        void feedback("success");

        return;
      }

      // ====================================
      // SECURITY INFORMATION REFRESH
      // ====================================

      const result =
        await security.refreshSecurity({
          silent: false,
        });

      if (!isCurrent()) return;

      if (result?.success !== true) {
        throw new Error("Security refresh failed");
      }

      if (result.data?.complete !== true) {
        setMessage({
          type: "warning",
          text:
            "Security information refreshed, but some details remain unavailable.",
        });

        return;
      }

      setMessage({
        type: "success",
        text:
          "Security information refreshed successfully.",
      });

      void feedback("success");

    } catch {
      if (!isCurrent()) return;

      setMessage({
        type: "error",
        text: sessionOperation
          ? "Unable to confirm session refresh. Check your connection and account status."
          : "Unable to refresh security information. Please try again.",
      });

      // AuthContext already handles feedback
      // for authentication operation failures.

      if (!sessionOperation) {
        void feedback("error");
      }

    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setOperation(null);
      }
    }
  }

  function handleSessionRefresh() {
    return runRefresh("session");
  }

  function handleSecurityRefresh() {
    return runRefresh("security");
  }

  // ========================================
  // 15. SECURITY FEATURE DIRECTORY
  // ========================================

  const features = [
    {
      icon: KeyRound,
      title: "Change Password",
      description:
        "Manage your account password and authentication credentials.",
      href: "/profile/security/password",
      ready: CONFIG.passwordReady,
      status: "Management pending",
      color: warning,
    },
    {
      icon: Fingerprint,
      title: "Two-Factor Authentication",
      description:
        "Mandatory authenticator-based account protection.",
      href: "/profile/security/mfa",
      ready: CONFIG.mfaReady,
      status: mfaStatus,
      color:
        mfaEnabled === true ? green : warning,
    },
    {
      icon: Smartphone,
      title: "Devices & Sessions",
      description:
        "Review current browser information and manage account sessions.",
      href: "/profile/devices",
      ready: CONFIG.devicesReady,
      status: "Available",
      color: green,
    },
    {
      icon: Mail,
      title: "Account Recovery",
      description:
        "Manage account recovery and recovery protection.",
      href: "/profile/security/recovery",
      ready: CONFIG.recoveryReady,
      status: "Management pending",
      color: warning,
    },
    {
      icon: ScanFace,
      title: "Biometric Protection",
      description:
        "Future device-supported authentication and passkey management.",
      href: "/profile/security/biometrics",
      ready: CONFIG.biometricsReady,
      status: "Unavailable",
      color: warning,
    },
    {
      icon: History,
      title: "Security Activity",
      description:
        "Review local account security events.",
      href: "/profile/security/activity",
      ready: CONFIG.activityReady,
      status: "Local activity only",
      color: warning,
    },
  ];

  // ========================================
  // 16. SECURITY RECOMMENDATIONS
  // ========================================

  const checks = [
    {
      title: "Email verification",
      description:
        "Your registered email address is verified.",
      completed: auth.emailVerified === true,
    },
    {
      title: "Two-factor authentication",
      description:
        mfaEnabled === true
          ? "An authenticator factor is enabled."
          : "Authenticator status could not be confirmed.",
      completed: mfaEnabled === true,
    },
    {
      title: "Session assurance",
      description:
        assurance === "AAL2"
          ? "The current session has MFA assurance."
          : "AAL2 assurance could not be confirmed.",
      completed:
        assurance === "AAL2" &&
        auth.mfaVerified === true,
    },
    {
      title: "Secure browser connection",
      description:
        secureConnection === true
          ? "HTTPS and secure browser context detected."
          : "Secure browser connection could not be confirmed.",
      completed: secureConnection === true,
    },
  ];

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
        <div
          role="status"
          className="w-full max-w-sm space-y-5 rounded-3xl border p-8 text-center"
          style={cardStyle}
        >
          <ShieldCheck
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
            Security Center
          </h1>

          <p className="app-muted text-xs">
            Verifying account security...
          </p>
        </div>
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
            to access security information.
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
  // 19. PREMIUM SECURITY INTERFACE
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
                onClick={() => void feedback("navigation")}
                className="glass-button flex size-11 shrink-0 items-center justify-center rounded-xl"
              >
                <ArrowLeft size={20} />
              </Link>

              <div className="min-w-0">
                <h1 className="text-xl font-bold sm:text-2xl">
                  Security Center
                </h1>

                <p className="app-muted text-[11px]">
                  Advanced Account Protection
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Refresh security information"
              disabled={!canRefreshSecurity}
              onClick={handleSecurityRefresh}
              className="glass-button flex size-11 shrink-0 items-center justify-center rounded-xl disabled:opacity-40"
              style={{ color: gold }}
            >
              <RefreshCw
                size={19}
                className={
                  securityRefreshing
                    ? "motion-safe:animate-spin"
                    : ""
                }
              />
            </button>
          </header>

          {/* NETWORK STATUS */}

          {!auth.online && (
            <div
              role="status"
              className="flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4"
            >
              <WifiOff
                size={21}
                style={{ color: warning }}
              />

              <p className="app-muted text-xs">
                Network unavailable. Security information
                may not be current.
              </p>
            </div>
          )}

          {/* OPERATION MESSAGE */}

          {message && (
            <div
              role={
                message.type === "error"
                  ? "alert"
                  : "status"
              }
              className="flex items-start gap-3 rounded-2xl border p-4 text-xs leading-relaxed"
              style={{
                color:
                  message.type === "error"
                    ? red
                    : message.type === "success"
                      ? green
                      : warning,
                borderColor: `${gold}30`,
              }}
            >
              {message.type === "success" ? (
                <CheckCircle2
                  size={19}
                  className="shrink-0"
                />
              ) : (
                <AlertCircle
                  size={19}
                  className="shrink-0"
                />
              )}

              <p>{message.text}</p>
            </div>
          )}

          {/* PREMIUM SECURITY ASSESSMENT */}

          <section
            className="relative overflow-hidden rounded-[30px] border p-5 sm:p-7"
            style={{
              ...cardStyle,
              background: dark
                ? "linear-gradient(145deg,#302719,#191a1d 60%,#101113)"
                : "linear-gradient(145deg,#fff5dc,#ffffff 65%)",
            }}
          >
            <div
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
                  size={24}
                  style={{ color: gold }}
                />
              </div>

              <div className="flex flex-col items-center gap-5 sm:flex-row">
                <ScoreRing
                  score={score}
                  gold={gold}
                  dark={dark}
                  animationsEnabled={animationsEnabled}
                />

                <div className="flex-1 space-y-3 text-center sm:text-left">
                  <p
                    className="text-[10px] font-semibold uppercase tracking-widest"
                    style={{ color: gold }}
                  >
                    Account Security Assessment
                  </p>

                  <h2 className="text-xl font-bold capitalize">
                    {securityLevel}
                  </h2>

                  <p className="app-muted text-xs leading-relaxed">
                    Review available authentication
                    information and account protection
                    recommendations.
                  </p>

                  <Status
                    value={
                      security.loading
                        ? "Loading assessment"
                        : complete
                          ? "Assessment available"
                          : "Assessment incomplete"
                    }
                    color={complete ? green : warning}
                  />
                </div>
              </div>

              <div
                className="rounded-xl border p-3"
                style={{
                  background: `${gold}08`,
                  borderColor: `${gold}25`,
                }}
              >
                <p className="app-muted text-[11px]">
                  Last security refresh
                </p>

                <p className="mt-2 text-xs font-semibold">
                  {privacyMode
                    ? "Hidden"
                    : formatDate(security.lastRefreshAt)}
                </p>
              </div>

              <p className="app-muted text-[10px] leading-relaxed">
                This assessment is informational.
                A high score does not guarantee
                account security.
              </p>
            </div>
          </section>

          {/* SECURITY OVERVIEW */}

          <section className="space-y-4">
            <SectionTitle gold={gold}>
              Security Overview
            </SectionTitle>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <OverviewCard
                icon={Mail}
                title="Email verification"
                value="Verified"
                description="Registered email confirmed"
                color={green}
                gold={gold}
                cardStyle={cardStyle}
              />

              <OverviewCard
                icon={Fingerprint}
                title="Two-factor authentication"
                value={mfaStatus}
                description="Authenticator protection"
                color={
                  mfaEnabled === true
                    ? green
                    : warning
                }
                gold={gold}
                cardStyle={cardStyle}
              />

              <OverviewCard
                icon={LockKeyhole}
                title="Session assurance"
                value={assurance}
                description="Authentication assurance level"
                gold={gold}
                color={green}
                cardStyle={cardStyle}
              />

              <OverviewCard
                icon={Globe}
                title="Network status"
                value={auth.online ? "Online" : "Offline"}
                description="Browser connectivity"
                color={auth.online ? green : warning}
                gold={gold}
                cardStyle={cardStyle}
              />
            </div>
          </section>

          {/* ACTUAL SESSION MANAGEMENT */}

          <section
            className="relative space-y-5 overflow-hidden rounded-[28px] border p-5"
            style={{
              ...cardStyle,
              background: dark
                ? "linear-gradient(145deg,#292218,#191a1d 70%)"
                : "linear-gradient(145deg,#fff7e3,#ffffff 70%)",
            }}
          >
            <div className="flex items-start gap-4">
              <div
                className="flex size-14 shrink-0 items-center justify-center rounded-2xl border"
                style={{
                  background: `${gold}12`,
                  borderColor: `${gold}30`,
                  color: gold,
                }}
              >
                <ShieldCheck size={29} />
              </div>

              <div className="min-w-0 flex-1">
                <SectionTitle gold={gold}>
                  Authentication Protection
                </SectionTitle>

                <h2 className="mt-2 text-lg font-bold">
                  Session Security
                </h2>

                <p className="app-muted mt-2 text-xs leading-relaxed">
                  Manage your current authentication
                  session and refresh account security.
                </p>
              </div>
            </div>

            <div
              className="space-y-4 rounded-2xl border p-4"
              style={{ borderColor: `${gold}25` }}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="app-muted text-xs">
                  Authentication level
                </span>

                <Status
                  value={assurance}
                  color={green}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="app-muted text-xs">
                  Authenticator assurance
                </span>

                <Status
                  value={
                    auth.mfaVerified
                      ? "Verified"
                      : "Not confirmed"
                  }
                  color={
                    auth.mfaVerified
                      ? green
                      : warning
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="app-muted text-xs">
                  Account session
                </span>

                <Status
                  value="Authenticated"
                  color={green}
                />
              </div>
            </div>

            <SessionAction
              icon={RefreshCw}
              title="Refresh Session"
              description="Refresh your authentication token and confirm account access."
              loading={sessionRefreshing}
              disabled={!canRefreshSession}
              onClick={handleSessionRefresh}
              gold={gold}
              primary={true}
              animationsEnabled={animationsEnabled}
            />

            <SessionAction
              icon={ShieldCheck}
              title="Refresh Security Information"
              description="Reload your security assessment and available protection details."
              loading={securityRefreshing}
              disabled={!canRefreshSecurity}
              onClick={handleSecurityRefresh}
              gold={gold}
              animationsEnabled={animationsEnabled}
            />

            <div
              className="flex items-start gap-3 rounded-xl border p-4"
              style={{
                borderColor: `${gold}25`,
                background: `${gold}08`,
              }}
            >
              <Clock3
                size={21}
                className="shrink-0"
                style={{ color: gold }}
              />

              <div className="min-w-0 flex-1 space-y-2">
                <p className="app-muted text-[11px]">
                  Last confirmed manual session refresh
                </p>

                <p className="break-words text-xs font-semibold">
                  {privacyMode
                    ? "Hidden"
                    : lastManualSessionRefresh
                      ? formatDate(lastManualSessionRefresh)
                      : "Not recorded on this page"}
                </p>

                <p className="app-muted text-[10px] leading-relaxed">
                  This is a local display timestamp,
                  not a server audit record or
                  Authenticator verification timestamp.
                </p>
              </div>
            </div>

            <div
              className="flex items-start gap-3 rounded-xl border p-3"
              style={{ borderColor: `${gold}25` }}
            >
              <AlertCircle
                size={19}
                className="shrink-0"
                style={{ color: warning }}
              />

              <p className="app-muted text-[11px] leading-relaxed">
                Refreshing your session is not the
                same as verifying a new Authenticator
                code. The 24-hour MFA expiry policy
                is not yet active.
              </p>
            </div>
          </section>

          {/* DEVICES & SESSIONS */}

          {CONFIG.devicesReady && (
            <section
              className="relative space-y-5 overflow-hidden rounded-[28px] border p-5"
              style={cardStyle}
            >
              <div className="flex items-start gap-4">
                <motion.div
                  initial={false}
                  animate={
                    animationsEnabled
                      ? { y: [0, -3, 0] }
                      : { y: 0 }
                  }
                  transition={{
                    duration: 3,
                    repeat: animationsEnabled
                      ? Infinity
                      : 0,
                  }}
                  className="flex size-16 shrink-0 items-center justify-center rounded-2xl border"
                  style={{
                    background: `${gold}12`,
                    borderColor: `${gold}30`,
                    color: gold,
                  }}
                >
                  <Smartphone size={32} />
                </motion.div>

                <div className="min-w-0 flex-1">
                  <SectionTitle gold={gold}>
                    Device Management
                  </SectionTitle>

                  <h2 className="mt-2 text-lg font-bold">
                    Devices & Sessions
                  </h2>

                  <p className="app-muted mt-2 text-xs leading-relaxed">
                    Review your current browser and
                    manage authentication sessions.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <OverviewCard
                  icon={Globe}
                  title="Current browser"
                  value={browser}
                  description="Locally detected browser"
                  gold={gold}
                  cardStyle={cardStyle}
                />

                <OverviewCard
                  icon={Monitor}
                  title="Operating system"
                  value={operatingSystem}
                  description="Locally detected system"
                  gold={gold}
                  cardStyle={cardStyle}
                />
              </div>

              <div
                className="space-y-3 rounded-xl border p-4"
                style={{ borderColor: `${gold}25` }}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="app-muted text-xs">
                    Device category
                  </span>

                  <span className="text-right text-xs font-semibold">
                    {deviceType}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="app-muted text-xs">
                    Current session
                  </span>

                  <Status
                    value="Authenticated"
                    color={green}
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="app-muted text-xs">
                    Browser connection
                  </span>

                  <Status
                    value={
                      secureConnection === true
                        ? "Secure HTTPS"
                        : "Not confirmed"
                    }
                    color={
                      secureConnection === true
                        ? green
                        : warning
                    }
                  />
                </div>
              </div>

              <Link
                href="/profile/devices"
                onClick={() => void feedback("navigation")}
                className="gold-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold"
              >
                <Smartphone size={18} />
                Manage Devices & Sessions
                <ChevronRight size={17} />
              </Link>

              <p className="app-muted text-[10px] leading-relaxed">
                Device information is locally detected.
                Verified device tracking and historical
                device records require backend integration.
              </p>
            </section>
          )}

          {/* SECURITY RECOMMENDATIONS */}

          <section
            className="space-y-5 rounded-3xl border p-5"
            style={cardStyle}
          >
            <div className="flex items-start gap-3">
              <ShieldCheck
                size={26}
                className="shrink-0"
                style={{ color: gold }}
              />

              <div>
                <h2 className="text-base font-bold">
                  Security Recommendations
                </h2>

                <p className="app-muted mt-1 text-xs">
                  Review available protection checks.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {checks.map((check) => (
                <CheckRow
                  key={check.title}
                  {...check}
                  gold={gold}
                  green={green}
                  warning={warning}
                />
              ))}
            </div>
          </section>

          {/* SECURITY MANAGEMENT DIRECTORY */}

          <section className="space-y-4">
            <div>
              <SectionTitle gold={gold}>
                Security Management
              </SectionTitle>

              <p className="app-muted mt-2 text-xs">
                Manage account authentication and protection.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {features.map((item) => (
                <FeatureCard
                  key={item.href}
                  item={item}
                  gold={gold}
                  cardStyle={cardStyle}
                  animationsEnabled={animationsEnabled}
                  feedback={feedback}
                />
              ))}
            </div>
          </section>

          {/* LOCAL SECURITY ACTIVITY */}

          <section
            className="space-y-5 rounded-3xl border p-5"
            style={cardStyle}
          >
            <div className="flex items-start gap-3">
              <div
                className="flex size-11 shrink-0 items-center justify-center rounded-xl"
                style={{
                  background: `${gold}10`,
                  color: gold,
                }}
              >
                <Activity size={23} />
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold">
                  Recent Security Activity
                </h2>

                <p className="app-muted mt-1 text-xs">
                  Local account security events.
                </p>
              </div>

              <Status
                value="Local only"
                color={warning}
              />
            </div>

            {privacyMode ? (
              <div
                className="space-y-3 rounded-2xl border p-6 text-center"
                style={{ borderColor: `${gold}25` }}
              >
                <EyeOff
                  size={32}
                  className="mx-auto"
                  style={{ color: gold }}
                />

                <p className="text-sm font-semibold">
                  Activity hidden
                </p>

                <p className="app-muted text-xs">
                  Privacy protection is enabled.
                </p>
              </div>
            ) : visibleEvents.length === 0 ? (
              <div
                className="space-y-3 rounded-2xl border p-6 text-center"
                style={{ borderColor: `${gold}25` }}
              >
                <History
                  size={32}
                  className="mx-auto"
                  style={{ color: gold }}
                />

                <p className="text-sm font-semibold">
                  No local events available
                </p>

                <p className="app-muted text-xs">
                  This does not confirm that no
                  account security events occurred.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleEvents.map((event, index) => {
                  const eventColor =
                    event.severity === "critical" ||
                    event.severity === "error"
                      ? red
                      : event.severity === "warning"
                        ? warning
                        : gold;

                  return (
                    <div
                      key={event.id || `event-${index}`}
                      className="flex items-start gap-3 rounded-xl border p-3"
                      style={{
                        borderColor: `${gold}20`,
                      }}
                    >
                      <Activity
                        size={19}
                        className="mt-1 shrink-0"
                        style={{ color: eventColor }}
                      />

                      <div className="min-w-0 flex-1 space-y-2">
                        <p className="break-words text-xs font-semibold">
                          {event.masked
                            ? "Protected security event"
                            : event.title || "Security event"}
                        </p>

                        <p className="app-muted text-[10px]">
                          {formatDate(event.createdAt)}
                        </p>

                        <Status
                          value="Local · Unverified"
                          color={warning}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {!privacyMode && events.length > 5 && (
              <button
                type="button"
                onClick={() => {
                  setShowAllEvents((current) => !current);
                  void feedback("click");
                }}
                className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold"
                style={{ color: gold }}
              >
                <History size={17} />

                {showAllEvents
                  ? "Show less"
                  : "Show more local activity"}
              </button>
            )}

            <p className="app-muted text-[10px] leading-relaxed">
              Local events are not verified server audit
              records. They may be incomplete or lost
              when the local session ends.
            </p>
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
                {privacyMode ? (
                  <EyeOff size={24} />
                ) : (
                  <Eye size={24} />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold">
                  Privacy Protection
                </h2>

                <p className="app-muted mt-1 text-xs">
                  Hide device details, timestamps
                  and local security activity.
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
                className="relative h-7 w-12 shrink-0 rounded-full transition-colors"
                style={{
                  background:
                    privacyMode ? gold : "#71717a",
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

          {/* SECURITY REFRESH BUTTON */}

          <button
            type="button"
            disabled={!canRefreshSecurity}
            onClick={handleSecurityRefresh}
            className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold disabled:opacity-40"
            style={{ color: gold }}
          >
            <RefreshCw
              size={19}
              className={
                securityRefreshing
                  ? "motion-safe:animate-spin"
                  : ""
              }
            />

            {securityRefreshing
              ? "Refreshing security..."
              : "Refresh Security Information"}
          </button>

          {/* ACCOUNT PROTECTION NOTICE */}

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
                Protect Your Account
              </h3>

              <p className="app-muted text-xs leading-relaxed">
                Never share your password, verification
                codes, recovery credentials or
                authentication tokens.
              </p>

              <p className="app-muted text-[11px] leading-relaxed">
                Verified security audits, individual
                device tracking and financial authorization
                require additional backend protection.
              </p>
            </div>
          </div>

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
              Professional Account Security Center
            </p>

            <p className="app-muted text-[10px]">
              Security Center V{CONFIG.version}
            </p>
          </footer>
        </motion.div>
      </main>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED SECURITY CENTER V1.3
// ==========================================

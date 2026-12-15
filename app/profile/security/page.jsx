
"use client";

// SPL TRADEX PRO
// ADVANCED SECURITY CENTER V1.1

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
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useSecurity } from "@/context/SecurityContext";
import { useAppPreferences } from "@/context/AppPreferencesContext";

const CONFIG = Object.freeze({
  version: "1.1",
  passwordReady: false,
  mfaReady: false,
  devicesReady: false,
  recoveryReady: false,
  biometricsReady: false,
  activityReady: false,
});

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
      className="inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-medium"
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
        className={className}
        style={cardStyle}
        onClick={() => void feedback("navigation")}
      >
        {content}
      </Link>
    </motion.div>
  );
}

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

export default function SecurityCenterPage() {
  const auth = useAuth();
  const security = useSecurity();

  const {
    preferences,
    animationsEnabled,
    togglePrivacyMode,
    feedback,
  } = useAppPreferences();

  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState(null);
  const [showAllEvents, setShowAllEvents] = useState(false);

  const mounted = useRef(false);
  const operationLock = useRef(false);
  const accountRef = useRef(auth.userId);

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

  const busy = Boolean(
    refreshing ||
    auth.isBusy ||
    auth.isVerifying ||
    security.isBusy ||
    security.refreshing
  );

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

  const level =
    complete &&
    typeof security.securityLevel === "string"
      ? security.securityLevel.replace(/_/g, " ")
      : "Unavailable";

  const events = Array.isArray(security.events)
    ? security.events.filter(
        (event) => event && typeof event === "object"
      )
    : [];

  const visibleEvents = showAllEvents
    ? events
    : events.slice(0, 5);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    accountRef.current = auth.userId;
    setMessage(null);
    setShowAllEvents(false);
  }, [auth.userId]);

  useEffect(() => {
    if (privacyMode) {
      setMessage(null);
    }
  }, [privacyMode]);

  // ========================================
  // CORRECTED SECURITY REFRESH V1.1
  // ========================================

  async function handleRefresh() {
    if (
      busy ||
      operationLock.current ||
      !verified ||
      !auth.online ||
      !auth.configured
    ) {
      return;
    }

    operationLock.current = true;

    const requestedUserId = auth.userId;

    setRefreshing(true);
    setMessage(null);

    try {
      const result =
        await security.refreshSecurity({
          silent: false,
        });

      if (
        !mounted.current ||
        accountRef.current !== requestedUserId
      ) {
        return;
      }

      if (result?.success !== true) {
        setMessage({
          type: "error",
          text: "Unable to refresh security information. Please try again.",
        });

        void feedback("error");

        return;
      }

      if (result.data?.complete !== true) {
        setMessage({
          type: "warning",
          text: "Security information refreshed, but some checks remain unavailable.",
        });

        return;
      }

      setMessage({
        type: "success",
        text: "Security information refreshed successfully.",
      });

      void feedback("success");

    } catch {
      if (
        mounted.current &&
        accountRef.current === requestedUserId
      ) {
        setMessage({
          type: "error",
          text: "Security refresh failed. Please try again.",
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

  const features = [
    {
      id: "password",
      icon: KeyRound,
      title: "Password Management",
      description:
        "Change your password and manage credential protection.",
      status: "Coming soon",
      href: "/profile/security/password",
      ready: CONFIG.passwordReady,
    },
    {
      id: "mfa",
      icon: Fingerprint,
      title: "Two-Factor Authentication",
      description:
        "Manage authenticator app protection and six-digit TOTP verification.",
      status: mfaStatus,
      color: mfaEnabled === true ? green : warning,
      href: "/profile/security/mfa",
      ready: CONFIG.mfaReady,
    },
    {
      id: "devices",
      icon: Smartphone,
      title: "Devices & Sessions",
      description:
        "Manage authenticated sessions and device security.",
      status: "Coming soon",
      href: "/profile/devices",
      ready: CONFIG.devicesReady,
    },
    {
      id: "recovery",
      icon: ShieldCheck,
      title: "Account Recovery",
      description:
        "Manage account recovery and recovery verification.",
      status: "Coming soon",
      href: "/profile/security/recovery",
      ready: CONFIG.recoveryReady,
    },
    {
      id: "biometrics",
      icon: ScanFace,
      title: "Biometric Authentication",
      description:
        "Future passkey and supported device authentication.",
      status: "Unavailable",
      href: "/profile/security/biometrics",
      ready: CONFIG.biometricsReady,
    },
    {
      id: "activity",
      icon: History,
      title: "Security Activity",
      description:
        "Review security events and account protection activity.",
      status: "Local activity only",
      href: "/profile/security/activity",
      ready: CONFIG.activityReady,
    },
  ];

  const recommendations = [
    {
      icon: Mail,
      title: "Email verification",
      description:
        "Keep your registered email protected.",
      completed: auth.emailVerified === true,
    },
    {
      icon: Fingerprint,
      title: "Authenticator protection",
      description:
        "Enable MFA when authenticator management is available.",
      completed: mfaEnabled === true,
    },
    {
      icon: LockKeyhole,
      title: "Verified MFA session",
      description:
        "Use additional authentication for sensitive operations.",
      completed: assurance === "AAL2",
    },
  ];

  if (!auth.ready || auth.isInitializing) {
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
            Verifying your account session...
          </p>
        </div>
      </main>
    );
  }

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

          <p className="app-muted text-sm">
            A verified account session is required
            to access your security information.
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
                className="glass-button flex size-11 shrink-0 items-center justify-center rounded-xl"
                onClick={() => void feedback("navigation")}
              >
                <ArrowLeft size={20} />
              </Link>

              <div className="min-w-0">
                <h1 className="text-xl font-bold sm:text-2xl">
                  Security Center
                </h1>

                <p className="app-muted text-[11px]">
                  Account Protection & Security
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Refresh security"
              disabled={
                busy ||
                !auth.online ||
                !auth.configured
              }
              onClick={handleRefresh}
              className="glass-button flex size-11 shrink-0 items-center justify-center rounded-xl disabled:opacity-40"
              style={{ color: gold }}
            >
              <RefreshCw
                size={19}
                className={
                  refreshing || security.refreshing
                    ? "motion-safe:animate-spin"
                    : ""
                }
              />
            </button>
          </header>

          {/* CONNECTION STATUS */}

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
                may be outdated.
              </p>
            </div>
          )}

          {message && (
            <div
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
                    : message.type === "success"
                      ? green
                      : warning,

                borderColor:
                  message.type === "error"
                    ? `${red}30`
                    : `${gold}30`,
              }}
            >
              {message.text}
            </div>
          )}

          {!complete && (
            <div
              role="status"
              className="rounded-2xl border p-4 text-xs"
              style={{
                borderColor: `${warning}30`,
                color: warning,
              }}
            >
              {security.loading
                ? "Checking security information..."
                : "Security assessment is currently unavailable."}
            </div>
          )}

          {/* PREMIUM SECURITY SCORE */}

          <section
            className="relative overflow-hidden rounded-[30px] border p-5 sm:p-8"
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

              <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
                <ScoreRing
                  score={score}
                  gold={gold}
                  dark={dark}
                  animationsEnabled={animationsEnabled}
                />

                <div className="flex-1 space-y-3">
                  <p
                    className="text-[10px] font-semibold uppercase tracking-widest"
                    style={{ color: gold }}
                  >
                    Security Assessment
                  </p>

                  <h2 className="text-2xl font-bold capitalize">
                    {level}
                  </h2>

                  <p className="app-muted text-xs leading-relaxed">
                    Assessment based on available account
                    authentication and security information.
                  </p>

                  <Status
                    value={
                      complete
                        ? "Assessment available"
                        : "Assessment unavailable"
                    }
                    color={complete ? green : warning}
                  />
                </div>
              </div>

              <div
                className="rounded-2xl border p-4"
                style={{
                  background: `${gold}08`,
                  borderColor: `${gold}25`,
                }}
              >
                <div className="flex items-center gap-2">
                  <Clock3
                    size={16}
                    style={{ color: gold }}
                  />

                  <p className="app-muted text-xs">
                    Last security refresh
                  </p>
                </div>

                <p className="mt-2 text-sm font-semibold">
                  {privacyMode
                    ? "••••••••"
                    : formatDate(security.lastRefreshAt)}
                </p>
              </div>

              <p className="app-muted text-[10px] leading-relaxed">
                This assessment is informational and does
                not guarantee account security.
              </p>
            </div>
          </section>

          {/* SECURITY OVERVIEW */}

          <section className="space-y-4">
            <h2
              className="text-xs font-semibold uppercase tracking-widest"
              style={{ color: gold }}
            >
              Security Overview
            </h2>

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
                description="Authenticator factor status"
                color={mfaEnabled === true ? green : warning}
                gold={gold}
                cardStyle={cardStyle}
              />

              <OverviewCard
                icon={LockKeyhole}
                title="Session assurance"
                value={assurance}
                description={
                  assurance === "AAL2"
                    ? "MFA verified session"
                    : "Current authentication level"
                }
                gold={gold}
                cardStyle={cardStyle}
              />

              <OverviewCard
                icon={Globe}
                title="Network status"
                value={auth.online ? "Online" : "Offline"}
                description="Current browser connectivity"
                color={auth.online ? green : warning}
                gold={gold}
                cardStyle={cardStyle}
              />
            </div>
          </section>

          {/* SECURITY RECOMMENDATIONS */}

          <section
            className="space-y-5 rounded-3xl border p-5"
            style={cardStyle}
          >
            <div className="flex items-center gap-3">
              <ShieldCheck
                size={24}
                style={{ color: gold }}
              />

              <div>
                <h2 className="text-base font-bold">
                  Security Recommendations
                </h2>

                <p className="app-muted text-xs">
                  Improve your account protection
                </p>
              </div>
            </div>

            {recommendations.map((item) => {
              const Icon = item.icon;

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
                    className="shrink-0"
                    style={{ color: gold }}
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="text-xs font-semibold">
                      {item.title}
                    </h3>

                    <p className="app-muted text-[11px]">
                      {item.description}
                    </p>
                  </div>

                  {item.completed ? (
                    <CheckCircle2
                      size={19}
                      style={{ color: green }}
                    />
                  ) : (
                    <AlertCircle
                      size={19}
                      style={{ color: warning }}
                    />
                  )}
                </div>
              );
            })}
          </section>

          {/* SECURITY MANAGEMENT */}

          <section className="space-y-4">
            <div>
              <h2
                className="text-xs font-semibold uppercase tracking-widest"
                style={{ color: gold }}
              >
                Security Management
              </h2>

              <p className="app-muted mt-2 text-xs">
                Individual account protection services.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {features.map((item) => (
                <FeatureCard
                  key={item.id}
                  item={item}
                  gold={gold}
                  cardStyle={cardStyle}
                  animationsEnabled={animationsEnabled}
                  feedback={feedback}
                />
              ))}
            </div>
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
                  Hide sensitive security information
                  from the screen.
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

          {/* RECENT SECURITY ACTIVITY */}

          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold">
                  Recent Security Activity
                </h2>

                <p className="app-muted mt-1 text-xs">
                  Local session activity only
                </p>
              </div>

              <Activity
                size={23}
                style={{ color: gold }}
              />
            </div>

            {events.length === 0 ? (
              <div
                className="space-y-3 rounded-3xl border p-7 text-center"
                style={cardStyle}
              >
                <History
                  size={32}
                  className="mx-auto"
                  style={{ color: gold }}
                />

                <h3 className="text-sm font-semibold">
                  No local activity available
                </h3>

                <p className="app-muted text-xs leading-relaxed">
                  Verified server audit history will
                  become available after backend integration.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleEvents.map((event, index) => (
                  <div
                    key={event.id || index}
                    className="flex items-start gap-3 rounded-2xl border p-4"
                    style={cardStyle}
                  >
                    <Activity
                      size={21}
                      className="shrink-0"
                      style={{ color: gold }}
                    />

                    <div className="min-w-0 flex-1">
                      <h3 className="text-xs font-semibold">
                        {privacyMode
                          ? "Activity hidden"
                          : typeof event.title === "string"
                            ? event.title
                            : "Security activity"}
                      </h3>

                      <p className="app-muted mt-2 text-[11px]">
                        {privacyMode
                          ? "••••••••"
                          : formatDate(event.createdAt)}
                      </p>

                      <p className="app-muted mt-1 text-[10px]">
                        Not a verified server audit record
                      </p>
                    </div>
                  </div>
                ))}

                {events.length > 5 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowAllEvents((previous) => !previous);
                      void feedback("click");
                    }}
                    className="glass-button min-h-12 w-full rounded-xl text-xs"
                  >
                    {showAllEvents
                      ? "Show less"
                      : "Show all activity"}
                  </button>
                )}
              </div>
            )}
          </section>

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
                Account Protection Notice
              </h3>

              <p className="app-muted text-xs leading-relaxed">
                Never share your password, verification
                codes or authenticator secrets with anyone.
                Financial security controls and verified
                audit services require additional backend
                integration.
              </p>
            </div>
          </div>

          {/* RETURN TO PROFILE */}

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

// END — SECURITY CENTER V1.1


"use client";

// SPL TRADEX PRO
// ADVANCED DEVICES & SESSIONS V1.0

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, MotionConfig } from "motion/react";

import {
  ArrowLeft,
  Smartphone,
  Monitor,
  ShieldCheck,
  ShieldAlert,
  Globe,
  LockKeyhole,
  Fingerprint,
  Clock3,
  RefreshCw,
  LogOut,
  History,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  WifiOff,
  ChartCandlestick,
  Activity,
  Laptop,
  ChevronRight,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useSecurity } from "@/context/SecurityContext";
import { useAppPreferences } from "@/context/AppPreferencesContext";

// ==========================================
// 01. CONFIGURATION
// ==========================================

const CONFIG = Object.freeze({
  version: "1.0",
  verifiedDeviceTracking: false,
  persistentSessionHistory: false,
  individualSessionRevocation: false,
  serverIdleEnforcement: false,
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

function formatDuration(milliseconds) {
  if (
    typeof milliseconds !== "number" ||
    !Number.isFinite(milliseconds) ||
    milliseconds < 0
  ) {
    return "Unavailable";
  }

  const seconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = seconds % 60;

  return hours > 0
    ? `${hours}h ${minutes}m`
    : `${minutes}m ${remaining}s`;
}

function displayValue(value, privacyMode) {
  if (privacyMode) return "••••••";

  return typeof value === "string" && value.trim()
    ? value
    : "Unavailable";
}

// ==========================================
// 03. STATUS BADGE
// ==========================================

function Status({ label, color }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold"
      style={{
        color,
        background: `${color}10`,
        borderColor: `${color}30`,
      }}
    >
      {label}
    </span>
  );
}

// ==========================================
// 04. SECTION HEADER
// ==========================================

function SectionHeader({
  icon: Icon,
  title,
  description,
  gold,
}) {
  return (
    <div className="flex items-start gap-3">
      <div
        className="flex size-11 shrink-0 items-center justify-center rounded-xl border"
        style={{
          background: `${gold}10`,
          borderColor: `${gold}25`,
          color: gold,
        }}
      >
        <Icon size={22} />
      </div>

      <div className="min-w-0">
        <h2 className="text-base font-bold">
          {title}
        </h2>

        <p className="app-muted mt-1 text-xs leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  );
}

// ==========================================
// 05. INFORMATION CARD
// ==========================================

function InfoCard({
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

      <p className="app-muted text-[11px]">
        {title}
      </p>

      <p
        className="break-words text-sm font-semibold"
        style={{ color: color || undefined }}
      >
        {value}
      </p>

      {description && (
        <p className="app-muted text-[10px] leading-relaxed">
          {description}
        </p>
      )}
    </div>
  );
}

// ==========================================
// 06. INFORMATION ROW
// ==========================================

function InfoRow({
  label,
  value,
  gold,
  color,
}) {
  return (
    <div
      className="flex items-start justify-between gap-4 border-b py-3 last:border-b-0"
      style={{ borderColor: `${gold}20` }}
    >
      <span className="app-muted text-xs">
        {label}
      </span>

      <span
        className="max-w-[60%] break-words text-right text-xs font-semibold"
        style={{ color }}
      >
        {value}
      </span>
    </div>
  );
}

// ==========================================
// 07. SESSION ACTION CARD
// ==========================================

function ActionCard({
  icon: Icon,
  title,
  description,
  buttonLabel,
  disabled,
  busy,
  danger = false,
  onClick,
  gold,
  cardStyle,
  animationsEnabled,
}) {
  const color = danger ? "#ef4444" : gold;

  return (
    <section
      className="space-y-4 rounded-2xl border p-4"
      style={cardStyle}
    >
      <div className="flex items-start gap-3">
        <div
          className="flex size-12 shrink-0 items-center justify-center rounded-xl border"
          style={{
            background: `${color}10`,
            borderColor: `${color}25`,
            color,
          }}
        >
          <Icon size={23} />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">
            {title}
          </h3>

          <p className="app-muted mt-2 text-xs leading-relaxed">
            {description}
          </p>
        </div>
      </div>

      <motion.button
        type="button"
        disabled={disabled || busy}
        onClick={onClick}
        whileTap={
          animationsEnabled && !disabled && !busy
            ? { scale: 0.98 }
            : undefined
        }
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border px-4 text-xs font-semibold disabled:opacity-40"
        style={{
          color,
          background: `${color}08`,
          borderColor: `${color}35`,
        }}
      >
        {busy ? (
          <LoaderCircle
            size={17}
            className="motion-safe:animate-spin"
          />
        ) : (
          <Icon size={17} />
        )}

        {busy ? "Processing..." : buttonLabel}
      </motion.button>
    </section>
  );
}

// ==========================================
// 08. SECURE CONFIRMATION DIALOG
// ==========================================

function ConfirmationDialog({
  action,
  busy,
  onCancel,
  onConfirm,
  gold,
  dark,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (action && !dialog.open) {
      dialog.showModal();
    }

    if (!action && dialog.open) {
      dialog.close();
    }
  }, [action]);

  const all = action === "all";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="session-dialog-title"
      aria-describedby="session-dialog-description"
      onCancel={(event) => {
        event.preventDefault();

        if (!busy) onCancel();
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
          <ShieldAlert
            size={32}
            className="text-red-500"
          />
        </div>

        <h2
          id="session-dialog-title"
          className="text-xl font-bold"
        >
          {all
            ? "Sign out everywhere?"
            : "Sign out other sessions?"}
        </h2>

        <p
          id="session-dialog-description"
          className="app-muted text-xs leading-relaxed"
        >
          {all
            ? "This requests revocation of all account sessions, including your current session."
            : "This requests revocation of other account sessions while retaining your current session."}
        </p>

        <p className="app-muted text-[11px] leading-relaxed">
          Previously issued access tokens may remain valid
          until they expire.
        </p>

        <button
          type="button"
          disabled={busy || !action}
          onClick={onConfirm}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy ? (
            <LoaderCircle
              size={18}
              className="motion-safe:animate-spin"
            />
          ) : (
            <LogOut size={18} />
          )}

          {busy ? "Processing..." : "Confirm sign out"}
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
// 09. MAIN DEVICES & SESSIONS PAGE
// ==========================================

export default function DevicesPage() {
  const router = useRouter();

  const auth = useAuth();
  const security = useSecurity();

  const {
    preferences,
    animationsEnabled,
    togglePrivacyMode,
    feedback,
  } = useAppPreferences();

  const [operation, setOperation] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [message, setMessage] = useState(null);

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

  // ========================================
  // 10. ACCOUNT VERIFICATION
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

  const busy = Boolean(
    operation ||
    auth.isBusy ||
    auth.isVerifying ||
    security.isBusy ||
    security.refreshing
  );

  const canOperate = Boolean(
    verified &&
    auth.online &&
    auth.configured &&
    !busy
  );

  // ========================================
  // 11. CURRENT DEVICE INFORMATION
  // ========================================

  const device = security.device;

  const deviceAvailable =
    device?.available === true;

  const browser = displayValue(
    deviceAvailable ? device.browser : null,
    privacyMode
  );

  const operatingSystem = displayValue(
    deviceAvailable ? device.operatingSystem : null,
    privacyMode
  );

  const deviceType = displayValue(
    deviceAvailable ? device.deviceType : null,
    privacyMode
  );

  const deviceTypeLower = String(
    device?.deviceType || ""
  ).toLowerCase();

  const DeviceIcon =
    deviceTypeLower.includes("mobile") ||
    deviceTypeLower.includes("phone") ||
    deviceTypeLower.includes("tablet")
      ? Smartphone
      : Monitor;

  const secureConnection =
    deviceAvailable
      ? device.secureContext === true &&
        device.https === true
      : null;

  // ========================================
  // 12. SESSION SECURITY INFORMATION
  // ========================================

  const session = security.sessionSecurity;
  const idle = security.idleStatus;

  const sessionKnown =
    session?.known === true;

  const sessionStatus =
    !sessionKnown
      ? "Unavailable"
      : session.expired
        ? "Token expired"
        : session.expiresSoon
          ? "Expiring soon"
          : "Not expired";

  const assurance =
    auth.assuranceLevel === "aal2"
      ? "AAL2"
      : auth.assuranceLevel === "aal1"
        ? "AAL1"
        : "Unavailable";

  const idleStatus =
    idle?.known !== true
      ? "Unavailable"
      : idle.idle
        ? "Idle threshold reached"
        : "Recently active";

  const mfaStatus =
    security.snapshotComplete !== true
      ? "Unavailable"
      : security.mfaEnabled === true
        ? "Enabled"
        : security.mfaEnabled === false
          ? "Not enabled"
          : "Unavailable";

  // ========================================
  // 13. LIFECYCLE PROTECTION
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
    setConfirmation(null);
  }, [auth.userId]);

  useEffect(() => {
    if (privacyMode) {
      setMessage(null);
    }
  }, [privacyMode]);

  // ========================================
  // 14. SESSION OPERATIONS
  // ========================================

  async function runOperation(action) {
    if (
      !canOperate ||
      operationLock.current
    ) {
      return;
    }

    if (
      (action === "others" || action === "all") &&
      confirmation !== action
    ) {
      return;
    }

    operationLock.current = true;

    const requestedUserId = auth.userId;

    setOperation(action);
    setMessage(null);

    try {
      let result;

      if (action === "refresh-security") {
        result = await security.refreshSecurity({
          silent: false,
        });

      } else if (action === "refresh-session") {
        result = await security.refreshSession();

      } else if (action === "others") {
        result = await security.revokeOtherSessions({
          confirmation: "REVOKE_OTHER_SESSIONS",
        });

      } else if (action === "all") {
        result = await security.revokeAllSessions({
          confirmation: "REVOKE_ALL_SESSIONS",
        });

      } else {
        throw new Error("Unsupported operation");
      }

      if (!mounted.current) return;

      if (
        action === "all" &&
        result?.success === true &&
        result.data?.signedOut === true
      ) {
        if (
          !accountRef.current ||
          accountRef.current === requestedUserId
        ) {
          setConfirmation(null);

          router.replace("/login");
        }

        return;
      }

      if (
        accountRef.current !== requestedUserId
      ) {
        return;
      }

      if (result?.success !== true) {
        throw new Error("Operation failed");
      }

      setConfirmation(null);

      if (action === "all") {
        setMessage({
          type: "warning",
          text: "Sign-out status could not be confirmed. Check your account session before continuing.",
        });

        return;
      }

      if (action === "others") {
        setMessage({
          type: "success",
          text: "Other-session revocation request completed. Existing access tokens may remain valid until expiry.",
        });

      } else if (
        action === "refresh-security" &&
        result.data?.complete !== true
      ) {
        setMessage({
          type: "warning",
          text: "Security refresh completed, but some information remains unavailable.",
        });

        return;

      } else {
        setMessage({
          type: "success",
          text: "Refresh completed successfully.",
        });
      }

      void feedback("success");

    } catch {
      if (
        mounted.current &&
        accountRef.current === requestedUserId
      ) {
        setConfirmation(null);

        setMessage({
          type: "error",
          text: "Unable to complete this operation. Please check your connection and account security requirements.",
        });

        void feedback("error");
      }

    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setOperation(null);
      }
    }
  }

  // ========================================
  // 15. LOADING SCREEN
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
          <Smartphone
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
            Devices & Sessions
          </h1>

          <p className="app-muted text-xs">
            Verifying your account session...
          </p>
        </div>
      </main>
    );
  }

  // ========================================
  // 16. PROTECTED ACCOUNT FALLBACK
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
            to access device and session information.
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
  // 17. PREMIUM MAIN INTERFACE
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
                  Devices & Sessions
                </h1>

                <p className="app-muted text-[11px]">
                  Account Session Management
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Refresh device information"
              disabled={!canOperate}
              onClick={() => runOperation("refresh-security")}
              className="glass-button flex size-11 shrink-0 items-center justify-center rounded-xl disabled:opacity-40"
              style={{ color: gold }}
            >
              <RefreshCw
                size={19}
                className={
                  operation === "refresh-security" ||
                  security.refreshing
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
                Network unavailable. Session operations
                require an internet connection.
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
              className="rounded-2xl border p-4 text-xs leading-relaxed"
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
              {message.text}
            </div>
          )}

          {/* CURRENT DEVICE PREMIUM CARD */}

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

              <div className="flex items-center gap-4">
                <motion.div
                  initial={false}
                  animate={
                    animationsEnabled
                      ? { y: [0, -4, 0] }
                      : { y: 0 }
                  }
                  transition={{
                    duration: 3,
                    repeat: animationsEnabled
                      ? Infinity
                      : 0,
                  }}
                  className="flex size-20 shrink-0 items-center justify-center rounded-[26px] border"
                  style={{
                    background: `${gold}12`,
                    borderColor: `${gold}35`,
                    color: gold,
                  }}
                >
                  <DeviceIcon size={40} />
                </motion.div>

                <div className="min-w-0 flex-1 space-y-2">
                  <p
                    className="text-[10px] font-semibold uppercase tracking-widest"
                    style={{ color: gold }}
                  >
                    Current Browser
                  </p>

                  <h2 className="break-words text-xl font-bold">
                    {deviceType}
                  </h2>

                  <p className="app-muted break-words text-xs">
                    {browser} · {operatingSystem}
                  </p>

                  <Status
                    label="Authenticated session"
                    color={green}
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
                <InfoRow
                  label="Browser"
                  value={browser}
                  gold={gold}
                />

                <InfoRow
                  label="Operating system"
                  value={operatingSystem}
                  gold={gold}
                />

                <InfoRow
                  label="Device category"
                  value={deviceType}
                  gold={gold}
                />

                <InfoRow
                  label="Connection"
                  value={
                    secureConnection === true
                      ? "Secure HTTPS"
                      : secureConnection === false
                        ? "Not confirmed secure"
                        : "Unavailable"
                  }
                  color={
                    secureConnection === true
                      ? green
                      : warning
                  }
                  gold={gold}
                />
              </div>

              <p className="app-muted text-[10px] leading-relaxed">
                Device information is detected locally
                from your browser. It is not a verified
                hardware identity or trusted-device record.
              </p>
            </div>
          </section>

          {/* SECURITY OVERVIEW */}

          <section className="space-y-4">
            <h2
              className="text-xs font-semibold uppercase tracking-widest"
              style={{ color: gold }}
            >
              Session Security Overview
            </h2>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <InfoCard
                icon={ShieldCheck}
                title="Account identity"
                value="Verified"
                description="Authenticated account"
                color={green}
                gold={gold}
                cardStyle={cardStyle}
              />

              <InfoCard
                icon={Fingerprint}
                title="Two-factor authentication"
                value={mfaStatus}
                description="Authenticator protection"
                color={
                  mfaStatus === "Enabled"
                    ? green
                    : warning
                }
                gold={gold}
                cardStyle={cardStyle}
              />

              <InfoCard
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

              <InfoCard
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

          {/* CURRENT SESSION DETAILS */}

          <section
            className="space-y-5 rounded-3xl border p-5"
            style={cardStyle}
          >
            <SectionHeader
              icon={LockKeyhole}
              title="Current Session Details"
              description="Available authentication session information."
              gold={gold}
            />

            <div
              className="rounded-2xl border px-4"
              style={{
                borderColor: `${gold}25`,
                background: `${gold}05`,
              }}
            >
              <InfoRow
                label="Authentication provider"
                value="Supabase"
                gold={gold}
              />

              <InfoRow
                label="Session assurance"
                value={assurance}
                gold={gold}
              />

              <InfoRow
                label="Access token expiry status"
                value={sessionStatus}
                gold={gold}
                color={
                  sessionKnown && !session.expired
                    ? gold
                    : warning
                }
              />

              <InfoRow
                label="Token expiration"
                value={
                  privacyMode
                    ? "••••••"
                    : formatDate(session?.expiresAt)
                }
                gold={gold}
              />

              <InfoRow
                label="Time until token expiry"
                value={
                  privacyMode
                    ? "••••••"
                    : formatDuration(session?.remainingMs)
                }
                gold={gold}
              />

              <InfoRow
                label="Last recorded sign-in"
                value={
                  privacyMode
                    ? "••••••"
                    : formatDate(auth.user?.lastSignInAt)
                }
                gold={gold}
              />

              <InfoRow
                label="Last security refresh"
                value={
                  privacyMode
                    ? "••••••"
                    : formatDate(security.lastRefreshAt)
                }
                gold={gold}
              />
            </div>

            <p className="app-muted text-[10px] leading-relaxed">
              Token expiration is informational.
              It does not independently verify server
              token validity or session revocation.
            </p>
          </section>

          {/* LOCAL INACTIVITY MONITOR */}

          <section
            className="space-y-5 rounded-3xl border p-5"
            style={cardStyle}
          >
            <SectionHeader
              icon={Activity}
              title="Inactivity Monitor"
              description="Local browser activity information."
              gold={gold}
            />

            <div className="grid grid-cols-2 gap-3">
              <div
                className="space-y-3 rounded-2xl border p-4"
                style={{ borderColor: `${gold}25` }}
              >
                <Clock3
                  size={23}
                  style={{ color: gold }}
                />

                <p className="app-muted text-[11px]">
                  Inactivity duration
                </p>

                <p className="text-lg font-bold">
                  {privacyMode
                    ? "••••••"
                    : formatDuration(idle?.idleMs)}
                </p>
              </div>

              <div
                className="space-y-3 rounded-2xl border p-4"
                style={{ borderColor: `${gold}25` }}
              >
                <Activity
                  size={23}
                  style={{ color: gold }}
                />

                <p className="app-muted text-[11px]">
                  Activity status
                </p>

                <p className="text-xs font-semibold">
                  {privacyMode ? "Hidden" : idleStatus}
                </p>
              </div>
            </div>

            <InfoRow
              label="Recommended idle threshold"
              value={formatDuration(idle?.timeoutMs)}
              gold={gold}
            />

            <InfoRow
              label="Last local activity"
              value={
                privacyMode
                  ? "••••••"
                  : formatDate(security.lastActivityAt)
              }
              gold={gold}
            />

            <div
              className="flex items-start gap-3 rounded-xl border p-3"
              style={{
                background: `${gold}08`,
                borderColor: `${gold}25`,
              }}
            >
              <AlertCircle
                size={18}
                className="shrink-0"
                style={{ color: warning }}
              />

              <p className="app-muted text-[11px] leading-relaxed">
                Automatic inactivity logout is not
                server-enforced. This monitor provides
                informational local activity data only.
              </p>
            </div>
          </section>

          {/* SESSION MANAGEMENT */}

          <section className="space-y-4">
            <div>
              <h2
                className="text-xs font-semibold uppercase tracking-widest"
                style={{ color: gold }}
              >
                Session Management
              </h2>

              <p className="app-muted mt-2 text-xs">
                Manage authentication session protection.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <ActionCard
                icon={RefreshCw}
                title="Refresh Security Information"
                description="Request updated account security information."
                buttonLabel="Refresh security"
                disabled={!canOperate}
                busy={operation === "refresh-security"}
                onClick={() => runOperation("refresh-security")}
                gold={gold}
                cardStyle={cardStyle}
                animationsEnabled={animationsEnabled}
              />

              <ActionCard
                icon={ShieldCheck}
                title="Refresh Current Session"
                description="Request an authentication session refresh through Supabase."
                buttonLabel="Refresh session"
                disabled={!canOperate}
                busy={operation === "refresh-session"}
                onClick={() => runOperation("refresh-session")}
                gold={gold}
                cardStyle={cardStyle}
                animationsEnabled={animationsEnabled}
              />

              <ActionCard
                icon={Laptop}
                title="Sign Out Other Sessions"
                description="Request revocation of other sessions while keeping the current session."
                buttonLabel="Sign out other sessions"
                disabled={!canOperate}
                busy={operation === "others"}
                danger
                onClick={() => {
                  setConfirmation("others");
                  void feedback("click");
                }}
                gold={gold}
                cardStyle={cardStyle}
                animationsEnabled={animationsEnabled}
              />

              <ActionCard
                icon={LogOut}
                title="Sign Out All Sessions"
                description="Request revocation of all sessions, including the current account session."
                buttonLabel="Sign out everywhere"
                disabled={!canOperate}
                busy={operation === "all"}
                danger
                onClick={() => {
                  setConfirmation("all");
                  void feedback("click");
                }}
                gold={gold}
                cardStyle={cardStyle}
                animationsEnabled={animationsEnabled}
              />
            </div>
          </section>

          {/* VERIFIED DEVICE DIRECTORY */}

          <section
            className="space-y-5 rounded-3xl border p-5"
            style={cardStyle}
          >
            <SectionHeader
              icon={Monitor}
              title="Registered Devices"
              description="Verified device and session directory."
              gold={gold}
            />

            <div
              className="space-y-4 rounded-2xl border p-7 text-center"
              style={{
                background: `${gold}05`,
                borderColor: `${gold}25`,
              }}
            >
              <Smartphone
                size={40}
                className="mx-auto"
                style={{ color: gold }}
              />

              <h3 className="text-sm font-semibold">
                Device directory unavailable
              </h3>

              <p className="app-muted text-xs leading-relaxed">
                A verified device registry and individual
                session tracking require additional
                backend integration.
              </p>

              <Status
                label="Backend integration pending"
                color={warning}
              />
            </div>

            <InfoRow
              label="Verified device tracking"
              value="Unavailable"
              gold={gold}
            />

            <InfoRow
              label="Individual device removal"
              value="Unavailable"
              gold={gold}
            />

            <InfoRow
              label="Active device count"
              value="Unavailable"
              gold={gold}
            />
          </section>

          {/* DEVICE HISTORY */}

          <section
            className="space-y-5 rounded-3xl border p-5"
            style={cardStyle}
          >
            <SectionHeader
              icon={History}
              title="Device & Login History"
              description="Historical account access records."
              gold={gold}
            />

            <div
              className="space-y-3 rounded-2xl border p-6 text-center"
              style={{ borderColor: `${gold}25` }}
            >
              <History
                size={32}
                className="mx-auto"
                style={{ color: gold }}
              />

              <h3 className="text-sm font-semibold">
                Verified history unavailable
              </h3>

              <p className="app-muted text-xs leading-relaxed">
                Historical devices, IP addresses,
                locations and server audit records
                are not currently available.
              </p>
            </div>

            <Link
              href="/profile/security"
              onClick={() => void feedback("navigation")}
              className="glass-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs font-semibold"
              style={{ color: gold }}
            >
              <ShieldCheck size={18} />
              View Security Center
              <ChevronRight size={17} />
            </Link>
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
                  Hide device information and session timestamps.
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

          {/* SECURITY NOTICE */}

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
                Sign out of shared devices and never
                share authentication credentials.
                If you suspect unauthorized access,
                review your account security immediately.
              </p>

              <p className="app-muted text-[11px] leading-relaxed">
                Session revocation does not guarantee
                immediate invalidation of previously
                issued access tokens.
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
              Professional Device & Session Management
            </p>

            <p className="app-muted text-[10px]">
              Devices & Sessions V{CONFIG.version}
            </p>
          </footer>
        </motion.div>

        {/* SESSION CONFIRMATION DIALOG */}

        <ConfirmationDialog
          action={confirmation}
          busy={Boolean(operation)}
          gold={gold}
          dark={dark}
          onCancel={() => {
            if (!operationLock.current) {
              setConfirmation(null);
            }
          }}
          onConfirm={() => {
            if (
              confirmation === "others" ||
              confirmation === "all"
            ) {
              void runOperation(confirmation);
            }
          }}
        />
      </main>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// DEVICES & SESSIONS V1.0
// ==========================================

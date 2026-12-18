
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED ACCOUNT SECURITY CENTER
// VERSION 1.4
// SESSION REFRESH DIAGNOSTICS
// ==========================================

import {
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";

import {
  motion,
  MotionConfig,
} from "motion/react";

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
  Eye,
  EyeOff,
  WifiOff,
  Activity,
  Monitor,
  Timer,
  Server,
  Trash2,
} from "lucide-react";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  useSecurity,
} from "@/context/SecurityContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. CONFIGURATION
// ==========================================

const CONFIG = Object.freeze({
  version: "1.4",

  passwordReady: false,
  mfaReady: false,
  devicesReady: true,
  recoveryReady: false,
  biometricsReady: false,
  activityReady: false,

  sessionRefreshReady: true,
  sessionDiagnosticsEnabled: true,

  diagnosticsMemoryOnly: true,
  diagnosticsServerVerified: false,

  sessionMfaExpiryImplemented: false,
  withdrawalMfaImplemented: false,
});

// ==========================================
// 02. FORMATTERS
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

function formatDuration(value) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0
  ) {
    return "Unavailable";
  }

  return value >= 1000
    ? `${(value / 1000).toFixed(2)} seconds`
    : `${Math.round(value)} ms`;
}

function diagnosticStatus(value) {
  switch (value) {
    case "running":
      return "In progress";

    case "completed":
      return "Completed";

    case "failed":
      return "Failed";

    case "verification_required":
      return "Verification required";

    default:
      return "Unavailable";
  }
}

function diagnosticBoolean(value) {
  if (value === true) return "Confirmed";

  if (value === false) return "Not confirmed";

  return "Unavailable";
}

// ==========================================
// 03. STATUS BADGE
// ==========================================

function Status({ value, color }) {
  return (
    <span
      className="inline-flex max-w-full items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold"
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

// ==========================================
// 04. SECTION HEADING
// ==========================================

function SectionTitle({
  icon: Icon,
  title,
  description,
  gold,
}) {
  return (
    <div className="flex items-start gap-3">
      {Icon && (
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
      )}

      <div className="min-w-0 flex-1">
        <h2 className="text-base font-bold">
          {title}
        </h2>

        {description && (
          <p className="app-muted mt-1 text-xs leading-relaxed">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 05. INFORMATION ROW
// ==========================================

function InfoRow({
  label,
  value,
  color,
  gold,
  badge = false,
}) {
  return (
    <div
      className="flex min-h-10 items-center justify-between gap-4 border-b py-2 last:border-b-0"
      style={{
        borderColor: `${gold}15`,
      }}
    >
      <span className="app-muted min-w-0 text-xs">
        {label}
      </span>

      {badge ? (
        <Status
          value={value}
          color={color || gold}
        />
      ) : (
        <span
          className="max-w-[60%] break-words text-right text-xs font-semibold"
          style={{
            color: color || undefined,
          }}
        >
          {value}
        </span>
      )}
    </div>
  );
}

// ==========================================
// 06. OVERVIEW CARD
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
        strokeWidth={1.8}
        style={{
          color: color || gold,
        }}
      />

      <p className="app-muted text-xs">
        {title}
      </p>

      <p
        className="break-words text-sm font-bold"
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
// 07. SECURITY SCORE RING
// ==========================================

function ScoreRing({
  score,
  gold,
  dark,
  animationsEnabled,
}) {
  const radius = 60;

  const circumference =
    2 * Math.PI * radius;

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
          stroke={
            dark ? "#38383d" : "#e4e4e7"
          }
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
                ? {
                    strokeDashoffset:
                      circumference,
                  }
                : false
            }
            animate={{
              strokeDashoffset:
                circumference *
                (1 - score / 100),
            }}
            transition={{
              duration:
                animationsEnabled ? 0.8 : 0,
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
// 08. SECURITY ACTION BUTTON
// ==========================================

function SessionAction({
  icon: Icon,
  title,
  description,
  loading = false,
  disabled = false,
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
        primary
          ? "gold-button"
          : "glass-button"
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
          color: primary
            ? undefined
            : gold,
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
          {loading
            ? "Please wait..."
            : title}
        </p>

        <p
          className={`mt-1 text-[11px] leading-relaxed ${
            primary
              ? "opacity-80"
              : "app-muted"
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
// 09. SECURITY FEATURE CARD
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
        <Icon
          size={24}
          strokeWidth={1.8}
        />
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
        onClick={() =>
          void feedback("navigation")
        }
      >
        {content}
      </Link>
    </motion.div>
  );
}

// ==========================================
// 10. SECURITY CHECK ROW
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
      style={{
        borderColor: `${gold}20`,
      }}
    >
      <Icon
        size={20}
        className="mt-0.5 shrink-0"
        style={{
          color: completed
            ? green
            : warning,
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
// 11. INFORMATION NOTICE
// ==========================================

function Notice({
  children,
  gold,
  color,
  icon: Icon = AlertCircle,
}) {
  return (
    <div
      className="flex items-start gap-3 rounded-xl border p-4"
      style={{
        borderColor: `${gold}25`,
        background: `${gold}08`,
      }}
    >
      <Icon
        size={20}
        className="shrink-0"
        style={{
          color: color || gold,
        }}
      />

      <div className="app-muted min-w-0 flex-1 text-[11px] leading-relaxed">
        {children}
      </div>
    </div>
  );
}

// ==========================================
// 12. SESSION DIAGNOSTICS PANEL
// ==========================================

function SessionDiagnostics({
  diagnostic,
  enabled,
  privacyMode,
  gold,
  green,
  warning,
  red,
  busy,
  onClear,
}) {
  const available = Boolean(
    diagnostic &&
    typeof diagnostic === "object" &&
    diagnostic.operation === "refresh_session"
  );

  const statusColor =
    diagnostic?.status === "completed"
      ? green
      : diagnostic?.status === "failed"
        ? red
        : warning;

  return (
    <section
      className="space-y-4 rounded-2xl border p-4"
      style={{
        borderColor: `${gold}30`,
        background: `${gold}06`,
      }}
      aria-live="polite"
    >
      <SectionTitle
        icon={Activity}
        title="Session Refresh Diagnostics"
        description="Temporary authentication operation information."
        gold={gold}
      />

      {!enabled ? (
        <Notice
          gold={gold}
          color={warning}
        >
          Session diagnostics are unavailable.
        </Notice>
      ) : privacyMode ? (
        <div className="space-y-2 py-5 text-center">
          <EyeOff
            size={30}
            className="mx-auto"
            style={{ color: gold }}
          />

          <p className="text-xs font-semibold">
            Diagnostics hidden
          </p>

          <p className="app-muted text-[10px]">
            Privacy protection is enabled.
          </p>
        </div>
      ) : !available ? (
        <div
          className="space-y-3 rounded-xl border p-5 text-center"
          style={{
            borderColor: `${gold}20`,
          }}
        >
          <Clock3
            size={30}
            className="mx-auto"
            style={{ color: gold }}
          />

          <p className="text-sm font-semibold">
            No refresh diagnostics recorded
          </p>

          <p className="app-muted text-[11px] leading-relaxed">
            Select Refresh Session to record
            authentication operation information.
            Previous records may expire or be cleared.
          </p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <span className="app-muted text-xs">
              Latest refresh operation
            </span>

            <Status
              value={diagnosticStatus(
                diagnostic.status
              )}
              color={statusColor}
            />
          </div>

          <div
            className="rounded-xl border px-3 py-1"
            style={{
              borderColor: `${gold}20`,
            }}
          >
            <InfoRow
              label="Started at"
              value={formatDate(
                diagnostic.startedAt
              )}
              gold={gold}
            />

            <InfoRow
              label="Completed at"
              value={formatDate(
                diagnostic.completedAt
              )}
              gold={gold}
            />

            <InfoRow
              label="Request duration"
              value={formatDuration(
                diagnostic.durationMs
              )}
              gold={gold}
            />

            <InfoRow
              label="Request completed"
              value={diagnosticBoolean(
                diagnostic.requestCompleted
              )}
              gold={gold}
            />

            <InfoRow
              label="Refresh operation"
              value={
                diagnostic.operationSucceeded === true
                  ? "Successful"
                  : diagnostic.operationSucceeded === false
                    ? "Unsuccessful"
                    : "Unavailable"
              }
              color={
                diagnostic.operationSucceeded === true
                  ? green
                  : warning
              }
              gold={gold}
            />

            <InfoRow
              label="Token refresh result"
              value={diagnosticBoolean(
                diagnostic.tokenRefreshSucceeded
              )}
              color={
                diagnostic.tokenRefreshSucceeded === true
                  ? green
                  : warning
              }
              gold={gold}
            />

            <InfoRow
              label="Identity verification"
              value={diagnosticBoolean(
                diagnostic.identityVerified
              )}
              color={
                diagnostic.identityVerified === true
                  ? green
                  : warning
              }
              gold={gold}
            />

            <InfoRow
              label="Account access"
              value={diagnosticBoolean(
                diagnostic.accountAccessConfirmed
              )}
              color={
                diagnostic.accountAccessConfirmed === true
                  ? green
                  : warning
              }
              gold={gold}
            />

            <InfoRow
              label="Security verification"
              value={diagnosticBoolean(
                diagnostic.verificationSucceeded
              )}
              gold={gold}
            />

            <InfoRow
              label="Additional verification"
              value={
                diagnostic.requiresSecurityRefresh === true
                  ? "Required"
                  : diagnostic.requiresSecurityRefresh === false
                    ? "Not indicated"
                    : "Unavailable"
              }
              gold={gold}
            />

            {typeof diagnostic.errorCode === "string" &&
              /^[A-Z0-9_]{1,80}$/.test(
                diagnostic.errorCode
              ) && (
                <InfoRow
                  label="Error code"
                  value={diagnostic.errorCode}
                  color={red}
                  gold={gold}
                />
              )}

            {Number.isInteger(
              diagnostic.httpStatus
            ) &&
              diagnostic.httpStatus >= 100 &&
              diagnostic.httpStatus <= 599 && (
                <InfoRow
                  label="Reported HTTP status"
                  value={String(
                    diagnostic.httpStatus
                  )}
                  gold={gold}
                />
              )}

            <InfoRow
              label="Storage"
              value="Browser memory only"
              gold={gold}
            />

            <InfoRow
              label="Server audit"
              value="Not independently verified"
              color={warning}
              gold={gold}
            />
          </div>

          {diagnostic.status === "completed" && (
            <Notice
              icon={CheckCircle2}
              gold={gold}
              color={green}
            >
              The authentication refresh operation
              and subsequent account verification
              reported success. This does not
              independently confirm a database
              session timestamp change.
            </Notice>
          )}

          {diagnostic.status === "failed" && (
            <Notice
              icon={ShieldAlert}
              gold={gold}
              color={red}
            >
              The refresh operation did not report
              success. Check your connection and
              account security before retrying.
            </Notice>
          )}

          {diagnostic.status ===
            "verification_required" && (
            <Notice
              gold={gold}
              color={warning}
            >
              Secure account access could not be
              fully confirmed by this operation.
              Follow any authentication instructions.
            </Notice>
          )}

          {typeof onClear === "function" && (
            <button
              type="button"
              disabled={busy}
              onClick={onClear}
              className="glass-button flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold disabled:opacity-40"
              style={{ color: gold }}
            >
              <Trash2 size={16} />

              Clear Local Diagnostics
            </button>
          )}
        </>
      )}

      <p className="app-muted text-[10px] leading-relaxed">
        Diagnostics may survive a page remount but
        are not permanent records. They may expire,
        disappear after a browser reload, or be
        cleared when account identity changes.
        They do not contain passwords, OTP codes,
        or authentication tokens.
      </p>
    </section>
  );
}

// ==========================================
// 13. MAIN SECURITY CENTER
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

  const [operation, setOperation] =
    useState(null);

  const [message, setMessage] =
    useState(null);

  const [showAllEvents, setShowAllEvents] =
    useState(false);

  const mountedRef = useRef(false);

  const operationLockRef = useRef(false);

  const accountRef = useRef(auth.userId);

  const generationRef = useRef(0);

  // ========================================
  // 14. THEME SYSTEM
  // ========================================

  const dark =
    preferences.theme === "dark";

  const privacyMode =
    preferences.privacyMode === true;

  const gold =
    dark ? "#efc872" : "#94651d";

  const green =
    dark ? "#4ade80" : "#15803d";

  const warning =
    dark ? "#fbbf24" : "#b45309";

  const red =
    dark ? "#f87171" : "#b91c1c";

  const cardStyle = {
    background:
      dark ? "#191a1d" : "#ffffff",

    borderColor: `${gold}30`,

    boxShadow: dark
      ? "0 8px 30px rgba(0,0,0,0.20)"
      : "0 8px 30px rgba(148,101,29,0.06)",
  };

  // ========================================
  // 15. STRICT ACCOUNT VERIFICATION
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
    typeof security.refreshSecurity ===
      "function"
  );

  const sessionRefreshing =
    operation === "session" ||
    auth.operation === "refresh_session";

  const securityRefreshing =
    operation === "security" ||
    security.refreshing;

  // ========================================
  // 16. DIAGNOSTICS FROM AUTH CONTEXT
  // ========================================

  const diagnosticsEnabled = Boolean(
    CONFIG.sessionDiagnosticsEnabled &&
    auth.sessionDiagnosticsEnabled === true
  );

  const diagnostic =
    verified && diagnosticsEnabled
      ? auth.sessionRefreshDiagnostic
      : null;

  const refreshConfirmed = Boolean(
    diagnostic?.operation ===
      "refresh_session" &&
    diagnostic.status === "completed" &&
    diagnostic.operationSucceeded === true &&
    diagnostic.tokenRefreshSucceeded === true &&
    diagnostic.identityVerified === true &&
    diagnostic.accountAccessConfirmed === true &&
    diagnostic.verificationSucceeded === true &&
    diagnostic.requiresSecurityRefresh !== true
  );

  const lastConfirmedRefresh =
    refreshConfirmed
      ? diagnostic.completedAt
      : null;

  // ========================================
  // 17. SECURITY ASSESSMENT
  // ========================================

  const complete =
    security.snapshotComplete === true;

  const score =
    complete &&
    typeof security.securityScore ===
      "number" &&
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
    typeof security.securityLevel ===
      "string"
      ? security.securityLevel.replace(
          /_/g,
          " "
        )
      : "Unavailable";

  // ========================================
  // 18. LOCAL DEVICE INFORMATION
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
      ? device.operatingSystem ||
        "Unavailable"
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
  // 19. LOCAL SECURITY EVENTS
  // ========================================

  const events = Array.isArray(
    security.events
  )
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
  // 20. COMPONENT LIFECYCLE
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      generationRef.current += 1;
    };
  }, []);

  useEffect(() => {
    accountRef.current = auth.userId;

    generationRef.current += 1;

    setMessage(null);

    setShowAllEvents(false);
  }, [auth.userId]);

  useEffect(() => {
    if (privacyMode) {
      setMessage(null);

      setShowAllEvents(false);
    }
  }, [privacyMode]);

  // ========================================
  // 21. CENTRAL REFRESH HANDLER
  // ========================================

  async function runRefresh(kind) {
    const sessionOperation =
      kind === "session";

    if (
      operationLockRef.current ||
      (sessionOperation
        ? !canRefreshSession
        : !canRefreshSecurity)
    ) {
      return;
    }

    operationLockRef.current = true;

    const requestedUserId = auth.userId;

    const generation =
      generationRef.current;

    const isCurrent = () =>
      mountedRef.current &&
      accountRef.current ===
        requestedUserId &&
      generationRef.current === generation;

    setOperation(kind);

    setMessage(null);

    try {
      if (sessionOperation) {
        const result =
          await auth.refreshSession();

        if (!isCurrent()) return;

        if (result?.success !== true) {
          setMessage({
            type: "error",
            text:
              "Unable to confirm session refresh. Check your connection and account status.",
          });

          return;
        }

        if (
          result.requiresSecurityRefresh === true ||
          result.identityVerified !== true ||
          result.accountAccessConfirmed !== true ||
          result.verification?.success !== true
        ) {
          setMessage({
            type: "warning",
            text:
              "Authentication refresh completed, but secure account access could not be fully confirmed.",
          });

          return;
        }

        setMessage({
          type: "success",
          text:
            "Authentication refresh and account verification reported success.",
        });

        void feedback("success");

        return;
      }

      const result =
        await security.refreshSecurity({
          silent: false,
        });

      if (!isCurrent()) return;

      if (result?.success !== true) {
        throw new Error(
          "Security refresh failed"
        );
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
          ? "Unable to confirm session refresh."
          : "Unable to refresh security information.",
      });

      if (!sessionOperation) {
        void feedback("error");
      }
    } finally {
      operationLockRef.current = false;

      if (mountedRef.current) {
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

  function handleClearDiagnostics() {
    if (
      !verified ||
      busy ||
      typeof auth.clearSessionDiagnostics !==
        "function"
    ) {
      return;
    }

    auth.clearSessionDiagnostics();

    setMessage(null);

    void feedback("click");
  }

  // ========================================
  // 22. SECURITY MANAGEMENT DIRECTORY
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
        mfaEnabled === true
          ? green
          : warning,
    },

    {
      icon: Smartphone,
      title: "Devices & Sessions",
      description:
        "Review current browser information and manage authentication sessions.",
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
  // 23. SECURITY RECOMMENDATIONS
  // ========================================

  const checks = [
    {
      title: "Email verification",

      description: auth.emailVerified
        ? "Your registered email address is verified."
        : "Email verification is not confirmed.",

      completed:
        auth.emailVerified === true,
    },

    {
      title: "Two-factor authentication",

      description:
        mfaEnabled === true
          ? "An authenticator factor is enabled."
          : "Authenticator status could not be confirmed.",

      completed:
        mfaEnabled === true,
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

      completed:
        secureConnection === true,
    },
  ];

  // ========================================
  // 24. AUTHENTICATION LOADING GATE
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
  // 25. UNVERIFIED ACCOUNT GATE
  // ========================================

  if (!verified) {
    const verificationPath =
      !auth.hasVerifiedIdentity
        ? "/login"
        : !auth.emailVerified
          ? "/verify-email"
          : auth.requiresMfa ||
              !auth.mfaVerified
            ? "/auth/mfa"
            : auth.recoveryMode
              ? "/reset-password"
              : null;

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
            A verified email and mandatory
            authenticator session are required
            to access security information.
          </p>

          {verificationPath ? (
            <Link
              href={verificationPath}
              className="gold-button flex min-h-12 w-full items-center justify-center rounded-xl text-sm font-semibold"
            >
              Continue Verification
            </Link>
          ) : (
            <button
              type="button"
              disabled={
                !auth.online ||
                auth.isBusy ||
                auth.isVerifying
              }
              onClick={() =>
                void auth.synchronizeAuth({
                  force: true,
                })
              }
              className="gold-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold disabled:opacity-40"
            >
              <RefreshCw size={18} />

              Retry Verification
            </button>
          )}

          <Link
            href="/profile"
            className="glass-button flex min-h-12 w-full items-center justify-center rounded-xl text-xs font-semibold"
          >
            Return to Profile
          </Link>
        </section>
      </main>
    );
  }

  // ========================================
  // 26. MAIN USER INTERFACE
  // ========================================

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled
          ? "user"
          : "always"
      }
    >
      <main className="app-page mx-auto w-full max-w-4xl px-4 pb-8 pt-4">
        <motion.div
          initial={
            animationsEnabled
              ? {
                  opacity: 0,
                  y: 8,
                }
              : false
          }
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration:
              animationsEnabled ? 0.25 : 0,
          }}
          className="space-y-5"
        >
          {/* HEADER */}

          <header className="flex items-center gap-3">
            <Link
              href="/profile"
              aria-label="Return to profile"
              className="icon-button flex size-11 shrink-0 items-center justify-center rounded-xl border"
              style={{
                color: gold,
                borderColor: `${gold}30`,
              }}
              onClick={() =>
                void feedback("navigation")
              }
            >
              <ArrowLeft size={22} />
            </Link>

            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-bold">
                Security Center
              </h1>

              <p className="app-muted mt-1 text-xs">
                Advanced Account Protection
              </p>
            </div>

            <button
              type="button"
              aria-label="Refresh security information"
              disabled={!canRefreshSecurity}
              onClick={handleSecurityRefresh}
              className="icon-button flex size-11 shrink-0 items-center justify-center rounded-xl border disabled:opacity-40"
              style={{
                color: gold,
                borderColor: `${gold}30`,
              }}
            >
              <RefreshCw
                size={21}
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
            <Notice
              icon={WifiOff}
              gold={gold}
              color={warning}
            >
              Internet connection unavailable.
              Authentication operations are disabled.
            </Notice>
          )}

          {/* OPERATION FEEDBACK */}

          {message && !privacyMode && (
            <div
              role={
                message.type === "error"
                  ? "alert"
                  : "status"
              }
              className="rounded-xl border p-4 text-xs leading-relaxed"
              style={{
                color:
                  message.type === "success"
                    ? green
                    : message.type === "error"
                      ? red
                      : warning,

                borderColor: `${gold}30`,
                background: `${gold}08`,
              }}
            >
              {message.text}
            </div>
          )}

          {/* SECURITY ASSESSMENT */}

          <section
            className="relative overflow-hidden rounded-[28px] border p-6"
            style={cardStyle}
          >
            <div
              className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full blur-3xl"
              style={{
                background: `${gold}12`,
              }}
              aria-hidden="true"
            />

            <div className="relative space-y-5">
              <p
                className="text-center text-[10px] font-bold tracking-[0.25em]"
                style={{ color: gold }}
              >
                SPL TRADEX PRO
              </p>

              <div className="flex flex-col items-center gap-5 sm:flex-row">
                <ScoreRing
                  score={score}
                  gold={gold}
                  dark={dark}
                  animationsEnabled={
                    animationsEnabled
                  }
                />

                <div className="min-w-0 flex-1 space-y-3 text-center sm:text-left">
                  <h2 className="text-lg font-bold">
                    Account Security Assessment
                  </h2>

                  <Status
                    value={securityLevel}
                    color={
                      score !== null &&
                      score >= 80
                        ? green
                        : warning
                    }
                  />

                  <p className="app-muted text-xs leading-relaxed">
                    Review available authentication
                    information and account
                    protection recommendations.
                  </p>

                  <Status
                    value={
                      complete
                        ? "Assessment available"
                        : "Assessment incomplete"
                    }
                    color={
                      complete
                        ? green
                        : warning
                    }
                  />
                </div>
              </div>

              <div
                className="rounded-xl border px-4 py-2"
                style={{
                  borderColor: `${gold}25`,
                }}
              >
                <InfoRow
                  label="Last security refresh"
                  value={
                    privacyMode
                      ? "Hidden"
                      : formatDate(
                          security.lastRefreshAt
                        )
                  }
                  gold={gold}
                />
              </div>

              <p className="app-muted text-[10px] leading-relaxed">
                This assessment is informational.
                A high score does not guarantee
                account security.
              </p>
            </div>
          </section>

          {/* SECURITY OVERVIEW */}

          <section className="space-y-3">
            <h2
              className="text-xs font-semibold uppercase tracking-widest"
              style={{ color: gold }}
            >
              Security Overview
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <OverviewCard
                icon={Mail}
                title="Email verification"
                value="Verified"
                description="Registered email confirmed"
                gold={gold}
                color={green}
                cardStyle={cardStyle}
              />

              <OverviewCard
                icon={Fingerprint}
                title="Two-factor authentication"
                value={mfaStatus}
                description="Authenticator protection"
                gold={gold}
                color={
                  mfaEnabled === true
                    ? green
                    : warning
                }
                cardStyle={cardStyle}
              />

              <OverviewCard
                icon={ShieldCheck}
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
                value={
                  auth.online
                    ? "Online"
                    : "Offline"
                }
                description="Browser connectivity"
                gold={gold}
                color={
                  auth.online
                    ? green
                    : warning
                }
                cardStyle={cardStyle}
              />
            </div>
          </section>

          {/* SESSION SECURITY */}

          <section
            className="space-y-5 rounded-[28px] border p-5"
            style={cardStyle}
          >
            <p
              className="text-[10px] font-semibold uppercase tracking-widest"
              style={{ color: gold }}
            >
              Authentication Protection
            </p>

            <SectionTitle
              icon={LockKeyhole}
              title="Session Security"
              description="Manage your authentication session and account security."
              gold={gold}
            />

            <div
              className="rounded-2xl border px-4 py-2"
              style={{
                borderColor: `${gold}25`,
              }}
            >
              <InfoRow
                label="Authentication level"
                value={assurance}
                gold={gold}
                color={green}
                badge
              />

              <InfoRow
                label="Authenticator assurance"
                value="Verified"
                gold={gold}
                color={green}
                badge
              />

              <InfoRow
                label="Account session"
                value="Authenticated"
                gold={gold}
                color={green}
                badge
              />
            </div>

            <SessionAction
              icon={RefreshCw}
              title="Refresh Session"
              description="Refresh your authentication token and confirm account access."
              loading={sessionRefreshing}
              disabled={!canRefreshSession}
              onClick={handleSessionRefresh}
              gold={gold}
              primary
              animationsEnabled={
                animationsEnabled
              }
            />

            <SessionAction
              icon={ShieldCheck}
              title="Refresh Security Information"
              description="Reload your security assessment and available protection details."
              loading={securityRefreshing}
              disabled={!canRefreshSecurity}
              onClick={handleSecurityRefresh}
              gold={gold}
              animationsEnabled={
                animationsEnabled
              }
            />

            {/* PROVIDER-LEVEL REFRESH RESULT */}

            <div
              className="flex items-start gap-3 rounded-xl border p-4"
              style={{
                borderColor: `${gold}25`,
                background: `${gold}08`,
              }}
            >
              <Timer
                size={22}
                className="shrink-0"
                style={{ color: gold }}
              />

              <div className="min-w-0 flex-1 space-y-2">
                <p className="app-muted text-[11px]">
                  Latest confirmed manual
                  refresh operation
                </p>

                <p className="break-words text-xs font-semibold">
                  {privacyMode
                    ? "Hidden"
                    : lastConfirmedRefresh
                      ? formatDate(
                          lastConfirmedRefresh
                        )
                      : "No confirmed latest record"}
                </p>

                <p className="app-muted text-[10px] leading-relaxed">
                  This is a temporary operation
                  completion timestamp, not a
                  server audit record or a new
                  Authenticator verification.
                </p>
              </div>
            </div>

            {/* SESSION DIAGNOSTICS V1.4 */}

            <SessionDiagnostics
              diagnostic={diagnostic}
              enabled={diagnosticsEnabled}
              privacyMode={privacyMode}
              gold={gold}
              green={green}
              warning={warning}
              red={red}
              busy={busy}
              onClear={
                typeof auth.clearSessionDiagnostics ===
                  "function"
                  ? handleClearDiagnostics
                  : undefined
              }
            />

            <Notice
              gold={gold}
              color={warning}
            >
              Refreshing your session is not the
              same as verifying a new Authenticator
              code. The 24-hour MFA expiry policy
              is not yet active.
            </Notice>
          </section>

          {/* DEVICES AND SESSIONS */}

          {CONFIG.devicesReady && (
            <section
              className="space-y-5 rounded-[28px] border p-5"
              style={cardStyle}
            >
              <SectionTitle
                icon={Smartphone}
                title="Devices & Sessions"
                description="Review your current browser and manage authentication sessions."
                gold={gold}
              />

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
                className="rounded-xl border px-4 py-2"
                style={{
                  borderColor: `${gold}25`,
                }}
              >
                <InfoRow
                  label="Device category"
                  value={deviceType}
                  gold={gold}
                />

                <InfoRow
                  label="Current session"
                  value="Authenticated"
                  gold={gold}
                  color={green}
                  badge
                />

                <InfoRow
                  label="Browser connection"
                  value={
                    secureConnection === true
                      ? "Secure HTTPS"
                      : "Not confirmed"
                  }
                  gold={gold}
                  color={
                    secureConnection === true
                      ? green
                      : warning
                  }
                  badge
                />
              </div>

              <Link
                href="/profile/devices"
                onClick={() =>
                  void feedback("navigation")
                }
                className="gold-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold"
              >
                <Smartphone size={18} />

                Manage Devices & Sessions

                <ChevronRight size={17} />
              </Link>

              <p className="app-muted text-[10px] leading-relaxed">
                Device information is locally
                detected. Verified device tracking
                and historical device records
                require backend integration.
              </p>
            </section>
          )}

          {/* SECURITY RECOMMENDATIONS */}

          <section
            className="space-y-5 rounded-3xl border p-5"
            style={cardStyle}
          >
            <SectionTitle
              icon={ShieldCheck}
              title="Security Recommendations"
              description="Review available protection checks."
              gold={gold}
            />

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
                Manage account authentication
                and protection.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {features.map((item) => (
                <FeatureCard
                  key={item.href}
                  item={item}
                  gold={gold}
                  cardStyle={cardStyle}
                  animationsEnabled={
                    animationsEnabled
                  }
                  feedback={feedback}
                />
              ))}
            </div>
          </section>

          {/* RECENT SECURITY ACTIVITY */}

          <section
            className="space-y-5 rounded-3xl border p-5"
            style={cardStyle}
          >
            <SectionTitle
              icon={Activity}
              title="Recent Security Activity"
              description="Local account security events."
              gold={gold}
            />

            <Status
              value="Local only"
              color={warning}
            />

            {privacyMode ? (
              <div
                className="space-y-3 rounded-2xl border p-6 text-center"
                style={{
                  borderColor: `${gold}25`,
                }}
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
                style={{
                  borderColor: `${gold}25`,
                }}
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
                {visibleEvents.map(
                  (event, index) => {
                    const eventColor =
                      event.severity === "critical" ||
                      event.severity === "error"
                        ? red
                        : event.severity === "warning"
                          ? warning
                          : gold;

                    return (
                      <div
                        key={
                          event.id ||
                          `event-${index}`
                        }
                        className="flex items-start gap-3 rounded-xl border p-3"
                        style={{
                          borderColor: `${gold}20`,
                        }}
                      >
                        <Activity
                          size={19}
                          className="mt-1 shrink-0"
                          style={{
                            color: eventColor,
                          }}
                        />

                        <div className="min-w-0 flex-1 space-y-2">
                          <p className="break-words text-xs font-semibold">
                            {event.masked
                              ? "Protected security event"
                              : event.title ||
                                "Security event"}
                          </p>

                          <p className="app-muted text-[10px]">
                            {formatDate(
                              event.createdAt
                            )}
                          </p>

                          <Status
                            value="Local · Unverified"
                            color={warning}
                          />
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            )}

            {!privacyMode &&
              events.length > 5 && (
                <button
                  type="button"
                  onClick={() => {
                    setShowAllEvents(
                      (current) => !current
                    );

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
              Local events are not verified server
              audit records. They may be incomplete
              or lost when the local session ends.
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

                <p className="app-muted mt-1 text-xs leading-relaxed">
                  Hide device details, timestamps,
                  diagnostics and local activity.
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
                    privacyMode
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
                      animationsEnabled
                        ? 0.2
                        : 0,
                  }}
                  className="absolute left-0 top-1 size-5 rounded-full bg-white shadow"
                />
              </button>
            </div>
          </section>

          {/* SECURITY IMPLEMENTATION STATUS */}

          <section
            className="space-y-4 rounded-3xl border p-5"
            style={cardStyle}
          >
            <SectionTitle
              icon={Server}
              title="Security Infrastructure"
              description="Current security capabilities and implementation limits."
              gold={gold}
            />

            <div
              className="rounded-xl border px-4 py-2"
              style={{
                borderColor: `${gold}25`,
              }}
            >
              <InfoRow
                label="Mandatory authenticator"
                value="Enabled"
                color={green}
                gold={gold}
              />

              <InfoRow
                label="Session diagnostics"
                value={
                  diagnosticsEnabled
                    ? "Available"
                    : "Unavailable"
                }
                gold={gold}
              />

              <InfoRow
                label="24-hour MFA expiry"
                value="Not active"
                color={warning}
                gold={gold}
              />

              <InfoRow
                label="Withdrawal MFA"
                value="Not implemented"
                color={warning}
                gold={gold}
              />

              <InfoRow
                label="Verified device history"
                value="Pending"
                color={warning}
                gold={gold}
              />

              <InfoRow
                label="Verified server audit"
                value="Not available here"
                color={warning}
                gold={gold}
              />
            </div>
          </section>

          {/* SECURITY REFRESH */}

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

          <Notice
            icon={ShieldAlert}
            gold={gold}
          >
            <h3 className="mb-2 text-sm font-semibold">
              Protect Your Account
            </h3>

            <p>
              Never share your password,
              verification codes, recovery
              credentials or authentication tokens.
            </p>

            <p className="mt-2">
              Verified security audits, individual
              device tracking and financial
              authorization require additional
              backend protection.
            </p>
          </Notice>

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
// SECURITY CENTER V1.4
// ==========================================

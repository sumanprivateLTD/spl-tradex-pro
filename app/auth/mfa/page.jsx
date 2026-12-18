
"use client";

// ==========================================
// SPL TRADEX PRO
// PREMIUM AUTHENTICATOR SECURITY CENTER
// VERSION 2.2
// MANDATORY SUPABASE TOTP
// SECURE PARTNER RETURN PATH INTEGRATION
// ==========================================

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, MotionConfig } from "motion/react";

import {
  ShieldCheck,
  ShieldAlert,
  Fingerprint,
  QrCode,
  KeyRound,
  Smartphone,
  Copy,
  Check,
  CheckCircle2,
  ArrowRight,
  LoaderCircle,
  RefreshCw,
  LogOut,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Clock3,
  AlertCircle,
  LockKeyhole,
  Eye,
  EyeOff,
  ChartCandlestick,
  WifiOff,
  ChevronRight,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useAppPreferences } from "@/context/AppPreferencesContext";
import { mfaEnrollmentEngine } from "@/lib/mfa-enrollment-engine";
import {
  readPartnerReturnPath,
  partnerVerificationPath,
} from "@/lib/partner/return-path";

// ==========================================
// 01. CONFIGURATION
// ==========================================

const MFA_PAGE_CONFIG = Object.freeze({
  version: "2.2",
  mandatory: true,
  codeLength: 6,
  homePath: "/",
  loginPath: "/login",
  verificationPath: "/verify-email",
  recoveryPath: "/reset-password",
  authenticatorName: "SPL Tradex Pro Authenticator",
});

// ==========================================
// 02. UTILITIES
// ==========================================

function formatCountdown(milliseconds) {
  const seconds = Math.max(
    0,
    Math.ceil(milliseconds / 1000)
  );

  return (
    String(Math.floor(seconds / 60)).padStart(2, "0") +
    ":" +
    String(seconds % 60).padStart(2, "0")
  );
}

function maskEmail(value) {
  const email = String(value || "");
  const index = email.lastIndexOf("@");

  if (index <= 0) return "••••••";

  return email.slice(0, 1) + "••••" + email.slice(index);
}

function getErrorMessage(result, fallback) {
  return result?.error?.message || fallback;
}

// ==========================================
// 03. PREMIUM BACKGROUND
// ==========================================

function SecurityBackground({ dark }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden"
      style={{
        background: dark
          ? "linear-gradient(145deg,#08090b,#14110c,#08090b)"
          : "linear-gradient(145deg,#ffffff,#f6f0e3,#f7f8fa)",
      }}
    >
      <div
        className="absolute -left-40 -top-40 size-[420px] rounded-full blur-[140px]"
        style={{
          background: "rgba(212,175,55,0.12)",
        }}
      />

      <div
        className="absolute -bottom-40 -right-40 size-[420px] rounded-full blur-[140px]"
        style={{
          background: "rgba(212,175,55,0.09)",
        }}
      />

      <div
        className="absolute inset-0"
        style={{
          opacity: 0.025,
          backgroundImage:
            "linear-gradient(#b99543 1px,transparent 1px),linear-gradient(90deg,#b99543 1px,transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      />
    </div>
  );
}

// ==========================================
// 04. BRAND IDENTITY
// ==========================================

function SecurityBrand({ gold }) {
  return (
    <div className="space-y-4 text-center">
      <div
        className="mx-auto flex size-20 items-center justify-center rounded-[26px] border"
        style={{
          background:
            "linear-gradient(145deg,#fff0ae,#d4af37,#94651d)",
          borderColor: "#e8c878",
          boxShadow: "0 12px 40px rgba(212,175,55,0.25)",
        }}
      >
        <ChartCandlestick size={40} color="#17130b" />
      </div>

      <h1
        className="text-2xl font-bold tracking-wide"
        style={{ color: gold }}
      >
        SPL TRADEX PRO
      </h1>

      <p className="app-muted text-[10px] uppercase tracking-[0.2em]">
        Account Security Center
      </p>
    </div>
  );
}

// ==========================================
// 05. SECURITY MESSAGE
// ==========================================

function SecurityMessage({
  children,
  type = "error",
}) {
  const color =
    type === "success"
      ? "#10b981"
      : type === "warning"
        ? "#f59e0b"
        : "#ef4444";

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
        size={20}
        className="shrink-0"
        style={{ color }}
      />

      <div className="app-muted text-xs leading-relaxed">
        {children}
      </div>
    </div>
  );
}

// ==========================================
// 06. SECURITY PROGRESS
// ==========================================

function SecurityProgress({
  gold,
  emailVerified,
  authenticatorEnabled,
  mfaVerified,
}) {
  const steps = [
    {
      label: "Email",
      done: emailVerified,
      icon: ShieldCheck,
    },
    {
      label: "Authenticator",
      done: authenticatorEnabled,
      icon: Smartphone,
    },
    {
      label: "Security",
      done: mfaVerified,
      icon: Fingerprint,
    },
  ];

  return (
    <div
      className="flex items-start"
      aria-label="Account security progress"
    >
      {steps.map((step, index) => {
        const Icon = step.done
          ? CheckCircle2
          : step.icon;

        return (
          <div
            key={step.label}
            className="flex flex-1 items-start"
          >
            <div className="flex flex-1 flex-col items-center gap-2">
              <div
                className="flex size-12 items-center justify-center rounded-2xl border"
                style={{
                  color: step.done ? "#10b981" : gold,
                  background: step.done
                    ? "#10b98110"
                    : `${gold}08`,
                  borderColor: step.done
                    ? "#10b98135"
                    : `${gold}35`,
                }}
              >
                <Icon size={22} />
              </div>

              <span className="app-muted text-center text-[10px]">
                {step.label}
              </span>
            </div>

            {index < steps.length - 1 && (
              <div
                className="mt-6 h-px w-6"
                style={{
                  background: step.done
                    ? "#10b981"
                    : `${gold}35`,
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ==========================================
// 07. AUTHENTICATOR CODE INPUT
// ==========================================

function AuthenticatorCodeInput({
  value,
  onChange,
  disabled,
  gold,
  dark,
}) {
  return (
    <div className="space-y-3">
      <label
        htmlFor="authenticator-code"
        className="text-sm font-semibold"
      >
        Authenticator verification code
      </label>

      <input
        id="authenticator-code"
        name="authenticator-code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoCapitalize="none"
        spellCheck={false}
        pattern="[0-9]{6}"
        maxLength={6}
        value={value}
        disabled={disabled}
        onChange={(event) => {
          onChange(
            event.target.value
              .replace(/[^0-9]/g, "")
              .slice(0, 6)
          );
        }}
        placeholder="000000"
        aria-label="Six-digit authenticator code"
        className="app-input min-h-[70px] w-full rounded-2xl text-center text-3xl font-bold tracking-[0.35em] tabular-nums"
        style={{
          background: dark ? "#101113" : "#ffffff",
          borderColor: `${gold}45`,
          color: gold,
        }}
      />

      <div className="flex items-center justify-between gap-2">
        <span className="app-muted text-[11px]">
          Enter the current code from your app.
        </span>

        <span
          className="text-xs tabular-nums"
          style={{ color: gold }}
        >
          {value.length}/6
        </span>
      </div>
    </div>
  );
}

// ==========================================
// 08. SECURITY FEATURE
// ==========================================

function SecurityFeature({
  icon: Icon,
  title,
  description,
  gold,
}) {
  return (
    <div className="flex items-start gap-3">
      <div
        className="flex size-12 shrink-0 items-center justify-center rounded-2xl border"
        style={{
          background: `${gold}08`,
          borderColor: `${gold}30`,
          color: gold,
        }}
      >
        <Icon size={22} />
      </div>

      <div className="space-y-1">
        <h3 className="text-sm font-semibold">
          {title}
        </h3>

        <p className="app-muted text-xs leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  );
}

// ==========================================
// 09. PREMIUM MANUAL SETUP KEY
// NEW VERSION 2.2
// ==========================================

function ManualSetupKey({
  enrollment,
  showSecret,
  onToggle,
  onCopy,
  copied,
  privacyMode,
  busy,
  remainingMs,
  dark,
  gold,
}) {
  const expired = remainingMs <= 0;

  const disabled = Boolean(
    privacyMode ||
    busy ||
    expired ||
    !enrollment?.secret
  );

  const visible = Boolean(
    showSecret &&
    !privacyMode &&
    !expired &&
    enrollment?.secret
  );

  const copyDisabled = disabled || !visible;

  const accent = dark ? "#efc872" : "#805711";

  const successColor = dark
    ? "#34d399"
    : "#047857";

  return (
    <div
      className="space-y-4 rounded-2xl border p-4"
      style={{
        background: `${gold}05`,
        borderColor: `${gold}35`,
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <KeyRound
            size={19}
            className="shrink-0"
            style={{ color: accent }}
          />

          <h3 className="text-sm font-semibold">
            Manual setup key
          </h3>
        </div>

        <button
          type="button"
          disabled={disabled}
          aria-label={
            visible
              ? "Hide setup key"
              : "Show setup key"
          }
          aria-pressed={visible}
          aria-controls="manual-setup-key"
          onClick={onToggle}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all duration-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{
            color: accent,
            background: dark
              ? "#332a19"
              : "#f6ecd7",
            borderColor: dark
              ? "#806331"
              : "#d5b777",
            outlineColor: accent,
          }}
        >
          {visible ? (
            <EyeOff
              size={18}
              strokeWidth={2}
              style={{
                display: "block",
                flexShrink: 0,
                color: accent,
              }}
            />
          ) : (
            <Eye
              size={18}
              strokeWidth={2}
              style={{
                display: "block",
                flexShrink: 0,
                color: accent,
              }}
            />
          )}

          <span>
            {visible ? "Hide key" : "Show key"}
          </span>
        </button>
      </div>

      <div
        id="manual-setup-key"
        className="min-w-0 select-none break-all rounded-xl border p-4 text-center font-mono text-sm leading-relaxed"
        style={{
          background: dark
            ? "#101113"
            : "#ffffff",
          borderColor: `${gold}30`,
          color: accent,
        }}
      >
        {visible
          ? enrollment.secret
          : "•••• •••• •••• ••••"}
      </div>

      <button
        type="button"
        disabled={copyDisabled}
        onClick={onCopy}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
        style={{
          color: copied && visible
            ? successColor
            : accent,

          background: copied && visible
            ? dark
              ? "#10372a"
              : "#ecfdf5"
            : dark
              ? "#272218"
              : "#faf3e4",

          borderColor: copied && visible
            ? "#10b981"
            : `${gold}60`,
        }}
      >
        {copied && visible ? (
          <Check size={19} strokeWidth={2.5} />
        ) : (
          <Copy size={18} strokeWidth={2} />
        )}

        <span aria-live="polite">
          {copied && visible
            ? "Setup key copied"
            : "Copy setup key"}
        </span>
      </button>

      <p className="app-muted text-xs leading-relaxed">
        {privacyMode
          ? "Disable privacy mode to reveal your setup key."
          : expired
            ? "Setup expired. Restart authenticator setup."
            : !visible
              ? "Tap Show key to reveal and copy your setup key."
              : copied
                ? "Setup key copied. Paste it into your authenticator."
                : "Copy the key and add it to Google Authenticator."}
      </p>

      <div
        className="space-y-2 rounded-xl border p-3"
        style={{
          background: `${gold}05`,
          borderColor: `${gold}20`,
        }}
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="app-muted">
            Account name
          </span>

          <span
            className="font-semibold"
            style={{ color: accent }}
          >
            SPL Tradex Pro
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="app-muted">
            Key type
          </span>

          <span
            className="font-semibold"
            style={{ color: accent }}
          >
            Time based
          </span>
        </div>
      </div>

      <p className="app-muted text-[11px] leading-relaxed">
        Clear your clipboard after pasting the setup key.
        Never share this key with anyone.
      </p>
    </div>
  );
}

// ==========================================
// 10. MAIN AUTHENTICATOR PAGE
// ==========================================

export default function MfaPage() {
  const router = useRouter();
  const auth = useAuth();

  const {
    preferences,
    animationsEnabled,
    toggleTheme,
    setSound,
    feedback,
  } = useAppPreferences();

  const [security, setSecurity] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [selectedFactor, setSelectedFactor] = useState("");
  const [code, setCode] = useState("");
  const [operation, setOperation] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [copied, setCopied] = useState(false);
  const [remainingMs, setRemainingMs] = useState(0);
  const [verified, setVerified] = useState(false);
  const [qrFailed, setQrFailed] = useState(false);
  const [navigationReady, setNavigationReady] = useState(false);
  const [partnerNext, setPartnerNext] = useState(null);

  const partnerMode = Boolean(partnerNext);
  const partnerQuery = partnerNext
    ? new URLSearchParams({ next: partnerNext }).toString()
    : "";
  const loginDestination = partnerMode
    ? partnerVerificationPath("/partner/login", partnerQuery)
    : MFA_PAGE_CONFIG.loginPath;
  const verificationDestination = partnerMode
    ? partnerVerificationPath(MFA_PAGE_CONFIG.verificationPath, partnerQuery)
    : MFA_PAGE_CONFIG.verificationPath;

  useEffect(() => {
    function readNavigation() {
      setPartnerNext(readPartnerReturnPath(window.location.search));
      setNavigationReady(true);
    }
    readNavigation();
    window.addEventListener("popstate", readNavigation);
    return () => window.removeEventListener("popstate", readNavigation);
  }, []);

  const mountedRef = useRef(false);
  const lockRef = useRef(false);
  const generationRef = useRef(0);
  const accountRef = useRef(null);
  const copyTimerRef = useRef(null);
  const copyGenerationRef = useRef(0);

  const authRef = useRef(auth);
  const feedbackRef = useRef(feedback);

  const dark = preferences.theme === "dark";

  const gold = dark
    ? "#efc872"
    : "#94651d";

  const privacyMode =
    preferences.privacyMode === true;

  const busy = Boolean(
    !navigationReady ||
    operation !== null ||
    auth.isBusy ||
    auth.isVerifying
  );

  const accountReady = Boolean(
    navigationReady &&
    auth.ready &&
    auth.configured &&
    auth.online &&
    auth.hasVerifiedIdentity &&
    auth.emailVerified &&
    auth.userId
  );

  // ========================================
  // 11. CURRENT AUTH REFERENCES
  // ========================================

  useEffect(() => {
    authRef.current = auth;
  }, [auth]);

  useEffect(() => {
    feedbackRef.current = feedback;
  }, [feedback]);

  // ========================================
  // 12. SECRET VISIBILITY PROTECTION
  // ========================================

  const hideSecret = useCallback(() => {
    copyGenerationRef.current += 1;

    setShowSecret(false);
    setCopied(false);

    if (copyTimerRef.current !== null) {
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }, []);

  const clearSensitive = useCallback(() => {
    mfaEnrollmentEngine.clearMemory();

    hideSecret();

    setEnrollment(null);
    setCode("");
    setRemainingMs(0);
    setQrFailed(false);
  }, [hideSecret]);

  // ========================================
  // 13. SECURE PAGE LIFECYCLE
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    function handlePageHide() {
      generationRef.current += 1;
      lockRef.current = false;

      clearSensitive();

      setOperation(null);
      setSecurity(null);
      setVerified(false);
    }

    function handleVisibility() {
      if (document.visibilityState === "hidden") {
        hideSecret();
      }
    }

    window.addEventListener(
      "pagehide",
      handlePageHide
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    return () => {
      mountedRef.current = false;

      generationRef.current += 1;
      copyGenerationRef.current += 1;
      lockRef.current = false;

      mfaEnrollmentEngine.clearMemory();

      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }

      window.removeEventListener(
        "pagehide",
        handlePageHide
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, [clearSensitive, hideSecret]);

  // ========================================
  // 14. ACCOUNT CHANGE PROTECTION
  // ========================================

  useEffect(() => {
    const userId = auth.userId ?? null;

    if (accountRef.current !== userId) {
      accountRef.current = userId;

      generationRef.current += 1;
      lockRef.current = false;

      clearSensitive();

      setSecurity(null);
      setSelectedFactor("");
      setVerified(false);
      setOperation(null);
      setError("");
      setNotice("");
    }
  }, [auth.userId, clearSensitive]);

  useEffect(() => {
    if (privacyMode) {
      hideSecret();
    }
  }, [privacyMode, hideSecret]);

  useEffect(() => {
    setQrFailed(false);
  }, [enrollment?.factorId]);

  // ========================================
  // 15. ENROLLMENT COUNTDOWN
  // ========================================

  useEffect(() => {
    if (!enrollment?.expiresAt) return;

    function updateCountdown() {
      const remaining = Math.max(
        0,
        enrollment.expiresAt - Date.now()
      );

      setRemainingMs(remaining);

      if (remaining <= 0) {
        clearSensitive();

        setSecurity(null);
        setNotice("");

        setError(
          "Setup information expired. Refresh security status and restart the incomplete setup."
        );
      }
    }

    updateCountdown();

    const timer = setInterval(
      updateCountdown,
      1000
    );

    return () => clearInterval(timer);
  }, [enrollment, clearSensitive]);

  // ========================================
  // 16. SECURE OPERATION RUNNER
  // ========================================

  const runOperation = useCallback(
    async (name, action) => {
      if (
        lockRef.current ||
        !mountedRef.current
      ) {
        return;
      }

      lockRef.current = true;

      const generation = generationRef.current;
      const userId = authRef.current.userId;

      const isCurrent = () =>
        mountedRef.current &&
        generation === generationRef.current &&
        authRef.current.userId === userId;

      setOperation(name);
      setError("");
      setNotice("");

      try {
        await action(isCurrent);
      } catch {
        if (isCurrent()) {
          setError(
            "Unable to complete the security request. Please try again."
          );

          void feedbackRef.current("error");
        }
      } finally {
        if (isCurrent()) {
          lockRef.current = false;
          setOperation(null);
        }
      }
    },
    []
  );

  // ========================================
  // 17. APPLY SECURITY STATUS
  // ========================================

  const applySecurity = useCallback((data) => {
    setSecurity(data);

    setSelectedFactor((current) => {
      const factors = data?.verifiedFactors || [];

      if (
        factors.some(
          (factor) => factor.id === current
        )
      ) {
        return current;
      }

      return factors[0]?.id || "";
    });
  }, []);

  // ========================================
  // 18. LOAD AUTHENTICATOR STATUS
  // ========================================

  const loadSecurity = useCallback(async () => {
    const current = authRef.current;

    if (
      !current.ready ||
      !current.hasVerifiedIdentity ||
      !current.emailVerified ||
      !current.online
    ) {
      return;
    }

    await runOperation(
      "checking",
      async (isCurrent) => {
        const result =
          await mfaEnrollmentEngine.getEnrollmentStatus();

        if (!isCurrent()) return;

        if (!result.success) {
          setSecurity(null);

          setError(
            getErrorMessage(
              result,
              "Unable to confirm authenticator status."
            )
          );

          return;
        }

        applySecurity(result.data);

        if (result.data.enrollmentActive) {
          const resumed =
            await mfaEnrollmentEngine.resumeEnrollment();

          if (!isCurrent()) return;

          if (resumed.success) {
            setEnrollment(resumed.data);
            setRemainingMs(resumed.data.remainingMs);
          }
        }

        if (result.data.mfaVerified) {
          clearSensitive();

          await authRef.current.synchronizeAuth({
            force: true,
          });
        }
      }
    );
  }, [
    runOperation,
    applySecurity,
    clearSensitive,
  ]);

  useEffect(() => {
    if (
      accountReady &&
      !security &&
      !lockRef.current
    ) {
      void loadSecurity();
    }
  }, [
    accountReady,
    auth.userId,
    loadSecurity,
  ]);

  // ========================================
  // 19. VERIFIED AUTOMATIC ROUTING
  // ========================================

  useEffect(() => {
    if (
      !navigationReady ||
      !auth.ready ||
      auth.loading ||
      auth.isBusy ||
      auth.isVerifying ||
      !auth.online ||
      operation !== null ||
      lockRef.current
    ) return;

    if (auth.hasVerifiedIdentity && !auth.emailVerified) {
      clearSensitive();
      router.replace(verificationDestination);
      return;
    }

    const assuranceConfirmed = Boolean(
      auth.hasVerifiedIdentity &&
      auth.emailVerified &&
      auth.mfaVerified &&
      auth.authenticatorEnabled &&
      auth.assuranceLevel === "aal2" &&
      !auth.requiresMfa
    );

    if (!assuranceConfirmed) return;

    // Recovery retains priority and its existing MFA requirement.
    if (auth.recoveryMode) {
      clearSensitive();
      router.replace(MFA_PAGE_CONFIG.recoveryPath);
      return;
    }

    if (!auth.canAccessAccount) return;

    clearSensitive();
    if (partnerNext) {
      // The destination must independently enforce Partner authorization.
      window.location.replace(partnerNext);
      return;
    }
    router.replace(MFA_PAGE_CONFIG.homePath);
  }, [
    navigationReady,
    auth.ready,
    auth.loading,
    auth.isBusy,
    auth.isVerifying,
    auth.online,
    auth.hasVerifiedIdentity,
    auth.emailVerified,
    auth.mfaVerified,
    auth.authenticatorEnabled,
    auth.assuranceLevel,
    auth.requiresMfa,
    auth.recoveryMode,
    auth.canAccessAccount,
    operation,
    partnerNext,
    verificationDestination,
    router,
    clearSensitive,
  ]);

  // ========================================
  // 20. START AUTHENTICATOR ENROLLMENT
  // ========================================

  async function handleStartEnrollment() {
    if (
      !accountReady ||
      busy ||
      privacyMode ||
      security?.requiresMfaEnrollment !== true
    ) {
      return;
    }

    await runOperation(
      "enrolling",
      async (isCurrent) => {
        clearSensitive();

        const result =
          await mfaEnrollmentEngine.startEnrollment({
            friendlyName:
              MFA_PAGE_CONFIG.authenticatorName,
          });

        if (!isCurrent()) {
          return;
        }

        if (!result.success) {
          setError(
            getErrorMessage(
              result,
              "Unable to start authenticator setup."
            )
          );

          const refreshed =
            await mfaEnrollmentEngine.getEnrollmentStatus();

          if (
            isCurrent() &&
            refreshed.success
          ) {
            applySecurity(refreshed.data);
          }

          void feedback("error");
          return;
        }

        setEnrollment(result.data);
        setRemainingMs(result.data.remainingMs);

        setNotice(
          "Add this account to your authenticator app and enter its current six-digit code."
        );

        void feedback("success");
      }
    );
  }

  // ========================================
  // 21. CANCEL INCOMPLETE ENROLLMENT
  // ========================================

  async function handleCancelEnrollment(factorId) {
    if (!accountReady || busy) return;

    await runOperation(
      "cancelling",
      async (isCurrent) => {
        const result =
          await mfaEnrollmentEngine.cancelEnrollment(
            factorId
          );

        if (!isCurrent()) return;

        if (!result.success) {
          setError(
            getErrorMessage(
              result,
              "Unable to cancel incomplete setup."
            )
          );

          return;
        }

        clearSensitive();

        const refreshed =
          await mfaEnrollmentEngine.getEnrollmentStatus();

        if (!isCurrent()) return;

        if (refreshed.success) {
          applySecurity(refreshed.data);

          setNotice(
            "Incomplete setup cancelled. You can start a new setup."
          );
        } else {
          setSecurity(null);

          setError(
            "Setup cancelled. Refresh your security status."
          );
        }

        void feedback("success");
      }
    );
  }

  // ========================================
  // 22. VERIFY AUTHENTICATOR CODE
  // ========================================

  async function handleVerify(event) {
    event.preventDefault();

    if (
      !accountReady ||
      busy ||
      !/^[0-9]{6}$/.test(code)
    ) {
      return;
    }

    const enrollmentMode =
      Boolean(enrollment?.factorId);

    if (
      enrollmentMode &&
      (
        privacyMode ||
        remainingMs <= 0 ||
        enrollment.expiresAt <= Date.now()
      )
    ) {
      return;
    }

    const factorId = enrollmentMode
      ? enrollment.factorId
      : selectedFactor;

    if (
      !mfaEnrollmentEngine.validateFactorId(
        factorId
      )
    ) {
      setError(
        "Select a valid authenticator."
      );

      return;
    }

    const verificationCode = code;

    await runOperation(
      "verifying",
      async (isCurrent) => {
        setCode("");
        hideSecret();

        const result = enrollmentMode
          ? await mfaEnrollmentEngine.verifyEnrollment({
              factorId,
              code: verificationCode,
            })
          : await mfaEnrollmentEngine.verifyAuthenticator({
              factorId,
              code: verificationCode,
            });

        if (!isCurrent()) return;

        if (!result.success) {
          setError(
            getErrorMessage(
              result,
              "Verification failed. Enter a new code."
            )
          );

          void feedback("error");
          return;
        }

        clearSensitive();

        setNotice(
          "Code accepted. Confirming your secure account session..."
        );

        const synchronization =
          await authRef.current.synchronizeAuth({
            force: true,
          });

        if (!isCurrent()) return;

        const state = synchronization?.data;
        const assurance = state?.assurance;

        const confirmed = Boolean(
          synchronization?.success &&
          state?.identityVerified &&
          state?.user?.id ===
            authRef.current.userId &&
          state?.user?.emailVerified &&
          assurance?.currentLevel === "aal2" &&
          assurance?.authenticatorEnabled &&
          assurance?.mfaVerified &&
          assurance?.requiresMfa === false
        );

        if (!confirmed) {
          setNotice("");
          setSecurity(null);

          setError(
            "Your code was accepted, but the secure session could not be confirmed. Refresh security status before continuing."
          );

          return;
        }

        setVerified(true);

        setNotice(
          "Authenticator verification completed successfully."
        );

        void feedback("success");
      }
    );
  }

  // ========================================
  // 23. SHOW / HIDE SETUP KEY
  // VERSION 2.2
  // ========================================

  function handleToggleSecret() {
    if (
      privacyMode ||
      busy ||
      !enrollment?.secret ||
      remainingMs <= 0 ||
      enrollment.expiresAt <= Date.now()
    ) {
      return;
    }

    if (showSecret) {
      hideSecret();
    } else {
      setCopied(false);
      setShowSecret(true);
    }

    void feedback("click");
  }

  // ========================================
  // 24. SECURE COPY SETUP KEY
  // VERSION 2.2
  // ========================================

  async function handleCopySecret() {
    if (
      !enrollment?.secret ||
      privacyMode ||
      busy ||
      remainingMs <= 0 ||
      enrollment.expiresAt <= Date.now() ||
      !showSecret
    ) {
      return;
    }

    const generation = generationRef.current;

    const copyGeneration =
      ++copyGenerationRef.current;

    const isCurrent = () =>
      mountedRef.current &&
      generation === generationRef.current &&
      copyGeneration === copyGenerationRef.current;

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }

      await navigator.clipboard.writeText(
        enrollment.secret
      );

      if (!isCurrent()) return;

      setCopied(true);

      void feedback("success");

      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }

      copyTimerRef.current = setTimeout(() => {
        if (isCurrent()) {
          setCopied(false);
        }

        copyTimerRef.current = null;
      }, 2500);
    } catch {
      if (!isCurrent()) return;

      setCopied(false);

      setError(
        "Clipboard access is unavailable. Enter the visible setup key manually."
      );

      void feedback("error");
    }
  }

  // ========================================
  // 25. REFRESH SECURITY STATUS
  // ========================================

  async function handleRefresh() {
    if (
      busy ||
      !auth.configured ||
      !auth.online
    ) {
      return;
    }

    await runOperation(
      "refreshing",
      async (isCurrent) => {
        hideSecret();

        await authRef.current.synchronizeAuth({
          force: true,
        });

        if (!isCurrent()) return;

        const result =
          await mfaEnrollmentEngine.getEnrollmentStatus();

        if (!isCurrent()) return;

        if (!result.success) {
          setSecurity(null);

          setError(
            getErrorMessage(
              result,
              "Unable to refresh security status."
            )
          );

          return;
        }

        applySecurity(result.data);

        if (result.data.authenticatorEnabled) {
          clearSensitive();
        } else if (result.data.enrollmentActive) {
          const resumed =
            await mfaEnrollmentEngine.resumeEnrollment();

          if (!isCurrent()) return;

          if (resumed.success) {
            setEnrollment(resumed.data);
            setRemainingMs(resumed.data.remainingMs);
            setQrFailed(false);
          } else {
            clearSensitive();
          }
        } else {
          clearSensitive();
        }

        void feedback("click");
      }
    );
  }

  // ========================================
  // 26. SECURE SIGN OUT
  // ========================================

  async function handleSignOut() {
    if (busy) return;

    await runOperation(
      "signing_out",
      async (isCurrent) => {
        clearSensitive();

        const result =
          await authRef.current.logout();

        if (!mountedRef.current) return;

        if (!result.success) {
          if (isCurrent()) {
            setError(
              "Unable to sign out. Please try again."
            );
          }

          return;
        }

        if (partnerMode) {
          window.location.replace(loginDestination);
        } else {
          router.replace(loginDestination);
        }
      }
    );
  }

  // ========================================
  // 27. VERIFICATION BUTTON
  // ========================================

  function renderVerifyButton() {
    const disabled = Boolean(
      busy ||
      !accountReady ||
      code.length !== 6 ||
      (
        enrollment &&
        (
          privacyMode ||
          remainingMs <= 0
        )
      )
    );

    return (
      <motion.button
        type="submit"
        disabled={disabled}
        whileTap={
          animationsEnabled && !disabled
            ? { scale: 0.98 }
            : undefined
        }
        className="gold-button flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl font-semibold disabled:cursor-not-allowed disabled:opacity-50"
      >
        {operation === "verifying" ? (
          <>
            <LoaderCircle
              size={20}
              className="motion-safe:animate-spin"
            />

            Verifying security...
          </>
        ) : (
          <>
            <ShieldCheck size={21} />
            Verify and continue
            <ArrowRight size={18} />
          </>
        )}
      </motion.button>
    );
  }

  // ========================================
  // 28. ENROLLMENT INTRODUCTION
  // ========================================

  function renderEnrollmentIntroduction() {
    return (
      <div className="space-y-6">
        <div className="space-y-3 text-center">
          <div
            className="mx-auto flex size-20 items-center justify-center rounded-[26px] border"
            style={{
              background: `${gold}10`,
              borderColor: `${gold}35`,
              color: gold,
            }}
          >
            <Fingerprint size={40} />
          </div>

          <h2 className="text-2xl font-bold">
            Secure your account
          </h2>

          <p className="app-muted text-sm leading-relaxed">
            Set up your authenticator before accessing
            your SPL Tradex Pro account.
          </p>
        </div>

        <SecurityMessage type="warning">
          Authenticator verification is mandatory.
          You cannot skip this security step.
        </SecurityMessage>

        <div
          className="space-y-5 rounded-2xl border p-5"
          style={{
            background: `${gold}05`,
            borderColor: `${gold}25`,
          }}
        >
          <SecurityFeature
            icon={Smartphone}
            title="1. Install an authenticator"
            description="Use Google Authenticator or another compatible TOTP authenticator."
            gold={gold}
          />

          <SecurityFeature
            icon={QrCode}
            title="2. Add your account"
            description="Scan your personal QR code or enter the manual setup key."
            gold={gold}
          />

          <SecurityFeature
            icon={ShieldCheck}
            title="3. Verify your security code"
            description="Enter the current six-digit code to complete account protection."
            gold={gold}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <a
            href="https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2"
            target="_blank"
            rel="noopener noreferrer"
            className="glass-button flex min-h-12 items-center justify-center rounded-xl px-3 text-center text-xs"
          >
            Google Play
            <ChevronRight size={15} />
          </a>

          <a
            href="https://apps.apple.com/app/google-authenticator/id388497605"
            target="_blank"
            rel="noopener noreferrer"
            className="glass-button flex min-h-12 items-center justify-center rounded-xl px-3 text-center text-xs"
          >
            App Store
            <ChevronRight size={15} />
          </a>
        </div>

        {privacyMode && (
          <SecurityMessage type="warning">
            Disable privacy mode temporarily to display
            your authenticator setup information.
          </SecurityMessage>
        )}

        <button
          type="button"
          disabled={
            busy ||
            !accountReady ||
            privacyMode
          }
          onClick={handleStartEnrollment}
          className="gold-button flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl font-semibold disabled:opacity-50"
        >
          {operation === "enrolling" ? (
            <LoaderCircle
              size={20}
              className="motion-safe:animate-spin"
            />
          ) : (
            <QrCode size={22} />
          )}

          {operation === "enrolling"
            ? "Preparing secure setup..."
            : "Set up authenticator"}

          <ArrowRight size={18} />
        </button>
      </div>
    );
  }

  // ========================================
  // 29. PREMIUM ENROLLMENT SCREEN
  // ========================================

  function renderEnrollment() {
    const qrAvailable = Boolean(
      enrollment?.qrCode &&
      !qrFailed
    );

    return (
      <div className="space-y-6">
        <div className="space-y-2 text-center">
          <h2 className="text-2xl font-bold">
            Set up authenticator
          </h2>

          <p className="app-muted text-xs leading-relaxed">
            Open your authenticator app and add
            a new time-based account.
          </p>
        </div>

        <div
          className="flex items-center justify-between rounded-xl border px-4 py-3"
          style={{
            background: `${gold}08`,
            borderColor: `${gold}30`,
          }}
        >
          <div className="flex items-center gap-2">
            <Clock3
              size={17}
              style={{ color: gold }}
            />

            <span className="text-xs">
              Setup expires in
            </span>
          </div>

          <span
            className="font-bold tabular-nums"
            style={{
              color:
                remainingMs < 60000
                  ? "#ef4444"
                  : gold,
            }}
          >
            {formatCountdown(remainingMs)}
          </span>
        </div>

        {!privacyMode &&
          remainingMs > 0 &&
          qrAvailable && (
            <div className="space-y-3 text-center">
              <div
                className="mx-auto w-fit max-w-full rounded-[24px] border bg-white p-4"
                style={{
                  borderColor: `${gold}50`,
                  boxShadow:
                    "0 12px 30px rgba(212,175,55,0.12)",
                }}
              >
                <img
                  src={enrollment.qrCode}
                  alt="Personal authenticator setup QR code"
                  width={200}
                  height={200}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  onError={() => setQrFailed(true)}
                  className="mx-auto h-auto w-[200px] max-w-full object-contain"
                />
              </div>

              <p className="app-muted text-xs">
                Scan this QR code using your authenticator.
              </p>
            </div>
          )}

        {!privacyMode &&
          remainingMs > 0 &&
          !qrAvailable && (
            <SecurityMessage type="warning">
              QR code unavailable. Tap Show key below
              and copy the manual setup key.
            </SecurityMessage>
          )}

        <ManualSetupKey
          enrollment={enrollment}
          showSecret={showSecret}
          onToggle={handleToggleSecret}
          onCopy={handleCopySecret}
          copied={copied}
          privacyMode={privacyMode}
          busy={busy}
          remainingMs={remainingMs}
          dark={dark}
          gold={gold}
        />

        <SecurityMessage type="warning">
          Never share your QR code or setup key.
          Anyone who obtains it may generate
          your authenticator codes.
        </SecurityMessage>

        {privacyMode && (
          <SecurityMessage type="warning">
            Setup information is hidden by privacy mode.
          </SecurityMessage>
        )}

        <form
          onSubmit={handleVerify}
          className="space-y-5"
        >
          <AuthenticatorCodeInput
            value={code}
            onChange={setCode}
            disabled={
              busy ||
              privacyMode ||
              remainingMs <= 0
            }
            gold={gold}
            dark={dark}
          />

          {renderVerifyButton()}
        </form>

        <button
          type="button"
          disabled={busy}
          onClick={() => {
            void handleCancelEnrollment(
              enrollment.factorId
            );
          }}
          className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-xs disabled:opacity-50"
        >
          <RefreshCw size={17} />

          {operation === "cancelling"
            ? "Cancelling setup..."
            : "Cancel and restart setup"}
        </button>
      </div>
    );
  }

  // ========================================
  // 30. INCOMPLETE ENROLLMENT RECOVERY
  // ========================================

  function renderPendingEnrollment() {
    const factors =
      security?.pendingFactors || [];

    return (
      <div className="space-y-5">
        <div className="space-y-3 text-center">
          <ShieldAlert
            size={44}
            className="mx-auto"
            style={{ color: gold }}
          />

          <h2 className="text-xl font-semibold">
            Incomplete authenticator setup
          </h2>

          <p className="app-muted text-xs leading-relaxed">
            A previous setup was not completed.
            Cancel the incomplete setup to generate
            new authenticator information.
          </p>
        </div>

        {factors.map((factor) => (
          <div
            key={factor.id}
            className="space-y-3 rounded-2xl border p-4"
            style={{
              borderColor: `${gold}30`,
              background: `${gold}05`,
            }}
          >
            <div className="flex items-center gap-3">
              <Smartphone
                size={22}
                className="shrink-0"
                style={{ color: gold }}
              />

              <div className="min-w-0">
                <p className="break-all text-sm font-medium">
                  {factor.friendlyName}
                </p>

                <p className="text-[11px] text-amber-500">
                  Verification incomplete
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                void handleCancelEnrollment(
                  factor.id
                );
              }}
              className="glass-button min-h-11 w-full rounded-xl text-xs disabled:opacity-50"
            >
              Cancel incomplete setup
            </button>
          </div>
        ))}
      </div>
    );
  }

  // ========================================
  // 31. EXISTING AUTHENTICATOR CHALLENGE
  // ========================================

  function renderChallenge() {
    const factors =
      security?.verifiedFactors || [];

    return (
      <div className="space-y-6">
        <div className="space-y-3 text-center">
          <div
            className="mx-auto flex size-20 items-center justify-center rounded-[26px] border"
            style={{
              background: `${gold}10`,
              borderColor: `${gold}35`,
              color: gold,
            }}
          >
            <LockKeyhole size={38} />
          </div>

          <h2 className="text-2xl font-bold">
            Verify your identity
          </h2>

          <p className="app-muted text-sm leading-relaxed">
            Open your registered authenticator
            and enter the current six-digit code.
          </p>
        </div>

        <div
          className="space-y-3 rounded-2xl border p-4"
          style={{
            background: `${gold}05`,
            borderColor: `${gold}25`,
          }}
        >
          <label
            htmlFor="verified-factor"
            className="text-xs font-semibold"
          >
            Registered authenticator
          </label>

          <select
            id="verified-factor"
            value={selectedFactor}
            disabled={busy}
            onChange={(event) => {
              setSelectedFactor(event.target.value);
              setCode("");
              setError("");
            }}
            className="app-select min-h-12 w-full rounded-xl text-sm"
          >
            {factors.map((factor) => (
              <option
                key={factor.id}
                value={factor.id}
              >
                {factor.friendlyName}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2 text-xs text-emerald-500">
            <CheckCircle2 size={16} />
            Registered authenticator
          </div>
        </div>

        <form
          onSubmit={handleVerify}
          className="space-y-5"
        >
          <AuthenticatorCodeInput
            value={code}
            onChange={setCode}
            disabled={busy}
            gold={gold}
            dark={dark}
          />

          {renderVerifyButton()}
        </form>

        <div className="space-y-2 text-center">
          <p className="app-muted text-xs">
            Lost access to your authenticator?
          </p>

          <Link
            href="/support"
            className="text-xs font-semibold underline"
            style={{ color: gold }}
          >
            Contact account support
          </Link>
        </div>
      </div>
    );
  }

  // ========================================
  // 32. SECURITY CONTENT ROUTER
  // ========================================

  function renderContent() {
    if (
      !navigationReady ||
      !auth.ready ||
      auth.isInitializing ||
      operation === "checking"
    ) {
      return (
        <div
          role="status"
          className="space-y-4 py-12 text-center"
        >
          <LoaderCircle
            size={40}
            className="mx-auto motion-safe:animate-spin"
            style={{ color: gold }}
          />

          <p className="app-muted text-sm">
            Checking account security...
          </p>
        </div>
      );
    }

    if (!auth.configured) {
      return (
        <SecurityMessage>
          Authentication service is unavailable.
        </SecurityMessage>
      );
    }

    if (!auth.online) {
      return (
        <div className="space-y-4 text-center">
          <WifiOff
            size={40}
            className="mx-auto text-red-500"
          />

          <p className="app-muted text-sm">
            Reconnect to the internet to continue.
          </p>
        </div>
      );
    }

    if (!auth.hasVerifiedIdentity) {
      if (
        auth.isVerifying ||
        auth.loading
      ) {
        return (
          <div className="py-10 text-center">
            <LoaderCircle
              size={35}
              className="mx-auto motion-safe:animate-spin"
              style={{ color: gold }}
            />
          </div>
        );
      }

      return (
        <div className="space-y-5 text-center">
          <ShieldAlert
            size={42}
            className="mx-auto"
            style={{ color: gold }}
          />

          <h2 className="text-xl font-semibold">
            Account session required
          </h2>

          <p className="app-muted text-sm">
            Sign in to continue your security verification.
          </p>

          <Link
            href={loginDestination}
            prefetch={false}
            className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
          >
            Sign in
            <ArrowRight size={18} />
          </Link>
        </div>
      );
    }

    if (!auth.emailVerified) {
      return (
        <Link
          href={verificationDestination}
          prefetch={false}
          className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
        >
          Verify email address
          <ArrowRight size={18} />
        </Link>
      );
    }

    if (
      verified ||
      security?.mfaVerified
    ) {
      return (
        <div className="space-y-5 py-8 text-center">
          <CheckCircle2
            size={64}
            className="mx-auto text-emerald-500"
          />

          <h2 className="text-2xl font-bold">
            Authenticator verified
          </h2>

          <p className="app-muted text-sm">
            {partnerMode
              ? "Confirming your secure session before Partner access checks."
              : "Confirming your account access."}
          </p>
        </div>
      );
    }

    if (
      enrollment &&
      remainingMs > 0
    ) {
      return renderEnrollment();
    }

    if (!security) {
      return (
        <SecurityMessage type="warning">
          Security status has not been confirmed.
          Refresh your account security to continue.
        </SecurityMessage>
      );
    }

    if (security.requiresMfaChallenge) {
      return renderChallenge();
    }

    if (security.pendingFactorCount > 0) {
      return renderPendingEnrollment();
    }

    if (security.requiresMfaEnrollment) {
      return renderEnrollmentIntroduction();
    }

    return (
      <SecurityMessage type="warning">
        Account security could not be confirmed.
        Refresh your security status.
      </SecurityMessage>
    );
  }

  // ========================================
  // 33. PREMIUM DESIGN
  // ========================================

  const cardStyle = {
    background: dark
      ? "rgba(25,26,29,0.96)"
      : "rgba(255,255,255,0.97)",

    borderColor: `${gold}35`,

    boxShadow: dark
      ? "0 24px 80px rgba(0,0,0,0.45)"
      : "0 24px 80px rgba(148,101,29,0.10)",
  };

  const topButtonStyle = {
    color: gold,
    background: dark
      ? "#272218"
      : "#faf3e4",
    borderColor: `${gold}45`,
  };

  // ========================================
  // 34. MAIN PREMIUM USER INTERFACE
  // ========================================

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled
          ? "user"
          : "always"
      }
    >
      <main
        className="relative isolate min-h-[100dvh] w-full overflow-hidden px-3 py-6 sm:px-6 sm:py-10"
        style={{
          color: dark
            ? "#f6f4ef"
            : "#17191f",
        }}
      >
        <SecurityBackground dark={dark} />

        <div className="relative z-10 mx-auto max-w-5xl space-y-8">

          {/* TOP NAVIGATION */}

          <header className="flex items-center justify-between gap-3">
            <div
              className="flex items-center gap-2 text-xs font-semibold"
              style={{ color: gold }}
            >
              <ShieldCheck size={20} />

              {partnerMode ? "Partner Security" : "Account Security"}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Toggle theme"
                onClick={() => {
                  toggleTheme();
                  void feedback("click");
                }}
                className="flex size-11 items-center justify-center rounded-xl border"
                style={topButtonStyle}
              >
                {dark ? (
                  <Sun size={19} />
                ) : (
                  <Moon size={19} />
                )}
              </button>

              <button
                type="button"
                aria-label={
                  preferences.sound
                    ? "Mute sound"
                    : "Enable sound"
                }
                aria-pressed={preferences.sound}
                onClick={() => {
                  setSound(!preferences.sound);
                }}
                className="flex size-11 items-center justify-center rounded-xl border"
                style={topButtonStyle}
              >
                {preferences.sound ? (
                  <Volume2 size={19} />
                ) : (
                  <VolumeX size={19} />
                )}
              </button>
            </div>
          </header>

          <SecurityBrand gold={gold} />

          <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[0.85fr_1.15fr]">

            {/* DESKTOP SECURITY PANEL */}

            <motion.aside
              initial={
                animationsEnabled
                  ? { opacity: 0, x: -12 }
                  : false
              }
              animate={{
                opacity: 1,
                x: 0,
              }}
              className="hidden space-y-7 rounded-[30px] border p-8 lg:block"
              style={cardStyle}
            >
              <div
                className="flex size-16 items-center justify-center rounded-[22px] border"
                style={{
                  color: gold,
                  background: `${gold}10`,
                  borderColor: `${gold}35`,
                }}
              >
                <ShieldCheck size={34} />
              </div>

              <h2 className="text-3xl font-bold leading-tight">
                Your account.

                <span
                  className="mt-2 block"
                  style={{ color: gold }}
                >
                  Your security.
                </span>
              </h2>

              <p className="app-muted text-sm leading-relaxed">
                Protect your account with an additional
                time-based authentication factor.
              </p>

              <div className="space-y-6">
                <SecurityFeature
                  icon={Fingerprint}
                  title="Mandatory authentication"
                  description="Complete authenticator verification before accessing your account."
                  gold={gold}
                />

                <SecurityFeature
                  icon={Smartphone}
                  title="Time-based security codes"
                  description="Your authenticator generates rotating verification codes."
                  gold={gold}
                />

                <SecurityFeature
                  icon={KeyRound}
                  title="Private setup information"
                  description="Setup keys are held temporarily in application memory."
                  gold={gold}
                />

                <SecurityFeature
                  icon={LockKeyhole}
                  title="Verified account session"
                  description="Account access requires confirmed additional authentication."
                  gold={gold}
                />
              </div>
            </motion.aside>

            {/* MAIN AUTHENTICATOR CARD */}

            <motion.section
              initial={
                animationsEnabled
                  ? { opacity: 0, y: 14 }
                  : false
              }
              animate={{
                opacity: 1,
                y: 0,
              }}
              className="relative mx-auto w-full min-w-0 max-w-xl space-y-7 overflow-hidden rounded-[30px] border p-4 backdrop-blur-xl sm:p-8 lg:max-w-none"
              style={cardStyle}
            >
              <div
                aria-hidden="true"
                className="absolute left-12 right-12 top-0 h-px"
                style={{
                  background:
                    "linear-gradient(90deg,transparent,#d4af37,transparent)",
                }}
              />

              <div className="text-center">
                <span
                  className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[10px] font-semibold"
                  style={{
                    color: gold,
                    background: `${gold}08`,
                    borderColor: `${gold}35`,
                  }}
                >
                  <Fingerprint size={15} />

                  {partnerMode ? "PARTNER TWO-FACTOR AUTHENTICATION" : "TWO-FACTOR AUTHENTICATION"}
                </span>
              </div>

              <SecurityProgress
                gold={gold}
                emailVerified={auth.emailVerified}
                authenticatorEnabled={
                  auth.authenticatorEnabled ||
                  security?.authenticatorEnabled
                }
                mfaVerified={auth.mfaVerified}
              />

              {auth.user?.email && (
                <div
                  className="rounded-xl border p-3 text-center"
                  style={{
                    background: `${gold}05`,
                    borderColor: `${gold}25`,
                  }}
                >
                  <p className="app-muted text-[10px]">
                    Registered account
                  </p>

                  <p
                    className="mt-1 break-all text-xs font-medium"
                    style={{ color: gold }}
                  >
                    {privacyMode
                      ? "••••••"
                      : maskEmail(auth.user.email)}
                  </p>
                </div>
              )}

              {error && (
                <SecurityMessage>
                  {error}
                </SecurityMessage>
              )}

              {notice && (
                <SecurityMessage type="success">
                  {notice}
                </SecurityMessage>
              )}

              {renderContent()}

              <div
                className="border-t"
                style={{
                  borderColor: `${gold}20`,
                }}
              />

              {/* ACCOUNT ACTIONS */}

              {auth.hasVerifiedIdentity && (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={
                      busy ||
                      !auth.configured ||
                      !auth.online
                    }
                    onClick={handleRefresh}
                    className="glass-button flex min-h-12 items-center justify-center gap-2 rounded-xl px-2 text-xs disabled:opacity-50"
                  >
                    <RefreshCw
                      size={17}
                      className={
                        operation === "refreshing"
                          ? "shrink-0 motion-safe:animate-spin"
                          : "shrink-0"
                      }
                    />

                    Refresh security
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSignOut}
                    className="glass-button flex min-h-12 items-center justify-center gap-2 rounded-xl px-2 text-xs disabled:opacity-50"
                  >
                    {operation === "signing_out" ? (
                      <LoaderCircle
                        size={17}
                        className="motion-safe:animate-spin"
                      />
                    ) : (
                      <LogOut size={17} />
                    )}

                    Sign out
                  </button>
                </div>
              )}

              {/* SECURITY NOTICE */}

              <div
                className="flex items-start gap-3 rounded-xl border p-4"
                style={{
                  background: `${gold}08`,
                  borderColor: `${gold}25`,
                }}
              >
                <ShieldCheck
                  size={19}
                  className="shrink-0"
                  style={{ color: gold }}
                />

                <p className="app-muted text-[11px] leading-relaxed">
                  Never share your password,
                  authenticator code, QR code
                  or setup key with anyone.
                </p>
              </div>
            </motion.section>
          </div>

          {/* PREMIUM FOOTER */}

          <footer className="space-y-4 pb-6 text-center">
            <div className="flex flex-wrap justify-center gap-5">
              <Link
                href="/terms"
                className="app-muted text-xs"
              >
                Terms & Conditions
              </Link>

              <Link
                href="/privacy"
                className="app-muted text-xs"
              >
                Privacy Policy
              </Link>

              <Link
                href="/support"
                className="app-muted text-xs"
              >
                Support
              </Link>
            </div>

            <p
              className="text-[10px] font-semibold tracking-[0.2em]"
              style={{ color: gold }}
            >
              SPL TRADEX PRO
            </p>

            <p className="app-muted text-[10px]">
              Account Security & Authentication
            </p>

            <p className="app-muted text-[10px]">
              © {new Date().getFullYear()} SPL Tradex Pro
            </p>
          </footer>
        </div>
      </main>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// PREMIUM AUTHENTICATOR CENTER V2.2
// ==========================================

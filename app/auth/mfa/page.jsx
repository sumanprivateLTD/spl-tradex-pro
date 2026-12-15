
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED TWO-FACTOR AUTHENTICATION
// VERSION 2.0
// ==========================================

import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";

import Link from "next/link";

import {
  motion,
  MotionConfig,
  AnimatePresence,
} from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
  Fingerprint,
  Smartphone,
  LockKeyhole,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  WifiOff,
  LogOut,
  Sparkles,
  KeyRound,
  Clock3,
  Eye,
  EyeOff,
} from "lucide-react";

import BrandLogo from "@/components/BrandLogo";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. SECURITY CONFIGURATION
// ==========================================

const MFA_CONFIG = Object.freeze({
  version: 2,

  codeLength: 6,

  retryCooldownSeconds: 5,

  supportedFactorType: "totp",

  resetPasswordReady: true,

  securityPageReady: false,
});

function createEmptyCode() {
  return Array(MFA_CONFIG.codeLength).fill("");
}

function getExpiryTime(value) {
  if (value === null || value === undefined) {
    return null;
  }

  const numeric = Number(value);

  if (
    Number.isFinite(numeric) &&
    numeric > 0
  ) {
    return numeric < 1e12
      ? numeric * 1000
      : numeric;
  }

  const parsed = Date.parse(String(value));

  return Number.isFinite(parsed)
    ? parsed
    : null;
}

// ==========================================
// 02. PREMIUM BACKGROUND
// ==========================================

function SecurityBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div
        className="absolute -left-40 -top-40 size-[440px] rounded-full blur-[150px]"
        style={{
          background: "rgba(212,175,55,0.09)",
        }}
      />

      <div
        className="absolute -bottom-40 -right-40 size-[440px] rounded-full blur-[150px]"
        style={{
          background: "rgba(212,175,55,0.08)",
        }}
      />

      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "linear-gradient(#b99543 1px, transparent 1px), linear-gradient(90deg, #b99543 1px, transparent 1px)",

          backgroundSize: "44px 44px",
        }}
      />

      <svg
        viewBox="0 0 800 260"
        preserveAspectRatio="none"
        className="absolute bottom-0 w-full opacity-[0.08]"
      >
        <path
          d="M0 240 L60 215 L110 230 L160 170 L220 195 L280 130 L340 160 L400 90 L460 125 L520 65 L580 95 L640 35 L700 60 L800 5"
          fill="none"
          stroke="#efc872"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}

// ==========================================
// 03. PREMIUM SECURITY ICON
// ==========================================

function SecurityIcon({
  icon: Icon,
  large = false,
  success = false,
}) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center border ${
        large
          ? "size-24 rounded-[30px]"
          : "size-12 rounded-2xl"
      }`}
      style={{
        background: success
          ? "rgba(16,185,129,0.08)"
          : "var(--app-highlight)",

        borderColor: success
          ? "rgba(16,185,129,0.25)"
          : "var(--app-gold-border)",

        color: success
          ? "#10b981"
          : "var(--app-accent)",

        boxShadow: large
          ? "var(--app-gold-shadow)"
          : "none",
      }}
    >
      <Icon
        size={large ? 44 : 23}
        strokeWidth={1.7}
        aria-hidden="true"
      />
    </div>
  );
}

// ==========================================
// 04. SECURITY FEATURE
// ==========================================

function SecurityFeature({
  icon,
  title,
  description,
}) {
  return (
    <div className="flex items-center gap-4">
      <SecurityIcon icon={icon} />

      <div>
        <p className="text-sm font-semibold">
          {title}
        </p>

        <p className="app-muted mt-1 text-xs leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  );
}

// ==========================================
// 05. STATUS MESSAGE
// ==========================================

function StatusMessage({
  icon: Icon = AlertCircle,
  title,
  children,
  type = "warning",
}) {
  const color =
    type === "error"
      ? "#ef4444"
      : type === "success"
        ? "#10b981"
        : type === "info"
          ? "var(--app-accent)"
          : "#f59e0b";

  return (
    <div
      role={
        type === "error"
          ? "alert"
          : "status"
      }
      className="flex items-start gap-3 rounded-2xl border p-4"
      style={{
        background:
          `color-mix(in srgb, ${color} 5%, transparent)`,

        borderColor:
          `color-mix(in srgb, ${color} 25%, transparent)`,
      }}
    >
      <Icon
        size={19}
        className="shrink-0"
        style={{ color }}
      />

      <div className="min-w-0">
        <p className="text-sm font-semibold">
          {title}
        </p>

        <p className="app-muted mt-1 text-xs leading-relaxed">
          {children}
        </p>
      </div>
    </div>
  );
}

// ==========================================
// 06. ADVANCED TOTP INPUT
// ==========================================

function TotpInput({
  digits,
  onChange,
  disabled,
  error,
  masked,
  onToggleVisibility,
  privacyMode,
}) {
  const inputs = useRef([]);

  function focusInput(index) {
    inputs.current[index]?.focus();
    inputs.current[index]?.select();
  }

  function insertDigits(index, value) {
    if (disabled) return;

    const raw = String(value ?? "");

    if (!raw) {
      const next = [...digits];
      next[index] = "";
      onChange(next);
      return;
    }

    const numbers =
      raw.replace(/[\s-]/g, "");

    if (
      !/^\d+$/.test(numbers) ||
      numbers.length > digits.length
    ) {
      return;
    }

    const start =
      numbers.length === digits.length
        ? 0
        : index;

    const next =
      numbers.length === digits.length
        ? createEmptyCode()
        : [...digits];

    const available = numbers.slice(
      0,
      digits.length - start
    );

    available.split("").forEach(
      (digit, offset) => {
        next[start + offset] = digit;
      }
    );

    onChange(next);

    focusInput(
      Math.min(
        start + available.length,
        digits.length - 1
      )
    );
  }

  function handleKeyDown(event, index) {
    if (disabled) return;

    if (
      event.key === "Backspace" &&
      !digits[index] &&
      index > 0
    ) {
      event.preventDefault();

      const next = [...digits];
      next[index - 1] = "";

      onChange(next);
      focusInput(index - 1);

      return;
    }

    if (
      event.key === "ArrowLeft" &&
      index > 0
    ) {
      event.preventDefault();
      focusInput(index - 1);
    }

    if (
      event.key === "ArrowRight" &&
      index < digits.length - 1
    ) {
      event.preventDefault();
      focusInput(index + 1);
    }

    if (event.key === "Home") {
      event.preventDefault();
      focusInput(0);
    }

    if (event.key === "End") {
      event.preventDefault();
      focusInput(digits.length - 1);
    }
  }

  const filledCount =
    digits.filter(Boolean).length;

  return (
    <fieldset
      disabled={disabled}
      className="min-w-0"
    >
      <legend className="app-label mb-3 text-sm font-medium">
        Authentication code
      </legend>

      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="app-muted text-xs">
          Six-digit security code
        </span>

        <button
          type="button"
          disabled={disabled || privacyMode}
          onClick={onToggleVisibility}
          aria-label={
            masked
              ? "Show authentication code"
              : "Hide authentication code"
          }
          className="icon-button size-9 rounded-lg disabled:opacity-40"
        >
          {masked ? (
            <Eye size={17} />
          ) : (
            <EyeOff size={17} />
          )}
        </button>
      </div>

      <div className="grid grid-cols-6 gap-2">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(element) => {
              inputs.current[index] = element;
            }}
            type={
              masked || privacyMode
                ? "password"
                : "text"
            }
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={
              index === 0
                ? "one-time-code"
                : "off"
            }
            autoCapitalize="none"
            spellCheck={false}
            value={digit}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-label={
              `Authentication code digit ${index + 1}`
            }
            aria-describedby={
              error
                ? "mfa-code-error"
                : "mfa-code-help"
            }
            onFocus={(event) => {
              event.target.select();
            }}
            onChange={(event) => {
              insertDigits(
                index,
                event.target.value
              );
            }}
            onKeyDown={(event) => {
              handleKeyDown(event, index);
            }}
            onPaste={(event) => {
              event.preventDefault();

              insertDigits(
                index,
                event.clipboardData.getData("text")
              );
            }}
            className={`app-input h-14 min-w-0 rounded-xl !px-0 text-center text-xl font-semibold tabular-nums sm:h-16 sm:text-2xl ${
              error
                ? "!border-red-500"
                : digit
                  ? "!border-gold/60"
                  : ""
            }`}
          />
        ))}
      </div>

      <div className="mt-4 flex gap-1.5">
        {digits.map((digit, index) => (
          <div
            key={index}
            aria-hidden="true"
            className="h-1 flex-1 rounded-full transition-colors motion-reduce:transition-none"
            style={{
              background: digit
                ? "var(--app-accent)"
                : "var(--app-border)",
            }}
          />
        ))}
      </div>

      <div className="mt-3 flex items-start justify-between gap-3">
        <p
          id="mfa-code-help"
          className="app-muted text-[11px] leading-relaxed"
        >
          Enter or paste the current code
          from your authenticator.
        </p>

        <span
          aria-live="polite"
          className="app-muted shrink-0 text-xs tabular-nums"
        >
          {filledCount}/{digits.length}
        </span>
      </div>

      {error && (
        <p
          id="mfa-code-error"
          role="alert"
          className="app-field-error mt-3 text-xs"
        >
          {error}
        </p>
      )}
    </fieldset>
  );
}

// ==========================================
// 07. SECURITY PROGRESS
// ==========================================

function SecurityProgress({
  identityVerified,
  mfaVerified,
  accountAccessConfirmed,
}) {
  const steps = [
    {
      label: "Identity",
      icon: KeyRound,
      done: identityVerified,
    },
    {
      label: "Security",
      icon: Fingerprint,
      done: mfaVerified,
    },
    {
      label: "Access",
      icon: ShieldCheck,
      done: accountAccessConfirmed,
    },
  ];

  return (
    <ol
      aria-label="Security verification progress"
      className="mb-8 flex items-start"
    >
      {steps.map((step, index) => {
        const Icon = step.icon;

        return (
          <li
            key={step.label}
            className="flex flex-1 items-start"
          >
            <div className="flex min-w-0 flex-1 flex-col items-center gap-2">
              <div
                className="flex size-11 items-center justify-center rounded-xl border"
                style={{
                  color: step.done
                    ? "#10b981"
                    : "var(--app-accent)",

                  background:
                    "var(--app-highlight)",

                  borderColor:
                    "var(--app-gold-border)",
                }}
              >
                {step.done ? (
                  <CheckCircle2 size={20} />
                ) : (
                  <Icon size={20} />
                )}
              </div>

              <span className="app-muted text-center text-[10px]">
                {step.label}
              </span>
            </div>

            {index < steps.length - 1 && (
              <div
                className="mt-5 h-px w-5 shrink-0 sm:w-8"
                style={{
                  background: step.done
                    ? "#10b981"
                    : "var(--app-border)",
                }}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

// ==========================================
// 08. RETRY COUNTDOWN
// ==========================================

function RetryCountdown({
  remainingSeconds,
  animationsEnabled,
}) {
  if (remainingSeconds <= 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="app-muted flex items-center gap-2 text-xs">
          <Clock3 size={15} />
          Retry cooldown
        </span>

        <span className="text-xs font-semibold tabular-nums text-gold">
          {remainingSeconds}s
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="Retry cooldown"
        aria-valuemin={0}
        aria-valuemax={
          MFA_CONFIG.retryCooldownSeconds
        }
        aria-valuenow={remainingSeconds}
        className="h-1.5 overflow-hidden rounded-full"
        style={{
          background: "var(--app-border)",
        }}
      >
        <motion.div
          initial={false}
          animate={{
            width: `${
              remainingSeconds /
              MFA_CONFIG.retryCooldownSeconds *
              100
            }%`,
          }}
          transition={{
            duration:
              animationsEnabled ? 0.25 : 0,
          }}
          className="h-full rounded-full"
          style={{
            background: "var(--app-accent)",
          }}
        />
      </div>
    </div>
  );
}

// ==========================================
// 09. MAIN MFA PAGE
// ==========================================

export default function MfaPage() {
  const auth = useAuth();

  const {
    ready: preferencesReady,
    preferences,
    animationsEnabled,
    capabilities,
    toggleTheme,
    setSound,
    feedback,
  } = useAppPreferences();

  const [factors, setFactors] =
    useState([]);

  const [factorsLoaded, setFactorsLoaded] =
    useState(false);

  const [selectedFactorId, setSelectedFactorId] =
    useState("");

  const [digits, setDigits] =
    useState(createEmptyCode);

  const [masked, setMasked] =
    useState(true);

  const [operation, setOperation] =
    useState(null);

  const [verificationStage, setVerificationStage] =
    useState(null);

  const [localError, setLocalError] =
    useState("");

  const [codeError, setCodeError] =
    useState("");

  const [notice, setNotice] =
    useState("");

  const [cooldownUntil, setCooldownUntil] =
    useState(0);

  const [remainingSeconds, setRemainingSeconds] =
    useState(0);

  const [challengeExpiresAt, setChallengeExpiresAt] =
    useState(null);

  const [challengeRemaining, setChallengeRemaining] =
    useState(null);

  const mounted = useRef(false);

  const operationLock = useRef(false);

  const identityGeneration = useRef(0);

  const currentUserId = useRef(null);

  const successHeadingRef = useRef(null);

  // ========================================
  // 10. PAGE LIFECYCLE AND PRIVACY
  // ========================================

  useEffect(() => {
    mounted.current = true;

    function clearSensitiveCode() {
      setDigits(createEmptyCode());
      setMasked(true);
    }

    function handleVisibility() {
      if (
        document.visibilityState === "hidden"
      ) {
        clearSensitiveCode();
      }
    }

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    window.addEventListener(
      "pagehide",
      clearSensitiveCode
    );

    return () => {
      mounted.current = false;

      identityGeneration.current += 1;

      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );

      window.removeEventListener(
        "pagehide",
        clearSensitiveCode
      );
    };
  }, []);

  // ========================================
  // 11. ACCOUNT ISOLATION
  // ========================================

  useLayoutEffect(() => {
    currentUserId.current =
      auth.userId ?? null;

    identityGeneration.current += 1;

    setFactors([]);
    setFactorsLoaded(false);
    setSelectedFactorId("");
    setDigits(createEmptyCode());
    setMasked(true);
    setLocalError("");
    setCodeError("");
    setNotice("");
    setChallengeExpiresAt(null);
    setChallengeRemaining(null);
    setVerificationStage(null);
  }, [auth.userId]);

  useEffect(() => {
    if (preferences.privacyMode) {
      setMasked(true);
    }
  }, [preferences.privacyMode]);

  // ========================================
  // 12. RETRY COOLDOWN ENGINE
  // ========================================

  useEffect(() => {
    if (!cooldownUntil) return;

    function updateCountdown() {
      const remaining = Math.max(
        0,
        Math.ceil(
          (cooldownUntil - Date.now()) /
          1000
        )
      );

      setRemainingSeconds(remaining);

      if (remaining === 0) {
        setCooldownUntil(0);
      }
    }

    updateCountdown();

    const timer = window.setInterval(
      updateCountdown,
      1000
    );

    return () => {
      window.clearInterval(timer);
    };
  }, [cooldownUntil]);

  // ========================================
  // 13. SERVER CHALLENGE EXPIRY DISPLAY
  // ========================================

  useEffect(() => {
    if (!challengeExpiresAt) {
      setChallengeRemaining(null);
      return;
    }

    function updateExpiry() {
      setChallengeRemaining(
        Math.max(
          0,
          Math.ceil(
            (challengeExpiresAt - Date.now()) /
            1000
          )
        )
      );
    }

    updateExpiry();

    const timer = window.setInterval(
      updateExpiry,
      1000
    );

    return () => {
      window.clearInterval(timer);
    };
  }, [challengeExpiresAt]);

  // ========================================
  // 14. DERIVED SECURITY STATE
  // ========================================

  const identityVerified =
    auth.ready &&
    auth.hasVerifiedIdentity &&
    Boolean(auth.userId);

  const mfaVerified =
    identityVerified &&
    auth.assuranceLevel === "aal2" &&
    auth.mfaVerified === true;

  const accountAccessConfirmed =
    mfaVerified &&
    auth.canAccessAccount &&
    auth.emailVerified === true &&
    !auth.requiresMfa &&
    !auth.recoveryMode;

  const busy =
    Boolean(operation) ||
    auth.loading ||
    auth.isBusy ||
    auth.isVerifying;

  const token = digits.join("");

  const codeComplete =
    /^\d{6}$/.test(token);

  const selectedFactor =
    factors.find(
      (factor) =>
        factor.id === selectedFactorId
    ) ?? null;

  const cooldownActive =
    remainingSeconds > 0;

  const canLoadFactors =
    auth.ready &&
    auth.configured &&
    auth.online &&
    identityVerified &&
    !mfaVerified &&
    !busy;

  const canVerify =
    canLoadFactors &&
    Boolean(selectedFactor) &&
    codeComplete &&
    !cooldownActive;

  const continuationRoute =
    auth.recoveryMode
      ? MFA_CONFIG.resetPasswordReady
        ? "/reset-password"
        : "/login"
      : !auth.emailVerified
        ? "/verify-email"
        : accountAccessConfirmed
          ? "/"
          : "/login";

  useEffect(() => {
    if (mfaVerified && !busy) {
      successHeadingRef.current?.focus();
    }
  }, [mfaVerified, busy]);

  // ========================================
  // 15. ACCOUNT GENERATION GUARD
  // ========================================

  function isCurrentOperation(
    generation,
    userId
  ) {
    return (
      mounted.current &&
      identityGeneration.current === generation &&
      currentUserId.current === userId
    );
  }

  function clearSensitiveCode() {
    setDigits(createEmptyCode());
    setMasked(true);
  }

  function startCooldown() {
    const seconds =
      MFA_CONFIG.retryCooldownSeconds;

    setCooldownUntil(
      Date.now() + seconds * 1000
    );

    setRemainingSeconds(seconds);
  }

  // ========================================
  // 16. LOAD REGISTERED AUTHENTICATORS
  // ========================================

  async function handleLoadFactors() {
    if (
      operationLock.current ||
      !canLoadFactors
    ) {
      return;
    }

    const generation =
      identityGeneration.current;

    const userId =
      currentUserId.current;

    operationLock.current = true;

    setOperation("factors");
    setLocalError("");
    setCodeError("");
    setNotice("");

    clearSensitiveCode();

    try {
      auth.clearError();

      const result =
        await auth.listMfaFactors();

      if (
        !isCurrentOperation(
          generation,
          userId
        )
      ) {
        return;
      }

      if (
        !result?.success ||
        !Array.isArray(result.data)
      ) {
        setFactors([]);
        setFactorsLoaded(false);
        setSelectedFactorId("");

        setLocalError(
          "Unable to load registered authenticators."
        );

        return;
      }

      const verifiedFactors =
        result.data.filter(
          (factor) =>
            factor &&
            typeof factor.id === "string" &&
            factor.status === "verified" &&
            factor.factorType ===
              MFA_CONFIG.supportedFactorType
        );

      setFactors(verifiedFactors);
      setFactorsLoaded(true);

      setSelectedFactorId(
        verifiedFactors[0]?.id ?? ""
      );

    } catch {
      if (
        isCurrentOperation(
          generation,
          userId
        )
      ) {
        setLocalError(
          "Authentication service is temporarily unavailable."
        );
      }

    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setOperation(null);
      }
    }
  }

  // ========================================
  // 17. AUTHENTICATOR SELECTION
  // ========================================

  function handleFactorChange(event) {
    const factorId = event.target.value;

    const exists = factors.some(
      (factor) => factor.id === factorId
    );

    if (!exists || busy) return;

    setSelectedFactorId(factorId);

    clearSensitiveCode();

    setCodeError("");
    setLocalError("");
    setNotice("");

    void feedback("click");
  }

  function handleCodeChange(next) {
    setDigits(next);
    setCodeError("");
    setLocalError("");
  }

  // ========================================
  // 18. SECURE MFA CHALLENGE AND VERIFY
  // ========================================

  async function handleVerify(event) {
    event.preventDefault();

    if (
      operationLock.current ||
      !canVerify ||
      Date.now() < cooldownUntil
    ) {
      return;
    }

    const generation =
      identityGeneration.current;

    const userId =
      currentUserId.current;

    const factorId =
      selectedFactor.id;

    const submittedCode = token;

    operationLock.current = true;

    setOperation("verify");
    setVerificationStage("challenge");

    setLocalError("");
    setCodeError("");
    setNotice("");
    setChallengeExpiresAt(null);

    clearSensitiveCode();

    startCooldown();

    try {
      auth.clearError();

      // STEP A:
      // Request a fresh server challenge.

      const challenge =
        await auth.createMfaChallenge(
          factorId
        );

      if (
        !isCurrentOperation(
          generation,
          userId
        )
      ) {
        return;
      }

      if (
        !challenge?.success ||
        !challenge.data?.challengeId ||
        challenge.data?.factorId !== factorId
      ) {
        setLocalError(
          "Unable to create a security challenge. Please try again."
        );

        return;
      }

      const expiry = getExpiryTime(
        challenge.data.expiresAt
      );

      if (
        expiry !== null &&
        expiry <= Date.now()
      ) {
        setLocalError(
          "The security challenge has expired. Enter a fresh authentication code."
        );

        return;
      }

      setChallengeExpiresAt(expiry);

      // STEP B:
      // Submit the code to the auth provider.
      // Challenge expiry is enforced by Supabase.

      setVerificationStage("verification");

      const result =
        await auth.verifyMfa({
          factorId,

          challengeId:
            challenge.data.challengeId,

          code: submittedCode,
        });

      if (
        !isCurrentOperation(
          generation,
          userId
        )
      ) {
        return;
      }

      if (!result?.success) {
        setCodeError(
          "The security code is invalid, expired or could not be verified. Enter a new code from your authenticator."
        );

        return;
      }

      // STEP C:
      // Confirm the verified session.
      // Never grant access from OTP response alone.

      setVerificationStage("session");

      await auth.synchronizeAuth({
        force: true,
      });

      if (
        !isCurrentOperation(
          generation,
          userId
        )
      ) {
        return;
      }

      setNotice(
        "Verification request completed. Checking your authenticated session."
      );

    } catch {
      if (
        isCurrentOperation(
          generation,
          userId
        )
      ) {
        setLocalError(
          "Security verification could not be completed. Please try again."
        );
      }

    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setOperation(null);
        setVerificationStage(null);
        setChallengeExpiresAt(null);
        setChallengeRemaining(null);
      }
    }
  }

  // ========================================
  // 19. REFRESH SECURITY SESSION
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

    const generation =
      identityGeneration.current;

    const userId =
      currentUserId.current;

    operationLock.current = true;

    setOperation("refresh");
    setLocalError("");

    clearSensitiveCode();

    try {
      await auth.synchronizeAuth({
        force: true,
      });

    } catch {
      if (
        isCurrentOperation(
          generation,
          userId
        )
      ) {
        setLocalError(
          "Unable to refresh your security status."
        );
      }

    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setOperation(null);
      }
    }
  }

  // ========================================
  // 20. SECURE SIGN OUT
  // ========================================

  async function handleSignOut() {
    if (
      operationLock.current ||
      busy
    ) {
      return;
    }

    operationLock.current = true;

    setOperation("logout");
    setLocalError("");

    clearSensitiveCode();

    try {
      const result = await auth.logout();

      if (!mounted.current) return;

      if (!result?.success) {
        setLocalError(
          "Unable to sign out. Please try again."
        );

        return;
      }

      setFactors([]);
      setFactorsLoaded(false);
      setSelectedFactorId("");
      setNotice("");

    } catch {
      if (mounted.current) {
        setLocalError(
          "Unable to complete sign out."
        );
      }

    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setOperation(null);
      }
    }
  }

  // ========================================
  // 21. VERIFICATION STAGE LABEL
  // ========================================

  const verificationLabel =
    verificationStage === "challenge"
      ? "Creating security challenge..."
      : verificationStage === "verification"
        ? "Verifying authentication code..."
        : verificationStage === "session"
          ? "Checking secure session..."
          : "Verifying security...";

  // ========================================
  // 22. PREMIUM PAGE INTERFACE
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
        className="relative isolate min-h-dvh overflow-hidden px-4 py-5 sm:px-8 sm:py-8"
        style={{
          background: "var(--app-background)",
          color: "var(--app-text)",
        }}
      >
        <SecurityBackground />

        <div className="relative z-10 mx-auto max-w-6xl">

          {/* TOP NAVIGATION */}

          <header className="mb-8 flex items-center justify-between gap-3">
            <Link
              href="/login"
              onClick={() => {
                clearSensitiveCode();
                void feedback("navigation");
              }}
              className="glass-button inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm"
            >
              <ArrowLeft size={17} />
              Back
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!preferencesReady}
                aria-label={
                  preferences.theme === "dark"
                    ? "Switch to light theme"
                    : "Switch to dark theme"
                }
                onClick={() => {
                  toggleTheme();
                  void feedback("click");
                }}
                className="icon-button size-11 rounded-xl"
              >
                {preferences.theme === "dark" ? (
                  <Sun size={19} />
                ) : (
                  <Moon size={19} />
                )}
              </button>

              <button
                type="button"
                disabled={
                  !preferencesReady ||
                  !capabilities?.audio
                }
                aria-label={
                  preferences.sound
                    ? "Disable sound"
                    : "Enable sound"
                }
                aria-pressed={preferences.sound}
                onClick={() => {
                  setSound(!preferences.sound);
                }}
                className="icon-button size-11 rounded-xl disabled:opacity-40"
              >
                {preferences.sound ? (
                  <Volume2 size={19} />
                ) : (
                  <VolumeX size={19} />
                )}
              </button>
            </div>
          </header>

          <div className="grid items-center gap-12 lg:grid-cols-2">

            {/* DESKTOP BRAND EXPERIENCE */}

            <motion.section
              initial={
                animationsEnabled
                  ? { opacity: 0, x: -16 }
                  : false
              }
              animate={{ opacity: 1, x: 0 }}
              transition={{
                duration:
                  animationsEnabled ? 0.35 : 0,
              }}
              className="hidden space-y-8 px-6 lg:block"
            >
              <BrandLogo />

              <div className="space-y-4 text-center">
                <div
                  className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium"
                  style={{
                    color: "var(--app-accent)",
                    borderColor:
                      "var(--app-gold-border)",
                    background:
                      "var(--app-highlight)",
                  }}
                >
                  <Sparkles size={14} />
                  ADVANCED ACCOUNT SECURITY
                </div>

                <h1 className="text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
                  An additional layer of{" "}
                  <span className="gold-text">
                    account protection.
                  </span>
                </h1>

                <p className="app-muted mx-auto max-w-md text-sm leading-7">
                  Confirm your identity using your
                  registered authenticator before
                  continuing to SPL Tradex Pro.
                </p>
              </div>

              <div className="premium-card space-y-6 rounded-3xl p-6">
                <SecurityFeature
                  icon={Fingerprint}
                  title="Two-factor authentication"
                  description="Verify an additional authentication factor using your registered authenticator."
                />

                <SecurityFeature
                  icon={ShieldCheck}
                  title="Server-issued challenge"
                  description="Each verification attempt requests a fresh challenge from the authentication provider."
                />

                <SecurityFeature
                  icon={LockKeyhole}
                  title="Session assurance"
                  description="Account access requires the appropriate verified authentication assurance level."
                />
              </div>
            </motion.section>

            {/* PREMIUM MFA CARD */}

            <motion.section
              initial={
                animationsEnabled
                  ? { opacity: 0, y: 16 }
                  : false
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration:
                  animationsEnabled ? 0.35 : 0,
              }}
              className="mx-auto w-full max-w-[500px]"
            >
              <div className="mb-8 lg:hidden">
                <BrandLogo />
              </div>

              <div
                className="premium-card relative overflow-hidden rounded-[30px] border p-6 backdrop-blur-2xl sm:p-9"
                style={{
                  borderColor:
                    "var(--app-gold-border)",

                  boxShadow:
                    "var(--app-shadow), var(--app-gold-shadow)",
                }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-8 top-0 h-px"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent, #efc872, transparent)",
                  }}
                />

                <SecurityProgress
                  identityVerified={identityVerified}
                  mfaVerified={mfaVerified}
                  accountAccessConfirmed={
                    accountAccessConfirmed
                  }
                />

                {/* SERVICE STATUS */}

                <div className="space-y-3">
                  {auth.ready &&
                    !auth.configured && (
                      <StatusMessage
                        icon={ShieldAlert}
                        title="Authentication unavailable"
                      >
                        Supabase authentication is not
                        configured for this deployment.
                      </StatusMessage>
                    )}

                  {!auth.online && (
                    <StatusMessage
                      icon={WifiOff}
                      title="You are offline"
                    >
                      Check your internet connection.
                    </StatusMessage>
                  )}

                  {localError && (
                    <StatusMessage
                      title="Action unsuccessful"
                      type="error"
                    >
                      {localError}
                    </StatusMessage>
                  )}

                  {notice && !mfaVerified && (
                    <StatusMessage
                      icon={ShieldCheck}
                      title="Security update"
                      type="info"
                    >
                      {notice}
                    </StatusMessage>
                  )}
                </div>

                <AnimatePresence
                  mode="wait"
                  initial={false}
                >

                  {/* SESSION LOADING */}

                  {!auth.ready ||
                    auth.isVerifying ? (
                    <motion.div
                      key="checking-session"
                      role="status"
                      className="mt-7 space-y-5 py-8 text-center"
                    >
                      <LoaderCircle
                        size={40}
                        className="mx-auto text-gold motion-safe:animate-spin"
                      />

                      <h2 className="text-xl font-semibold">
                        Checking security session
                      </h2>

                      <p className="app-muted text-sm">
                        Verifying your authentication
                        status...
                      </p>
                    </motion.div>

                  ) : mfaVerified ? (

                    /* VERIFIED SECURITY SUCCESS */

                    <motion.div
                      key="security-success"
                      initial={
                        animationsEnabled
                          ? { opacity: 0, scale: 0.96 }
                          : false
                      }
                      animate={{
                        opacity: 1,
                        scale: 1,
                      }}
                      exit={{ opacity: 0 }}
                      transition={{
                        duration:
                          animationsEnabled ? 0.3 : 0,
                      }}
                      className="mt-7 space-y-6 text-center"
                    >
                      <div className="flex justify-center">
                        <SecurityIcon
                          icon={ShieldCheck}
                          large
                          success
                        />
                      </div>

                      <div role="status">
                        <h2
                          ref={successHeadingRef}
                          tabIndex={-1}
                          className="text-3xl font-semibold outline-none"
                        >
                          Security verified
                        </h2>

                        <p className="app-muted mt-3 text-sm leading-relaxed">
                          Additional authentication
                          has been confirmed.
                        </p>
                      </div>

                      <div className="space-y-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <span className="app-muted text-xs">
                            Authentication level
                          </span>

                          <span className="rounded-lg bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-500">
                            AAL2
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="app-muted text-xs">
                            Two-factor verification
                          </span>

                          <span className="flex items-center gap-1 text-xs font-semibold text-emerald-500">
                            <CheckCircle2 size={15} />
                            Confirmed
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="app-muted text-xs">
                            Account access
                          </span>

                          <span
                            className={`text-right text-xs font-semibold ${
                              accountAccessConfirmed
                                ? "text-emerald-500"
                                : "text-amber-500"
                            }`}
                          >
                            {accountAccessConfirmed
                              ? "Confirmed"
                              : "Additional steps required"}
                          </span>
                        </div>
                      </div>

                      {!busy && (
                        <Link
                          href={continuationRoute}
                          onClick={() => {
                            void feedback("navigation");
                          }}
                          className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
                        >
                          {accountAccessConfirmed
                            ? "Continue to dashboard"
                            : auth.recoveryMode
                              ? "Continue password recovery"
                              : "Continue account verification"}

                          <ArrowRight size={19} />
                        </Link>
                      )}
                    </motion.div>

                  ) : !identityVerified ? (

                    /* SIGN IN REQUIRED */

                    <motion.div
                      key="sign-in-required"
                      className="mt-7 space-y-5 text-center"
                    >
                      <div className="flex justify-center">
                        <SecurityIcon
                          icon={ShieldAlert}
                          large
                        />
                      </div>

                      <h2 className="text-2xl font-semibold">
                        Sign in required
                      </h2>

                      <p className="app-muted text-sm leading-relaxed">
                        Sign in to your account before
                        completing two-factor
                        authentication.
                      </p>

                      <Link
                        href="/login"
                        className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
                      >
                        Return to login
                        <ArrowRight size={18} />
                      </Link>
                    </motion.div>

                  ) : (

                    /* AUTHENTICATOR VERIFICATION */

                    <motion.div
                      key="mfa-form"
                      initial={
                        animationsEnabled
                          ? { opacity: 0, y: 8 }
                          : false
                      }
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      exit={{ opacity: 0 }}
                      transition={{
                        duration:
                          animationsEnabled ? 0.2 : 0,
                      }}
                      className="mt-7"
                    >
                      <div className="mb-7 space-y-4">
                        <SecurityIcon
                          icon={Fingerprint}
                        />

                        <h2 className="text-3xl font-semibold tracking-tight">
                          Two-factor authentication
                        </h2>

                        <p className="app-muted text-sm leading-relaxed">
                          Enter the current security
                          code from your registered
                          authenticator app.
                        </p>
                      </div>

                      <div className="mb-6">
                        <StatusMessage
                          icon={ShieldCheck}
                          title="Account session recognized"
                          type="info"
                        >
                          Complete additional
                          authentication to establish
                          AAL2 session assurance.
                        </StatusMessage>
                      </div>

                      {!factorsLoaded ? (

                        /* LOAD AUTHENTICATORS */

                        <button
                          type="button"
                          disabled={!canLoadFactors}
                          onClick={handleLoadFactors}
                          className="gold-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {operation === "factors" ? (
                            <>
                              <LoaderCircle
                                size={20}
                                className="motion-safe:animate-spin"
                              />

                              Loading authenticators...
                            </>
                          ) : (
                            <>
                              <Smartphone size={20} />

                              Load registered authenticators
                            </>
                          )}
                        </button>

                      ) : factors.length === 0 ? (

                        /* NO REGISTERED AUTHENTICATOR */

                        <div className="space-y-4 rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4">
                          <ShieldAlert
                            size={25}
                            className="text-amber-500"
                          />

                          <p className="text-sm font-semibold">
                            No verified authenticator
                          </p>

                          <p className="app-muted text-xs leading-relaxed">
                            No supported TOTP
                            authenticator is registered
                            for this account.
                            Security setup or another
                            supported verification
                            method may be required.
                          </p>

                          <button
                            type="button"
                            disabled={!canLoadFactors}
                            onClick={handleLoadFactors}
                            className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:opacity-50"
                          >
                            <RefreshCw size={17} />
                            Check again
                          </button>

                          {MFA_CONFIG.securityPageReady &&
                            auth.canAccessAccount && (
                              <Link
                                href="/security"
                                className="text-sm font-medium text-gold"
                              >
                                Open security settings
                              </Link>
                            )}
                        </div>

                      ) : (

                        /* MFA VERIFICATION FORM */

                        <form
                          onSubmit={handleVerify}
                          noValidate
                          aria-busy={busy}
                          className="space-y-6"
                        >
                          <div className="space-y-2">
                            <label
                              htmlFor="mfa-factor"
                              className="app-label text-sm font-medium"
                            >
                              Registered authenticator
                            </label>

                            <div className="relative">
                              <Smartphone
                                size={19}
                                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gold"
                              />

                              <select
                                id="mfa-factor"
                                value={selectedFactorId}
                                onChange={handleFactorChange}
                                disabled={busy}
                                className="app-select min-h-[58px] w-full rounded-2xl pl-12 pr-4"
                              >
                                {factors.map(
                                  (factor, index) => (
                                    <option
                                      key={factor.id}
                                      value={factor.id}
                                    >
                                      {preferences.privacyMode
                                        ? `Authenticator ${index + 1}`
                                        : factor.friendlyName ||
                                          `Authenticator ${index + 1}`}
                                    </option>
                                  )
                                )}
                              </select>
                            </div>
                          </div>

                          <TotpInput
                            digits={digits}
                            onChange={handleCodeChange}
                            disabled={
                              busy ||
                              !auth.online ||
                              !selectedFactor
                            }
                            error={codeError}
                            masked={masked}
                            privacyMode={
                              preferences.privacyMode
                            }
                            onToggleVisibility={() => {
                              setMasked(
                                (previous) => !previous
                              );

                              void feedback("click");
                            }}
                          />

                          {/* VERIFICATION STAGE */}

                          {operation === "verify" && (
                            <div
                              role="status"
                              className="space-y-3 rounded-2xl border border-gold/20 bg-gold/5 p-4"
                            >
                              <div className="flex items-center gap-3">
                                <LoaderCircle
                                  size={18}
                                  className="shrink-0 text-gold motion-safe:animate-spin"
                                />

                                <p className="text-xs font-medium">
                                  {verificationLabel}
                                </p>
                              </div>

                              {challengeRemaining !== null &&
                                verificationStage === "verification" && (
                                  <p className="app-muted flex items-center gap-2 text-xs tabular-nums">
                                    <Clock3 size={15} />

                                    Server challenge expires
                                    in {challengeRemaining}s
                                  </p>
                                )}
                            </div>
                          )}

                          <RetryCountdown
                            remainingSeconds={
                              remainingSeconds
                            }
                            animationsEnabled={
                              animationsEnabled
                            }
                          />

                          <motion.button
                            type="submit"
                            disabled={!canVerify}
                            whileTap={
                              animationsEnabled &&
                              canVerify
                                ? { scale: 0.98 }
                                : undefined
                            }
                            className="gold-button flex min-h-[58px] w-full items-center justify-center gap-3 rounded-2xl text-base font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {operation === "verify" ? (
                              <>
                                <LoaderCircle
                                  size={21}
                                  className="motion-safe:animate-spin"
                                />

                                Verifying security...
                              </>
                            ) : cooldownActive ? (
                              <>
                                <Clock3 size={19} />

                                Retry in {remainingSeconds}s
                              </>
                            ) : (
                              <>
                                <ShieldCheck size={21} />

                                Verify and continue

                                <ArrowRight size={19} />
                              </>
                            )}
                          </motion.button>

                          <button
                            type="button"
                            disabled={!canLoadFactors}
                            onClick={handleLoadFactors}
                            className="glass-button flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-xs disabled:opacity-50"
                          >
                            <RefreshCw size={16} />

                            Refresh authenticators
                          </button>
                        </form>
                      )}

                      {/* AUTHENTICATOR INSTRUCTIONS */}

                      <div
                        className="mt-6 space-y-4 rounded-2xl border p-4"
                        style={{
                          background:
                            "var(--app-highlight)",

                          borderColor:
                            "var(--app-gold-border)",
                        }}
                      >
                        <p className="text-sm font-semibold">
                          How to get your code
                        </p>

                        <div className="app-muted flex items-start gap-3 text-xs leading-relaxed">
                          <Smartphone
                            size={17}
                            className="shrink-0 text-gold"
                          />

                          Open your registered
                          authenticator app.
                        </div>

                        <div className="app-muted flex items-start gap-3 text-xs leading-relaxed">
                          <KeyRound
                            size={17}
                            className="shrink-0 text-gold"
                          />

                          Find your SPL Tradex Pro account.
                        </div>

                        <div className="app-muted flex items-start gap-3 text-xs leading-relaxed">
                          <Clock3
                            size={17}
                            className="shrink-0 text-gold"
                          />

                          Enter the current code
                          before it expires.
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* ACCOUNT ACTIONS */}

                <div className="mt-6 space-y-3">
                  {!mfaVerified && (
                    <button
                      type="button"
                      disabled={
                        busy ||
                        !auth.configured ||
                        !auth.online
                      }
                      onClick={handleRefresh}
                      className="glass-button flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-xs disabled:opacity-50"
                    >
                      {operation === "refresh" ? (
                        <LoaderCircle
                          size={16}
                          className="motion-safe:animate-spin"
                        />
                      ) : (
                        <RefreshCw size={16} />
                      )}

                      {operation === "refresh"
                        ? "Checking security..."
                        : "Check security status"}
                    </button>
                  )}

                  {identityVerified && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSignOut}
                      className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:opacity-50"
                    >
                      {operation === "logout" ? (
                        <LoaderCircle
                          size={18}
                          className="motion-safe:animate-spin"
                        />
                      ) : (
                        <LogOut size={18} />
                      )}

                      {operation === "logout"
                        ? "Signing out..."
                        : "Sign out"}
                    </button>
                  )}
                </div>

                {/* LOGIN NAVIGATION */}

                <div
                  className="my-7 border-t"
                  style={{
                    borderColor: "var(--app-border)",
                  }}
                />

                <div className="text-center">
                  <Link
                    href="/login"
                    onClick={() => {
                      clearSensitiveCode();

                      void feedback("navigation");
                    }}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-gold hover:underline"
                  >
                    <ArrowLeft size={16} />
                    Back to sign in
                  </Link>
                </div>

                {/* SECURITY DISCLOSURE */}

                <div
                  className="mt-7 flex items-start gap-3 rounded-xl border p-4"
                  style={{
                    background:
                      "var(--app-highlight)",

                    borderColor:
                      "var(--app-gold-border)",
                  }}
                >
                  <ShieldCheck
                    size={19}
                    className="shrink-0 text-gold"
                  />

                  <p className="app-muted text-[11px] leading-relaxed">
                    Never share your authentication
                    code or authenticator setup secret.
                    Multi-factor authentication does
                    not establish KYC approval or
                    financial trading eligibility.
                  </p>
                </div>
              </div>

              {/* PAGE FOOTER */}

              <footer className="mt-6 space-y-3 text-center">
                <p className="text-xs tracking-[0.2em] text-gold">
                  ADVANCED ACCOUNT SECURITY
                </p>

                <p className="app-muted text-[10px]">
                  © {new Date().getFullYear()} SPL Tradex Pro
                </p>
              </footer>
            </motion.section>
          </div>
        </div>
      </main>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED TWO-FACTOR AUTHENTICATION V2
// ==========================================

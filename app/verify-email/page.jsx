
"use client";

// ==========================================
// SPL TRADEX PRO
// PREMIUM EMAIL VERIFICATION CENTER
// VERSION 2.0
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
  AnimatePresence,
} from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  Mail,
  MailCheck,
  ShieldCheck,
  ShieldAlert,
  LockKeyhole,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
  Clock3,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  WifiOff,
  Fingerprint,
  Sparkles,
  LogOut,
  ClipboardPaste,
} from "lucide-react";

import BrandLogo from "@/components/BrandLogo";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. VERIFICATION CONFIGURATION
// ==========================================

const VERIFICATION_CONFIG = Object.freeze({
  version: 2,

  callbackReady: true,
  mfaPageReady: true,
  resetPasswordReady: true,

  // Enable after Supabase email templates
  // and OTP verification have been tested.

  verificationEnabled: false,
  emailTemplateReady: false,

  codeLength: 6,
  maximumEmailLength: 254,
  resendCooldownSeconds: 60,
});

function createEmptyCode() {
  return Array(
    VERIFICATION_CONFIG.codeLength
  ).fill("");
}

// ==========================================
// 02. PREMIUM BACKGROUND
// ==========================================

function VerificationBackground() {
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
        size={large ? 42 : 22}
        strokeWidth={1.7}
        aria-hidden="true"
      />
    </div>
  );
}

// ==========================================
// 04. SECURITY INFORMATION
// ==========================================

function SecurityItem({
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
        {title && (
          <p className="text-sm font-semibold">
            {title}
          </p>
        )}

        <p className="app-muted mt-1 text-xs leading-relaxed">
          {children}
        </p>
      </div>
    </div>
  );
}

// ==========================================
// 06. EMAIL PRIVACY
// ==========================================

function maskEmail(value) {
  const email = String(value ?? "");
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

// ==========================================
// 07. ADVANCED OTP INPUT ENGINE
// ==========================================

function VerificationCodeInput({
  digits,
  onChange,
  disabled,
  invalid,
  error,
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

    if (!/^\d+$/.test(numbers)) {
      return;
    }

    if (numbers.length > digits.length) {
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

    if (event.key === "Backspace") {
      if (!digits[index] && index > 0) {
        event.preventDefault();

        const next = [...digits];
        next[index - 1] = "";

        onChange(next);
        focusInput(index - 1);
      }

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
        Verification code
      </legend>

      <div
        className="grid gap-2"
        style={{
          gridTemplateColumns:
            `repeat(${digits.length}, minmax(0, 1fr))`,
        }}
      >
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(element) => {
              inputs.current[index] = element;
            }}
            type={
              privacyMode
                ? "password"
                : "text"
            }
            inputMode="numeric"
            autoComplete={
              index === 0
                ? "one-time-code"
                : "off"
            }
            autoCapitalize="none"
            spellCheck={false}
            pattern="[0-9]*"
            value={digit}
            disabled={disabled}
            aria-label={
              `Verification code digit ${index + 1}`
            }
            aria-invalid={invalid}
            aria-describedby={
              error
                ? "verification-code-error"
                : "verification-code-help"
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
              invalid
                ? "!border-red-500"
                : digit
                  ? "!border-gold/60"
                  : ""
            }`}
          />
        ))}
      </div>

      {/* OTP COMPLETION INDICATOR */}

      <div className="mt-4 flex items-center gap-1.5">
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
          id="verification-code-help"
          className="app-muted flex items-center gap-2 text-[11px] leading-relaxed"
        >
          <ClipboardPaste
            size={14}
            className="shrink-0"
          />

          Enter or paste your code.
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
          id="verification-code-error"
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
// 08. VERIFICATION PROGRESS
// ==========================================

function VerificationProgress({
  emailVerified,
  completed,
}) {
  const steps = [
    {
      label: "Email",
      icon: Mail,
      done: emailVerified,
    },
    {
      label: "Verification",
      icon: ShieldCheck,
      done: emailVerified,
    },
    {
      label: "Account",
      icon: CheckCircle2,
      done: completed,
    },
  ];

  return (
    <ol
      aria-label="Email verification progress"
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
// 09. MAIN EMAIL VERIFICATION PAGE
// ==========================================

export default function VerifyEmailPage() {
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

  const [email, setEmail] =
    useState("");

  const [digits, setDigits] =
    useState(createEmptyCode);

  const [emailError, setEmailError] =
    useState("");

  const [codeError, setCodeError] =
    useState("");

  const [localError, setLocalError] =
    useState("");

  const [notice, setNotice] =
    useState("");

  const [operation, setOperation] =
    useState(null);

  const [cooldownUntil, setCooldownUntil] =
    useState(0);

  const [remainingSeconds, setRemainingSeconds] =
    useState(0);

  const mounted = useRef(false);
  const operationLock = useRef(false);
  const emailInputRef = useRef(null);
  const successHeadingRef = useRef(null);

  // ========================================
  // 10. VERIFIED ACCOUNT INFORMATION
  // ========================================

  const accountEmail =
    auth.hasVerifiedIdentity
      ? auth.user?.email ?? ""
      : "";

  // ========================================
  // 11. PAGE LIFECYCLE
  // ========================================

  useEffect(() => {
    mounted.current = true;

    function clearSensitiveCode() {
      setDigits(createEmptyCode());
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
  // 12. ACCOUNT CHANGE PROTECTION
  // ========================================

  useEffect(() => {
    setEmail(accountEmail);
    setDigits(createEmptyCode());
    setEmailError("");
    setCodeError("");
    setLocalError("");
    setNotice("");
  }, [auth.userId, accountEmail]);

  // ========================================
  // 13. RESEND COUNTDOWN ENGINE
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

    document.addEventListener(
      "visibilitychange",
      updateCountdown
    );

    return () => {
      window.clearInterval(timer);

      document.removeEventListener(
        "visibilitychange",
        updateCountdown
      );
    };
  }, [cooldownUntil]);

  // ========================================
  // 14. DERIVED SECURITY STATE
  // ========================================

  const verificationReady =
    VERIFICATION_CONFIG.verificationEnabled &&
    VERIFICATION_CONFIG.emailTemplateReady &&
    VERIFICATION_CONFIG.callbackReady;

  const busy =
    Boolean(operation) ||
    auth.loading ||
    auth.isBusy ||
    auth.isVerifying;

  const emailVerified =
    auth.hasVerifiedIdentity &&
    auth.emailVerified === true;

  const completed =
    auth.ready &&
    emailVerified &&
    auth.canAccessAccount &&
    !auth.requiresMfa &&
    !auth.recoveryMode;

  const token = digits.join("");

  const codeComplete =
    digits.every(
      (digit) => /^\d$/.test(digit)
    ) &&
    token.length ===
      VERIFICATION_CONFIG.codeLength;

  const formDisabled =
    busy ||
    !auth.ready ||
    !auth.configured ||
    !auth.online ||
    auth.requiresMfa ||
    auth.recoveryMode ||
    emailVerified ||
    (
      auth.hasVerifiedIdentity &&
      !accountEmail
    );

  const cooldownActive =
    remainingSeconds > 0;

  const canVerify =
    verificationReady &&
    !formDisabled &&
    codeComplete;

  const canResend =
    verificationReady &&
    !formDisabled &&
    !cooldownActive;

  const displayedEmail =
    preferences.privacyMode
      ? "••••••"
      : maskEmail(accountEmail || email);

  useEffect(() => {
    if (completed) {
      successHeadingRef.current?.focus();
    }
  }, [completed]);

  // ========================================
  // 15. INPUT MANAGEMENT
  // ========================================

  function handleEmailChange(event) {
    setEmail(event.target.value);
    setDigits(createEmptyCode());
    setEmailError("");
    setCodeError("");
    setLocalError("");
    setNotice("");
  }

  function handleCodeChange(next) {
    setDigits(next);
    setCodeError("");
    setLocalError("");
  }

  function getValidatedEmail() {
    const validation =
      auth.validateEmail(
        accountEmail || email
      );

    if (!validation.valid) {
      setEmailError(
        validation.error ??
        "Enter a valid email address."
      );

      emailInputRef.current?.focus();

      void feedback("error");

      return null;
    }

    return validation.value;
  }

  // ========================================
  // 16. START RESEND COOLDOWN
  // ========================================

  function startCooldown() {
    const seconds =
      VERIFICATION_CONFIG
        .resendCooldownSeconds;

    setCooldownUntil(
      Date.now() + seconds * 1000
    );

    setRemainingSeconds(seconds);
  }

  // ========================================
  // 17. SECURE OTP VERIFICATION
  // ========================================

  async function handleVerify(event) {
    event.preventDefault();

    if (
      operationLock.current ||
      formDisabled ||
      !verificationReady
    ) {
      return;
    }

    setLocalError("");
    setNotice("");
    setEmailError("");
    setCodeError("");

    const validatedEmail =
      getValidatedEmail();

    if (!validatedEmail) return;

    if (!codeComplete) {
      setCodeError(
        "Enter the complete verification code."
      );

      void feedback("error");

      return;
    }

    operationLock.current = true;
    setOperation("verify");

    try {
      auth.clearError();

      const result =
        await auth.verifyEmail({
          email: validatedEmail,
          token,
        });

      if (!mounted.current) return;

      setDigits(createEmptyCode());

      if (!result?.success) {
        setCodeError(
          "The verification code is invalid, expired or could not be verified."
        );

        return;
      }

      // OTP response alone does not prove
      // that account access is authorized.
      // AuthContext must confirm identity.

      setNotice(
        "Verification request completed. Checking your account status."
      );

    } catch {
      if (mounted.current) {
        setDigits(createEmptyCode());

        setLocalError(
          "Verification is temporarily unavailable. Please try again."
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
  // 18. RESEND VERIFICATION EMAIL
  // ========================================

  async function handleResend() {
    if (
      operationLock.current ||
      !canResend ||
      Date.now() < cooldownUntil
    ) {
      return;
    }

    setLocalError("");
    setNotice("");
    setEmailError("");
    setCodeError("");

    const validatedEmail =
      getValidatedEmail();

    if (!validatedEmail) return;

    operationLock.current = true;
    setOperation("resend");

    startCooldown();
    setDigits(createEmptyCode());

    try {
      auth.clearError();

      const result =
        await auth.resendVerification({
          email: validatedEmail,
        });

      if (!mounted.current) return;

      if (!result?.success) {
        setLocalError(
          "Unable to request another verification email. Please wait and try again."
        );

        return;
      }

      setNotice(
        "If your account is eligible, verification instructions will be sent to your email."
      );

    } catch {
      if (mounted.current) {
        setLocalError(
          "The email service is temporarily unavailable."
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
  // 19. REFRESH ACCOUNT STATUS
  // ========================================

  async function handleRefresh() {
    if (
      operationLock.current ||
      busy ||
      !auth.online ||
      !auth.configured
    ) {
      return;
    }

    operationLock.current = true;
    setOperation("refresh");
    setLocalError("");

    try {
      await auth.synchronizeAuth({
        force: true,
      });

    } catch {
      if (mounted.current) {
        setLocalError(
          "Unable to refresh account status."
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
  // 20. SIGN OUT CURRENT ACCOUNT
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

    try {
      const result = await auth.logout();

      if (!mounted.current) return;

      if (!result?.success) {
        setLocalError(
          "Unable to sign out. Please try again."
        );

        return;
      }

      setEmail("");
      setDigits(createEmptyCode());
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
  // 21. PREMIUM PAGE INTERFACE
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
        <VerificationBackground />

        <div className="relative z-10 mx-auto max-w-6xl">

          {/* TOP NAVIGATION */}

          <header className="mb-8 flex items-center justify-between gap-3">
            <Link
              href="/login"
              onClick={() => {
                setDigits(createEmptyCode());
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
                  void feedback("click");
                  toggleTheme();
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
                duration: animationsEnabled
                  ? 0.35
                  : 0,
              }}
              className="hidden space-y-8 px-6 lg:block"
            >
              <BrandLogo />

              <div className="space-y-4 text-center">
                <div
                  className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium"
                  style={{
                    color: "var(--app-accent)",
                    borderColor: "var(--app-gold-border)",
                    background: "var(--app-highlight)",
                  }}
                >
                  <Sparkles size={14} />
                  ACCOUNT SECURITY CENTER
                </div>

                <h1 className="text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
                  Verify your{" "}
                  <span className="gold-text">
                    email address.
                  </span>
                </h1>

                <p className="app-muted mx-auto max-w-md text-sm leading-7">
                  Confirm ownership of your email
                  address to continue setting up
                  your SPL Tradex Pro account.
                </p>
              </div>

              <div className="premium-card space-y-6 rounded-3xl p-6">
                <SecurityItem
                  icon={MailCheck}
                  title="Email ownership"
                  description="Confirm access to your registered email address."
                />

                <SecurityItem
                  icon={ShieldCheck}
                  title="Account verification"
                  description="Verification codes are validated by Supabase authentication."
                />

                <SecurityItem
                  icon={LockKeyhole}
                  title="Verification privacy"
                  description="Your one-time verification code is never saved in local application preferences."
                />
              </div>
            </motion.section>

            {/* PREMIUM VERIFICATION CARD */}

            <motion.section
              initial={
                animationsEnabled
                  ? { opacity: 0, y: 16 }
                  : false
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: animationsEnabled
                  ? 0.35
                  : 0,
              }}
              className="mx-auto w-full max-w-[500px]"
            >
              <div className="mb-8 lg:hidden">
                <BrandLogo />
              </div>

              <div
                className="premium-card relative overflow-hidden rounded-[30px] border p-6 backdrop-blur-2xl sm:p-9"
                style={{
                  borderColor: "var(--app-gold-border)",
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

                <VerificationProgress
                  emailVerified={emailVerified}
                  completed={completed}
                />

                {/* SERVICE STATUS */}

                <div className="space-y-3">
                  {!verificationReady &&
                    !emailVerified && (
                      <StatusMessage
                        icon={ShieldAlert}
                        title="Verification integration pending"
                      >
                        Email OTP verification is not
                        enabled yet. Email templates
                        and authentication configuration
                        must be completed first.
                      </StatusMessage>
                    )}

                  {auth.ready &&
                    !auth.configured && (
                      <StatusMessage title="Authentication unavailable">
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

                  {notice && !completed && (
                    <StatusMessage
                      icon={Mail}
                      title="Verification update"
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

                  {/* VERIFIED ACCOUNT SUCCESS */}

                  {completed ? (
                    <motion.div
                      key="verification-success"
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
                        duration: animationsEnabled
                          ? 0.3
                          : 0,
                      }}
                      className="mt-7 space-y-6 text-center"
                    >
                      <div className="flex justify-center">
                        <SecurityIcon
                          icon={MailCheck}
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
                          Email verified
                        </h2>

                        <p className="app-muted mt-3 text-sm leading-relaxed">
                          Your email address has been
                          verified by the authentication
                          provider.
                        </p>

                        <p
                          className="mt-3 break-all text-sm font-semibold"
                          style={{
                            color: "var(--app-accent)",
                          }}
                        >
                          {displayedEmail}
                        </p>
                      </div>

                      <div className="space-y-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-left">
                        <div className="flex items-center gap-3 text-sm text-emerald-500">
                          <CheckCircle2 size={18} />
                          Email ownership verified
                        </div>

                        <div className="flex items-center gap-3 text-sm text-emerald-500">
                          <CheckCircle2 size={18} />
                          Account session recognized
                        </div>

                        <p className="app-muted text-[11px] leading-relaxed">
                          Email verification does not
                          establish KYC approval or
                          financial trading eligibility.
                        </p>
                      </div>

                      <Link
                        href="/"
                        onClick={() => {
                          void feedback("navigation");
                        }}
                        className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
                      >
                        Continue to dashboard
                        <ArrowRight size={19} />
                      </Link>
                    </motion.div>

                  ) : !auth.ready ||
                    auth.isVerifying ? (

                    /* SESSION VERIFICATION */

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
                        Checking account status
                      </h2>

                      <p className="app-muted text-sm">
                        Verifying your authentication
                        session...
                      </p>
                    </motion.div>

                  ) : auth.requiresMfa ? (

                    /* MFA REQUIRED */

                    <motion.div
                      key="mfa-required"
                      className="mt-7 space-y-5 text-center"
                    >
                      <div className="flex justify-center">
                        <SecurityIcon
                          icon={Fingerprint}
                          large
                        />
                      </div>

                      <h2 className="text-2xl font-semibold">
                        Additional verification required
                      </h2>

                      <p className="app-muted text-sm leading-relaxed">
                        Complete multi-factor
                        authentication before
                        continuing.
                      </p>

                      <Link
                        href={
                          VERIFICATION_CONFIG.mfaPageReady
                            ? "/auth/mfa"
                            : "/login"
                        }
                        className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
                      >
                        Continue verification
                        <ArrowRight size={18} />
                      </Link>
                    </motion.div>

                  ) : auth.recoveryMode ? (

                    /* PASSWORD RECOVERY SESSION */

                    <motion.div
                      key="recovery-session"
                      className="mt-7 space-y-5 text-center"
                    >
                      <div className="flex justify-center">
                        <SecurityIcon
                          icon={LockKeyhole}
                          large
                        />
                      </div>

                      <h2 className="text-2xl font-semibold">
                        Password recovery session
                      </h2>

                      <p className="app-muted text-sm leading-relaxed">
                        Continue your password
                        recovery process before
                        accessing your account.
                      </p>

                      <Link
                        href={
                          VERIFICATION_CONFIG.resetPasswordReady
                            ? "/reset-password"
                            : "/login"
                        }
                        className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
                      >
                        Continue recovery
                        <ArrowRight size={18} />
                      </Link>
                    </motion.div>

                  ) : emailVerified ? (

                    /* VERIFIED EMAIL — ACCESS PENDING */

                    <motion.div
                      key="access-pending"
                      className="mt-7 space-y-5 text-center"
                    >
                      <div className="flex justify-center">
                        <SecurityIcon
                          icon={ShieldCheck}
                          large
                        />
                      </div>

                      <h2 className="text-2xl font-semibold">
                        Account access pending
                      </h2>

                      <p className="app-muted text-sm leading-relaxed">
                        Your email is verified, but
                        account access has not yet
                        been confirmed.
                      </p>

                      <button
                        type="button"
                        disabled={
                          busy ||
                          !auth.online ||
                          !auth.configured
                        }
                        onClick={handleRefresh}
                        className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:opacity-50"
                      >
                        <RefreshCw size={17} />
                        Refresh account status
                      </button>
                    </motion.div>

                  ) : (

                    /* EMAIL VERIFICATION FORM */

                    <motion.div
                      key="verification-form"
                      initial={
                        animationsEnabled
                          ? { opacity: 0, y: 8 }
                          : false
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{
                        duration: animationsEnabled
                          ? 0.2
                          : 0,
                      }}
                      className="mt-7"
                    >
                      <div className="mb-7 space-y-4">
                        <SecurityIcon icon={MailCheck} />

                        <h2 className="text-3xl font-semibold tracking-tight">
                          Verify your email
                        </h2>

                        <p className="app-muted text-sm leading-relaxed">
                          Enter the six-digit
                          verification code from
                          your registered email.
                        </p>
                      </div>

                      <form
                        onSubmit={handleVerify}
                        noValidate
                        aria-busy={busy}
                        className="space-y-6"
                      >

                        {/* REGISTERED EMAIL */}

                        {accountEmail ? (
                          <div
                            className="flex items-center gap-3 rounded-2xl border p-4"
                            style={{
                              background:
                                "var(--app-highlight)",

                              borderColor:
                                "var(--app-gold-border)",
                            }}
                          >
                            <Mail
                              size={20}
                              className="shrink-0 text-gold"
                            />

                            <div className="min-w-0">
                              <p className="app-muted text-[11px]">
                                Registered email
                              </p>

                              <p className="mt-1 break-all text-sm font-semibold">
                                {displayedEmail}
                              </p>
                            </div>
                          </div>

                        ) : (
                          <div className="space-y-2">
                            <label
                              htmlFor="verification-email"
                              className="app-label text-sm font-medium"
                            >
                              Email address
                            </label>

                            <div className="relative flex items-center">
                              <Mail
                                size={19}
                                className="pointer-events-none absolute left-4 text-gold"
                                aria-hidden="true"
                              />

                              <input
                                ref={emailInputRef}
                                id="verification-email"
                                name="email"
                                type="email"
                                inputMode="email"
                                autoComplete="email"
                                autoCapitalize="none"
                                spellCheck={false}
                                value={email}
                                maxLength={
                                  VERIFICATION_CONFIG.maximumEmailLength
                                }
                                onChange={handleEmailChange}
                                disabled={formDisabled}
                                required
                                placeholder="Enter registered email"
                                aria-invalid={
                                  Boolean(emailError)
                                }
                                aria-describedby={
                                  emailError
                                    ? "verification-email-error"
                                    : undefined
                                }
                                className={`app-input min-h-[58px] w-full rounded-2xl pl-12 pr-4 ${
                                  emailError
                                    ? "!border-red-500"
                                    : ""
                                }`}
                              />
                            </div>

                            {emailError && (
                              <p
                                id="verification-email-error"
                                role="alert"
                                className="app-field-error text-xs"
                              >
                                {emailError}
                              </p>
                            )}
                          </div>
                        )}

                        {/* PREMIUM OTP INPUT */}

                        <VerificationCodeInput
                          digits={digits}
                          onChange={handleCodeChange}
                          disabled={formDisabled}
                          invalid={Boolean(codeError)}
                          error={codeError}
                          privacyMode={
                            preferences.privacyMode
                          }
                        />

                        {/* VERIFY BUTTON */}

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

                              Verifying email...
                            </>
                          ) : (
                            <>
                              Verify email
                              <ShieldCheck size={20} />
                            </>
                          )}
                        </motion.button>

                        {/* RESEND VERIFICATION */}

                        <div className="space-y-3 text-center">
                          <p className="app-muted text-xs">
                            Didn't receive the code?
                          </p>

                          <button
                            type="button"
                            disabled={!canResend}
                            onClick={handleResend}
                            className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {operation === "resend" ? (
                              <>
                                <LoaderCircle
                                  size={18}
                                  className="motion-safe:animate-spin"
                                />

                                Requesting email...
                              </>
                            ) : cooldownActive ? (
                              <>
                                <Clock3 size={18} />

                                Resend in{" "}
                                {remainingSeconds}s
                              </>
                            ) : (
                              <>
                                <RefreshCw size={18} />

                                Resend verification code
                              </>
                            )}
                          </button>

                          {cooldownActive && (
                            <div
                              role="progressbar"
                              aria-label="Resend cooldown"
                              aria-valuemin={0}
                              aria-valuemax={
                                VERIFICATION_CONFIG.resendCooldownSeconds
                              }
                              aria-valuenow={
                                remainingSeconds
                              }
                              className="h-1 overflow-hidden rounded-full"
                              style={{
                                background:
                                  "var(--app-border)",
                              }}
                            >
                              <motion.div
                                initial={false}
                                animate={{
                                  width:
                                    `${
                                      remainingSeconds /
                                      VERIFICATION_CONFIG.resendCooldownSeconds *
                                      100
                                    }%`,
                                }}
                                transition={{
                                  duration:
                                    animationsEnabled
                                      ? 0.3
                                      : 0,
                                }}
                                className="h-full rounded-full"
                                style={{
                                  background:
                                    "var(--app-accent)",
                                }}
                              />
                            </div>
                          )}

                          <p className="app-muted text-[11px] leading-relaxed">
                            Check your inbox, spam
                            and junk folders.
                          </p>
                        </div>
                      </form>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* ACCOUNT ACTIONS */}

                {!completed && (
                  <div className="mt-6 space-y-3">
                    <button
                      type="button"
                      disabled={
                        busy ||
                        !auth.online ||
                        !auth.configured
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
                        ? "Checking account..."
                        : "Check verification status"}
                    </button>

                    {auth.hasVerifiedIdentity && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleSignOut}
                        className="glass-button flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-xs disabled:opacity-50"
                      >
                        {operation === "logout" ? (
                          <LoaderCircle
                            size={16}
                            className="motion-safe:animate-spin"
                          />
                        ) : (
                          <LogOut size={16} />
                        )}

                        {operation === "logout"
                          ? "Signing out..."
                          : "Sign out and use another account"}
                      </button>
                    )}
                  </div>
                )}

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
                      setDigits(createEmptyCode());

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
                    background: "var(--app-highlight)",
                    borderColor: "var(--app-gold-border)",
                  }}
                >
                  <ShieldCheck
                    size={19}
                    className="shrink-0 text-gold"
                  />

                  <p className="app-muted text-[11px] leading-relaxed">
                    Never share your verification
                    code with anyone. SPL Tradex Pro
                    will not ask you to disclose
                    your one-time code.
                  </p>
                </div>
              </div>

              {/* PAGE FOOTER */}

              <footer className="mt-6 space-y-3 text-center">
                <p className="text-xs tracking-[0.2em] text-gold">
                  ACCOUNT SECURITY CENTER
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
// PREMIUM EMAIL VERIFICATION CENTER V2
// ==========================================

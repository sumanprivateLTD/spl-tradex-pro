
"use client";

// ==========================================
// SPL TRADEX PRO
// EMAIL VERIFICATION CENTER V3.0
// SUPABASE OTP ACTIVATED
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
  ArrowRight,
  Mail,
  MailCheck,
  ShieldCheck,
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
  Fingerprint,
  LogOut,
  ChartCandlestick,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. CONFIGURATION
// ==========================================

const VERIFICATION_CONFIG = Object.freeze({
  version: 3,

  callbackReady: true,
  mfaPageReady: true,
  resetPasswordReady: true,

  verificationEnabled: true,
  emailTemplateReady: true,

  codeLength: 6,
  maximumEmailLength: 254,
  resendCooldownSeconds: 60,
  otpExpirationSeconds: 600,
});

function createEmptyCode() {
  return Array(
    VERIFICATION_CONFIG.codeLength
  ).fill("");
}

function maskEmail(value) {
  const email = String(value || "");

  const index = email.lastIndexOf("@");

  if (index <= 0) {
    return "••••••";
  }

  return (
    email.slice(0, 1) +
    "••••" +
    email.slice(index)
  );
}

// ==========================================
// 02. PREMIUM BACKGROUND
// ==========================================

function VerificationBackground({ dark }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden"
      style={{
        background: dark
          ? "linear-gradient(145deg,#08090b,#11100d,#08090b)"
          : "linear-gradient(145deg,#ffffff,#f6f0e3,#f7f8fa)",
      }}
    >
      <div
        className="absolute -left-32 -top-32 size-[420px] rounded-full blur-[120px]"
        style={{
          background: "rgba(212,175,55,0.10)",
        }}
      />

      <div
        className="absolute -bottom-40 -right-32 size-[450px] rounded-full blur-[140px]"
        style={{
          background: "rgba(212,175,55,0.08)",
        }}
      />

      <div
        className="absolute inset-0"
        style={{
          opacity: 0.025,

          backgroundImage:
            "linear-gradient(#b99543 1px,transparent 1px),linear-gradient(90deg,#b99543 1px,transparent 1px)",

          backgroundSize: "48px 48px",
        }}
      />
    </div>
  );
}

// ==========================================
// 03. PREMIUM BRAND
// ==========================================

function VerificationBrand({ gold }) {
  return (
    <div className="space-y-4 text-center">
      <div
        className="mx-auto flex size-[76px] items-center justify-center rounded-[24px] border"
        style={{
          background:
            "linear-gradient(145deg,#fff0ae,#d4af37,#94651d)",

          borderColor: "#e8c878",

          boxShadow:
            "0 12px 40px rgba(212,175,55,0.20)",
        }}
      >
        <ChartCandlestick
          size={38}
          color="#17130b"
          strokeWidth={2}
        />
      </div>

      <h1
        className="text-2xl font-bold tracking-wide sm:text-3xl"
        style={{ color: gold }}
      >
        SPL TRADEX PRO
      </h1>

      <p className="app-muted text-[10px] uppercase tracking-[0.20em]">
        Professional Global Market Terminal
      </p>
    </div>
  );
}

// ==========================================
// 04. STATUS MESSAGE
// ==========================================

function StatusMessage({
  children,
  type = "error",
}) {
  const success = type === "success";

  const Icon = success
    ? CheckCircle2
    : AlertCircle;

  const color = success
    ? "#10b981"
    : "#ef4444";

  return (
    <div
      role={success ? "status" : "alert"}
      className="flex items-start gap-3 rounded-2xl border p-4"
      style={{
        color,

        background: success
          ? "rgba(16,185,129,0.07)"
          : "rgba(239,68,68,0.07)",

        borderColor: success
          ? "rgba(16,185,129,0.25)"
          : "rgba(239,68,68,0.25)",
      }}
    >
      <Icon
        size={19}
        className="mt-0.5 shrink-0"
      />

      <p className="text-xs leading-relaxed">
        {children}
      </p>
    </div>
  );
}

// ==========================================
// 05. ADVANCED SIX-DIGIT OTP INPUT
// ==========================================

function VerificationCodeInput({
  digits,
  onChange,
  disabled,
  privacyMode,
  gold,
  dark,
}) {
  const inputs = useRef([]);

  function focusInput(index) {
    inputs.current[index]?.focus();
    inputs.current[index]?.select();
  }

  function insertDigits(index, value) {
    if (disabled) return;

    const raw = String(value || "");

    if (!raw) {
      const next = [...digits];

      next[index] = "";

      onChange(next);

      return;
    }

    const numbers = raw.replace(/[\s-]/g, "");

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
      className="min-w-0 space-y-3"
    >
      <legend className="mb-3 text-sm font-medium">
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
            aria-label={
              `Verification digit ${index + 1}`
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
            className="h-14 min-w-0 w-full rounded-xl border text-center text-xl font-semibold tabular-nums outline-none disabled:opacity-50 sm:h-16"
            style={{
              background: dark
                ? "#101113"
                : "#ffffff",

              color: gold,

              borderColor: digit
                ? gold
                : `${gold}35`,
            }}
          />
        ))}
      </div>

      <div className="flex gap-1.5">
        {digits.map((digit, index) => (
          <div
            key={index}
            className="h-1 flex-1 rounded-full"
            style={{
              background: digit
                ? gold
                : `${gold}20`,
            }}
          />
        ))}
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="app-muted text-[11px]">
          Enter or paste your six-digit code.
        </p>

        <span
          aria-live="polite"
          className="app-muted text-xs tabular-nums"
        >
          {filledCount}/{digits.length}
        </span>
      </div>
    </fieldset>
  );
}

// ==========================================
// 06. VERIFICATION PROGRESS
// ==========================================

function VerificationProgress({
  gold,
  verified,
  completed,
}) {
  const steps = [
    {
      label: "Email",
      icon: Mail,
      done: verified,
    },
    {
      label: "Verification",
      icon: ShieldCheck,
      done: verified,
    },
    {
      label: "Account",
      icon: CheckCircle2,
      done: completed,
    },
  ];

  return (
    <div className="flex items-start">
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
                className="flex size-11 items-center justify-center rounded-xl border"
                style={{
                  color: step.done
                    ? "#10b981"
                    : gold,

                  background: `${gold}08`,

                  borderColor: `${gold}35`,
                }}
              >
                <Icon size={20} />
              </div>

              <span className="app-muted text-[10px]">
                {step.label}
              </span>
            </div>

            {index < steps.length - 1 && (
              <div
                className="mt-5 h-px w-5"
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
// 07. MAIN VERIFICATION PAGE
// ==========================================

export default function VerifyEmailPage() {
  const auth = useAuth();

  const {
    preferences,
    animationsEnabled,
    toggleTheme,
    setSound,
    feedback,
  } = useAppPreferences();

  const [email, setEmail] = useState("");

  const [digits, setDigits] =
    useState(createEmptyCode);

  const [error, setError] = useState("");

  const [notice, setNotice] = useState("");

  const [operation, setOperation] =
    useState(null);

  const [cooldownUntil, setCooldownUntil] =
    useState(0);

  const [remainingSeconds, setRemainingSeconds] =
    useState(0);

  const mounted = useRef(false);

  const operationLock = useRef(false);

  const dark = preferences.theme === "dark";

  const gold = dark
    ? "#efc872"
    : "#94651d";

  const accountEmail =
    auth.hasVerifiedIdentity
      ? auth.user?.email || ""
      : "";

  const emailVerified = Boolean(
    auth.hasVerifiedIdentity &&
    auth.emailVerified === true
  );

  const completed = Boolean(
    auth.ready &&
    auth.isAuthenticated &&
    emailVerified &&
    auth.canAccessAccount &&
    !auth.requiresMfa &&
    !auth.requiresEmailVerification &&
    !auth.recoveryMode
  );

  const busy = Boolean(
    operation ||
    auth.loading ||
    auth.isBusy ||
    auth.isVerifying
  );

  const verificationReady = Boolean(
    VERIFICATION_CONFIG.verificationEnabled &&
    VERIFICATION_CONFIG.emailTemplateReady &&
    VERIFICATION_CONFIG.callbackReady
  );

  const formDisabled = Boolean(
    busy ||
    !verificationReady ||
    !auth.ready ||
    !auth.configured ||
    !auth.online ||
    auth.requiresMfa ||
    auth.recoveryMode ||
    emailVerified ||
    (
      auth.hasVerifiedIdentity &&
      !accountEmail
    )
  );

  const token = digits.join("");

  const codeComplete =
    /^\d{6}$/.test(token);

  const cooldownActive =
    cooldownUntil > 0 &&
    remainingSeconds > 0;

  // ========================================
  // 08. COMPONENT LIFECYCLE
  // ========================================

  useEffect(() => {
    mounted.current = true;

    function clearSensitiveCode() {
      setDigits(createEmptyCode());
    }

    window.addEventListener(
      "pagehide",
      clearSensitiveCode
    );

    return () => {
      mounted.current = false;

      window.removeEventListener(
        "pagehide",
        clearSensitiveCode
      );
    };
  }, []);

  // ========================================
  // 09. ACCOUNT CHANGE PROTECTION
  // ========================================

  useEffect(() => {
    setEmail(accountEmail);

    setDigits(createEmptyCode());

    setError("");

    setNotice("");
  }, [auth.userId, accountEmail]);

  // ========================================
  // 10. RESEND COUNTDOWN
  // ========================================

  useEffect(() => {
    if (!cooldownUntil) return;

    function updateCountdown() {
      const seconds = Math.max(
        0,
        Math.ceil(
          (cooldownUntil - Date.now()) / 1000
        )
      );

      setRemainingSeconds(seconds);

      if (seconds === 0) {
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
  // 11. EMAIL VALIDATION
  // ========================================

  function getValidatedEmail() {
    const validation = auth.validateEmail(
      accountEmail || email
    );

    if (!validation?.valid) {
      setError(
        "Please enter a valid registered email address."
      );

      void feedback("error");

      return null;
    }

    return validation.value;
  }

  // ========================================
  // 12. VERIFY EMAIL OTP
  // ========================================

  async function handleVerify(event) {
    event.preventDefault();

    if (
      operationLock.current ||
      formDisabled
    ) {
      return;
    }

    setError("");
    setNotice("");

    const validatedEmail =
      getValidatedEmail();

    if (!validatedEmail) return;

    if (!codeComplete) {
      setError(
        "Please enter the complete six-digit verification code."
      );

      void feedback("error");

      return;
    }

    operationLock.current = true;

    setOperation("verify");

    try {
      auth.clearError();

      const result = await auth.verifyEmail({
        email: validatedEmail,
        token,
      });

      if (!mounted.current) return;

      setDigits(createEmptyCode());

      if (!result?.success) {
        setError(
          "The verification code is invalid or expired. Please try again or request a new code."
        );

        void feedback("error");

        return;
      }

      await auth.synchronizeAuth({
        force: true,
      });

      if (!mounted.current) return;

      setNotice(
        "Verification request completed. Checking your account status."
      );

      void feedback("success");
    } catch {
      if (mounted.current) {
        setDigits(createEmptyCode());

        setError(
          "Unable to verify your email. Please try again."
        );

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
  // 13. RESEND OTP
  // ========================================

  async function handleResend() {
    if (
      operationLock.current ||
      formDisabled ||
      Date.now() < cooldownUntil
    ) {
      return;
    }

    setError("");
    setNotice("");

    const validatedEmail =
      getValidatedEmail();

    if (!validatedEmail) return;

    operationLock.current = true;

    setOperation("resend");

    setDigits(createEmptyCode());

    const seconds =
      VERIFICATION_CONFIG.resendCooldownSeconds;

    setRemainingSeconds(seconds);

    setCooldownUntil(
      Date.now() + seconds * 1000
    );

    try {
      auth.clearError();

      const result =
        await auth.resendVerification({
          email: validatedEmail,
        });

      if (!mounted.current) return;

      if (!result?.success) {
        setError(
          "Unable to request a new code. Please wait and try again."
        );

        void feedback("error");

        return;
      }

      setNotice(
        "If your account is eligible, a new verification code will be sent to your email. Check your inbox and spam folder."
      );

      void feedback("success");
    } catch {
      if (mounted.current) {
        setError(
          "Unable to request verification email. Please try again later."
        );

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
  // 14. REFRESH ACCOUNT STATUS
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

    setOperation("refresh");

    setError("");
    setNotice("");

    try {
      await auth.synchronizeAuth({
        force: true,
      });
    } catch {
      if (mounted.current) {
        setError(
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
  // 15. SIGN OUT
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

    setDigits(createEmptyCode());

    setError("");
    setNotice("");

    try {
      const result = await auth.logout();

      if (!mounted.current) return;

      if (result?.success === false) {
        setError(
          "Unable to sign out. Please try again."
        );

        return;
      }

      setEmail("");
    } catch {
      if (mounted.current) {
        setError(
          "Unable to sign out. Please try again."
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
  // 16. VERIFICATION SUCCESS
  // ========================================

  function renderSuccess() {
    return (
      <div className="space-y-5 text-center">
        <div
          className="mx-auto flex size-24 items-center justify-center rounded-[30px] border"
          style={{
            background: "rgba(16,185,129,0.08)",

            borderColor: "rgba(16,185,129,0.25)",
          }}
        >
          <CheckCircle2
            size={46}
            className="text-emerald-500"
          />
        </div>

        <h2 className="text-2xl font-semibold">
          Email successfully verified
        </h2>

        <p className="app-muted text-sm leading-relaxed">
          Your email and account session have
          been verified successfully.
        </p>

        <Link
          href="/"
          className="gold-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl font-semibold"
        >
          Continue to dashboard

          <ArrowRight size={19} />
        </Link>
      </div>
    );
  }

  // ========================================
  // 17. SECURITY ACTION REQUIRED
  // ========================================

  function renderRequiredAction({
    icon: Icon,
    title,
    description,
    href,
    buttonLabel,
  }) {
    return (
      <div className="space-y-5 text-center">
        <Icon
          size={44}
          className="mx-auto"
          style={{ color: gold }}
        />

        <h2 className="text-xl font-semibold">
          {title}
        </h2>

        <p className="app-muted text-sm leading-relaxed">
          {description}
        </p>

        <Link
          href={href}
          className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
        >
          {buttonLabel}

          <ArrowRight size={18} />
        </Link>
      </div>
    );
  }

  // ========================================
  // 18. VERIFICATION FORM
  // ========================================

  function renderVerificationForm() {
    return (
      <form
        onSubmit={handleVerify}
        noValidate
        aria-busy={busy}
        className="space-y-6"
      >
        <div className="space-y-3">
          <div
            className="flex size-12 items-center justify-center rounded-2xl border"
            style={{
              background: `${gold}08`,

              borderColor: `${gold}35`,

              color: gold,
            }}
          >
            <MailCheck size={24} />
          </div>

          <h2 className="text-3xl font-semibold tracking-tight">
            Verify your email
          </h2>

          <p className="app-muted text-xs leading-relaxed">
            Enter the six-digit verification
            code sent to your registered email.
          </p>
        </div>

        {accountEmail ? (
          <div
            className="flex items-center gap-3 rounded-2xl border p-4"
            style={{
              background: `${gold}08`,

              borderColor: `${gold}35`,
            }}
          >
            <Mail
              size={20}
              style={{ color: gold }}
            />

            <div className="min-w-0">
              <p className="app-muted text-[10px]">
                Registered email
              </p>

              <p className="mt-1 break-all text-sm font-medium">
                {preferences.privacyMode
                  ? "••••••"
                  : maskEmail(accountEmail)}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <label
              htmlFor="verification-email"
              className="text-xs font-medium"
            >
              Registered email address
            </label>

            <div className="relative">
              <Mail
                size={19}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2"
                style={{ color: gold }}
              />

              <input
                id="verification-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                maxLength={
                  VERIFICATION_CONFIG.maximumEmailLength
                }
                disabled={formDisabled}
                required
                placeholder="Enter registered email"
                onChange={(event) => {
                  setEmail(event.target.value);

                  setDigits(createEmptyCode());

                  setError("");

                  setNotice("");
                }}
                className="app-input min-h-14 w-full rounded-2xl !pl-12"
              />
            </div>
          </div>
        )}

        <VerificationCodeInput
          digits={digits}
          onChange={(next) => {
            setDigits(next);

            setError("");
          }}
          disabled={formDisabled}
          privacyMode={preferences.privacyMode}
          gold={gold}
          dark={dark}
        />

        <div
          className="flex items-center gap-2 text-xs"
          style={{ color: gold }}
        >
          <Clock3 size={15} />

          <span>
            Verification code validity: 10 minutes
          </span>
        </div>

        <motion.button
          type="submit"
          disabled={
            formDisabled ||
            !codeComplete
          }
          whileTap={
            animationsEnabled &&
            !formDisabled &&
            codeComplete
              ? { scale: 0.98 }
              : undefined
          }
          className="gold-button flex min-h-[58px] w-full items-center justify-center gap-3 rounded-2xl font-semibold disabled:cursor-not-allowed disabled:opacity-50"
        >
          {operation === "verify" ? (
            <LoaderCircle
              size={20}
              className="motion-safe:animate-spin"
            />
          ) : (
            <ShieldCheck size={20} />
          )}

          {operation === "verify"
            ? "Verifying email..."
            : "Verify email"}
        </motion.button>

        <div className="space-y-3 text-center">
          <p className="app-muted text-xs">
            Didn't receive the code?
          </p>

          <button
            type="button"
            onClick={handleResend}
            disabled={
              formDisabled ||
              cooldownActive
            }
            className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:opacity-50"
          >
            {operation === "resend" ? (
              <LoaderCircle
                size={18}
                className="motion-safe:animate-spin"
              />
            ) : cooldownActive ? (
              <Clock3 size={18} />
            ) : (
              <RefreshCw size={18} />
            )}

            {operation === "resend"
              ? "Requesting email..."
              : cooldownActive
                ? `Resend in ${remainingSeconds}s`
                : "Resend verification code"}
          </button>

          {cooldownActive && (
            <div
              className="h-1 overflow-hidden rounded-full"
              style={{
                background: `${gold}20`,
              }}
            >
              <motion.div
                initial={false}
                animate={{
                  width:
                    `${remainingSeconds /
                    VERIFICATION_CONFIG.resendCooldownSeconds *
                    100}%`,
                }}
                transition={{
                  duration:
                    animationsEnabled ? 0.3 : 0,
                }}
                className="h-full rounded-full"
                style={{
                  background: gold,
                }}
              />
            </div>
          )}

          <p className="app-muted text-[11px]">
            Check your inbox, spam and junk folders.
          </p>
        </div>
      </form>
    );
  }

  // ========================================
  // 19. SECURE CONTENT ROUTING
  // ========================================

  function renderContent() {
    if (
      !auth.ready ||
      auth.isInitializing
    ) {
      return (
        <div
          role="status"
          className="space-y-4 py-10 text-center"
        >
          <LoaderCircle
            size={36}
            className="mx-auto motion-safe:animate-spin"
            style={{ color: gold }}
          />

          <p className="app-muted text-sm">
            Checking secure account session...
          </p>
        </div>
      );
    }

    if (auth.requiresMfa) {
      return renderRequiredAction({
        icon: Fingerprint,

        title:
          "Additional verification required",

        description:
          "Complete multi-factor authentication before accessing your account.",

        href: "/auth/mfa",

        buttonLabel:
          "Continue verification",
      });
    }

    if (auth.recoveryMode) {
      return renderRequiredAction({
        icon: LockKeyhole,

        title:
          "Password recovery session",

        description:
          "Complete your password recovery process before accessing your account.",

        href: "/reset-password",

        buttonLabel:
          "Continue recovery",
      });
    }

    if (completed) {
      return renderSuccess();
    }

    if (emailVerified) {
      return (
        <div className="space-y-4 text-center">
          <ShieldCheck
            size={42}
            className="mx-auto"
            style={{ color: gold }}
          />

          <h2 className="text-xl font-semibold">
            Account access pending
          </h2>

          <p className="app-muted text-sm">
            Your email is verified. Refresh your
            account status to continue.
          </p>
        </div>
      );
    }

    return renderVerificationForm();
  }

  // ========================================
  // 20. PREMIUM PAGE INTERFACE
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
        className="relative isolate flex min-h-[100dvh] w-full items-center justify-center overflow-hidden px-4 py-8 sm:px-6"
        style={{
          color: dark
            ? "#f6f4ef"
            : "#17191f",
        }}
      >
        <VerificationBackground dark={dark} />

        <motion.div
          initial={
            animationsEnabled
              ? { opacity: 0, y: 16 }
              : false
          }
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration:
              animationsEnabled ? 0.35 : 0,
          }}
          className="relative z-10 w-full max-w-[460px] space-y-6"
        >
          <div className="flex justify-end gap-2">
            <button
              type="button"
              aria-label="Toggle theme"
              onClick={() => {
                toggleTheme();

                void feedback("click");
              }}
              className="glass-button flex size-11 items-center justify-center rounded-xl border"
              style={{ color: gold }}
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
              className="glass-button flex size-11 items-center justify-center rounded-xl border"
              style={{ color: gold }}
            >
              {preferences.sound ? (
                <Volume2 size={19} />
              ) : (
                <VolumeX size={19} />
              )}
            </button>
          </div>

          <VerificationBrand gold={gold} />

          <section
            className="relative space-y-6 overflow-hidden rounded-[30px] border p-6 backdrop-blur-xl sm:p-8"
            style={{
              background: dark
                ? "rgba(25,26,29,0.94)"
                : "rgba(255,255,255,0.96)",

              borderColor: `${gold}35`,

              boxShadow: dark
                ? "0 24px 80px rgba(0,0,0,0.45)"
                : "0 24px 80px rgba(148,101,29,0.10)",
            }}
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
                className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-semibold"
                style={{
                  color: gold,

                  background: `${gold}08`,

                  borderColor: `${gold}35`,
                }}
              >
                <ShieldCheck size={13} />

                SECURE EMAIL VERIFICATION
              </span>
            </div>

            <VerificationProgress
              gold={gold}
              verified={emailVerified}
              completed={completed}
            />

            {auth.ready &&
              !auth.configured && (
                <StatusMessage>
                  Authentication service is not
                  configured.
                </StatusMessage>
              )}

            {auth.ready &&
              !auth.online && (
                <StatusMessage>
                  Network connection unavailable.
                  Please reconnect to continue.
                </StatusMessage>
              )}

            {error && (
              <StatusMessage>
                {error}
              </StatusMessage>
            )}

            {notice && (
              <StatusMessage type="success">
                {notice}
              </StatusMessage>
            )}

            {renderContent()}

            {!completed && auth.ready && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={
                    busy ||
                    !auth.configured ||
                    !auth.online
                  }
                  className="glass-button flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-xs disabled:opacity-50"
                >
                  <RefreshCw
                    size={16}
                    className={
                      operation === "refresh"
                        ? "motion-safe:animate-spin"
                        : ""
                    }
                  />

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
                    <LogOut size={16} />

                    {operation === "logout"
                      ? "Signing out..."
                      : "Sign out"}
                  </button>
                )}
              </div>
            )}

            <div
              className="border-t"
              style={{
                borderColor: `${gold}20`,
              }}
            />

            <div className="text-center">
              <Link
                href="/login"
                onClick={() => {
                  setDigits(createEmptyCode());

                  void feedback("navigation");
                }}
                className="inline-flex items-center gap-2 text-sm font-medium"
                style={{ color: gold }}
              >
                <ArrowLeft size={16} />

                Back to sign in
              </Link>
            </div>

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
                Never share your verification
                code with anyone. SPL Tradex Pro
                will never ask you to disclose
                your OTP or password.
              </p>
            </div>
          </section>

          <footer className="space-y-3 text-center">
            <p
              className="text-[10px] font-semibold tracking-[0.18em]"
              style={{ color: gold }}
            >
              SPL TRADEX PRO SECURITY CENTER
            </p>

            <p className="app-muted text-[10px]">
              © {new Date().getFullYear()} SPL Tradex Pro
            </p>
          </footer>
        </motion.div>
      </main>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// EMAIL VERIFICATION CENTER V3.0
// ==========================================

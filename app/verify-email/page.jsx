
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED PREMIUM EMAIL VERIFICATION
// VERSION 1.0
// ==========================================

import {
  useState,
  useEffect,
  useRef,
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
  WifiOff,
  Fingerprint,
  Sparkles,
  LogOut,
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
//
// OTP length must match Supabase settings.
// Enable after configuring email templates.
// ==========================================

const VERIFICATION_CONFIG = Object.freeze({
  verificationEnabled: false,
  emailTemplateReady: false,
  callbackReady: false,
  mfaPageReady: false,

  codeLength: 6,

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
      <div className="absolute -left-32 -top-32 size-96 rounded-full bg-gold/10 blur-[130px]" />

      <div className="absolute -bottom-32 -right-32 size-96 rounded-full bg-gold/10 blur-[130px]" />

      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(#b99543 1px, transparent 1px), linear-gradient(90deg, #b99543 1px, transparent 1px)",

          backgroundSize: "40px 40px",
        }}
      />

      <svg
        viewBox="0 0 600 240"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 w-full opacity-10"
      >
        <path
          d="M0 220 L45 195 L80 210 L120 150 L165 175 L210 110 L255 145 L300 85 L345 110 L390 45 L435 80 L480 30 L525 60 L600 5"
          fill="none"
          stroke="#efc872"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}

// ==========================================
// 03. PREMIUM SECURITY FEATURE
// ==========================================

function SecurityItem({
  icon: Icon,
  title,
  description,
}) {
  return (
    <div className="flex items-center gap-4">

      <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-gold/20 bg-gold/5 text-gold">
        <Icon size={22} />
      </div>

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
// 04. EMAIL MASKING
// ==========================================

function maskEmail(value) {
  const email = String(value ?? "");

  const separator =
    email.lastIndexOf("@");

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
// 05. ADVANCED OTP INPUT
// ==========================================

function VerificationCodeInput({
  digits,
  onChange,
  disabled,
  invalid,
}) {
  const inputs = useRef([]);

  function focusInput(index) {
    inputs.current[index]?.focus();
    inputs.current[index]?.select();
  }

  function insertDigits(index, value) {
    if (disabled) {
      return;
    }

    const numbers =
      String(value).replace(/\D/g, "");

    if (!numbers) {
      const next = [...digits];

      next[index] = "";

      onChange(next);

      return;
    }

    const start =
      numbers.length === digits.length
        ? 0
        : index;

    const next = [...digits];

    const available =
      numbers.slice(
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
    if (disabled) {
      return;
    }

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
  }

  return (
    <fieldset disabled={disabled}>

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
            type="text"
            inputMode="numeric"
            autoComplete={
              index === 0
                ? "one-time-code"
                : "off"
            }
            pattern="[0-9]*"
            value={digit}
            disabled={disabled}
            aria-label={
              `Verification code digit ${index + 1}`
            }
            aria-invalid={invalid}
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
                : ""
            }`}
          />
        ))}

      </div>

      <p className="app-muted mt-3 text-xs leading-relaxed">
        Enter or paste the{" "}
        {digits.length}-digit code from your email.
      </p>

    </fieldset>
  );
}

// ==========================================
// 06. VERIFICATION PROGRESS
// ==========================================

function VerificationProgress({
  completed,
}) {
  const steps = [
    {
      label: "Email",
      icon: Mail,
    },
    {
      label: "Verification",
      icon: ShieldCheck,
    },
    {
      label: "Account",
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="mb-8 flex items-start justify-between">

      {steps.map((step, index) => {
        const Icon = step.icon;

        return (
          <div
            key={step.label}
            className="flex flex-1 items-start"
          >

            <div className="flex flex-1 flex-col items-center gap-2">

              <div
                className={`flex size-11 items-center justify-center rounded-xl border ${
                  completed
                    ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-500"
                    : "border-gold/25 bg-gold/5 text-gold"
                }`}
              >
                {completed
                  ? <CheckCircle2 size={20} />
                  : <Icon size={20} />}
              </div>

              <span className="app-muted text-center text-[10px]">
                {step.label}
              </span>

            </div>

            {index < steps.length - 1 && (
              <div className="mt-5 h-px w-5 bg-gold/20" />
            )}

          </div>
        );
      })}

    </div>
  );
}

// ==========================================
// 07. MAIN EMAIL VERIFICATION PAGE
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

  const [email, setEmail] =
    useState("");

  const [digits, setDigits] =
    useState(createEmptyCode);

  const [emailError, setEmailError] =
    useState(null);

  const [codeError, setCodeError] =
    useState(null);

  const [localError, setLocalError] =
    useState(null);

  const [notice, setNotice] =
    useState(null);

  const [operation, setOperation] =
    useState(null);

  const [cooldownUntil, setCooldownUntil] =
    useState(0);

  const [remainingSeconds, setRemainingSeconds] =
    useState(0);

  const mounted = useRef(false);

  const operationLock = useRef(false);

  // ========================================
  // 08. PAGE LIFECYCLE
  // ========================================

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  // ========================================
  // 09. VERIFIED ACCOUNT SYNCHRONIZATION
  // ========================================

  const accountEmail =
    auth.hasVerifiedIdentity
      ? auth.user?.email ?? ""
      : "";

  useEffect(() => {
    setEmail(accountEmail);

    setDigits(createEmptyCode());

    setEmailError(null);

    setCodeError(null);

    setLocalError(null);

    setNotice(null);
  }, [auth.userId, accountEmail]);

  // ========================================
  // 10. RESEND COUNTDOWN
  //
  // Local cooldown is not a replacement
  // for Supabase server-side rate limits.
  // ========================================

  useEffect(() => {
    if (!cooldownUntil) {
      return;
    }

    function updateCountdown() {
      setRemainingSeconds(
        Math.max(
          0,
          Math.ceil(
            (cooldownUntil - Date.now()) /
            1000
          )
        )
      );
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
  // 11. DERIVED VERIFICATION STATE
  // ========================================

  const verificationReady =
    VERIFICATION_CONFIG.verificationEnabled &&
    VERIFICATION_CONFIG.emailTemplateReady &&
    VERIFICATION_CONFIG.callbackReady;

  const busy =
    Boolean(operation) ||
    auth.loading;

  const emailVerified =
    auth.hasVerifiedIdentity &&
    auth.emailVerified;

  const completed =
    emailVerified &&
    auth.canAccessAccount &&
    !auth.requiresMfa &&
    !auth.recoveryMode;

  const token = digits.join("");

  const codeComplete =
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

  // ========================================
  // 12. INPUT MANAGEMENT
  // ========================================

  function handleEmailChange(event) {
    setEmail(event.target.value);

    setDigits(createEmptyCode());

    setEmailError(null);

    setCodeError(null);

    setLocalError(null);

    setNotice(null);
  }

  function handleCodeChange(next) {
    setDigits(next);

    setCodeError(null);

    setLocalError(null);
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

      void feedback("error");

      return null;
    }

    return validation.value;
  }

  // ========================================
  // 13. START RESEND COOLDOWN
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
  // 14. VERIFY EMAIL OTP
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

    setLocalError(null);
    setNotice(null);
    setEmailError(null);
    setCodeError(null);

    auth.clearError();

    const validatedEmail =
      getValidatedEmail();

    if (!validatedEmail) {
      return;
    }

    if (
      !codeComplete ||
      !/^\d+$/.test(token)
    ) {
      setCodeError(
        "Enter the complete verification code."
      );

      void feedback("error");

      return;
    }

    operationLock.current = true;

    setOperation("verify");

    try {
      const result =
        await auth.verifyEmail({
          email: validatedEmail,
          token,
        });

      if (!mounted.current) {
        return;
      }

      setDigits(createEmptyCode());

      if (!result.success) {
        setCodeError(
          "The verification code is invalid, expired or could not be verified. Please try again."
        );

        return;
      }

      // Never treat the OTP response alone
      // as proof of verified account access.
      // Wait for AuthContext synchronization.

      setNotice(
        "Verification request completed. Checking your account status."
      );

    } catch {
      if (mounted.current) {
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
  // 15. RESEND VERIFICATION EMAIL
  // ========================================

  async function handleResend() {
    if (
      operationLock.current ||
      formDisabled ||
      !verificationReady ||
      Date.now() < cooldownUntil
    ) {
      return;
    }

    setLocalError(null);
    setNotice(null);
    setEmailError(null);
    setCodeError(null);

    const validatedEmail =
      getValidatedEmail();

    if (!validatedEmail) {
      return;
    }

    operationLock.current = true;

    setOperation("resend");

    startCooldown();

    try {
      const result =
        await auth.resendVerification({
          email: validatedEmail,
        });

      if (!mounted.current) {
        return;
      }

      if (!result.success) {
        setLocalError(
          "Unable to request another verification email. Please wait and try again."
        );

        return;
      }

      setDigits(createEmptyCode());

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
  // 16. REFRESH VERIFIED SESSION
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

    setLocalError(null);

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
  // 17. SIGN OUT CURRENT ACCOUNT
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

    setLocalError(null);

    try {
      const result = await auth.logout();

      if (!mounted.current) {
        return;
      }

      if (!result.success) {
        setLocalError(
          "Unable to sign out. Please try again."
        );

        return;
      }

      setEmail("");

      setDigits(createEmptyCode());

      setNotice(null);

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
  // 18. PREMIUM PAGE INTERFACE
  // ========================================

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled
          ? "user"
          : "always"
      }
    >

      <main className="relative isolate min-h-[80dvh] overflow-hidden px-4 py-5 sm:px-8 sm:py-8">

        <VerificationBackground />

        <div className="relative z-10 mx-auto max-w-6xl">

          {/* TOP NAVIGATION */}

          <div className="mb-8 flex items-center justify-between gap-3">

            <Link
              href="/login"
              onClick={() => {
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
                aria-label={
                  preferences.theme === "dark"
                    ? "Switch to light theme"
                    : "Switch to dark theme"
                }
                className="icon-button size-11 rounded-xl"
                onClick={() => {
                  toggleTheme();

                  void feedback("click");
                }}
              >
                {preferences.theme === "dark"
                  ? <Sun size={19} />
                  : <Moon size={19} />}
              </button>

              <button
                type="button"
                aria-label={
                  preferences.sound
                    ? "Disable sound"
                    : "Enable sound"
                }
                aria-pressed={preferences.sound}
                className="icon-button size-11 rounded-xl"
                onClick={() => {
                  setSound(!preferences.sound);
                }}
              >
                {preferences.sound
                  ? <Volume2 size={19} />
                  : <VolumeX size={19} />}
              </button>

            </div>
          </div>

          <div className="grid items-center gap-10 lg:grid-cols-2">

            {/* DESKTOP BRAND EXPERIENCE */}

            <motion.section
              initial={
                animationsEnabled
                  ? { opacity: 0, x: -20 }
                  : false
              }
              animate={{
                opacity: 1,
                x: 0,
              }}
              transition={{
                duration: 0.4,
              }}
              className="hidden space-y-8 px-6 lg:block"
            >

              <BrandLogo />

              <div className="space-y-4 text-center">

                <div className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-gold/5 px-4 py-2 text-xs font-medium text-gold">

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
                  Confirm your email address to
                  continue setting up your
                  SPL Tradex Pro account.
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
                  description="Verification codes are checked by Supabase authentication."
                />

                <SecurityItem
                  icon={LockKeyhole}
                  title="Verification privacy"
                  description="Never share your one-time verification code."
                />

              </div>

            </motion.section>

            {/* PREMIUM VERIFICATION CARD */}

            <motion.section
              initial={
                animationsEnabled
                  ? { opacity: 0, y: 20 }
                  : false
              }
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                duration: 0.4,
              }}
              className="mx-auto w-full max-w-[500px]"
            >

              <div className="mb-8 lg:hidden">
                <BrandLogo />
              </div>

              <div className="premium-card relative overflow-hidden rounded-[30px] border border-gold/20 p-6 backdrop-blur-xl sm:p-9">

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-8 top-0 h-px"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent, #efc872, transparent)",
                  }}
                />

                <VerificationProgress
                  completed={completed}
                />

                {/* SERVICE CONFIGURATION */}

                {!verificationReady &&
                  !completed && (
                  <div
                    role="status"
                    className="mb-5 flex gap-3 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4"
                  >

                    <AlertCircle
                      size={19}
                      className="shrink-0 text-amber-500"
                    />

                    <div>

                      <p className="text-sm font-medium">
                        Verification preview
                      </p>

                      <p className="app-muted mt-1 text-xs leading-relaxed">
                        OTP verification will be enabled
                        after email templates and the
                        authentication callback are configured.
                      </p>

                    </div>
                  </div>
                )}

                {auth.ready &&
                  !auth.configured && (
                  <div
                    role="status"
                    className="mb-5 rounded-xl border border-amber-500/25 p-4 text-xs"
                  >
                    Supabase authentication is not configured.
                  </div>
                )}

                {!auth.online && (
                  <div
                    role="status"
                    className="mb-5 flex items-center gap-3 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4"
                  >

                    <WifiOff
                      size={19}
                      className="text-amber-500"
                    />

                    <span className="text-sm">
                      No internet connection.
                    </span>

                  </div>
                )}

                {localError && (
                  <div
                    role="alert"
                    className="mb-5 flex gap-3 rounded-xl border border-red-500/25 bg-red-500/5 p-4"
                  >

                    <AlertCircle
                      size={19}
                      className="shrink-0 text-red-500"
                    />

                    <p className="text-sm text-red-500">
                      {localError}
                    </p>

                  </div>
                )}

                {notice && !completed && (
                  <div
                    role="status"
                    className="mb-5 flex gap-3 rounded-xl border border-gold/25 bg-gold/5 p-4"
                  >

                    <Mail
                      size={19}
                      className="shrink-0 text-gold"
                    />

                    <p className="app-muted text-xs leading-relaxed">
                      {notice}
                    </p>

                  </div>
                )}

                {/* VERIFIED SUCCESS SCREEN */}

                {completed ? (

                  <motion.div
                    initial={
                      animationsEnabled
                        ? {
                            opacity: 0,
                            scale: 0.96,
                          }
                        : false
                    }
                    animate={{
                      opacity: 1,
                      scale: 1,
                    }}
                    className="space-y-6 text-center"
                  >

                    <div className="mx-auto flex size-24 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10">

                      <CheckCircle2
                        size={48}
                        className="text-emerald-500"
                      />

                    </div>

                    <div role="status">

                      <h2 className="text-3xl font-semibold">
                        Email verified
                      </h2>

                      <p className="app-muted mt-3 text-sm leading-relaxed">
                        Your email verification status
                        has been confirmed.
                      </p>

                      <p className="mt-3 break-all text-sm font-medium text-gold">
                        {maskEmail(accountEmail)}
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

                  /* SESSION LOADING */

                  <div
                    role="status"
                    className="space-y-5 py-8 text-center"
                  >

                    <LoaderCircle
                      size={40}
                      className="mx-auto text-gold motion-safe:animate-spin"
                    />

                    <h2 className="text-xl font-semibold">
                      Checking account status
                    </h2>

                    <p className="app-muted text-sm">
                      Please wait...
                    </p>

                  </div>

                ) : auth.requiresMfa ||
                    auth.recoveryMode ? (

                  /* ADDITIONAL VERIFICATION */

                  <div className="space-y-5 text-center">

                    <Fingerprint
                      size={44}
                      className="mx-auto text-gold"
                    />

                    <h2 className="text-2xl font-semibold">
                      Additional verification required
                    </h2>

                    <p className="app-muted text-sm leading-relaxed">
                      Complete the required account
                      security process before continuing.
                    </p>

                    <Link
                      href={
                        auth.requiresMfa &&
                        VERIFICATION_CONFIG.mfaPageReady
                          ? "/auth/mfa"
                          : "/login"
                      }
                      className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
                    >
                      Continue verification

                      <ArrowRight size={18} />
                    </Link>

                  </div>

                ) : emailVerified ? (

                  /* VERIFIED EMAIL, SESSION PENDING */

                  <div className="space-y-5 text-center">

                    <MailCheck
                      size={44}
                      className="mx-auto text-gold"
                    />

                    <h2 className="text-2xl font-semibold">
                      Email confirmed
                    </h2>

                    <p className="app-muted text-sm">
                      Account access has not yet been
                      confirmed. Refresh your session.
                    </p>

                    <button
                      type="button"
                      disabled={busy || !auth.online}
                      onClick={handleRefresh}
                      className="glass-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl disabled:opacity-50"
                    >
                      <RefreshCw size={18} />

                      Refresh account status
                    </button>

                  </div>

                ) : (

                  /* EMAIL VERIFICATION FORM */

                  <>

                    <div className="mb-7">

                      <div className="mb-5 flex size-16 items-center justify-center rounded-2xl border border-gold/25 bg-gold/10 text-gold">

                        <MailCheck size={30} />

                      </div>

                      <h2 className="text-3xl font-semibold tracking-tight">
                        Verify your email
                      </h2>

                      <p className="app-muted mt-3 text-sm leading-relaxed">
                        Enter the verification code
                        received at your registered
                        email address.
                      </p>

                    </div>

                    <form
                      onSubmit={handleVerify}
                      noValidate
                      className="space-y-5"
                    >

                      {/* EMAIL ADDRESS */}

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
                          />

                          <input
                            id="verification-email"
                            name="email"
                            type={
                              accountEmail
                                ? "text"
                                : "email"
                            }
                            autoComplete="email"
                            inputMode="email"
                            autoCapitalize="none"
                            spellCheck={false}
                            maxLength={254}
                            placeholder="Enter your registered email"
                            value={
                              accountEmail
                                ? maskEmail(accountEmail)
                                : email
                            }
                            readOnly={
                              Boolean(accountEmail)
                            }
                            disabled={formDisabled}
                            onChange={handleEmailChange}
                            aria-invalid={
                              Boolean(emailError)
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
                            role="alert"
                            className="app-field-error text-xs"
                          >
                            {emailError}
                          </p>
                        )}

                      </div>

                      {/* ADVANCED OTP INPUT */}

                      <VerificationCodeInput
                        digits={digits}
                        onChange={handleCodeChange}
                        disabled={formDisabled}
                        invalid={Boolean(codeError)}
                      />

                      {codeError && (
                        <p
                          role="alert"
                          className="app-field-error text-xs"
                        >
                          {codeError}
                        </p>
                      )}

                      {/* VERIFY BUTTON */}

                      <motion.button
                        type="submit"
                        disabled={
                          formDisabled ||
                          !verificationReady ||
                          !codeComplete
                        }
                        whileTap={
                          animationsEnabled &&
                          !formDisabled &&
                          verificationReady &&
                          codeComplete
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
                            <ShieldCheck size={21} />

                            Verify email

                            <ArrowRight size={19} />
                          </>

                        )}

                      </motion.button>

                    </form>

                    {/* RESEND SECTION */}

                    <div className="mt-6 space-y-4 rounded-2xl border border-gold/15 bg-gold/5 p-4 text-center">

                      <p className="app-muted text-sm">
                        Didn't receive the code?
                      </p>

                      <button
                        type="button"
                        disabled={
                          formDisabled ||
                          !verificationReady ||
                          cooldownActive
                        }
                        onClick={handleResend}
                        className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:cursor-not-allowed disabled:opacity-50"
                      >

                        {operation === "resend" ? (

                          <>
                            <LoaderCircle
                              size={18}
                              className="motion-safe:animate-spin"
                            />

                            Requesting code...
                          </>

                        ) : cooldownActive ? (

                          <>
                            <Clock3 size={18} />

                            Resend in {remainingSeconds}s
                          </>

                        ) : (

                          <>
                            <RefreshCw size={18} />

                            Resend verification code
                          </>

                        )}

                      </button>

                      <p className="app-muted text-[11px] leading-relaxed">
                        Check your spam or junk folder
                        if the email does not appear
                        in your inbox.
                      </p>

                    </div>

                    {/* REFRESH SESSION */}

                    <button
                      type="button"
                      disabled={
                        busy ||
                        !auth.online ||
                        !auth.configured
                      }
                      onClick={handleRefresh}
                      className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 text-sm font-medium text-gold disabled:opacity-50"
                    >

                      <RefreshCw
                        size={16}
                        className={
                          operation === "refresh"
                            ? "motion-safe:animate-spin"
                            : ""
                        }
                      />

                      Check verification status

                    </button>

                  </>

                )}

                {/* SIGN OUT OPTION */}

                {auth.hasVerifiedIdentity &&
                  !completed && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSignOut}
                    className="glass-button mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:opacity-50"
                  >

                    <LogOut size={17} />

                    {operation === "logout"
                      ? "Signing out..."
                      : "Sign out"}

                  </button>
                )}

                {/* LOGIN NAVIGATION */}

                <div className="my-7 border-t border-gold/15" />

                <div className="text-center">

                  <Link
                    href="/login"
                    onClick={() => {
                      void feedback("navigation");
                    }}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-gold hover:underline"
                  >

                    <ArrowLeft size={16} />

                    Back to sign in

                  </Link>

                </div>

                {/* SECURITY INFORMATION */}

                <div className="mt-7 flex items-start gap-3 rounded-xl border border-gold/15 bg-gold/5 p-4">

                  <ShieldCheck
                    size={19}
                    className="shrink-0 text-gold"
                  />

                  <p className="app-muted text-[11px] leading-relaxed">
                    Never share your verification
                    code with anyone. Email verification
                    confirms email access, not KYC
                    or financial trading eligibility.
                  </p>

                </div>

              </div>

              {/* FOOTER */}

              <div className="mt-6 space-y-3 text-center">

                <p className="text-xs tracking-[0.2em] text-gold">
                  ACCOUNT SECURITY CENTER
                </p>

                <p className="app-muted text-[10px]">
                  © {new Date().getFullYear()} SPL Tradex Pro
                </p>

              </div>

            </motion.section>

          </div>

        </div>

      </main>

    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED PREMIUM EMAIL VERIFICATION V1
// ==========================================

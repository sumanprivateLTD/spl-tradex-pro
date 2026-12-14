
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED PREMIUM FORGOT PASSWORD PAGE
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
  KeyRound,
  ShieldCheck,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
  Clock3,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  WifiOff,
  LockKeyhole,
  Sparkles,
  Headphones,
  CheckCircle2,
} from "lucide-react";

import BrandLogo from "@/components/BrandLogo";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. PASSWORD RECOVERY CONFIGURATION
//
// Enable recovery after callback and
// reset-password routes are implemented.
// ==========================================

const RECOVERY_CONFIG = Object.freeze({
  callbackReady: false,
  resetPasswordReady: false,
  supportPageReady: false,

  recoveryEnabled: false,

  resendCooldownSeconds: 60,

  maximumEmailLength: 254,
});

// ==========================================
// 02. PREMIUM BACKGROUND
// ==========================================

function RecoveryBackground() {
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
// 03. RECOVERY PROGRESS INDICATOR
// ==========================================

function RecoveryProgress({
  submitted,
}) {
  const steps = [
    {
      id: 1,
      label: "Email",
      icon: Mail,
    },
    {
      id: 2,
      label: "Verification",
      icon: ShieldCheck,
    },
    {
      id: 3,
      label: "New password",
      icon: KeyRound,
    },
  ];

  const activeStep =
    submitted ? 2 : 1;

  return (
    <div className="mb-8 flex items-start justify-between">

      {steps.map((step, index) => {
        const Icon = step.icon;

        const completed =
          step.id < activeStep;

        const active =
          step.id === activeStep;

        return (
          <div
            key={step.id}
            className="flex flex-1 items-start"
          >
            <div className="flex min-w-0 flex-1 flex-col items-center gap-2">

              <div
                className={`flex size-11 items-center justify-center rounded-xl border ${
                  completed
                    ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-500"
                    : active
                      ? "border-gold/40 bg-gold/10 text-gold"
                      : "app-muted border-gold/10"
                }`}
              >
                {completed ? (
                  <CheckCircle2 size={20} />
                ) : (
                  <Icon size={20} />
                )}
              </div>

              <span
                className={`text-center text-[10px] font-medium ${
                  active
                    ? "text-gold"
                    : "app-muted"
                }`}
              >
                {step.label}
              </span>

            </div>

            {index < steps.length - 1 && (
              <div
                className={`mt-5 h-px w-6 shrink-0 ${
                  completed
                    ? "bg-emerald-500/50"
                    : "bg-gold/20"
                }`}
              />
            )}

          </div>
        );
      })}

    </div>
  );
}

// ==========================================
// 04. SECURITY INFORMATION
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
// 05. EMAIL PRIVACY HELPER
// ==========================================

function maskEmail(value) {
  const email = String(value ?? "");

  const separator =
    email.lastIndexOf("@");

  if (separator <= 0) {
    return "••••••";
  }

  const name =
    email.slice(0, separator);

  const domain =
    email.slice(separator + 1);

  return `${name.slice(0, 1)}••••@${domain}`;
}

// ==========================================
// 06. MAIN FORGOT PASSWORD PAGE
// ==========================================

export default function ForgotPasswordPage() {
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

  const [submittedEmail, setSubmittedEmail] =
    useState("");

  const [emailError, setEmailError] =
    useState(null);

  const [localError, setLocalError] =
    useState(null);

  const [submitting, setSubmitting] =
    useState(false);

  const [submitted, setSubmitted] =
    useState(false);

  const [cooldownUntil, setCooldownUntil] =
    useState(0);

  const [remainingSeconds, setRemainingSeconds] =
    useState(0);

  const submitLock = useRef(false);

  const mounted = useRef(false);

  // ========================================
  // 07. PAGE LIFECYCLE
  // ========================================

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  // ========================================
  // 08. RESEND COUNTDOWN
  //
  // UI cooldown only.
  // Supabase server-side rate limits
  // remain the actual abuse protection.
  // ========================================

  useEffect(() => {
    if (!cooldownUntil) {
      return;
    }

    function updateCountdown() {
      const remaining = Math.max(
        0,

        Math.ceil(
          (cooldownUntil - Date.now()) /
          1000
        )
      );

      setRemainingSeconds(remaining);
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
  // 09. DERIVED PAGE STATE
  // ========================================

  const recoveryReady =
    RECOVERY_CONFIG.recoveryEnabled &&
    RECOVERY_CONFIG.callbackReady &&
    RECOVERY_CONFIG.resetPasswordReady;

  const busy =
    submitting || auth.loading;

  const formDisabled =
    busy ||
    !auth.ready ||
    !auth.configured ||
    !auth.online ||
    auth.hasVerifiedIdentity;

  const cooldownActive =
    remainingSeconds > 0;

  const displayedEmail =
    maskEmail(submittedEmail);

  // ========================================
  // 10. START RECOVERY COOLDOWN
  // ========================================

  function startCooldown() {
    const seconds =
      RECOVERY_CONFIG.resendCooldownSeconds;

    setCooldownUntil(
      Date.now() + seconds * 1000
    );

    setRemainingSeconds(seconds);
  }

  // ========================================
  // 11. EMAIL INPUT MANAGEMENT
  // ========================================

  function handleEmailChange(event) {
    setEmail(event.target.value);

    setEmailError(null);

    setLocalError(null);
  }

  // ========================================
  // 12. SECURE RECOVERY REQUEST
  // ========================================

  async function requestRecovery(
    requestedEmail
  ) {
    if (
      submitLock.current ||
      formDisabled ||
      !recoveryReady ||
      Date.now() < cooldownUntil
    ) {
      return;
    }

    setEmailError(null);

    setLocalError(null);

    auth.clearError();

    const validation =
      auth.validateEmail(requestedEmail);

    if (!validation.valid) {
      setEmailError(
        validation.error ??
        "Enter a valid email address."
      );

      void feedback("error");

      return;
    }

    submitLock.current = true;

    setSubmitting(true);

    // Apply a local cooldown to attempts,
    // including failed requests.

    startCooldown();

    try {
      const result =
        await auth.forgotPassword({
          email: validation.value,
        });

      if (!mounted.current) {
        return;
      }

      if (!result.success) {
        // Avoid exposing raw provider errors
        // or account-existence information.

        setLocalError(
          "Unable to complete the recovery request. Please wait and try again."
        );

        return;
      }

      setSubmittedEmail(
        validation.value
      );

      setEmail(
        validation.value
      );

      setSubmitted(true);

      // A successful response does not
      // prove that an account exists or
      // that an email was delivered.

    } catch {
      if (mounted.current) {
        setLocalError(
          "The recovery service is temporarily unavailable. Please try again."
        );
      }

    } finally {
      submitLock.current = false;

      if (mounted.current) {
        setSubmitting(false);
      }
    }
  }

  // ========================================
  // 13. INITIAL FORM SUBMISSION
  // ========================================

  function handleSubmit(event) {
    event.preventDefault();

    void requestRecovery(email);
  }

  // ========================================
  // 14. RESEND RECOVERY EMAIL
  // ========================================

  function handleResend() {
    if (
      cooldownActive ||
      !submittedEmail
    ) {
      return;
    }

    void requestRecovery(
      submittedEmail
    );
  }

  // ========================================
  // 15. CHANGE RECOVERY EMAIL
  //
  // Changing the email does not bypass
  // the existing local cooldown.
  // ========================================

  function handleChangeEmail() {
    setSubmitted(false);

    setSubmittedEmail("");

    setEmail("");

    setEmailError(null);

    setLocalError(null);

    void feedback("navigation");
  }

  // ========================================
  // 16. PREMIUM PAGE INTERFACE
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

        <RecoveryBackground />

        <div className="relative z-10 mx-auto max-w-6xl">

          {/* ==============================
              TOP NAVIGATION
          ============================== */}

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

            {/* ==============================
                DESKTOP BRAND EXPERIENCE
            ============================== */}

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

                  Recover your{" "}

                  <span className="gold-text">
                    account access.
                  </span>

                </h1>

                <p className="app-muted mx-auto max-w-md text-sm leading-7">
                  Follow the password recovery
                  process to regain access to
                  your SPL Tradex Pro account.
                </p>

              </div>

              <div className="premium-card space-y-6 rounded-3xl p-6">

                <SecurityItem
                  icon={Mail}
                  title="Email-based recovery"
                  description="Recovery instructions are requested through Supabase authentication."
                />

                <SecurityItem
                  icon={ShieldCheck}
                  title="Verified recovery session"
                  description="A valid authentication session is required before changing your password."
                />

                <SecurityItem
                  icon={LockKeyhole}
                  title="Password privacy"
                  description="Never share your password, recovery link or verification code."
                />

              </div>

            </motion.section>

            {/* ==============================
                PREMIUM RECOVERY CARD
            ============================== */}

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
              className="mx-auto w-full max-w-[480px]"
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

                <RecoveryProgress
                  submitted={submitted}
                />

                {/* Configuration status */}

                {!recoveryReady && (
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
                        Recovery preview
                      </p>

                      <p className="app-muted mt-1 text-xs leading-relaxed">
                        Email recovery will be enabled
                        after the secure callback and
                        reset-password page are ready.
                      </p>

                    </div>
                  </div>
                )}

                {auth.ready && !auth.configured && (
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
                    className="mb-5 flex items-center gap-3 rounded-xl border border-amber-500/25 p-4"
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

                {/* ==========================
                    EXISTING SESSION
                ========================== */}

                {auth.hasVerifiedIdentity ? (

                  <div className="space-y-5 text-center">

                    <div className="mx-auto flex size-20 items-center justify-center rounded-3xl border border-gold/25 bg-gold/10 text-gold">
                      <ShieldCheck size={36} />
                    </div>

                    <h2 className="text-2xl font-semibold">
                      Active account session
                    </h2>

                    <p className="app-muted text-sm leading-relaxed">
                      An account session is already
                      active. Return to login to
                      continue account verification.
                    </p>

                    <Link
                      href="/login"
                      className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
                    >
                      Return to login

                      <ArrowRight size={18} />
                    </Link>

                  </div>

                ) : submitted ? (

                  /* ========================
                     RECOVERY REQUEST STATE
                  ======================== */

                  <motion.div
                    initial={
                      animationsEnabled
                        ? { opacity: 0, y: 10 }
                        : false
                    }
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    className="space-y-6 text-center"
                  >

                    <div className="mx-auto flex size-24 items-center justify-center rounded-full border border-gold/30 bg-gold/10 text-gold">

                      <MailCheck size={42} />

                    </div>

                    <div role="status">

                      <h2 className="text-3xl font-semibold">
                        Check your email
                      </h2>

                      <p className="app-muted mt-3 text-sm leading-relaxed">
                        If an eligible account exists,
                        password recovery instructions
                        will be sent to:
                      </p>

                      <p className="mt-3 break-all text-sm font-semibold text-gold">
                        {displayedEmail}
                      </p>

                    </div>

                    <div className="space-y-3 rounded-2xl border border-gold/15 bg-gold/5 p-4 text-left">

                      <p className="text-sm font-semibold">
                        What happens next?
                      </p>

                      <div className="app-muted flex items-start gap-3 text-xs leading-relaxed">

                        <Mail
                          size={16}
                          className="shrink-0 text-gold"
                        />

                        Check your inbox and spam folder.

                      </div>

                      <div className="app-muted flex items-start gap-3 text-xs leading-relaxed">

                        <ShieldCheck
                          size={16}
                          className="shrink-0 text-gold"
                        />

                        Follow the official password recovery link.

                      </div>

                      <div className="app-muted flex items-start gap-3 text-xs leading-relaxed">

                        <KeyRound
                          size={16}
                          className="shrink-0 text-gold"
                        />

                        Create a new unique password.

                      </div>

                    </div>

                    <button
                      type="button"
                      disabled={
                        busy ||
                        cooldownActive ||
                        formDisabled ||
                        !recoveryReady
                      }
                      onClick={handleResend}
                      className="glass-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl disabled:cursor-not-allowed disabled:opacity-50"
                    >

                      {busy ? (
                        <>
                          <LoaderCircle
                            size={19}
                            className="motion-safe:animate-spin"
                          />

                          Processing...
                        </>
                      ) : cooldownActive ? (
                        <>
                          <Clock3 size={19} />

                          Resend in {remainingSeconds}s
                        </>
                      ) : (
                        <>
                          <RefreshCw size={19} />

                          Resend recovery email
                        </>
                      )}

                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleChangeEmail}
                      className="text-sm font-medium text-gold hover:underline"
                    >
                      Use a different email
                    </button>

                  </motion.div>

                ) : (

                  /* ========================
                     RECOVERY EMAIL FORM
                  ======================== */

                  <>

                    <div className="mb-7">

                      <div className="mb-5 flex size-14 items-center justify-center rounded-2xl border border-gold/25 bg-gold/10 text-gold">

                        <KeyRound size={28} />

                      </div>

                      <h2 className="text-3xl font-semibold tracking-tight">
                        Forgot password?
                      </h2>

                      <p className="app-muted mt-3 text-sm leading-relaxed">
                        Enter your registered email
                        address to request password
                        recovery instructions.
                      </p>

                    </div>

                    <form
                      onSubmit={handleSubmit}
                      noValidate
                      className="space-y-5"
                    >

                      <div className="space-y-2">

                        <label
                          htmlFor="recovery-email"
                          className="app-label text-sm font-medium"
                        >
                          Email address
                        </label>

                        <div className="relative flex items-center">

                          <Mail
                            size={19}
                            aria-hidden="true"
                            className="pointer-events-none absolute left-4 text-gold"
                          />

                          <input
                            id="recovery-email"
                            name="email"
                            type="email"
                            inputMode="email"
                            autoComplete="email"
                            autoCapitalize="none"
                            spellCheck={false}
                            placeholder="Enter your registered email"
                            maxLength={
                              RECOVERY_CONFIG.maximumEmailLength
                            }
                            value={email}
                            onChange={handleEmailChange}
                            disabled={formDisabled}
                            required
                            aria-invalid={Boolean(emailError)}
                            aria-describedby={
                              emailError
                                ? "recovery-email-error"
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
                            id="recovery-email-error"
                            className="app-field-error text-xs"
                          >
                            {emailError}
                          </p>
                        )}

                      </div>

                      <motion.button
                        type="submit"
                        disabled={
                          formDisabled ||
                          cooldownActive ||
                          !recoveryReady
                        }
                        whileTap={
                          animationsEnabled &&
                          !formDisabled &&
                          !cooldownActive &&
                          recoveryReady
                            ? { scale: 0.98 }
                            : undefined
                        }
                        className="gold-button flex min-h-[58px] w-full items-center justify-center gap-3 rounded-2xl text-base font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                      >

                        {busy ? (
                          <>
                            <LoaderCircle
                              size={21}
                              className="motion-safe:animate-spin"
                            />

                            {submitting
                              ? "Processing request..."
                              : "Checking session..."}
                          </>
                        ) : cooldownActive ? (
                          <>
                            <Clock3 size={19} />

                            Try again in {remainingSeconds}s
                          </>
                        ) : (
                          <>
                            Send recovery link

                            <ArrowRight size={20} />
                          </>
                        )}

                      </motion.button>

                    </form>

                  </>

                )}

                {/* ==========================
                    LOGIN NAVIGATION
                ========================== */}

                <div className="my-7 border-t border-gold/15" />

                <div className="text-center">

                  <p className="app-muted text-sm">
                    Remember your password?
                  </p>

                  <Link
                    href="/login"
                    onClick={() => {
                      void feedback("navigation");
                    }}
                    className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-gold hover:underline"
                  >
                    <ArrowLeft size={16} />

                    Back to sign in
                  </Link>

                </div>

                {/* ==========================
                    SECURITY DISCLOSURE
                ========================== */}

                <div className="mt-7 flex items-start gap-3 rounded-xl border border-gold/15 bg-gold/5 p-4">

                  <ShieldCheck
                    size={19}
                    className="shrink-0 text-gold"
                  />

                  <p className="app-muted text-[11px] leading-relaxed">
                    Never share your recovery link
                    or password with anyone.
                    SPL Tradex Pro will not ask
                    you to disclose your password.
                  </p>

                </div>

              </div>

              {/* ============================
                  PAGE FOOTER
              ============================ */}

              <div className="mt-6 space-y-4 text-center">

                <p className="text-xs tracking-[0.2em] text-gold">
                  ACCOUNT SECURITY CENTER
                </p>

                {RECOVERY_CONFIG.supportPageReady ? (

                  <Link
                    href="/support"
                    onClick={() => {
                      void feedback("navigation");
                    }}
                    className="app-muted inline-flex items-center gap-2 text-xs"
                  >
                    <Headphones size={15} />

                    Need assistance?
                  </Link>

                ) : (

                  <button
                    type="button"
                    disabled
                    className="app-muted inline-flex cursor-not-allowed items-center gap-2 text-xs opacity-50"
                  >
                    <Headphones size={15} />

                    Need assistance?
                  </button>

                )}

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
// ADVANCED PREMIUM FORGOT PASSWORD PAGE V1
// ==========================================

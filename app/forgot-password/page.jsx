
"use client";

// ==========================================
// SPL TRADEX PRO
// PREMIUM PASSWORD RECOVERY CENTER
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
  KeyRound,
  ShieldCheck,
  LockKeyhole,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
  Clock3,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  WifiOff,
  Sparkles,
  CheckCircle2,
  Headphones,
} from "lucide-react";

import BrandLogo from "@/components/BrandLogo";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. RECOVERY CONFIGURATION
// ==========================================

const RECOVERY_CONFIG = Object.freeze({
  version: 2,

  callbackReady: true,
  resetPasswordReady: true,

  // Enable only after end-to-end recovery
  // session verification has been tested.

  recoveryEnabled: false,

  supportPageReady: false,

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
// 03. PREMIUM ICON
// ==========================================

function RecoveryIcon({
  icon: Icon,
  large = false,
}) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center border ${
        large
          ? "size-24 rounded-[30px]"
          : "size-12 rounded-2xl"
      }`}
      style={{
        background: "var(--app-highlight)",
        borderColor: "var(--app-gold-border)",
        color: "var(--app-accent)",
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
// 04. RECOVERY PROGRESS
// ==========================================

function RecoveryProgress({ submitted }) {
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

  const current = submitted ? 2 : 1;

  return (
    <ol
      aria-label="Password recovery progress"
      className="mb-8 flex items-start"
    >
      {steps.map((step, index) => {
        const Icon = step.icon;
        const active = step.id === current;
        const completed = step.id < current;

        return (
          <li
            key={step.id}
            aria-current={active ? "step" : undefined}
            className="flex flex-1 items-start"
          >
            <div className="flex min-w-0 flex-1 flex-col items-center gap-2">
              <div
                className="flex size-11 items-center justify-center rounded-xl border"
                style={{
                  color: completed
                    ? "var(--app-rise)"
                    : active
                      ? "var(--app-accent)"
                      : "var(--app-muted)",

                  background:
                    active || completed
                      ? "var(--app-highlight)"
                      : "transparent",

                  borderColor:
                    active || completed
                      ? "var(--app-gold-border)"
                      : "var(--app-border)",
                }}
              >
                {completed ? (
                  <CheckCircle2 size={20} />
                ) : (
                  <Icon size={20} />
                )}
              </div>

              <span className="app-muted text-center text-[10px] font-medium">
                {step.label}
              </span>
            </div>

            {index < steps.length - 1 && (
              <div
                className="mt-5 h-px w-5 shrink-0 sm:w-8"
                style={{
                  background: completed
                    ? "var(--app-rise)"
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
// 05. STATUS MESSAGE
// ==========================================

function StatusMessage({
  icon: Icon = AlertCircle,
  title,
  children,
  error = false,
}) {
  const color = error
    ? "var(--app-fall)"
    : "var(--app-warning)";

  return (
    <div
      role={error ? "alert" : "status"}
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
// 06. SECURITY INFORMATION
// ==========================================

function SecurityItem({
  icon,
  title,
  description,
}) {
  return (
    <div className="flex items-center gap-4">
      <RecoveryIcon icon={icon} />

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
// 07. EMAIL PRIVACY
// ==========================================

function maskEmail(value) {
  const email = String(value ?? "");
  const separator = email.lastIndexOf("@");

  if (separator <= 0) {
    return "••••••";
  }

  const name = email.slice(0, separator);
  const domain = email.slice(separator + 1);

  return `${name.slice(0, 1)}••••@${domain}`;
}

// ==========================================
// 08. MAIN RECOVERY PAGE
// ==========================================

export default function ForgotPasswordPage() {
  const auth = useAuth();

  const {
    ready: preferencesReady,
    preferences,
    capabilities,
    toggleTheme,
    setSound,
    feedback,
  } = useAppPreferences();

  const animationsEnabled =
    preferencesReady &&
    preferences.animations === true;

  const [email, setEmail] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [emailError, setEmailError] = useState("");
  const [localError, setLocalError] = useState("");

  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const mounted = useRef(false);
  const submitLock = useRef(false);
  const emailInputRef = useRef(null);
  const successHeadingRef = useRef(null);

  // ========================================
  // 09. PAGE LIFECYCLE
  // ========================================

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  // ========================================
  // 10. RESEND COUNTDOWN
  // ========================================

  useEffect(() => {
    if (!cooldownUntil) return;

    function updateCountdown() {
      const remaining = Math.max(
        0,
        Math.ceil(
          (cooldownUntil - Date.now()) / 1000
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

  useEffect(() => {
    if (submitted) {
      successHeadingRef.current?.focus();
    }
  }, [submitted]);

  // ========================================
  // 11. DERIVED STATE
  // ========================================

  const recoveryReady =
    RECOVERY_CONFIG.recoveryEnabled &&
    RECOVERY_CONFIG.callbackReady &&
    RECOVERY_CONFIG.resetPasswordReady;

  const busy =
    submitting ||
    auth.loading ||
    auth.isBusy ||
    auth.isVerifying;

  const cooldownActive =
    remainingSeconds > 0;

  const formDisabled =
    busy ||
    !auth.ready ||
    !auth.configured ||
    !auth.online ||
    auth.hasVerifiedIdentity;

  const canRequest =
    recoveryReady &&
    !formDisabled &&
    !cooldownActive;

  const displayedEmail =
    preferences.privacyMode
      ? "••••••"
      : maskEmail(submittedEmail);

  // ========================================
  // 12. EMAIL VALIDATION
  // ========================================

  function handleEmailChange(event) {
    setEmail(event.target.value);
    setEmailError("");
    setLocalError("");
  }

  function startCooldown() {
    const seconds =
      RECOVERY_CONFIG.resendCooldownSeconds;

    setCooldownUntil(
      Date.now() + seconds * 1000
    );

    setRemainingSeconds(seconds);
  }

  // ========================================
  // 13. SECURE RECOVERY REQUEST
  // ========================================

  async function requestRecovery(requestedEmail) {
    if (
      submitLock.current ||
      !recoveryReady ||
      formDisabled ||
      Date.now() < cooldownUntil
    ) {
      return;
    }

    setEmailError("");
    setLocalError("");

    const validation =
      auth.validateEmail(requestedEmail);

    if (!validation.valid) {
      setEmailError(
        validation.error ??
        "Enter a valid email address."
      );

      emailInputRef.current?.focus();

      void feedback("error");

      return;
    }

    submitLock.current = true;
    setSubmitting(true);

    startCooldown();

    try {
      auth.clearError();

      const result =
        await auth.forgotPassword({
          email: validation.value,
        });

      if (!mounted.current) return;

      // Do not expose account existence
      // or raw authentication provider errors.

      if (!result?.success) {
        setLocalError(
          "Unable to complete the recovery request. Please wait and try again."
        );

        return;
      }

      setSubmittedEmail(validation.value);
      setEmail(validation.value);
      setSubmitted(true);

      // Request acceptance does not confirm
      // email delivery or account existence.

    } catch {
      if (mounted.current) {
        setLocalError(
          "Recovery is temporarily unavailable. Please try again later."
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
  // 14. FORM ACTIONS
  // ========================================

  function handleSubmit(event) {
    event.preventDefault();

    void requestRecovery(email);
  }

  function handleResend() {
    if (
      !canRequest ||
      !submittedEmail
    ) {
      return;
    }

    void requestRecovery(submittedEmail);
  }

  function handleChangeEmail() {
    if (busy) return;

    setSubmitted(false);
    setSubmittedEmail("");
    setEmail("");
    setEmailError("");
    setLocalError("");

    // Keep the existing resend cooldown.

    void feedback("navigation");
  }

  // ========================================
  // 15. PAGE INTERFACE
  // ========================================

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled ? "user" : "always"
      }
    >
      <main
        className="relative isolate min-h-dvh overflow-hidden px-4 py-5 sm:px-8 sm:py-8"
        style={{
          background: "var(--app-background)",
          color: "var(--app-text)",
        }}
      >
        <RecoveryBackground />

        <div className="relative z-10 mx-auto max-w-6xl">

          {/* TOP NAVIGATION */}

          <header className="mb-8 flex items-center justify-between gap-3">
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

            {/* DESKTOP BRAND PANEL */}

            <motion.section
              initial={
                animationsEnabled
                  ? { opacity: 0, x: -16 }
                  : false
              }
              animate={{ opacity: 1, x: 0 }}
              transition={{
                duration: animationsEnabled ? 0.35 : 0,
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
                  Recover your{" "}
                  <span className="gold-text">
                    account access.
                  </span>
                </h1>

                <p className="app-muted mx-auto max-w-md text-sm leading-7">
                  Restore access to your SPL Tradex Pro
                  account through email-based recovery.
                </p>
              </div>

              <div className="premium-card space-y-6 rounded-3xl p-6">
                <SecurityItem
                  icon={Mail}
                  title="Email-based recovery"
                  description="Recovery requests use Supabase authentication."
                />

                <SecurityItem
                  icon={ShieldCheck}
                  title="Account verification"
                  description="A verified recovery session is required before resetting your password."
                />

                <SecurityItem
                  icon={LockKeyhole}
                  title="Password privacy"
                  description="Never share your recovery link, password or verification code."
                />
              </div>
            </motion.section>

            {/* PREMIUM RECOVERY CARD */}

            <motion.section
              initial={
                animationsEnabled
                  ? { opacity: 0, y: 16 }
                  : false
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: animationsEnabled ? 0.35 : 0,
              }}
              className="mx-auto w-full max-w-[480px]"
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

                <RecoveryProgress
                  submitted={submitted}
                />

                {/* CONNECTION AND SERVICE STATUS */}

                <div className="space-y-3">
                  {!recoveryReady && (
                    <StatusMessage title="Recovery unavailable">
                      Password recovery is not enabled yet.
                      Secure recovery verification must be
                      completed before activation.
                    </StatusMessage>
                  )}

                  {auth.ready && !auth.configured && (
                    <StatusMessage title="Authentication unavailable">
                      Supabase authentication has not been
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
                      title="Request unsuccessful"
                      error
                    >
                      {localError}
                    </StatusMessage>
                  )}
                </div>

                <AnimatePresence mode="wait" initial={false}>

                  {/* EXISTING ACCOUNT SESSION */}

                  {auth.hasVerifiedIdentity ? (
                    <motion.div
                      key="active-session"
                      initial={
                        animationsEnabled
                          ? { opacity: 0, y: 8 }
                          : false
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{
                        duration: animationsEnabled ? 0.2 : 0,
                      }}
                      className="mt-7 space-y-5 text-center"
                    >
                      <div className="flex justify-center">
                        <RecoveryIcon
                          icon={ShieldCheck}
                          large
                        />
                      </div>

                      <h2 className="text-2xl font-semibold">
                        Active account session
                      </h2>

                      <p className="app-muted text-sm leading-relaxed">
                        Return to sign in to manage your
                        existing account session.
                      </p>

                      <Link
                        href="/login"
                        className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
                      >
                        Continue to login
                        <ArrowRight size={18} />
                      </Link>
                    </motion.div>

                  ) : submitted ? (

                    /* RECOVERY REQUEST ACCEPTED */

                    <motion.div
                      key="request-accepted"
                      initial={
                        animationsEnabled
                          ? { opacity: 0, y: 10 }
                          : false
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{
                        duration: animationsEnabled ? 0.25 : 0,
                      }}
                      className="mt-7 space-y-6 text-center"
                    >
                      <div className="flex justify-center">
                        <RecoveryIcon
                          icon={MailCheck}
                          large
                        />
                      </div>

                      <div role="status">
                        <h2
                          ref={successHeadingRef}
                          tabIndex={-1}
                          className="text-3xl font-semibold outline-none"
                        >
                          Check your email
                        </h2>

                        <p className="app-muted mt-3 text-sm leading-relaxed">
                          If an eligible account exists,
                          recovery instructions will be
                          sent to the requested address.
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

                      <div
                        className="space-y-4 rounded-2xl border p-4 text-left"
                        style={{
                          background: "var(--app-highlight)",
                          borderColor: "var(--app-gold-border)",
                        }}
                      >
                        <p className="text-sm font-semibold">
                          What happens next?
                        </p>

                        <div className="app-muted flex items-start gap-3 text-xs leading-relaxed">
                          <Mail size={17} className="shrink-0 text-gold" />
                          Check your inbox and spam folder.
                        </div>

                        <div className="app-muted flex items-start gap-3 text-xs leading-relaxed">
                          <ShieldCheck size={17} className="shrink-0 text-gold" />
                          Open the official recovery link.
                        </div>

                        <div className="app-muted flex items-start gap-3 text-xs leading-relaxed">
                          <KeyRound size={17} className="shrink-0 text-gold" />
                          Create a new unique password.
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!canRequest}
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
                        className="text-sm font-medium text-gold hover:underline disabled:opacity-50"
                      >
                        Use a different email
                      </button>
                    </motion.div>

                  ) : (

                    /* RECOVERY EMAIL FORM */

                    <motion.div
                      key="recovery-form"
                      initial={
                        animationsEnabled
                          ? { opacity: 0, y: 8 }
                          : false
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{
                        duration: animationsEnabled ? 0.2 : 0,
                      }}
                      className="mt-7"
                    >
                      <div className="mb-7 space-y-4">
                        <RecoveryIcon icon={KeyRound} />

                        <h2 className="text-3xl font-semibold tracking-tight">
                          Forgot password?
                        </h2>

                        <p className="app-muted text-sm leading-relaxed">
                          Enter your registered email
                          address to request password
                          recovery instructions.
                        </p>
                      </div>

                      <form
                        onSubmit={handleSubmit}
                        noValidate
                        aria-busy={busy}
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
                              ref={emailInputRef}
                              id="recovery-email"
                              name="email"
                              type="email"
                              inputMode="email"
                              autoComplete="email"
                              autoCapitalize="none"
                              spellCheck={false}
                              placeholder="Enter your email address"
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
                              role="alert"
                              className="app-field-error text-xs"
                            >
                              {emailError}
                            </p>
                          )}
                        </div>

                        <motion.button
                          type="submit"
                          disabled={!canRequest}
                          whileTap={
                            animationsEnabled && canRequest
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
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* LOGIN NAVIGATION */}

                <div
                  className="my-7 border-t"
                  style={{
                    borderColor: "var(--app-border)",
                  }}
                />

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
                    Never share your recovery link,
                    verification code or password.
                    SPL Tradex Pro will not ask you
                    to disclose your password.
                  </p>
                </div>
              </div>

              {/* PAGE FOOTER */}

              <footer className="mt-6 space-y-4 text-center">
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
                    Support coming soon
                  </button>
                )}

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
// PREMIUM PASSWORD RECOVERY CENTER V2
// ==========================================

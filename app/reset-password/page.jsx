
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED PREMIUM RESET PASSWORD PAGE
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
  KeyRound,
  LockKeyhole,
  ShieldCheck,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Circle,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  WifiOff,
  RefreshCw,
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
// 01. RESET PASSWORD CONFIGURATION
// ==========================================

const RESET_CONFIG = Object.freeze({
  callbackReady: false,
  recoveryEnabled: false,
  forgotPasswordReady: false,
  mfaPageReady: false,
});

const STRENGTH_LEVELS = [
  {
    label: "Weak",
    color: "#ef4444",
  },
  {
    label: "Fair",
    color: "#f59e0b",
  },
  {
    label: "Strong",
    color: "#84cc16",
  },
  {
    label: "Very strong",
    color: "#10b981",
  },
];

// ==========================================
// 02. PREMIUM BACKGROUND
// ==========================================

function ResetBackground() {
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
// 03. PREMIUM PASSWORD INPUT
// ==========================================

function PasswordInput({
  id,
  label,
  value,
  visible,
  disabled,
  error,
  onChange,
  onToggle,
}) {
  return (
    <div className="space-y-2">

      <label
        htmlFor={id}
        className="app-label text-sm font-medium"
      >
        {label}
      </label>

      <div className="relative flex items-center">

        <LockKeyhole
          size={19}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 text-gold"
        />

        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          placeholder={label}
          value={value}
          onChange={onChange}
          disabled={disabled}
          maxLength={72}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${id}-error` : undefined
          }
          className={`app-input min-h-[58px] w-full rounded-2xl pl-12 pr-14 ${
            error ? "!border-red-500" : ""
          }`}
        />

        <button
          type="button"
          disabled={disabled}
          aria-label={
            visible
              ? `Hide ${label}`
              : `Show ${label}`
          }
          aria-pressed={visible}
          onClick={onToggle}
          className="absolute right-3 flex size-10 items-center justify-center rounded-lg text-gold"
        >
          {visible
            ? <EyeOff size={19} />
            : <Eye size={19} />}
        </button>

      </div>

      {error && (
        <p
          id={`${id}-error`}
          className="app-field-error text-xs"
        >
          {error}
        </p>
      )}

    </div>
  );
}

// ==========================================
// 04. PASSWORD STRENGTH CHECKLIST
// ==========================================

function PasswordCheck({
  passed,
  children,
}) {
  return (
    <div className="flex items-center gap-2">

      {passed ? (
        <CheckCircle2
          size={15}
          className="shrink-0 text-emerald-500"
        />
      ) : (
        <Circle
          size={15}
          className="app-muted shrink-0"
        />
      )}

      <span
        className={`text-xs ${
          passed
            ? "text-emerald-500"
            : "app-muted"
        }`}
      >
        {children}
      </span>

    </div>
  );
}

function PasswordStrength({
  password,
  analysis,
}) {
  if (!password) {
    return null;
  }

  const checks = analysis.checks;

  const score = [
    checks.minimumLength,
    checks.uppercase,
    checks.lowercase,
    checks.number,
    checks.specialCharacter,
  ].filter(Boolean).length;

  const level =
    !checks.minimumLength ||
    !checks.maximumLength ||
    !checks.notCommon ||
    !checks.noControlCharacters
      ? 1
      : score >= 5 && password.length >= 16
        ? 4
        : score >= 4
          ? 3
          : score >= 3
            ? 2
            : 1;

  const strength =
    STRENGTH_LEVELS[level - 1];

  return (
    <div className="space-y-4 rounded-2xl border border-gold/15 bg-gold/5 p-4">

      <div className="flex items-center justify-between">

        <span className="text-xs font-medium">
          Password strength
        </span>

        <span
          className="text-xs font-semibold"
          style={{
            color: strength.color,
          }}
        >
          {strength.label}
        </span>

      </div>

      <div
        role="meter"
        aria-label="Estimated password strength"
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={level}
        aria-valuetext={strength.label}
        className="grid grid-cols-4 gap-1.5"
      >
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-1.5 rounded-full transition-colors motion-reduce:transition-none"
            style={{
              backgroundColor:
                item <= level
                  ? strength.color
                  : "#88888825",
            }}
          />
        ))}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">

        <PasswordCheck passed={checks.minimumLength}>
          At least 12 characters
        </PasswordCheck>

        <PasswordCheck passed={checks.maximumLength}>
          Within 72-byte limit
        </PasswordCheck>

        <PasswordCheck passed={checks.notCommon}>
          Not on local common-password list
        </PasswordCheck>

        <PasswordCheck passed={checks.noControlCharacters}>
          Supported characters
        </PasswordCheck>

        <PasswordCheck passed={checks.uppercase}>
          Uppercase letter
        </PasswordCheck>

        <PasswordCheck passed={checks.lowercase}>
          Lowercase letter
        </PasswordCheck>

        <PasswordCheck passed={checks.number}>
          Number
        </PasswordCheck>

        <PasswordCheck passed={checks.specialCharacter}>
          Special character
        </PasswordCheck>

      </div>

      <p className="app-muted text-[11px] leading-relaxed">
        Choose a unique password or long passphrase.
        Character variety can improve strength,
        but this estimate is not a security guarantee.
      </p>

    </div>
  );
}

// ==========================================
// 05. SECURITY INFORMATION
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
// 06. RECOVERY PROGRESS
// ==========================================

function RecoveryProgress({
  verified,
  completed,
}) {
  const steps = [
    {
      label: "Recovery",
      icon: KeyRound,
      done: verified || completed,
    },
    {
      label: "Verification",
      icon: ShieldCheck,
      done: verified || completed,
    },
    {
      label: "New password",
      icon: LockKeyhole,
      done: completed,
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
                  step.done
                    ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-500"
                    : "border-gold/25 bg-gold/5 text-gold"
                }`}
              >
                {step.done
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
// 07. MAIN RESET PASSWORD PAGE
// ==========================================

export default function ResetPasswordPage() {
  const auth = useAuth();

  const {
    preferences,
    animationsEnabled,
    toggleTheme,
    setSound,
    feedback,
  } = useAppPreferences();

  const [password, setPassword] =
    useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmation, setShowConfirmation] =
    useState(false);

  const [errors, setErrors] =
    useState({});

  const [localError, setLocalError] =
    useState(null);

  const [submitting, setSubmitting] =
    useState(false);

  const [completed, setCompleted] =
    useState(false);

  const [signingOut, setSigningOut] =
    useState(false);

  const [signedOut, setSignedOut] =
    useState(false);

  const submitLock = useRef(false);

  const mounted = useRef(false);

  // ========================================
  // 08. PAGE LIFECYCLE
  // ========================================

  useEffect(() => {
    mounted.current = true;

    function hidePasswords() {
      if (
        document.visibilityState === "hidden"
      ) {
        setShowPassword(false);
        setShowConfirmation(false);
      }
    }

    document.addEventListener(
      "visibilitychange",
      hidePasswords
    );

    return () => {
      mounted.current = false;

      document.removeEventListener(
        "visibilitychange",
        hidePasswords
      );
    };
  }, []);

  // ========================================
  // 09. ACCOUNT CHANGE PROTECTION
  // ========================================

  useEffect(() => {
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmation(false);
    setErrors({});
  }, [auth.userId]);

  // ========================================
  // 10. DERIVED SECURITY STATE
  //
  // A browser recovery flag is not proof
  // of server-side authorization.
  // ========================================

  const recoveryReady =
    RESET_CONFIG.callbackReady &&
    RESET_CONFIG.recoveryEnabled;

  const verifiedRecoverySession =
    auth.ready &&
    auth.hasVerifiedIdentity &&
    Boolean(auth.userId) &&
    Boolean(auth.assurance) &&
    auth.recoveryMode === true &&
    !auth.requiresMfa;

  const busy =
    submitting ||
    signingOut ||
    auth.loading;

  const canReset =
    recoveryReady &&
    verifiedRecoverySession &&
    auth.configured &&
    auth.online &&
    !busy &&
    !completed;

  const analysis =
    auth.analyzePassword(password);

  const passwordsMatch =
    confirmPassword.length > 0 &&
    password === confirmPassword;

  // ========================================
  // 11. CLEAR SENSITIVE FORM DATA
  // ========================================

  function clearPasswords() {
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmation(false);
  }

  // ========================================
  // 12. UPDATE PASSWORD FIELD
  // ========================================

  function handlePasswordChange(event) {
    setPassword(event.target.value);

    setErrors({});

    setLocalError(null);
  }

  function handleConfirmationChange(event) {
    setConfirmPassword(
      event.target.value
    );

    setErrors((previous) => ({
      ...previous,
      confirmPassword: null,
    }));

    setLocalError(null);
  }

  // ========================================
  // 13. SECURE PASSWORD RESET
  // ========================================

  async function handleReset(event) {
    event.preventDefault();

    if (
      submitLock.current ||
      !canReset
    ) {
      return;
    }

    setLocalError(null);

    auth.clearError();

    const validation =
      auth.validatePassword(password);

    const confirmation =
      auth.validatePasswordConfirmation(
        password,
        confirmPassword
      );

    const nextErrors = {};

    if (!validation.valid) {
      nextErrors.password =
        validation.errors.join(" ");
    }

    if (!confirmation.valid) {
      nextErrors.confirmPassword =
        confirmation.error;
    }

    if (
      Object.keys(nextErrors).length > 0
    ) {
      setErrors(nextErrors);

      void feedback("error");

      return;
    }

    submitLock.current = true;

    setSubmitting(true);

    setErrors({});

    setShowPassword(false);

    setShowConfirmation(false);

    try {
      const result =
        await auth.resetPassword({
          password,
          confirmPassword,
        });

      if (!mounted.current) {
        return;
      }

      if (!result.success) {
        setLocalError(
          result.error?.message ??
          "Unable to update your password."
        );

        return;
      }

      clearPasswords();

      // Only show success after the
      // authentication provider confirms
      // the password update.

      setCompleted(true);

    } catch {
      if (mounted.current) {
        setLocalError(
          "Unable to complete password recovery. Please try again."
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
  // 14. SIGN OUT AFTER PASSWORD RESET
  // ========================================

  async function handleSignOut() {
    if (
      submitLock.current ||
      busy
    ) {
      return;
    }

    submitLock.current = true;

    setSigningOut(true);

    setLocalError(null);

    try {
      const result =
        await auth.logoutAllSessions();

      if (!mounted.current) {
        return;
      }

      if (!result.success) {
        setLocalError(
          "Unable to sign out all sessions. Please try again."
        );

        return;
      }

      clearPasswords();

      setSignedOut(true);

    } catch {
      if (mounted.current) {
        setLocalError(
          "Unable to complete sign out."
        );
      }

    } finally {
      submitLock.current = false;

      if (mounted.current) {
        setSigningOut(false);
      }
    }
  }

  // ========================================
  // 15. PREMIUM PAGE INTERFACE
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

        <ResetBackground />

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

                  Restore your{" "}

                  <span className="gold-text">
                    account security.
                  </span>

                </h1>

                <p className="app-muted mx-auto max-w-md text-sm leading-7">
                  Create a new password to protect
                  your SPL Tradex Pro account.
                </p>

              </div>

              <div className="premium-card space-y-6 rounded-3xl p-6">

                <SecurityItem
                  icon={ShieldCheck}
                  title="Verified recovery"
                  description="Password updates require a valid authenticated recovery session."
                />

                <SecurityItem
                  icon={Fingerprint}
                  title="Multi-factor protection"
                  description="Complete additional verification when required."
                />

                <SecurityItem
                  icon={LockKeyhole}
                  title="Password privacy"
                  description="Passwords are not stored in local application preferences."
                />

              </div>

            </motion.section>

            {/* PREMIUM RESET CARD */}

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

                <RecoveryProgress
                  verified={verifiedRecoverySession}
                  completed={completed}
                />

                {/* CONFIGURATION WARNING */}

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
                        Recovery integration pending
                      </p>

                      <p className="app-muted mt-1 text-xs leading-relaxed">
                        Password reset will be enabled
                        after the secure authentication
                        callback is configured.
                      </p>

                    </div>
                  </div>
                )}

                {auth.ready && !auth.configured && (
                  <p
                    role="status"
                    className="mb-5 rounded-xl border border-amber-500/25 p-4 text-xs"
                  >
                    Supabase authentication is not configured.
                  </p>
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

                {/* PASSWORD UPDATE SUCCESS */}

                {completed ? (

                  <motion.div
                    initial={
                      animationsEnabled
                        ? { opacity: 0, scale: 0.96 }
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
                        Password updated
                      </h2>

                      <p className="app-muted mt-3 text-sm leading-relaxed">
                        Your authentication provider
                        has confirmed the password update.
                      </p>

                    </div>

                    <div className="rounded-2xl border border-gold/20 bg-gold/5 p-4">

                      <ShieldCheck
                        size={24}
                        className="mx-auto mb-3 text-gold"
                      />

                      <p className="app-muted text-xs leading-relaxed">
                        For additional protection,
                        sign out all sessions and
                        sign in using your new password.
                      </p>

                    </div>

                    {!signedOut ? (

                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleSignOut}
                        className="gold-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl disabled:opacity-50"
                      >

                        {signingOut ? (
                          <LoaderCircle
                            size={20}
                            className="motion-safe:animate-spin"
                          />
                        ) : (
                          <LogOut size={19} />
                        )}

                        {signingOut
                          ? "Signing out..."
                          : "Sign out all sessions"}

                      </button>

                    ) : (

                      <Link
                        href="/login"
                        className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
                      >
                        Sign in with new password

                        <ArrowRight size={19} />
                      </Link>

                    )}

                  </motion.div>

                ) : !auth.ready || auth.isVerifying ? (

                  /* SESSION VERIFICATION */

                  <div
                    role="status"
                    className="space-y-5 py-8 text-center"
                  >

                    <LoaderCircle
                      size={40}
                      className="mx-auto text-gold motion-safe:animate-spin"
                    />

                    <h2 className="text-xl font-semibold">
                      Checking recovery session
                    </h2>

                    <p className="app-muted text-sm">
                      Verifying authentication status...
                    </p>

                  </div>

                ) : auth.requiresMfa ? (

                  /* MFA REQUIRED */

                  <div className="space-y-5 text-center">

                    <Fingerprint
                      size={44}
                      className="mx-auto text-gold"
                    />

                    <h2 className="text-2xl font-semibold">
                      Additional verification required
                    </h2>

                    <p className="app-muted text-sm leading-relaxed">
                      Complete multi-factor authentication
                      before updating your password.
                    </p>

                    <Link
                      href={
                        RESET_CONFIG.mfaPageReady
                          ? "/auth/mfa"
                          : "/login"
                      }
                      className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
                    >
                      Continue verification

                      <ArrowRight size={18} />
                    </Link>

                  </div>

                ) : !verifiedRecoverySession ? (

                  /* INVALID OR MISSING RECOVERY SESSION */

                  <div className="space-y-5 text-center">

                    <div className="mx-auto flex size-20 items-center justify-center rounded-3xl border border-amber-500/25 bg-amber-500/10">

                      <ShieldCheck
                        size={36}
                        className="text-amber-500"
                      />

                    </div>

                    <h2 className="text-2xl font-semibold">
                      Recovery session required
                    </h2>

                    <p className="app-muted text-sm leading-relaxed">
                      Open a valid password recovery
                      link from your email. Your
                      current recovery session is
                      missing or unavailable.
                    </p>

                    <button
                      type="button"
                      disabled={
                        busy ||
                        !auth.configured ||
                        !auth.online
                      }
                      onClick={() => {
                        void auth.synchronizeAuth({
                          force: true,
                        });
                      }}
                      className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:opacity-50"
                    >
                      <RefreshCw size={17} />

                      Check session again
                    </button>

                    <Link
                      href={
                        RESET_CONFIG.forgotPasswordReady
                          ? "/forgot-password"
                          : "/login"
                      }
                      className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
                    >
                      {RESET_CONFIG.forgotPasswordReady
                        ? "Request new recovery link"
                        : "Return to login"}

                      <ArrowRight size={18} />
                    </Link>

                  </div>

                ) : (

                  /* NEW PASSWORD FORM */

                  <>

                    <div className="mb-7">

                      <div className="mb-5 flex size-14 items-center justify-center rounded-2xl border border-gold/25 bg-gold/10 text-gold">

                        <KeyRound size={28} />

                      </div>

                      <h2 className="text-3xl font-semibold tracking-tight">
                        Reset password
                      </h2>

                      <p className="app-muted mt-3 text-sm leading-relaxed">
                        Create a strong and unique
                        password for your account.
                      </p>

                    </div>

                    <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">

                      <ShieldCheck
                        size={18}
                        className="text-emerald-500"
                      />

                      <span className="text-xs text-emerald-500">
                        Recovery session recognized
                      </span>

                    </div>

                    <form
                      onSubmit={handleReset}
                      noValidate
                      className="space-y-5"
                    >

                      <PasswordInput
                        id="new-password"
                        label="New password"
                        value={password}
                        visible={showPassword}
                        disabled={!canReset}
                        error={errors.password}
                        onChange={handlePasswordChange}
                        onToggle={() => {
                          setShowPassword(
                            (previous) => !previous
                          );

                          void feedback("click");
                        }}
                      />

                      <PasswordStrength
                        password={password}
                        analysis={analysis}
                      />

                      <PasswordInput
                        id="confirm-password"
                        label="Confirm password"
                        value={confirmPassword}
                        visible={showConfirmation}
                        disabled={!canReset}
                        error={errors.confirmPassword}
                        onChange={handleConfirmationChange}
                        onToggle={() => {
                          setShowConfirmation(
                            (previous) => !previous
                          );

                          void feedback("click");
                        }}
                      />

                      {confirmPassword && (
                        <div
                          aria-live="polite"
                          className={`flex items-center gap-2 text-xs ${
                            passwordsMatch
                              ? "text-emerald-500"
                              : "text-red-500"
                          }`}
                        >

                          {passwordsMatch
                            ? <CheckCircle2 size={15} />
                            : <AlertCircle size={15} />}

                          {passwordsMatch
                            ? "Passwords match"
                            : "Passwords do not match"}

                        </div>
                      )}

                      <motion.button
                        type="submit"
                        disabled={!canReset}
                        whileTap={
                          animationsEnabled && canReset
                            ? { scale: 0.98 }
                            : undefined
                        }
                        className="gold-button flex min-h-[58px] w-full items-center justify-center gap-3 rounded-2xl text-base font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                      >

                        {submitting ? (

                          <>
                            <LoaderCircle
                              size={21}
                              className="motion-safe:animate-spin"
                            />

                            Updating password...
                          </>

                        ) : (

                          <>
                            Update password

                            <ArrowRight size={20} />
                          </>

                        )}

                      </motion.button>

                    </form>

                  </>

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

                {/* SECURITY DISCLOSURE */}

                <div className="mt-7 flex items-start gap-3 rounded-xl border border-gold/15 bg-gold/5 p-4">

                  <ShieldCheck
                    size={19}
                    className="shrink-0 text-gold"
                  />

                  <p className="app-muted text-[11px] leading-relaxed">
                    Never share your password,
                    verification code or recovery
                    link with anyone.
                  </p>

                </div>

              </div>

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
// ADVANCED PREMIUM RESET PASSWORD PAGE V1
// ==========================================

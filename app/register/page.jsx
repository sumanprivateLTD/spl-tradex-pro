
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED PREMIUM REGISTRATION PAGE
// VERSION 1.0
// ==========================================

import {
  useState,
  useEffect,
  useRef,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  motion,
  MotionConfig,
} from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  UserRound,
  UserPlus,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  Circle,
  AlertCircle,
  LoaderCircle,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Globe,
  Sparkles,
  WifiOff,
  TrendingUp,
} from "lucide-react";

import BrandLogo from "@/components/BrandLogo";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. REGISTRATION CONFIGURATION
// ==========================================

const REGISTER_CONFIG = Object.freeze({
  verificationPageReady: false,
  callbackReady: false,
  termsPageReady: false,
  privacyPageReady: false,
  mfaPageReady: false,
  productionRegistrationEnabled: false,
});

const INITIAL_FORM = {
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
  acceptTerms: false,
};

// ==========================================
// 02. PREMIUM BACKGROUND
// ==========================================

function RegisterBackground() {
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
// 03. PREMIUM REGISTRATION INPUT
// ==========================================

function RegisterInput({
  id,
  label,
  icon: Icon,
  error,
  trailing,
  ...props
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
        <Icon
          size={19}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 text-gold"
        />

        <input
          {...props}
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${id}-error` : undefined
          }
          className={`app-input min-h-[56px] w-full rounded-2xl pl-12 ${
            trailing ? "pr-14" : "pr-4"
          } ${
            error ? "!border-red-500" : ""
          }`}
        />

        {trailing && (
          <div className="absolute right-3">
            {trailing}
          </div>
        )}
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
// 04. PASSWORD VISIBILITY BUTTON
// ==========================================

function PasswordVisibility({
  visible,
  onToggle,
  disabled,
  label,
}) {
  return (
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
      className="flex size-10 items-center justify-center rounded-lg text-gold"
    >
      {visible
        ? <EyeOff size={19} />
        : <Eye size={19} />}
    </button>
  );
}

// ==========================================
// 05. PASSWORD STRENGTH INDICATOR
// ==========================================

const STRENGTH_CONFIG = {
  weak: {
    label: "Weak",
    color: "#ef4444",
    level: 1,
  },
  fair: {
    label: "Fair",
    color: "#f59e0b",
    level: 2,
  },
  strong: {
    label: "Strong",
    color: "#84cc16",
    level: 3,
  },
  very_strong: {
    label: "Very strong",
    color: "#10b981",
    level: 4,
  },
};

function PasswordCheck({
  passed,
  children,
}) {
  return (
    <div className="flex items-center gap-2">
      {passed ? (
        <CheckCircle2
          size={14}
          className="shrink-0 text-emerald-500"
        />
      ) : (
        <Circle
          size={14}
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

  const strength =
    STRENGTH_CONFIG[analysis.strength] ??
    STRENGTH_CONFIG.weak;

  const checks = analysis.checks;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-4 rounded-2xl border border-gold/15 bg-gold/5 p-4"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium">
          Password strength
        </span>

        <span
          className="text-xs font-semibold"
          style={{ color: strength.color }}
        >
          {strength.label}
        </span>
      </div>

      <div
        role="meter"
        aria-label="Password strength"
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={strength.level}
        aria-valuetext={strength.label}
        className="grid grid-cols-4 gap-1.5"
      >
        {[1, 2, 3, 4].map((level) => (
          <motion.div
            key={level}
            className="h-1.5 rounded-full"
            animate={{
              backgroundColor:
                level <= strength.level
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

        <PasswordCheck passed={checks.notCommon}>
          Not a known common password
        </PasswordCheck>

        <PasswordCheck passed={checks.noControlCharacters}>
          Supported characters
        </PasswordCheck>
      </div>

      <p className="app-muted text-[11px] leading-relaxed">
        Use a unique password or a long passphrase.
        The strength indicator is an estimate,
        not a security guarantee.
      </p>
    </motion.div>
  );
}

// ==========================================
// 06. FEATURE INFORMATION
// ==========================================

function FeatureItem({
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
// 07. MAIN REGISTRATION PAGE
// ==========================================

export default function RegisterPage() {
  const router = useRouter();
  const auth = useAuth();

  const {
    preferences,
    animationsEnabled,
    toggleTheme,
    setSound,
    feedback,
  } = useAppPreferences();

  const [form, setForm] =
    useState(INITIAL_FORM);

  const [errors, setErrors] =
    useState({});

  const [localError, setLocalError] =
    useState(null);

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmation, setShowConfirmation] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [registrationSubmitted, setRegistrationSubmitted] =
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
  // 09. VERIFIED SESSION REDIRECT
  // ========================================

  useEffect(() => {
    if (
      !auth.ready ||
      auth.isBusy ||
      auth.isVerifying
    ) {
      return;
    }

    if (auth.requiresMfa) {
      if (REGISTER_CONFIG.mfaPageReady) {
        router.replace("/auth/mfa");
      }

      return;
    }

    if (auth.recoveryMode) {
      return;
    }

    if (auth.requiresEmailVerification) {
      if (
        REGISTER_CONFIG.verificationPageReady
      ) {
        router.replace("/verify-email");
      }

      return;
    }

    if (
      auth.isAuthenticated &&
      auth.canAccessAccount
    ) {
      router.replace("/");
    }
  }, [
    auth.ready,
    auth.isBusy,
    auth.isVerifying,
    auth.requiresMfa,
    auth.recoveryMode,
    auth.requiresEmailVerification,
    auth.isAuthenticated,
    auth.canAccessAccount,
    router,
  ]);

  // ========================================
  // 10. FORM STATE MANAGEMENT
  // ========================================

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => {
      const next = { ...previous };

      delete next[field];

      if (field === "password") {
        delete next.confirmPassword;
      }

      return next;
    });

    setLocalError(null);

    if (auth.operationError) {
      auth.clearError();
    }
  }

  // ========================================
  // 11. DERIVED FORM STATE
  // ========================================

  const analysis =
    auth.analyzePassword(form.password);

  const passwordsMatch =
    form.confirmPassword.length > 0 &&
    form.password === form.confirmPassword;

  const busy =
    submitting || auth.loading;

  const legalReady =
    REGISTER_CONFIG.termsPageReady &&
    REGISTER_CONFIG.privacyPageReady;

  const registrationReady =
    REGISTER_CONFIG.productionRegistrationEnabled &&
    REGISTER_CONFIG.callbackReady &&
    REGISTER_CONFIG.verificationPageReady &&
    legalReady;

  const requiresAction =
    auth.requiresMfa ||
    auth.requiresEmailVerification ||
    auth.recoveryMode;

  const formDisabled =
    busy ||
    !auth.ready ||
    !auth.configured ||
    !auth.online ||
    auth.hasVerifiedIdentity ||
    registrationSubmitted;

  const errorMessage =
    localError ||
    auth.operationError?.message ||
    auth.verificationError?.message ||
    null;

  // ========================================
  // 12. ACCOUNT REGISTRATION
  // ========================================

  async function handleRegister(event) {
    event.preventDefault();

    if (
      submitLock.current ||
      formDisabled ||
      !registrationReady
    ) {
      return;
    }

    setLocalError(null);
    auth.clearError();

    const validation =
      auth.validateRegistrationForm(form);

    if (!validation.valid) {
      setErrors(validation.errors ?? {});
      void feedback("error");
      return;
    }

    submitLock.current = true;

    setSubmitting(true);
    setErrors({});
    setShowPassword(false);
    setShowConfirmation(false);

    try {
      const result = await auth.register({
        fullName:
          validation.normalized.fullName,

        email:
          validation.normalized.email,

        password:
          form.password,

        confirmPassword:
          form.confirmPassword,

        acceptTerms:
          form.acceptTerms,
      });

      if (!mounted.current) {
        return;
      }

      if (!result.success) {
        setErrors(result.fieldErrors ?? {});

        setLocalError(
          result.error?.message ??
          "Unable to complete registration."
        );

        return;
      }

      setForm((previous) => ({
        ...previous,
        password: "",
        confirmPassword: "",
      }));

      setRegistrationSubmitted(true);

      // A successful signup response does not
      // prove that a new account was created.
      // Wait for verified authentication.

    } catch {
      if (mounted.current) {
        setLocalError(
          "Unable to complete registration. Please try again."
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
  // 13. SIGN OUT EXISTING SESSION
  // ========================================

  async function handleSignOut() {
    setLocalError(null);

    try {
      const result = await auth.logout();

      if (!mounted.current) {
        return;
      }

      if (!result.success) {
        setLocalError(
          result.error?.message ??
          "Unable to sign out."
        );

        return;
      }

      setForm(INITIAL_FORM);
      setRegistrationSubmitted(false);
      setShowPassword(false);
      setShowConfirmation(false);

    } catch {
      if (mounted.current) {
        setLocalError("Unable to sign out.");
      }
    }
  }

  // ========================================
  // 14. PREMIUM REGISTRATION INTERFACE
  // ========================================

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled ? "user" : "always"
      }
    >
      <main className="relative isolate min-h-[80dvh] overflow-hidden px-4 py-5 sm:px-8 sm:py-8">

        <RegisterBackground />

        <div className="relative z-10 mx-auto max-w-6xl">

          {/* Top navigation */}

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

            {/* Desktop branding */}

            <motion.section
              initial={
                animationsEnabled
                  ? { opacity: 0, x: -20 }
                  : false
              }
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4 }}
              className="hidden space-y-8 px-6 lg:block"
            >

              <BrandLogo />

              <div className="space-y-4 text-center">

                <div className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-gold/5 px-4 py-2 text-xs font-medium text-gold">
                  <Sparkles size={14} />
                  PREMIUM MARKET EXPERIENCE
                </div>

                <h1 className="text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
                  Begin your{" "}
                  <span className="gold-text">
                    trading journey.
                  </span>
                </h1>

                <p className="app-muted mx-auto max-w-md text-sm leading-7">
                  Create your personal account and
                  explore professional cryptocurrency
                  and forex market tools.
                </p>

              </div>

              <div className="premium-card space-y-6 rounded-3xl p-6">

                <FeatureItem
                  icon={Globe}
                  title="Global markets"
                  description="Explore cryptocurrency and forex instruments."
                />

                <FeatureItem
                  icon={TrendingUp}
                  title="Professional analytics"
                  description="Market charts, watchlists and paper trading tools."
                />

                <FeatureItem
                  icon={ShieldCheck}
                  title="Account protection"
                  description="Email verification and multi-factor authentication support."
                />

              </div>

            </motion.section>

            {/* Registration card */}

            <motion.section
              initial={
                animationsEnabled
                  ? { opacity: 0, y: 20 }
                  : false
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="mx-auto w-full max-w-[520px]"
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

                {/* Heading */}

                <div className="mb-7">

                  <div className="mb-5 flex size-14 items-center justify-center rounded-2xl border border-gold/25 bg-gold/10 text-gold">
                    <UserPlus size={26} />
                  </div>

                  <h2 className="text-3xl font-semibold tracking-tight">
                    Create account
                  </h2>

                  <p className="app-muted mt-2 text-sm leading-relaxed">
                    Join the SPL Tradex Pro experience.
                  </p>

                </div>

                {/* Service readiness */}

                {!registrationReady && (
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
                        Registration preview
                      </p>

                      <p className="app-muted mt-1 text-xs leading-relaxed">
                        Account creation will be enabled
                        after verification, callback and
                        legal pages are configured.
                        Do not enter real credentials yet.
                      </p>
                    </div>
                  </div>
                )}

                {auth.ready && !auth.configured && (
                  <div className="mb-5 rounded-xl border border-amber-500/25 p-4 text-xs">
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

                {errorMessage && (
                  <div
                    role="alert"
                    className="mb-5 flex gap-3 rounded-xl border border-red-500/25 bg-red-500/5 p-4"
                  >
                    <AlertCircle
                      size={19}
                      className="shrink-0 text-red-500"
                    />

                    <p className="text-sm text-red-500">
                      {errorMessage}
                    </p>
                  </div>
                )}

                {/* Existing account verification */}

                {requiresAction ? (

                  <div className="space-y-4">

                    <div className="rounded-2xl border border-gold/20 bg-gold/5 p-5">

                      <ShieldCheck
                        size={30}
                        className="mb-3 text-gold"
                      />

                      <h3 className="font-semibold">
                        Account verification required
                      </h3>

                      <p className="app-muted mt-2 text-sm">
                        Complete the required account
                        verification before continuing.
                      </p>

                    </div>

                    <Link
                      href="/login"
                      className="gold-button flex min-h-12 items-center justify-center rounded-xl"
                    >
                      Return to login
                    </Link>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSignOut}
                      className="glass-button min-h-12 w-full rounded-xl"
                    >
                      Sign out
                    </button>

                  </div>

                ) : auth.isAuthenticated ? (

                  <div
                    role="status"
                    className="space-y-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 text-center"
                  >
                    <CheckCircle2
                      size={36}
                      className="mx-auto text-emerald-500"
                    />

                    <p className="font-semibold">
                      Account authenticated
                    </p>

                    <p className="app-muted text-sm">
                      Opening your dashboard...
                    </p>
                  </div>

                ) : registrationSubmitted ? (

                  <div
                    role="status"
                    className="space-y-5 text-center"
                  >

                    <div className="mx-auto flex size-20 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-gold">
                      <Mail size={36} />
                    </div>

                    <h3 className="text-2xl font-semibold">
                      Check your email
                    </h3>

                    <p className="app-muted text-sm leading-relaxed">
                      If registration is available for
                      your email address, follow the
                      verification instructions sent
                      to your inbox.
                    </p>

                    <Link
                      href="/login"
                      className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
                    >
                      Continue to login
                      <ArrowRight size={18} />
                    </Link>

                  </div>

                ) : (

                  <form
                    onSubmit={handleRegister}
                    noValidate
                    className="space-y-5"
                  >

                    {/* Full name */}

                    <RegisterInput
                      id="register-name"
                      label="Full name"
                      icon={UserRound}
                      type="text"
                      name="fullName"
                      autoComplete="name"
                      placeholder="Enter your full name"
                      maxLength={80}
                      value={form.fullName}
                      disabled={formDisabled}
                      required
                      error={errors.fullName}
                      onChange={(event) => {
                        updateField(
                          "fullName",
                          event.target.value
                        );
                      }}
                    />

                    {/* Email address */}

                    <RegisterInput
                      id="register-email"
                      label="Email address"
                      icon={Mail}
                      type="email"
                      name="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="Enter your email"
                      maxLength={254}
                      value={form.email}
                      disabled={formDisabled}
                      required
                      error={errors.email}
                      onChange={(event) => {
                        updateField(
                          "email",
                          event.target.value
                        );
                      }}
                    />

                    {/* Password */}

                    <RegisterInput
                      id="register-password"
                      label="Create password"
                      icon={LockKeyhole}
                      type={
                        showPassword
                          ? "text"
                          : "password"
                      }
                      name="password"
                      autoComplete="new-password"
                      placeholder="Create a strong password"
                      value={form.password}
                      disabled={formDisabled}
                      required
                      error={errors.password}
                      onChange={(event) => {
                        updateField(
                          "password",
                          event.target.value
                        );
                      }}
                      trailing={
                        <PasswordVisibility
                          label="password"
                          visible={showPassword}
                          disabled={formDisabled}
                          onToggle={() => {
                            setShowPassword(
                              (previous) => !previous
                            );

                            void feedback("click");
                          }}
                        />
                      }
                    />

                    <PasswordStrength
                      password={form.password}
                      analysis={analysis}
                    />

                    {/* Confirm password */}

                    <RegisterInput
                      id="register-confirm-password"
                      label="Confirm password"
                      icon={LockKeyhole}
                      type={
                        showConfirmation
                          ? "text"
                          : "password"
                      }
                      name="confirmPassword"
                      autoComplete="new-password"
                      placeholder="Confirm your password"
                      value={form.confirmPassword}
                      disabled={formDisabled}
                      required
                      error={errors.confirmPassword}
                      onChange={(event) => {
                        updateField(
                          "confirmPassword",
                          event.target.value
                        );
                      }}
                      trailing={
                        <PasswordVisibility
                          label="password confirmation"
                          visible={showConfirmation}
                          disabled={formDisabled}
                          onToggle={() => {
                            setShowConfirmation(
                              (previous) => !previous
                            );

                            void feedback("click");
                          }}
                        />
                      }
                    />

                    {form.confirmPassword && (
                      <div
                        aria-live="polite"
                        className={`flex items-center gap-2 text-xs ${
                          passwordsMatch
                            ? "text-emerald-500"
                            : "text-red-500"
                        }`}
                      >
                        {passwordsMatch ? (
                          <CheckCircle2 size={15} />
                        ) : (
                          <AlertCircle size={15} />
                        )}

                        {passwordsMatch
                          ? "Passwords match"
                          : "Passwords do not match"}
                      </div>
                    )}

                    {/* Legal acceptance */}

                    <div className="rounded-2xl border border-gold/15 bg-gold/5 p-4">

                      <div className="flex items-start gap-3">

                        <input
                          id="register-terms"
                          type="checkbox"
                          checked={form.acceptTerms}
                          disabled={
                            formDisabled || !legalReady
                          }
                          onChange={(event) => {
                            updateField(
                              "acceptTerms",
                              event.target.checked
                            );

                            void feedback("click");
                          }}
                          className="mt-1 size-4 shrink-0 accent-[#b99543]"
                        />

                        <div className="text-xs leading-6">

                          <label htmlFor="register-terms">
                            I agree to the{" "}
                          </label>

                          {REGISTER_CONFIG.termsPageReady ? (
                            <Link
                              href="/terms"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-gold underline"
                            >
                              Terms & Conditions
                            </Link>
                          ) : (
                            <span className="text-gold">
                              Terms & Conditions
                            </span>
                          )}

                          {" "}and{" "}

                          {REGISTER_CONFIG.privacyPageReady ? (
                            <Link
                              href="/privacy"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-gold underline"
                            >
                              Privacy Policy
                            </Link>
                          ) : (
                            <span className="text-gold">
                              Privacy Policy
                            </span>
                          )}

                          {!legalReady && (
                            <p className="app-muted mt-2">
                              Legal documents are not yet available.
                            </p>
                          )}

                        </div>
                      </div>

                      {errors.acceptTerms && (
                        <p className="app-field-error mt-2 text-xs">
                          {errors.acceptTerms}
                        </p>
                      )}

                    </div>

                    {/* Create account button */}

                    <motion.button
                      type="submit"
                      disabled={
                        formDisabled ||
                        !registrationReady
                      }
                      whileTap={
                        animationsEnabled &&
                        !formDisabled &&
                        registrationReady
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
                            ? "Creating account..."
                            : "Checking session..."}
                        </>
                      ) : (
                        <>
                          Create account
                          <ArrowRight size={20} />
                        </>
                      )}

                    </motion.button>

                  </form>

                )}

                {/* Existing account login */}

                <div className="my-7 border-t border-gold/15" />

                <div className="text-center">

                  <p className="app-muted text-sm">
                    Already have an account?
                  </p>

                  <Link
                    href="/login"
                    onClick={() => {
                      void feedback("navigation");
                    }}
                    className="mt-3 inline-block text-sm font-semibold text-gold hover:underline"
                  >
                    Sign in to your account
                  </Link>

                </div>

                {/* Security footer */}

                <div className="mt-7 flex items-center justify-center gap-2 rounded-xl border border-gold/15 bg-gold/5 p-3">

                  <ShieldCheck
                    size={16}
                    className="shrink-0 text-gold"
                  />

                  <span className="app-muted text-center text-[11px]">
                    Account registration · Development edition
                  </span>

                </div>

              </div>

              <div className="mt-6 space-y-3 text-center">

                <p className="text-xs tracking-[0.2em] text-gold">
                  CRYPTO · FOREX
                </p>

                <p className="app-muted text-xs leading-relaxed">
                  Sample market data and paper trading.
                  Real-money operations are disabled.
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
// ADVANCED PREMIUM REGISTRATION PAGE V1
// ==========================================

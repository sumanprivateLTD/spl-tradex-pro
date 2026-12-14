
"use client";

// ==========================================
// SPL TRADEX PRO
// PREMIUM PASSWORD RESET CENTER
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
  ShieldAlert,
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

const RESET_CONFIG = Object.freeze({
  version: 2,

  callbackReady: true,
  forgotPasswordReady: true,
  mfaPageReady: true,

  // Keep disabled until server-side recovery
  // authorization has been implemented and tested.

  recoveryEnabled: false,

  maximumPasswordLength: 72,
});

const STRENGTH_LEVELS = Object.freeze([
  { label: "Weak", color: "#ef4444" },
  { label: "Fair", color: "#f59e0b" },
  { label: "Strong", color: "#84cc16" },
  { label: "Very strong", color: "#10b981" },
]);

// ==========================================
// 02. PREMIUM BACKGROUND
// ==========================================

function ResetBackground() {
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
// 04. STATUS MESSAGE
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
// 05. PREMIUM PASSWORD INPUT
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
          autoCapitalize="none"
          spellCheck={false}
          placeholder={label}
          value={value}
          onChange={onChange}
          disabled={disabled}
          maxLength={
            RESET_CONFIG.maximumPasswordLength
          }
          required
          aria-invalid={Boolean(error)}
          aria-describedby={
            error
              ? `${id}-error`
              : undefined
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
          className="absolute right-3 flex size-10 items-center justify-center rounded-lg text-gold disabled:opacity-40"
        >
          {visible ? (
            <EyeOff size={19} />
          ) : (
            <Eye size={19} />
          )}
        </button>
      </div>

      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="app-field-error text-xs"
        >
          {error}
        </p>
      )}
    </div>
  );
}

// ==========================================
// 06. PASSWORD REQUIREMENT CHECK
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

// ==========================================
// 07. PASSWORD STRENGTH ENGINE UI
// ==========================================

function PasswordStrength({
  password,
  analysis,
  animationsEnabled,
}) {
  if (!password) return null;

  const checks = analysis?.checks ?? {};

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
    <motion.div
      initial={
        animationsEnabled
          ? { opacity: 0, y: 5 }
          : false
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: animationsEnabled ? 0.2 : 0,
      }}
      className="space-y-4 rounded-2xl border p-4"
      style={{
        background: "var(--app-highlight)",
        borderColor: "var(--app-gold-border)",
      }}
    >
      <div className="flex items-center justify-between gap-3">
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

      <div className="grid gap-2.5 sm:grid-cols-2">
        <PasswordCheck
          passed={checks.minimumLength}
        >
          At least 12 characters
        </PasswordCheck>

        <PasswordCheck
          passed={checks.maximumLength}
        >
          Within 72-byte limit
        </PasswordCheck>

        <PasswordCheck
          passed={checks.notCommon}
        >
          Not a listed common password
        </PasswordCheck>

        <PasswordCheck
          passed={checks.noControlCharacters}
        >
          Supported characters
        </PasswordCheck>

        <PasswordCheck
          passed={checks.uppercase}
        >
          Uppercase letter
        </PasswordCheck>

        <PasswordCheck
          passed={checks.lowercase}
        >
          Lowercase letter
        </PasswordCheck>

        <PasswordCheck
          passed={checks.number}
        >
          Number
        </PasswordCheck>

        <PasswordCheck
          passed={checks.specialCharacter}
        >
          Special character
        </PasswordCheck>
      </div>

      <p className="app-muted text-[11px] leading-relaxed">
        Use a unique password or long passphrase.
        Character variety can improve strength.
        This estimate is not a security guarantee.
      </p>
    </motion.div>
  );
}

// ==========================================
// 08. SECURITY INFORMATION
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
// 09. RECOVERY PROGRESS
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
    <ol
      aria-label="Password reset progress"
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
// 10. MAIN RESET PASSWORD PAGE
// ==========================================

export default function ResetPasswordPage() {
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
    useState("");

  const [submitting, setSubmitting] =
    useState(false);

  const [completedUserId, setCompletedUserId] =
    useState(null);

  const [signingOut, setSigningOut] =
    useState(false);

  const [signedOut, setSignedOut] =
    useState(false);

  const [refreshing, setRefreshing] =
    useState(false);

  const mounted = useRef(false);
  const submitLock = useRef(false);
  const accountRef = useRef(auth.userId);
  const successHeadingRef = useRef(null);

  // ========================================
  // 11. PAGE LIFECYCLE AND PRIVACY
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

    function clearOnPageHide() {
      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setShowConfirmation(false);
    }

    document.addEventListener(
      "visibilitychange",
      hidePasswords
    );

    window.addEventListener(
      "pagehide",
      clearOnPageHide
    );

    return () => {
      mounted.current = false;

      document.removeEventListener(
        "visibilitychange",
        hidePasswords
      );

      window.removeEventListener(
        "pagehide",
        clearOnPageHide
      );
    };
  }, []);

  // ========================================
  // 12. ACCOUNT CHANGE PROTECTION
  // ========================================

  useEffect(() => {
    accountRef.current = auth.userId;

    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmation(false);
    setErrors({});
    setLocalError("");

    if (
      auth.userId &&
      completedUserId &&
      auth.userId !== completedUserId
    ) {
      setCompletedUserId(null);
      setSignedOut(false);
    }
  }, [auth.userId, completedUserId]);

  useEffect(() => {
    if (preferences.privacyMode) {
      setShowPassword(false);
      setShowConfirmation(false);
    }
  }, [preferences.privacyMode]);

  // ========================================
  // 13. DERIVED SECURITY STATE
  // ========================================

  const recoveryReady =
    RESET_CONFIG.callbackReady &&
    RESET_CONFIG.recoveryEnabled;

  // This recognizes the browser recovery
  // state only. It is not server-side proof.

  const recognizedRecoverySession =
    auth.ready &&
    auth.hasVerifiedIdentity &&
    Boolean(auth.userId) &&
    Boolean(auth.assurance) &&
    auth.emailVerified === true &&
    auth.recoveryMode === true &&
    !auth.requiresMfa;

  const completed =
    Boolean(completedUserId) &&
    (
      auth.userId === completedUserId ||
      !auth.userId
    );

  const busy =
    submitting ||
    signingOut ||
    refreshing ||
    auth.loading ||
    auth.isBusy ||
    auth.isVerifying;

  const canReset =
    recoveryReady &&
    recognizedRecoverySession &&
    auth.configured &&
    auth.online &&
    !busy &&
    !completed;

  const analysis =
    auth.analyzePassword(password);

  const passwordsMatch =
    confirmPassword.length > 0 &&
    password === confirmPassword;

  const canSubmit =
    canReset &&
    analysis?.valid === true &&
    passwordsMatch;

  useEffect(() => {
    if (completed) {
      successHeadingRef.current?.focus();
    }
  }, [completed]);

  // ========================================
  // 14. CLEAR SENSITIVE DATA
  // ========================================

  function clearPasswords() {
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmation(false);
  }

  // ========================================
  // 15. FORM FIELD MANAGEMENT
  // ========================================

  function handlePasswordChange(event) {
    setPassword(event.target.value);
    setErrors({});
    setLocalError("");
  }

  function handleConfirmationChange(event) {
    setConfirmPassword(event.target.value);

    setErrors((previous) => ({
      ...previous,
      confirmPassword: null,
    }));

    setLocalError("");
  }

  // ========================================
  // 16. SECURE SESSION REFRESH
  // ========================================

  async function handleRefresh() {
    if (
      submitLock.current ||
      busy ||
      !auth.configured ||
      !auth.online
    ) {
      return;
    }

    submitLock.current = true;
    setRefreshing(true);
    setLocalError("");

    try {
      await auth.synchronizeAuth({
        force: true,
      });

    } catch {
      if (mounted.current) {
        setLocalError(
          "Unable to verify the recovery session."
        );
      }

    } finally {
      submitLock.current = false;

      if (mounted.current) {
        setRefreshing(false);
      }
    }
  }

  // ========================================
  // 17. PASSWORD RESET REQUEST
  // ========================================

  async function handleReset(event) {
    event.preventDefault();

    if (
      submitLock.current ||
      !canReset
    ) {
      return;
    }

    setLocalError("");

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
        Array.isArray(validation.errors)
          ? validation.errors.join(" ")
          : "Enter a valid new password.";
    }

    if (!confirmation.valid) {
      nextErrors.confirmPassword =
        confirmation.error ??
        "Passwords do not match.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);

      void feedback("error");

      return;
    }

    const requestUserId = auth.userId;

    submitLock.current = true;
    setSubmitting(true);
    setErrors({});
    setShowPassword(false);
    setShowConfirmation(false);

    try {
      auth.clearError();

      const result =
        await auth.resetPassword({
          password,
          confirmPassword,
        });

      if (
        !mounted.current ||
        accountRef.current !== requestUserId
      ) {
        return;
      }

      if (!result?.success) {
        setLocalError(
          "Unable to update your password. Verify your recovery session and try again."
        );

        return;
      }

      clearPasswords();

      // Success is displayed only after
      // the provider confirms the update.

      setCompletedUserId(requestUserId);

    } catch {
      if (mounted.current) {
        setLocalError(
          "Password recovery is temporarily unavailable."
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
  // 18. REVOKE SESSIONS AFTER RESET
  // ========================================

  async function handleSignOut() {
    if (
      submitLock.current ||
      busy ||
      !completed ||
      auth.userId !== completedUserId
    ) {
      return;
    }

    submitLock.current = true;
    setSigningOut(true);
    setLocalError("");

    try {
      const result =
        await auth.logoutAllSessions();

      if (!mounted.current) return;

      if (!result?.success) {
        setLocalError(
          "Unable to complete global sign out. Please try again."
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
  // 19. PREMIUM PAGE INTERFACE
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
        <ResetBackground />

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

            {/* DESKTOP BRAND EXPERIENCE */}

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
                    background: "var(--app-highlight)",
                    borderColor: "var(--app-gold-border)",
                    color: "var(--app-accent)",
                  }}
                >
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
                  Create a strong and unique password
                  to protect your SPL Tradex Pro account.
                </p>
              </div>

              <div className="premium-card space-y-6 rounded-3xl p-6">
                <SecurityItem
                  icon={ShieldCheck}
                  title="Verified recovery"
                  description="Password recovery requires a valid recovery session and appropriate authorization."
                />

                <SecurityItem
                  icon={Fingerprint}
                  title="Multi-factor protection"
                  description="Complete additional authentication when required."
                />

                <SecurityItem
                  icon={LockKeyhole}
                  title="Password privacy"
                  description="Password form values are not saved in local application preferences."
                />
              </div>
            </motion.section>

            {/* PREMIUM RESET CARD */}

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

                <RecoveryProgress
                  verified={
                    recoveryReady &&
                    recognizedRecoverySession
                  }
                  completed={completed}
                />

                {/* SERVICE STATUS */}

                <div className="space-y-3">
                  {!recoveryReady && (
                    <StatusMessage
                      icon={ShieldAlert}
                      title="Recovery integration pending"
                    >
                      Password reset is not enabled yet.
                      Secure recovery authorization must
                      be completed before activation.
                    </StatusMessage>
                  )}

                  {auth.ready && !auth.configured && (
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
                      error
                    >
                      {localError}
                    </StatusMessage>
                  )}
                </div>

                <AnimatePresence
                  mode="wait"
                  initial={false}
                >

                  {/* PASSWORD UPDATE SUCCESS */}

                  {completed ? (
                    <motion.div
                      key="reset-success"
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
                        duration: animationsEnabled ? 0.3 : 0,
                      }}
                      className="mt-7 space-y-6 text-center"
                    >
                      <div className="flex justify-center">
                        <SecurityIcon
                          icon={CheckCircle2}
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
                          Password updated
                        </h2>

                        <p className="app-muted mt-3 text-sm leading-relaxed">
                          Your authentication provider
                          has confirmed the password update.
                        </p>
                      </div>

                      <div
                        className="rounded-2xl border p-4"
                        style={{
                          background: "var(--app-highlight)",
                          borderColor: "var(--app-gold-border)",
                        }}
                      >
                        <ShieldCheck
                          size={25}
                          className="mx-auto mb-3 text-gold"
                        />

                        <p className="app-muted text-xs leading-relaxed">
                          For additional protection,
                          sign out all sessions and sign
                          in using your new password.
                          Existing access tokens may remain
                          valid until they expire.
                        </p>
                      </div>

                      {!signedOut && auth.userId ? (
                        <button
                          type="button"
                          disabled={
                            busy ||
                            auth.userId !== completedUserId
                          }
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
                        Checking recovery session
                      </h2>

                      <p className="app-muted text-sm">
                        Verifying authentication status...
                      </p>
                    </motion.div>

                  ) : auth.requiresMfa ? (

                    /* ADDITIONAL VERIFICATION */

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
                        Complete multi-factor authentication
                        before continuing account recovery.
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
                    </motion.div>

                  ) : !recognizedRecoverySession ? (

                    /* MISSING RECOVERY SESSION */

                    <motion.div
                      key="missing-recovery"
                      className="mt-7 space-y-5 text-center"
                    >
                      <div className="flex justify-center">
                        <SecurityIcon
                          icon={ShieldAlert}
                          large
                        />
                      </div>

                      <h2 className="text-2xl font-semibold">
                        Recovery session required
                      </h2>

                      <p className="app-muted text-sm leading-relaxed">
                        A valid password recovery session
                        is required. Your current recovery
                        session is missing or unavailable.
                      </p>

                      <button
                        type="button"
                        disabled={
                          busy ||
                          !auth.configured ||
                          !auth.online
                        }
                        onClick={handleRefresh}
                        className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:opacity-50"
                      >
                        {refreshing ? (
                          <LoaderCircle
                            size={17}
                            className="motion-safe:animate-spin"
                          />
                        ) : (
                          <RefreshCw size={17} />
                        )}

                        {refreshing
                          ? "Checking session..."
                          : "Check session again"}
                      </button>

                      <Link
                        href={
                          RESET_CONFIG.forgotPasswordReady
                            ? "/forgot-password"
                            : "/login"
                        }
                        className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
                      >
                        Request new recovery link
                        <ArrowRight size={18} />
                      </Link>
                    </motion.div>

                  ) : (

                    /* NEW PASSWORD FORM */

                    <motion.div
                      key="password-form"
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
                        duration: animationsEnabled ? 0.2 : 0,
                      }}
                      className="mt-7"
                    >
                      <div className="mb-7 space-y-4">
                        <SecurityIcon icon={KeyRound} />

                        <h2 className="text-3xl font-semibold tracking-tight">
                          Reset password
                        </h2>

                        <p className="app-muted text-sm leading-relaxed">
                          Create a strong and unique
                          password for your account.
                        </p>
                      </div>

                      <form
                        onSubmit={handleReset}
                        noValidate
                        aria-busy={busy}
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
                          animationsEnabled={animationsEnabled}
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

                        <motion.button
                          type="submit"
                          disabled={!canSubmit}
                          whileTap={
                            animationsEnabled && canSubmit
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
                  <Link
                    href="/login"
                    onClick={() => {
                      clearPasswords();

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
                    Never share your password,
                    verification code or recovery link.
                    SPL Tradex Pro will not ask you
                    to disclose your password.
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
// PREMIUM PASSWORD RESET CENTER V2
// ==========================================

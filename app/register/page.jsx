
"use client";

// ==========================================
// SPL TRADEX PRO
// PREMIUM REGISTRATION CENTER
// VERSION 4.0
// SECURE AUTOMATIC OTP REGISTRATION
// ==========================================

import {
  useEffect,
  useRef,
  useState,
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
  MailCheck,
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
  Fingerprint,
  ChartCandlestick,
  LogOut,
  RefreshCw,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import {
  savePendingRegistration,
  clearPendingRegistration,
  REGISTRATION_FLOW_CONFIG,
} from "@/lib/registration-flow";

// ==========================================
// 01. REGISTRATION CONFIGURATION
// ==========================================

const REGISTER_CONFIG = Object.freeze({
  version: 4,

  loginPageReady: true,
  verificationPageReady: true,
  callbackReady: true,
  mfaPageReady: true,
  resetPasswordReady: true,

  termsPageReady: true,
  privacyPageReady: true,

  productionRegistrationEnabled: true,

  otpLength: 6,
  minimumPasswordLength: 12,
  maximumPasswordBytes: 72,
  maximumEmailLength: 254,
  maximumNameLength: 80,

  automaticOtpRedirect: true,
});

const INITIAL_FORM = Object.freeze({
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
  acceptTerms: false,
});

// ==========================================
// 02. PASSWORD SECURITY ENGINE
// ==========================================

function getPasswordRequirements(password) {
  const value = String(password || "");

  const byteLength =
    new TextEncoder().encode(value).length;

  return [
    {
      label: "At least 12 characters",
      valid:
        value.length >=
        REGISTER_CONFIG.minimumPasswordLength,
    },
    {
      label: "Uppercase letter",
      valid: /[A-Z]/.test(value),
    },
    {
      label: "Lowercase letter",
      valid: /[a-z]/.test(value),
    },
    {
      label: "At least one number",
      valid: /[0-9]/.test(value),
    },
    {
      label: "Special character",
      valid: /[^A-Za-z0-9\s]/.test(value),
    },
    {
      label: "Maximum 72 UTF-8 bytes",
      valid:
        value.length > 0 &&
        byteLength <=
          REGISTER_CONFIG.maximumPasswordBytes,
    },
  ];
}

function getPasswordStrength(password) {
  if (!password) {
    return {
      label: "Not entered",
      level: 0,
      color: "#737373",
    };
  }

  const score =
    getPasswordRequirements(password)
      .filter((item) => item.valid)
      .length;

  if (score <= 2) {
    return {
      label: "Weak",
      level: 1,
      color: "#ef4444",
    };
  }

  if (score <= 4) {
    return {
      label: "Fair",
      level: 2,
      color: "#f59e0b",
    };
  }

  if (score === 5) {
    return {
      label: "Strong",
      level: 3,
      color: "#84cc16",
    };
  }

  return {
    label: "Meets requirements",
    level: 4,
    color: "#10b981",
  };
}

function getErrorText(value) {
  if (typeof value === "string") {
    return value;
  }

  return value?.message || "";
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
// 03. PREMIUM BACKGROUND
// ==========================================

function RegisterBackground({ dark }) {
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
        className="absolute -left-40 -top-40 size-[440px] rounded-full blur-[140px]"
        style={{
          background: "rgba(212,175,55,0.10)",
        }}
      />

      <div
        className="absolute -bottom-40 -right-40 size-[440px] rounded-full blur-[140px]"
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

          backgroundSize: "44px 44px",
        }}
      />

      <svg
        viewBox="0 0 1000 300"
        preserveAspectRatio="none"
        className="absolute bottom-0 h-48 w-full opacity-[0.08]"
      >
        <path
          d="M0 280 L80 250 L140 265 L220 210 L300 235 L380 170 L460 190 L540 125 L620 150 L700 85 L780 110 L860 45 L940 70 L1000 10"
          fill="none"
          stroke="#d4af37"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}

// ==========================================
// 04. PREMIUM BRAND
// ==========================================

function RegisterBrand({ gold }) {
  return (
    <div className="space-y-4 text-center">
      <div
        className="mx-auto flex size-20 items-center justify-center rounded-[25px] border"
        style={{
          background:
            "linear-gradient(145deg,#fff0ae,#d4af37,#94651d)",

          borderColor: "#e8c878",

          boxShadow:
            "0 12px 40px rgba(212,175,55,0.22)",
        }}
      >
        <ChartCandlestick
          size={40}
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

      <p className="app-muted text-[10px] uppercase tracking-[0.18em]">
        Professional Global Market Terminal
      </p>
    </div>
  );
}

// ==========================================
// 05. STATUS MESSAGE
// ==========================================

function StatusMessage({
  children,
  type = "error",
}) {
  const success = type === "success";
  const warning = type === "warning";

  const Icon = success
    ? CheckCircle2
    : AlertCircle;

  const color = success
    ? "#10b981"
    : warning
      ? "#f59e0b"
      : "#ef4444";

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

      <p className="app-muted text-xs leading-relaxed">
        {children}
      </p>
    </div>
  );
}

// ==========================================
// 06. PREMIUM INPUT FIELD
// ==========================================

function RegisterInput({
  id,
  label,
  icon: Icon,
  value,
  onChange,
  type = "text",
  placeholder,
  autoComplete,
  inputMode,
  maxLength,
  disabled,
  error,
  gold,
  dark,
}) {
  const errorText = getErrorText(error);

  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="text-sm font-medium"
      >
        {label}
      </label>

      <div className="relative">
        <Icon
          size={19}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2"
          style={{ color: gold }}
        />

        <input
          id={id}
          name={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          maxLength={maxLength}
          disabled={disabled}
          required
          spellCheck={false}
          autoCapitalize={
            type === "email"
              ? "none"
              : "words"
          }
          aria-invalid={Boolean(errorText)}
          aria-describedby={
            errorText
              ? `${id}-error`
              : undefined
          }
          className="app-input min-h-[58px] w-full rounded-2xl !pl-12 !pr-4 text-sm disabled:opacity-50"
          style={{
            background: dark
              ? "#101113"
              : "#ffffff",

            borderColor: errorText
              ? "#ef4444"
              : `${gold}30`,
          }}
        />
      </div>

      {errorText && (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs text-red-500"
        >
          {errorText}
        </p>
      )}
    </div>
  );
}

// ==========================================
// 07. SECURE PASSWORD FIELD
// ==========================================

function PasswordInput({
  id,
  label,
  value,
  onChange,
  visible,
  onToggle,
  disabled,
  error,
  gold,
  dark,
}) {
  const errorText = getErrorText(error);

  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="text-sm font-medium"
      >
        {label}
      </label>

      <div className="relative">
        <LockKeyhole
          size={19}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2"
          style={{ color: gold }}
        />

        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          disabled={disabled}
          autoComplete="new-password"
          autoCapitalize="none"
          spellCheck={false}
          required
          placeholder="Enter secure password"
          aria-invalid={Boolean(errorText)}
          aria-describedby={
            errorText
              ? `${id}-error`
              : undefined
          }
          className="app-input min-h-[58px] w-full rounded-2xl !pl-12 !pr-14 text-sm disabled:opacity-50"
          style={{
            background: dark
              ? "#101113"
              : "#ffffff",

            borderColor: errorText
              ? "#ef4444"
              : `${gold}30`,
          }}
        />

        <button
          type="button"
          disabled={disabled}
          aria-label={
            visible
              ? `Hide ${label.toLowerCase()}`
              : `Show ${label.toLowerCase()}`
          }
          aria-pressed={visible}
          onClick={onToggle}
          className="absolute right-2 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-xl"
          style={{ color: gold }}
        >
          {visible ? (
            <EyeOff size={19} />
          ) : (
            <Eye size={19} />
          )}
        </button>
      </div>

      {errorText && (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs text-red-500"
        >
          {errorText}
        </p>
      )}
    </div>
  );
}

// ==========================================
// 08. PASSWORD STRENGTH INDICATOR
// ==========================================

function PasswordStrength({
  password,
  gold,
  animationsEnabled,
}) {
  const strength =
    getPasswordStrength(password);

  const requirements =
    getPasswordRequirements(password);

  return (
    <div
      className="space-y-4 rounded-2xl border p-4"
      style={{
        background: `${gold}05`,
        borderColor: `${gold}25`,
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium">
          Password requirements
        </p>

        <span
          className="text-xs font-semibold"
          style={{ color: strength.color }}
        >
          {strength.label}
        </span>
      </div>

      <div className="flex gap-1.5">
        {[1, 2, 3, 4].map((level) => (
          <motion.div
            key={level}
            initial={false}
            animate={{
              backgroundColor:
                strength.level >= level
                  ? strength.color
                  : `${gold}20`,
            }}
            transition={{
              duration:
                animationsEnabled ? 0.2 : 0,
            }}
            className="h-1.5 flex-1 rounded-full"
          />
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {requirements.map((item) => (
          <div
            key={item.label}
            className="flex items-center gap-2"
          >
            {item.valid ? (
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
              className="text-[11px]"
              style={{
                color: item.valid
                  ? "#10b981"
                  : undefined,
              }}
            >
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==========================================
// 09. REGISTRATION PROGRESS
// ==========================================

function RegistrationProgress({
  gold,
  submitted,
  emailVerified,
  mfaVerified,
  completed,
}) {
  const steps = [
    {
      label: "Registration",
      icon: UserPlus,
      done: submitted || emailVerified,
    },
    {
      label: "Email OTP",
      icon: MailCheck,
      done: emailVerified,
    },
    {
      label: "Security",
      icon: Fingerprint,
      done: mfaVerified,
    },
    {
      label: "Account",
      icon: ShieldCheck,
      done: completed,
    },
  ];

  return (
    <div
      aria-label="Registration progress"
      className="flex items-start"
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
                className="flex size-10 items-center justify-center rounded-xl border sm:size-11"
                style={{
                  color: step.done
                    ? "#10b981"
                    : gold,

                  background: `${gold}08`,

                  borderColor: `${gold}35`,
                }}
              >
                <Icon size={19} />
              </div>

              <span className="app-muted text-center text-[10px]">
                {step.label}
              </span>
            </div>

            {index < steps.length - 1 && (
              <div
                className="mt-5 h-px w-3 sm:w-8"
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
// 10. SECURITY FEATURE COMPONENT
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
        className="flex size-11 shrink-0 items-center justify-center rounded-xl border"
        style={{
          background: `${gold}08`,
          borderColor: `${gold}30`,
          color: gold,
        }}
      >
        <Icon size={20} />
      </div>

      <div className="space-y-1">
        <h3 className="text-sm font-medium">
          {title}
        </h3>

        <p className="app-muted text-[11px] leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  );
}

// ==========================================
// 11. MAIN REGISTRATION PAGE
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

  const [form, setForm] = useState({
    ...INITIAL_FORM,
  });

  const [errors, setErrors] = useState({});

  const [localError, setLocalError] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [
    showConfirmation,
    setShowConfirmation,
  ] = useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [signingOut, setSigningOut] =
    useState(false);

  const [refreshing, setRefreshing] =
    useState(false);

  const [
    registrationSubmitted,
    setRegistrationSubmitted,
  ] = useState(false);

  const [
    submittedEmail,
    setSubmittedEmail,
  ] = useState("");

  const [
    handoffAvailable,
    setHandoffAvailable,
  ] = useState(false);

  const mounted = useRef(false);

  const submitLock = useRef(false);

  const dark = preferences.theme === "dark";

  const gold = dark
    ? "#efc872"
    : "#94651d";

  // ========================================
  // 12. REGISTRATION READINESS
  // ========================================

  const legalReady = Boolean(
    REGISTER_CONFIG.termsPageReady &&
    REGISTER_CONFIG.privacyPageReady
  );

  const registrationReady = Boolean(
    REGISTER_CONFIG.productionRegistrationEnabled &&
    REGISTER_CONFIG.loginPageReady &&
    REGISTER_CONFIG.verificationPageReady &&
    REGISTER_CONFIG.callbackReady &&
    legalReady
  );

  const busy = Boolean(
    submitting ||
    signingOut ||
    refreshing ||
    auth.loading ||
    auth.isBusy ||
    auth.isVerifying
  );

  const accountAccessConfirmed = Boolean(
    auth.ready &&
    auth.isAuthenticated &&
    auth.hasVerifiedIdentity &&
    auth.emailVerified &&
    auth.canAccessAccount &&
    !auth.requiresMfa &&
    !auth.requiresEmailVerification &&
    !auth.recoveryMode
  );

  const formDisabled = Boolean(
    busy ||
    !registrationReady ||
    !auth.ready ||
    !auth.configured ||
    !auth.online ||
    auth.hasVerifiedIdentity ||
    registrationSubmitted
  );

  const passwordRequirements =
    getPasswordRequirements(form.password);

  const passwordValid =
    passwordRequirements.every(
      (item) => item.valid
    );

  const passwordsMatch = Boolean(
    form.confirmPassword &&
    form.password === form.confirmPassword
  );

  const canSubmit = Boolean(
    !formDisabled &&
    form.fullName.trim().length >= 2 &&
    form.email.trim() &&
    passwordValid &&
    passwordsMatch &&
    form.acceptTerms
  );

  // ========================================
  // 13. SECURE PAGE LIFECYCLE
  // ========================================

  useEffect(() => {
    mounted.current = true;

    function handlePageHide() {
      setForm((current) => ({
        ...current,
        password: "",
        confirmPassword: "",
      }));

      setShowPassword(false);
      setShowConfirmation(false);
    }

    function handleVisibility() {
      if (
        document.visibilityState === "hidden"
      ) {
        setShowPassword(false);
        setShowConfirmation(false);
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
      mounted.current = false;

      window.removeEventListener(
        "pagehide",
        handlePageHide
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, []);

  useEffect(() => {
    if (preferences.privacyMode) {
      setShowPassword(false);
      setShowConfirmation(false);
    }
  }, [preferences.privacyMode]);

  // ========================================
  // 14. SECURE AUTHENTICATION ROUTING
  // ========================================

  useEffect(() => {
    if (
      !auth.ready ||
      busy ||
      !auth.hasVerifiedIdentity
    ) {
      return;
    }

    if (auth.recoveryMode) {
      router.replace("/reset-password");
      return;
    }

    if (auth.requiresEmailVerification) {
      router.replace(
        REGISTRATION_FLOW_CONFIG.verificationPath
      );

      return;
    }

    if (auth.requiresMfa) {
      clearPendingRegistration();

      router.replace(
        REGISTRATION_FLOW_CONFIG.authenticatorPath
      );

      return;
    }

    if (accountAccessConfirmed) {
      clearPendingRegistration();

      router.replace(
        REGISTRATION_FLOW_CONFIG.dashboardPath
      );
    }
  }, [
    auth.ready,
    auth.hasVerifiedIdentity,
    auth.requiresMfa,
    auth.recoveryMode,
    auth.requiresEmailVerification,
    accountAccessConfirmed,
    busy,
    router,
  ]);

  // ========================================
  // 15. FORM MANAGEMENT
  // ========================================

  function updateField(name, value) {
    if (formDisabled) return;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setErrors((current) => {
      const next = { ...current };

      delete next[name];
      delete next.form;

      if (name === "password") {
        delete next.confirmPassword;
      }

      return next;
    });

    setLocalError("");

    if (auth.operationError) {
      auth.clearError();
    }
  }

  // ========================================
  // 16. SECURE OTP NAVIGATION
  // ========================================

  function handleVerificationNavigation() {
    if (submittedEmail) {
      savePendingRegistration(
        submittedEmail
      );
    }

    void feedback("navigation");
  }

  function resetRegistration() {
    clearPendingRegistration();

    setRegistrationSubmitted(false);
    setSubmittedEmail("");
    setHandoffAvailable(false);

    setForm({
      ...INITIAL_FORM,
    });

    setErrors({});
    setLocalError("");

    setShowPassword(false);
    setShowConfirmation(false);

    auth.clearError();

    void feedback("click");
  }

  // ========================================
  // 17. SUPABASE ACCOUNT REGISTRATION
  // ========================================

  async function handleRegister(event) {
    event.preventDefault();

    if (
      submitLock.current ||
      formDisabled
    ) {
      return;
    }

    setLocalError("");
    setErrors({});

    auth.clearError();

    if (!passwordValid) {
      setErrors({
        password:
          "Your password must meet all security requirements.",
      });

      void feedback("error");
      return;
    }

    if (!passwordsMatch) {
      setErrors({
        confirmPassword:
          "Passwords do not match.",
      });

      void feedback("error");
      return;
    }

    if (!form.acceptTerms) {
      setErrors({
        acceptTerms:
          "You must accept the Terms and Privacy Policy.",
      });

      void feedback("error");
      return;
    }

    const validation =
      auth.validateRegistrationForm(form);

    if (!validation?.valid) {
      setErrors(
        validation?.errors || {}
      );

      setLocalError(
        "Please review your registration details."
      );

      void feedback("error");
      return;
    }

    submitLock.current = true;

    setSubmitting(true);

    setShowPassword(false);
    setShowConfirmation(false);

    const normalizedEmail =
      validation.normalized.email;

    clearPendingRegistration();

    try {
      const result = await auth.register({
        fullName:
          validation.normalized.fullName,

        email: normalizedEmail,

        password: form.password,

        confirmPassword:
          form.confirmPassword,

        acceptTerms: form.acceptTerms,
      });

      if (!result?.success) {
        if (!mounted.current) return;

        setErrors(
          result?.fieldErrors || {}
        );

        setLocalError(
          "Unable to complete registration. Please review your details or try again later."
        );

        void feedback("error");
        return;
      }

      // Save only the registered email.
      // Never store passwords or OTP codes.

      const handoffSaved =
        savePendingRegistration(
          normalizedEmail
        );

      if (!mounted.current) return;

      setSubmittedEmail(
        normalizedEmail
      );

      setHandoffAvailable(
        handoffSaved
      );

      // Remove credentials from form state.

      setForm({
        ...INITIAL_FORM,
      });

      setRegistrationSubmitted(true);

      void feedback("success");

      // Automatic OTP verification navigation.
      // Manual verification remains available
      // if browser storage is unavailable.

      if (
        REGISTER_CONFIG.automaticOtpRedirect &&
        handoffSaved
      ) {
        router.replace(
          REGISTRATION_FLOW_CONFIG.verificationPath
        );
      }
    } catch {
      if (mounted.current) {
        setLocalError(
          "Registration could not be completed. Please try again."
        );

        void feedback("error");
      }
    } finally {
      submitLock.current = false;

      if (mounted.current) {
        setSubmitting(false);
      }
    }
  }

  // ========================================
  // 18. SECURE SIGN OUT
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
    setLocalError("");

    setShowPassword(false);
    setShowConfirmation(false);

    try {
      const result = await auth.logout();

      if (!result?.success) {
        if (mounted.current) {
          setLocalError(
            "Unable to sign out. Please try again."
          );
        }

        return;
      }

      clearPendingRegistration();

      if (!mounted.current) return;

      setForm({
        ...INITIAL_FORM,
      });

      setErrors({});
      setSubmittedEmail("");
      setHandoffAvailable(false);
      setRegistrationSubmitted(false);

      void feedback("success");
    } catch {
      if (mounted.current) {
        setLocalError(
          "Unable to sign out. Please try again."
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
  // 19. REFRESH ACCOUNT STATUS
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
          "Unable to refresh account status."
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
  // 20. REGISTRATION SUCCESS SCREEN
  // ========================================

  function renderRegistrationSuccess() {
    return (
      <motion.div
        initial={
          animationsEnabled
            ? { opacity: 0, y: 12 }
            : false
        }
        animate={{
          opacity: 1,
          y: 0,
        }}
        className="space-y-6 text-center"
      >
        <div
          className="mx-auto flex size-24 items-center justify-center rounded-[30px] border"
          style={{
            background: `${gold}10`,
            borderColor: `${gold}35`,
          }}
        >
          <MailCheck
            size={44}
            style={{ color: gold }}
          />
        </div>

        <h2 className="text-2xl font-semibold">
          Check your email
        </h2>

        <p className="app-muted text-sm leading-relaxed">
          Your registration request has been
          processed. If your email is eligible,
          you will receive a six-digit
          verification code.
        </p>

        {submittedEmail && (
          <div
            className="flex items-center justify-center gap-3 rounded-2xl border p-4"
            style={{
              background: `${gold}08`,
              borderColor: `${gold}25`,
            }}
          >
            <Mail
              size={19}
              className="shrink-0"
              style={{ color: gold }}
            />

            <span className="break-all text-sm">
              {preferences.privacyMode
                ? "••••••"
                : maskEmail(submittedEmail)}
            </span>
          </div>
        )}

        <div className="flex justify-center gap-2">
          {Array.from({
            length: REGISTER_CONFIG.otpLength,
          }).map((_, index) => (
            <div
              key={index}
              className="flex h-12 w-10 items-center justify-center rounded-xl border text-xl"
              style={{
                background: `${gold}05`,
                borderColor: `${gold}35`,
                color: gold,
              }}
            >
              •
            </div>
          ))}
        </div>

        {handoffAvailable && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 text-xs"
            style={{ color: gold }}
          >
            <LoaderCircle
              size={16}
              className="motion-safe:animate-spin"
            />

            Opening secure verification...
          </div>
        )}

        <Link
          href={
            REGISTRATION_FLOW_CONFIG.verificationPath
          }
          onClick={
            handleVerificationNavigation
          }
          className="gold-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl font-semibold"
        >
          Continue to email verification

          <ArrowRight size={19} />
        </Link>

        <p className="app-muted text-[11px] leading-relaxed">
          Check your inbox, spam and junk folders.
          Continue to the verification page to
          enter your six-digit code.
        </p>

        {!handoffAvailable && (
          <StatusMessage type="warning">
            Browser storage is unavailable.
            You may need to enter your registered
            email manually on the verification page.
          </StatusMessage>
        )}

        <button
          type="button"
          onClick={resetRegistration}
          className="glass-button min-h-12 w-full rounded-xl text-xs"
        >
          Use another email address
        </button>
      </motion.div>
    );
  }

  // ========================================
  // 21. EXISTING ACCOUNT SCREEN
  // ========================================

  function renderExistingAccount() {
    let destination = "/login";

    let buttonLabel =
      "Continue to sign in";

    if (auth.recoveryMode) {
      destination = "/reset-password";

      buttonLabel =
        "Continue password recovery";
    } else if (
      auth.requiresEmailVerification
    ) {
      destination =
        REGISTRATION_FLOW_CONFIG.verificationPath;

      buttonLabel =
        "Verify email address";
    } else if (auth.requiresMfa) {
      destination =
        REGISTRATION_FLOW_CONFIG.authenticatorPath;

      buttonLabel =
        "Complete security verification";
    } else if (accountAccessConfirmed) {
      destination =
        REGISTRATION_FLOW_CONFIG.dashboardPath;

      buttonLabel =
        "Continue to dashboard";
    }

    return (
      <div className="space-y-5 text-center">
        <ShieldCheck
          size={48}
          className="mx-auto"
          style={{ color: gold }}
        />

        <h2 className="text-xl font-semibold">
          Existing account session
        </h2>

        <p className="app-muted text-sm leading-relaxed">
          An account session is already active.
          Complete the required security steps
          or sign out to create another account.
        </p>

        <Link
          href={destination}
          className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
        >
          {buttonLabel}

          <ArrowRight size={18} />
        </Link>

        <button
          type="button"
          disabled={busy}
          onClick={handleSignOut}
          className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:opacity-50"
        >
          {signingOut ? (
            <LoaderCircle
              size={18}
              className="motion-safe:animate-spin"
            />
          ) : (
            <LogOut size={18} />
          )}

          {signingOut
            ? "Signing out..."
            : "Sign out"}
        </button>
      </div>
    );
  }

  // ========================================
  // 22. PREMIUM REGISTRATION FORM
  // ========================================

  function renderRegistrationForm() {
    return (
      <form
        onSubmit={handleRegister}
        noValidate
        aria-busy={submitting}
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
            <UserPlus size={25} />
          </div>

          <h2 className="text-3xl font-semibold tracking-tight">
            Create account
          </h2>

          <p className="app-muted text-sm leading-relaxed">
            Create your secure SPL Tradex Pro
            account and explore global crypto
            and forex markets.
          </p>
        </div>

        {/* FULL NAME */}

        <RegisterInput
          id="fullName"
          label="Full name"
          icon={UserRound}
          value={form.fullName}
          onChange={(event) => {
            updateField(
              "fullName",
              event.target.value
            );
          }}
          placeholder="Enter your full name"
          autoComplete="name"
          maxLength={
            REGISTER_CONFIG.maximumNameLength
          }
          disabled={formDisabled}
          error={errors.fullName}
          gold={gold}
          dark={dark}
        />

        {/* EMAIL ADDRESS */}

        <RegisterInput
          id="email"
          label="Email address"
          icon={Mail}
          type="email"
          inputMode="email"
          value={form.email}
          onChange={(event) => {
            updateField(
              "email",
              event.target.value
            );
          }}
          placeholder="Enter your email address"
          autoComplete="email"
          maxLength={
            REGISTER_CONFIG.maximumEmailLength
          }
          disabled={formDisabled}
          error={errors.email}
          gold={gold}
          dark={dark}
        />

        {/* PASSWORD */}

        <PasswordInput
          id="password"
          label="Password"
          value={form.password}
          onChange={(event) => {
            updateField(
              "password",
              event.target.value
            );
          }}
          visible={
            showPassword &&
            !preferences.privacyMode
          }
          onToggle={() => {
            if (preferences.privacyMode) {
              return;
            }

            setShowPassword(
              (current) => !current
            );

            void feedback("click");
          }}
          disabled={formDisabled}
          error={errors.password}
          gold={gold}
          dark={dark}
        />

        <PasswordStrength
          password={form.password}
          gold={gold}
          animationsEnabled={animationsEnabled}
        />

        {/* CONFIRM PASSWORD */}

        <PasswordInput
          id="confirmPassword"
          label="Confirm password"
          value={form.confirmPassword}
          onChange={(event) => {
            updateField(
              "confirmPassword",
              event.target.value
            );
          }}
          visible={
            showConfirmation &&
            !preferences.privacyMode
          }
          onToggle={() => {
            if (preferences.privacyMode) {
              return;
            }

            setShowConfirmation(
              (current) => !current
            );

            void feedback("click");
          }}
          disabled={formDisabled}
          error={errors.confirmPassword}
          gold={gold}
          dark={dark}
        />

        {form.confirmPassword && (
          <div
            className="flex items-center gap-2 text-xs"
            style={{
              color: passwordsMatch
                ? "#10b981"
                : "#ef4444",
            }}
          >
            {passwordsMatch ? (
              <CheckCircle2 size={16} />
            ) : (
              <AlertCircle size={16} />
            )}

            {passwordsMatch
              ? "Passwords match"
              : "Passwords do not match"}
          </div>
        )}

        {/* LEGAL ACCEPTANCE */}

        <div
          className="space-y-3 rounded-2xl border p-4"
          style={{
            background: `${gold}05`,
            borderColor: `${gold}25`,
          }}
        >
          <div className="flex items-start gap-3">
            <input
              id="acceptTerms"
              name="acceptTerms"
              type="checkbox"
              checked={form.acceptTerms}
              disabled={formDisabled}
              required
              onChange={(event) => {
                updateField(
                  "acceptTerms",
                  event.target.checked
                );

                void feedback(
                  event.target.checked
                    ? "toggleOn"
                    : "toggleOff"
                );
              }}
              className="mt-1 size-4 shrink-0 cursor-pointer"
              style={{
                accentColor: gold,
              }}
            />

            <div className="space-y-2">
              <label
                htmlFor="acceptTerms"
                className="app-muted text-xs leading-relaxed"
              >
                I confirm that I am at least
                18 years old and agree to the
                Terms & Conditions and
                Privacy Policy.
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold underline"
                  style={{ color: gold }}
                >
                  Terms & Conditions
                </Link>

                <Link
                  href="/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold underline"
                  style={{ color: gold }}
                >
                  Privacy Policy
                </Link>
              </div>
            </div>
          </div>

          {errors.acceptTerms && (
            <p
              role="alert"
              className="text-xs text-red-500"
            >
              {getErrorText(errors.acceptTerms)}
            </p>
          )}
        </div>

        {/* CREATE ACCOUNT BUTTON */}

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

              Creating account...
            </>
          ) : (
            <>
              <UserPlus size={20} />

              Create secure account

              <ArrowRight size={19} />
            </>
          )}
        </motion.button>

        <div className="flex items-center justify-center gap-2">
          <ShieldCheck
            size={15}
            style={{ color: gold }}
          />

          <p className="app-muted text-[11px]">
            Six-digit email verification required
          </p>
        </div>

        <div
          className="flex items-start gap-3 rounded-xl border p-3"
          style={{
            background: `${gold}05`,
            borderColor: `${gold}20`,
          }}
        >
          <MailCheck
            size={18}
            className="shrink-0"
            style={{ color: gold }}
          />

          <p className="app-muted text-[11px] leading-relaxed">
            After registration, you will
            continue to secure email
            verification automatically when
            browser storage is available.
          </p>
        </div>
      </form>
    );
  }

  // ========================================
  // 23. CONTENT SECURITY ROUTING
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
            size={38}
            className="mx-auto motion-safe:animate-spin"
            style={{ color: gold }}
          />

          <p className="app-muted text-sm">
            Initializing secure authentication...
          </p>
        </div>
      );
    }

    if (auth.hasVerifiedIdentity) {
      return renderExistingAccount();
    }

    if (registrationSubmitted) {
      return renderRegistrationSuccess();
    }

    return renderRegistrationForm();
  }

  // ========================================
  // 24. PREMIUM DESIGN CONFIGURATION
  // ========================================

  const cardStyle = {
    background: dark
      ? "rgba(25,26,29,0.94)"
      : "rgba(255,255,255,0.96)",

    borderColor: `${gold}35`,

    boxShadow: dark
      ? "0 24px 80px rgba(0,0,0,0.45)"
      : "0 24px 80px rgba(148,101,29,0.10)",
  };

  // ========================================
  // 25. MAIN PREMIUM USER INTERFACE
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
        className="relative isolate min-h-[100dvh] w-full overflow-hidden px-4 py-6 sm:px-6 sm:py-10"
        style={{
          color: dark
            ? "#f6f4ef"
            : "#17191f",
        }}
      >
        <RegisterBackground dark={dark} />

        <div className="relative z-10 mx-auto w-full max-w-6xl space-y-8">

          {/* TOP NAVIGATION */}

          <header className="flex items-center justify-between gap-3">
            <Link
              href="/login"
              onClick={() => {
                void feedback("navigation");
              }}
              className="glass-button inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-xs"
            >
              <ArrowLeft size={17} />

              Sign in
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Toggle theme"
                onClick={() => {
                  toggleTheme();

                  void feedback("click");
                }}
                className="glass-button flex size-11 items-center justify-center rounded-xl"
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
                className="glass-button flex size-11 items-center justify-center rounded-xl"
                style={{ color: gold }}
              >
                {preferences.sound ? (
                  <Volume2 size={19} />
                ) : (
                  <VolumeX size={19} />
                )}
              </button>
            </div>
          </header>

          {/* BRAND IDENTITY */}

          <RegisterBrand gold={gold} />

          {/* RESPONSIVE LAYOUT */}

          <div className="grid items-start gap-6 lg:grid-cols-[0.85fr_1.15fr]">

            {/* DESKTOP INFORMATION PANEL */}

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
              transition={{
                duration:
                  animationsEnabled ? 0.35 : 0,
              }}
              className="hidden space-y-8 rounded-[30px] border p-8 lg:block"
              style={cardStyle}
            >
              <div
                className="inline-flex items-center gap-2 rounded-full border px-3 py-2 text-[10px] font-semibold"
                style={{
                  color: gold,
                  background: `${gold}08`,
                  borderColor: `${gold}35`,
                }}
              >
                <Sparkles size={14} />

                GLOBAL MARKET WORKSPACE
              </div>

              <div className="space-y-4">
                <h2 className="text-4xl font-bold leading-tight">
                  Explore global markets.

                  <span
                    className="mt-2 block"
                    style={{ color: gold }}
                  >
                    Trade smarter.
                  </span>
                </h2>

                <p className="app-muted text-sm leading-relaxed">
                  Access a professional crypto
                  and forex market workspace with
                  advanced analytical tools,
                  personalized preferences and
                  simulated trading features.
                </p>
              </div>

              {/* ILLUSTRATIVE MARKET CHART */}

              <div
                className="rounded-2xl border p-5"
                style={{
                  background: `${gold}05`,
                  borderColor: `${gold}25`,
                }}
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold">
                    Market Workspace
                  </p>

                  <TrendingUp
                    size={20}
                    style={{ color: gold }}
                  />
                </div>

                <svg
                  viewBox="0 0 320 120"
                  className="mt-4 w-full"
                  aria-label="Illustrative market chart"
                  role="img"
                >
                  <defs>
                    <linearGradient
                      id="registrationChartFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor={gold}
                        stopOpacity="0.20"
                      />

                      <stop
                        offset="100%"
                        stopColor={gold}
                        stopOpacity="0"
                      />
                    </linearGradient>
                  </defs>

                  <path
                    d="M0 100 L25 88 L50 95 L75 70 L100 80 L125 48 L150 60 L175 32 L200 45 L225 20 L250 30 L275 12 L300 22 L320 4 L320 120 L0 120 Z"
                    fill="url(#registrationChartFill)"
                  />

                  <path
                    d="M0 100 L25 88 L50 95 L75 70 L100 80 L125 48 L150 60 L175 32 L200 45 L225 20 L250 30 L275 12 L300 22 L320 4"
                    fill="none"
                    stroke={gold}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>

                <p className="app-muted mt-3 text-[10px]">
                  Illustrative chart — not live market data
                </p>
              </div>

              {/* SECURITY FEATURES */}

              <div className="space-y-6">
                <SecurityFeature
                  icon={MailCheck}
                  title="Secure email verification"
                  description="Six-digit OTP verification through your registered email address."
                  gold={gold}
                />

                <SecurityFeature
                  icon={LockKeyhole}
                  title="Strong account credentials"
                  description="Password requirements and authenticated account sessions."
                  gold={gold}
                />

                <SecurityFeature
                  icon={Fingerprint}
                  title="Multi-factor authentication"
                  description="Additional verification for accounts with MFA enabled."
                  gold={gold}
                />

                <SecurityFeature
                  icon={ShieldCheck}
                  title="Secure registration flow"
                  description="Protected email handoff without storing passwords or verification codes."
                  gold={gold}
                />

                <SecurityFeature
                  icon={Globe}
                  title="Crypto and forex markets"
                  description="A dedicated global market workspace without Indian equity market instruments."
                  gold={gold}
                />
              </div>
            </motion.aside>

            {/* REGISTRATION CARD */}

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
              transition={{
                duration:
                  animationsEnabled ? 0.35 : 0,
              }}
              className="relative mx-auto w-full max-w-xl space-y-7 overflow-hidden rounded-[30px] border p-6 backdrop-blur-xl sm:p-8 lg:max-w-none"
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
                  <ShieldCheck size={14} />

                  SECURE ACCOUNT REGISTRATION
                </span>
              </div>

              <RegistrationProgress
                gold={gold}
                submitted={registrationSubmitted}
                emailVerified={
                  Boolean(
                    auth.hasVerifiedIdentity &&
                    auth.emailVerified
                  )
                }
                mfaVerified={
                  Boolean(auth.mfaVerified)
                }
                completed={accountAccessConfirmed}
              />

              {/* PLATFORM AVAILABILITY */}

              <StatusMessage type="warning">
                Real-money trading, deposits and
                withdrawals are currently disabled.
              </StatusMessage>

              {!registrationReady && (
                <StatusMessage type="warning">
                  Account registration is currently
                  unavailable.
                </StatusMessage>
              )}

              {auth.ready &&
                !auth.configured && (
                  <StatusMessage>
                    Authentication service is not
                    configured.
                  </StatusMessage>
                )}

              {auth.ready &&
                !auth.online && (
                  <div
                    className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4"
                    role="alert"
                  >
                    <WifiOff
                      size={20}
                      className="shrink-0 text-red-500"
                    />

                    <p className="app-muted text-xs">
                      Network connection unavailable.
                      Please reconnect to continue.
                    </p>
                  </div>
                )}

              {localError && (
                <StatusMessage>
                  {localError}
                </StatusMessage>
              )}

              {errors.form && (
                <StatusMessage>
                  {getErrorText(errors.form)}
                </StatusMessage>
              )}

              {renderContent()}

              {auth.ready &&
                !registrationSubmitted &&
                !accountAccessConfirmed && (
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
                        refreshing
                          ? "motion-safe:animate-spin"
                          : ""
                      }
                    />

                    {refreshing
                      ? "Checking account..."
                      : "Refresh account status"}
                  </button>
                )}

              <div
                className="border-t"
                style={{
                  borderColor: `${gold}20`,
                }}
              />

              {/* EXISTING USER LOGIN */}

              <div className="space-y-3 text-center">
                <p className="app-muted text-sm">
                  Already have an account?
                </p>

                <Link
                  href="/login"
                  onClick={() => {
                    void feedback("navigation");
                  }}
                  className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl font-medium"
                  style={{ color: gold }}
                >
                  Sign in to your account

                  <ArrowRight size={17} />
                </Link>
              </div>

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
                  verification code or account
                  credentials with anyone.
                </p>
              </div>
            </motion.section>
          </div>

          {/* PREMIUM FOOTER */}

          <footer className="space-y-4 pb-6 text-center">
            <div className="flex flex-wrap items-center justify-center gap-5">
              <Link
                href="/terms"
                className="app-muted text-xs hover:underline"
              >
                Terms & Conditions
              </Link>

              <Link
                href="/privacy"
                className="app-muted text-xs hover:underline"
              >
                Privacy Policy
              </Link>
            </div>

            <p
              className="text-[10px] font-semibold tracking-[0.20em]"
              style={{ color: gold }}
            >
              SPL TRADEX PRO
            </p>

            <p className="app-muted text-[10px]">
              Crypto & Forex Market Workspace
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
// PREMIUM REGISTRATION CENTER V4.0
// ==========================================

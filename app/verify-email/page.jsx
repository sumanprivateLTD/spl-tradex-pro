
"use client";

// ==========================================
// SPL TRADEX PRO
// PREMIUM EMAIL VERIFICATION CENTER
// VERSION 4.1
// SECURE PARTNER RETURN PATH INTEGRATION
// ==========================================

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, MotionConfig } from "motion/react";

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
  WifiOff,
  UserPlus,
  KeyRound,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useAppPreferences } from "@/context/AppPreferencesContext";

import {
  getPendingRegistration,
  clearPendingRegistration,
  refreshPendingRegistration,
  REGISTRATION_FLOW_CONFIG,
} from "@/lib/registration-flow";

import {
  readPartnerReturnPath,
  partnerVerificationPath,
} from "@/lib/partner/return-path";

// ==========================================
// 01. CONFIGURATION
// ==========================================

const CONFIG = Object.freeze({
  version: 4.1,
  codeLength: 6,
  maximumEmailLength: 254,
  resendCooldownSeconds: 60,
  otpExpirationSeconds: 600,
  verificationEnabled: true,
});

function maskEmail(value) {
  const email = String(value || "");
  const index = email.lastIndexOf("@");

  if (index <= 0) return "••••••";

  return (
    email.slice(0, 1) +
    "••••" +
    email.slice(index)
  );
}

function formatCountdown(seconds) {
  const minutes = Math.floor(seconds / 60);

  return (
    String(minutes).padStart(2, "0") +
    ":" +
    String(seconds % 60).padStart(2, "0")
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
    </div>
  );
}

// ==========================================
// 03. PREMIUM BRAND
// ==========================================

function Brand({ gold }) {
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
        <ChartCandlestick size={40} color="#17130b" />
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
// 04. STATUS MESSAGE
// ==========================================

function StatusMessage({ children, type = "error" }) {
  const success = type === "success";

  const color = success
    ? "#10b981"
    : type === "warning"
      ? "#f59e0b"
      : "#ef4444";

  const Icon = success ? CheckCircle2 : AlertCircle;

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
// 05. OTP INPUT
// ==========================================

function VerificationCodeInput({
  value,
  onChange,
  disabled,
  privacyMode,
  gold,
  dark,
}) {
  const inputRef = useRef(null);
  const [focused, setFocused] = useState(false);

  return (
    <div className="space-y-3">
      <label
        htmlFor="verification-code"
        className="text-sm font-medium"
      >
        Six-digit verification code
      </label>

      <div className="relative">
        <input
          ref={inputRef}
          id="verification-code"
          name="verification-code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={CONFIG.codeLength}
          value={value}
          disabled={disabled}
          aria-label="Six-digit email verification code"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(event) => {
            onChange(
              event.target.value
                .replace(/\D/g, "")
                .slice(0, CONFIG.codeLength)
            );
          }}
          onPaste={(event) => {
            event.preventDefault();

            if (disabled) return;

            onChange(
              event.clipboardData
                .getData("text")
                .replace(/\D/g, "")
                .slice(0, CONFIG.codeLength)
            );
          }}
          className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
        />

        <div
          aria-hidden="true"
          className="grid grid-cols-6 gap-2 sm:gap-3"
        >
          {Array.from({
            length: CONFIG.codeLength,
          }).map((_, index) => {
            const filled = Boolean(value[index]);

            const active =
              focused &&
              index === Math.min(value.length, 5);

            return (
              <div
                key={index}
                className="flex h-14 items-center justify-center rounded-xl border text-2xl font-semibold sm:h-16"
                style={{
                  background: dark
                    ? "#101113"
                    : "#ffffff",
                  color: gold,
                  borderColor: active
                    ? gold
                    : filled
                      ? `${gold}90`
                      : `${gold}30`,
                  boxShadow: active
                    ? `0 0 0 2px ${gold}20`
                    : "none",
                }}
              >
                {filled
                  ? privacyMode
                    ? "•"
                    : value[index]
                  : "–"}
              </div>
            );
          })}
        </div>
      </div>

      <p className="app-muted text-center text-[11px]">
        Enter or paste the code from your email.
      </p>
    </div>
  );
}

// ==========================================
// 06. VERIFICATION PROGRESS
// ==========================================

function Progress({
  gold,
  verified,
  mfaVerified,
  completed,
  partnerMode,
}) {
  const steps = [
    {
      label: partnerMode ? "Identity" : "Registration",
      icon: UserPlus,
      done: true,
    },
    {
      label: "Email OTP",
      icon: MailCheck,
      done: verified,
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
      aria-label="Account verification progress"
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
                className="flex size-10 items-center justify-center rounded-xl border"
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
                className="mt-5 h-px w-3 sm:w-6"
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
  const router = useRouter();
  const auth = useAuth();

  const {
    preferences,
    animationsEnabled,
    toggleTheme,
    setSound,
    feedback,
  } = useAppPreferences();

  const [email, setEmail] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [handoffReady, setHandoffReady] = useState(false);

  const [partnerNext, setPartnerNext] = useState(null);

  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [operation, setOperation] = useState(null);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const mounted = useRef(false);
  const operationLock = useRef(false);
  const navigationLock = useRef(false);

  const dark = preferences.theme === "dark";
  const gold = dark ? "#efc872" : "#94651d";

  // ========================================
  // 08. SECURE RETURN PATH CONFIGURATION
  // ========================================

  const partnerMode = Boolean(partnerNext);

  const partnerQuery = partnerNext
    ? new URLSearchParams({
        next: partnerNext,
      }).toString()
    : "";

  const mfaDestination = partnerMode
    ? partnerVerificationPath(
        REGISTRATION_FLOW_CONFIG.authenticatorPath,
        partnerQuery
      )
    : REGISTRATION_FLOW_CONFIG.authenticatorPath;

  const dashboardDestination = partnerMode
    ? partnerNext
    : REGISTRATION_FLOW_CONFIG.dashboardPath;

  const loginDestination = partnerMode
    ? partnerVerificationPath(
        "/partner/login",
        partnerQuery
      )
    : "/login";

  const registrationDestination = partnerMode
    ? loginDestination
    : "/register";

  // ========================================
  // 09. VERIFIED ACCOUNT STATE
  // ========================================

  const accountEmail = auth.hasVerifiedIdentity
    ? auth.user?.email || ""
    : "";

  const selectedEmail =
    accountEmail || pendingEmail || email;

  const emailLocked = Boolean(
    accountEmail || pendingEmail
  );

  const emailVerified = Boolean(
    auth.hasVerifiedIdentity &&
    auth.emailVerified === true
  );

  const partnerMfaReady = Boolean(
    auth.authenticatorEnabled &&
    auth.mfaVerified &&
    auth.assuranceLevel === "aal2" &&
    !auth.requiresMfa
  );

  const requiresSecurityVerification = Boolean(
    auth.requiresMfa ||
    (partnerMode && !partnerMfaReady)
  );

  const completed = Boolean(
    handoffReady &&
    auth.ready &&
    auth.isAuthenticated &&
    emailVerified &&
    auth.canAccessAccount &&
    !requiresSecurityVerification &&
    !auth.requiresEmailVerification &&
    !auth.recoveryMode
  );

  const busy = Boolean(
    operation ||
    auth.loading ||
    auth.isBusy ||
    auth.isVerifying
  );

  const formDisabled = Boolean(
    busy ||
    !handoffReady ||
    !CONFIG.verificationEnabled ||
    !auth.ready ||
    !auth.configured ||
    !auth.online ||
    auth.recoveryMode ||
    emailVerified ||
    (
      auth.hasVerifiedIdentity &&
      !accountEmail
    )
  );

  const codeComplete = /^\d{6}$/.test(token);
  const cooldownActive = remainingSeconds > 0;

  // ========================================
  // 10. SAFE OPTIONAL SOUND FEEDBACK
  // ========================================

  function playFeedback(event) {
    try {
      void Promise.resolve(
        feedback(event)
      ).catch(() => {});
    } catch {
      // Optional feedback must not interrupt authentication.
    }
  }

  // ========================================
  // 11. SECURE PAGE LIFECYCLE
  // ========================================

  useEffect(() => {
    mounted.current = true;

    const validatedPartnerPath =
      readPartnerReturnPath(window.location.search);

    setPartnerNext(validatedPartnerPath);

    // Customer registration handoff is separate
    // from the Partner authentication flow.

    const pending = validatedPartnerPath
      ? null
      : getPendingRegistration();

    if (pending?.email) {
      setPendingEmail(pending.email);
      setEmail(pending.email);

      const resendAt =
        pending.createdAt +
        CONFIG.resendCooldownSeconds * 1000;

      if (resendAt > Date.now()) {
        setCooldownUntil(resendAt);

        setRemainingSeconds(
          Math.ceil(
            (resendAt - Date.now()) / 1000
          )
        );
      }
    }

    setHandoffReady(true);

    function clearSensitiveCode() {
      setToken("");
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
  // 12. ACCOUNT CHANGE PROTECTION
  // ========================================

  useEffect(() => {
    if (accountEmail) {
      setEmail(accountEmail);
      setPendingEmail("");
      clearPendingRegistration();
    }

    setToken("");
    setError("");
    setNotice("");

    navigationLock.current = false;
  }, [auth.userId, accountEmail]);

  // ========================================
  // 13. SECURE AUTOMATIC ROUTING
  // ========================================

  useEffect(() => {
    if (
      !handoffReady ||
      !auth.ready ||
      busy ||
      !auth.hasVerifiedIdentity ||
      !auth.isAuthenticated ||
      navigationLock.current
    ) {
      return;
    }

    // Password recovery always takes priority.

    if (auth.recoveryMode) {
      navigationLock.current = true;

      clearPendingRegistration();

      router.replace("/reset-password");

      return;
    }

    if (
      !emailVerified ||
      auth.requiresEmailVerification
    ) {
      return;
    }

    clearPendingRegistration();

    // Preserve the validated Partner destination
    // through the authenticator challenge.

    if (requiresSecurityVerification) {
      navigationLock.current = true;

      router.replace(mfaDestination);

      return;
    }

    if (completed) {
      navigationLock.current = true;

      if (partnerMode) {
        // Full server request.
        // Partner authorization remains server-side.

        window.location.replace(
          dashboardDestination
        );
      } else {
        router.replace(
          dashboardDestination
        );
      }
    }
  }, [
    handoffReady,
    auth.ready,
    auth.hasVerifiedIdentity,
    auth.isAuthenticated,
    auth.recoveryMode,
    auth.requiresEmailVerification,
    emailVerified,
    requiresSecurityVerification,
    completed,
    busy,
    partnerMode,
    mfaDestination,
    dashboardDestination,
    router,
  ]);

  // ========================================
  // 14. RESEND COUNTDOWN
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
  // 15. EMAIL VALIDATION
  // ========================================

  function getValidatedEmail() {
    const validation =
      auth.validateEmail(selectedEmail);

    if (!validation?.valid) {
      setError(
        "Please enter a valid registered email address."
      );

      playFeedback("error");

      return null;
    }

    return validation.value;
  }

  // ========================================
  // 16. VERIFY EMAIL OTP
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

    const validatedEmail = getValidatedEmail();

    if (!validatedEmail) return;

    if (!codeComplete) {
      setError(
        "Please enter the complete six-digit verification code."
      );

      playFeedback("error");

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

      setToken("");

      if (!result?.success) {
        setError(
          "The verification code is invalid or expired. Please try again or request a new code."
        );

        playFeedback("error");

        return;
      }

      // Synchronize the actual authenticated session.
      // Browser storage is never proof of identity.

      await auth.synchronizeAuth({
        force: true,
      });

      if (!mounted.current) return;

      setNotice(
        "Verification completed. Checking your secure account session."
      );

      playFeedback("success");

    } catch {
      if (mounted.current) {
        setToken("");

        setError(
          "Unable to complete verification. Refresh your account status before trying again."
        );

        playFeedback("error");
      }
    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setOperation(null);
      }
    }
  }

  // ========================================
  // 17. RESEND EMAIL OTP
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

    const validatedEmail = getValidatedEmail();

    if (!validatedEmail) return;

    operationLock.current = true;

    setOperation("resend");
    setToken("");

    const seconds =
      CONFIG.resendCooldownSeconds;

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

        playFeedback("error");

        return;
      }

      if (!accountEmail && !partnerMode) {
        refreshPendingRegistration(
          validatedEmail
        );

        setPendingEmail(validatedEmail);
      }

      setNotice(
        "If your account is eligible, a new verification code will be sent to your email."
      );

      playFeedback("success");

    } catch {
      if (mounted.current) {
        setError(
          "Unable to request a verification email. Please try again later."
        );

        playFeedback("error");
      }
    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setOperation(null);
      }
    }
  }

  // ========================================
  // 18. REFRESH ACCOUNT STATUS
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

    navigationLock.current = false;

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
  // 19. SECURE SIGN OUT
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
    setToken("");
    setError("");
    setNotice("");

    try {
      const result = await auth.logout();

      if (!mounted.current) return;

      if (!result?.success) {
        setError(
          "Unable to sign out. Please try again."
        );

        return;
      }

      clearPendingRegistration();

      setEmail("");
      setPendingEmail("");

      navigationLock.current = true;

      router.replace(loginDestination);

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
  // 20. CHANGE EMAIL FALLBACK
  // ========================================

  function handleChangeEmail() {
    if (
      busy ||
      accountEmail ||
      operationLock.current
    ) {
      return;
    }

    clearPendingRegistration();

    setPendingEmail("");
    setEmail("");
    setToken("");
    setError("");
    setNotice("");

    playFeedback("click");
  }

  // ========================================
  // 21. PREMIUM CARD STYLE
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
  // 22. VERIFIED ACCOUNT SCREEN
  // ========================================

  function renderVerifiedAccount() {
    let destination = null;
    let buttonLabel = "";
    let fullNavigation = false;

    if (auth.recoveryMode) {
      destination = "/reset-password";

      buttonLabel =
        "Continue password recovery";

    } else if (requiresSecurityVerification) {
      destination = mfaDestination;

      buttonLabel =
        "Continue security verification";

    } else if (completed) {
      destination = dashboardDestination;

      buttonLabel = partnerMode
        ? "Continue to Partner Portal"
        : "Continue to dashboard";

      fullNavigation = partnerMode;
    }

    const buttonClass =
      "gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl font-semibold";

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
            background: "#10b98110",
            borderColor: "#10b98135",
          }}
        >
          <CheckCircle2
            size={48}
            className="text-emerald-500"
          />
        </div>

        <h2 className="text-2xl font-semibold">
          Email verified
        </h2>

        <p className="app-muted text-sm leading-relaxed">
          Your registered email address has
          been successfully verified.
        </p>

        {accountEmail && (
          <div
            className="rounded-2xl border p-4 text-sm"
            style={{
              background: `${gold}08`,
              borderColor: `${gold}25`,
            }}
          >
            {preferences.privacyMode
              ? "••••••"
              : maskEmail(accountEmail)}
          </div>
        )}

        {partnerMode && (
          <div
            className="flex items-start gap-3 rounded-xl border p-4 text-left"
            style={{
              background: `${gold}08`,
              borderColor: `${gold}30`,
            }}
          >
            <ShieldCheck
              size={20}
              className="shrink-0"
              style={{ color: gold }}
            />

            <p className="app-muted text-xs leading-relaxed">
              Partner access requires authenticator
              MFA and separate server-side
              administrative authorization.
            </p>
          </div>
        )}

        {destination ? (
          fullNavigation ? (
            <a
              href={destination}
              className={buttonClass}
            >
              {buttonLabel}
              <ArrowRight size={19} />
            </a>
          ) : (
            <Link
              href={destination}
              prefetch={false}
              className={buttonClass}
            >
              {buttonLabel}
              <ArrowRight size={19} />
            </Link>
          )
        ) : (
          <StatusMessage type="warning">
            Checking account access.
            Refresh your account status if
            automatic navigation does not occur.
          </StatusMessage>
        )}

        <button
          type="button"
          onClick={handleSignOut}
          disabled={busy}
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

          Sign out
        </button>
      </motion.div>
    );
  }

  // ========================================
  // 23. OTP VERIFICATION FORM
  // ========================================

  function renderVerificationForm() {
    return (
      <form
        onSubmit={handleVerify}
        noValidate
        aria-busy={operation === "verify"}
        className="space-y-6"
      >
        <div className="space-y-4 text-center">
          <div
            className="mx-auto flex size-20 items-center justify-center rounded-[25px] border"
            style={{
              background: `${gold}10`,
              borderColor: `${gold}35`,
            }}
          >
            <MailCheck
              size={38}
              style={{ color: gold }}
            />
          </div>

          <h2 className="text-2xl font-semibold sm:text-3xl">
            Verify your email
          </h2>

          <p className="app-muted text-sm leading-relaxed">
            Enter the six-digit verification
            code sent to your registered
            email address.
          </p>
        </div>

        {/* AUTOMATIC EMAIL HANDOFF */}

        {emailLocked ? (
          <div
            className="space-y-3 rounded-2xl border p-4"
            style={{
              background: `${gold}08`,
              borderColor: `${gold}30`,
            }}
          >
            <div className="flex items-center gap-3">
              <div
                className="flex size-11 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  color: gold,
                  borderColor: `${gold}30`,
                }}
              >
                <Mail size={21} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="app-muted text-[11px]">
                  Registered email address
                </p>

                <p className="break-all text-sm font-medium">
                  {preferences.privacyMode
                    ? "••••••"
                    : selectedEmail}
                </p>
              </div>

              <LockKeyhole
                size={17}
                className="shrink-0"
                style={{ color: gold }}
              />
            </div>

            <div
              className="flex items-center gap-2 text-[11px]"
              style={{ color: gold }}
            >
              <CheckCircle2 size={15} />
              Email automatically selected
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <label
              htmlFor="verification-email"
              className="text-sm font-medium"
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
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                maxLength={CONFIG.maximumEmailLength}
                disabled={formDisabled}
                required
                placeholder="Enter registered email"
                onChange={(event) => {
                  setEmail(event.target.value);
                  setToken("");
                  setError("");
                  setNotice("");
                }}
                className="app-input min-h-14 w-full rounded-2xl !pl-12"
              />
            </div>
          </div>
        )}

        {/* SIX-DIGIT OTP */}

        <VerificationCodeInput
          value={token}
          onChange={(value) => {
            setToken(value);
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
          <Clock3 size={16} />

          <span>
            Verification code validity:{" "}
            {CONFIG.otpExpirationSeconds / 60} minutes
          </span>
        </div>

        {/* VERIFY BUTTON */}

        <motion.button
          type="submit"
          disabled={
            formDisabled ||
            !codeComplete ||
            !selectedEmail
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
              size={21}
              className="motion-safe:animate-spin"
            />
          ) : (
            <ShieldCheck size={21} />
          )}

          {operation === "verify"
            ? "Verifying email..."
            : "Verify & continue"}

          {operation !== "verify" && (
            <ArrowRight size={19} />
          )}
        </motion.button>

        {/* RESEND OTP */}

        <div className="space-y-3 text-center">
          <p className="app-muted text-xs">
            Didn't receive the code?
          </p>

          <button
            type="button"
            onClick={handleResend}
            disabled={
              formDisabled ||
              cooldownActive ||
              !selectedEmail
            }
            className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:opacity-50"
          >
            {operation === "resend" ? (
              <LoaderCircle
                size={18}
                className="motion-safe:animate-spin"
              />
            ) : (
              <RefreshCw size={18} />
            )}

            {operation === "resend"
              ? "Requesting code..."
              : cooldownActive
                ? `Resend in ${formatCountdown(
                    remainingSeconds
                  )}`
                : "Resend verification code"}
          </button>

          <p className="app-muted text-[11px] leading-relaxed">
            Check your inbox, spam and junk
            folders before requesting a new code.
          </p>
        </div>

        {pendingEmail && !accountEmail && (
          <button
            type="button"
            onClick={handleChangeEmail}
            disabled={busy}
            className="w-full text-center text-xs font-medium underline disabled:opacity-50"
            style={{ color: gold }}
          >
            Use another registered email
          </button>
        )}

        <div
          className="flex items-start gap-3 rounded-xl border p-4"
          style={{
            background: `${gold}05`,
            borderColor: `${gold}25`,
          }}
        >
          <KeyRound
            size={19}
            className="shrink-0"
            style={{ color: gold }}
          />

          <p className="app-muted text-[11px] leading-relaxed">
            After successful verification,
            your authenticated account session
            will continue automatically when
            available.
          </p>
        </div>
      </form>
    );
  }

  // ========================================
  // 24. CONTENT ROUTING
  // ========================================

  function renderContent() {
    if (
      !auth.ready ||
      !handoffReady ||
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
            Initializing secure verification...
          </p>
        </div>
      );
    }

    if (auth.recoveryMode) {
      return (
        <div className="space-y-4">
          <StatusMessage type="warning">
            Password recovery is active.
            Continue to password recovery
            before accessing your account.
          </StatusMessage>

          <Link
            href="/reset-password"
            prefetch={false}
            className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
          >
            Continue recovery
            <ArrowRight size={18} />
          </Link>
        </div>
      );
    }

    if (emailVerified) {
      return renderVerifiedAccount();
    }

    return renderVerificationForm();
  }

  // ========================================
  // 25. MAIN PREMIUM INTERFACE
  // ========================================

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled ? "user" : "always"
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
        <VerificationBackground dark={dark} />

        <div className="relative z-10 mx-auto w-full max-w-6xl space-y-8">

          {/* TOP NAVIGATION */}

          <header className="flex items-center justify-between gap-3">
            <Link
              href={registrationDestination}
              prefetch={false}
              onClick={() => {
                playFeedback("navigation");
              }}
              className="glass-button inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-xs"
            >
              <ArrowLeft size={17} />

              {partnerMode
                ? "Partner Sign In"
                : "Registration"}
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Toggle theme"
                onClick={() => {
                  toggleTheme();
                  playFeedback("click");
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

          <Brand gold={gold} />

          <div className="grid items-start gap-6 lg:grid-cols-[0.85fr_1.15fr]">

            {/* DESKTOP SECURITY PANEL */}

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
                className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[10px] font-semibold"
                style={{
                  color: gold,
                  background: `${gold}08`,
                  borderColor: `${gold}35`,
                }}
              >
                <ShieldCheck size={15} />

                {partnerMode
                  ? "PARTNER SECURITY CENTER"
                  : "ACCOUNT SECURITY CENTER"}
              </div>

              <div className="space-y-4">
                <h2 className="text-4xl font-bold leading-tight">
                  Your identity.

                  <span
                    className="mt-2 block"
                    style={{ color: gold }}
                  >
                    Your security.
                  </span>
                </h2>

                <p className="app-muted text-sm leading-relaxed">
                  Verify your registered email
                  address to establish a secure
                  SPL Tradex Pro account session.
                </p>
              </div>

              {[
                {
                  icon: MailCheck,
                  title: "Email verification",
                  description:
                    "Six-digit verification through your registered email address.",
                },
                {
                  icon: LockKeyhole,
                  title: "Secure authentication",
                  description:
                    "Account access requires a verified authentication session.",
                },
                {
                  icon: Fingerprint,
                  title: "Additional security",
                  description: partnerMode
                    ? "Partner accounts require authenticator MFA before administrative access."
                    : "Accounts requiring MFA must complete the additional security challenge.",
                },
                {
                  icon: ShieldCheck,
                  title: "Protected credentials",
                  description:
                    "Your verification code is never saved in browser storage by this page.",
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-4"
                  >
                    <div
                      className="flex size-12 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        color: gold,
                        background: `${gold}08`,
                        borderColor: `${gold}30`,
                      }}
                    >
                      <Icon size={23} />
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold">
                        {item.title}
                      </h3>

                      <p className="app-muted text-xs leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </motion.aside>

            {/* MAIN VERIFICATION CARD */}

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

                  {partnerMode
                    ? "SECURE PARTNER EMAIL VERIFICATION"
                    : "SECURE EMAIL VERIFICATION"}
                </span>
              </div>

              <Progress
                gold={gold}
                verified={emailVerified}
                mfaVerified={
                  partnerMode
                    ? partnerMfaReady
                    : Boolean(auth.mfaVerified)
                }
                completed={completed}
                partnerMode={partnerMode}
              />

              {auth.ready &&
                !auth.configured && (
                  <StatusMessage>
                    Authentication service is
                    not configured.
                  </StatusMessage>
                )}

              {auth.ready &&
                !auth.online && (
                  <div
                    role="alert"
                    className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4"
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

              {auth.ready && (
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
                    : "Refresh account status"}
                </button>
              )}

              <div
                className="border-t"
                style={{
                  borderColor: `${gold}20`,
                }}
              />

              {!emailVerified && (
                <div className="space-y-3 text-center">
                  <p className="app-muted text-sm">
                    Already verified your email?
                  </p>

                  <Link
                    href={loginDestination}
                    prefetch={false}
                    className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl font-medium"
                    style={{ color: gold }}
                  >
                    {partnerMode
                      ? "Sign in to Partner Portal"
                      : "Sign in to your account"}

                    <ArrowRight size={17} />
                  </Link>
                </div>
              )}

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
// EMAIL VERIFICATION CENTER V4.1
// SECURE PARTNER RETURN PATH INTEGRATION
// ==========================================

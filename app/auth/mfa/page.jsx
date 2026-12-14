
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED TWO-FACTOR AUTHENTICATION
// VERSION 1.0
// ==========================================

import {
  useState,
  useEffect,
  useRef,
  useLayoutEffect,
} from "react";

import Link from "next/link";

import {
  motion,
  MotionConfig,
} from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
  Fingerprint,
  Smartphone,
  LockKeyhole,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  WifiOff,
  LogOut,
  Sparkles,
  KeyRound,
  Clock3,
} from "lucide-react";

import BrandLogo from "@/components/BrandLogo";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. MFA CONFIGURATION
// ==========================================

const MFA_CONFIG = Object.freeze({
  codeLength: 6,

  retryCooldownSeconds: 5,

  supportedFactorType: "totp",

  resetPasswordReady: false,

  securityPageReady: false,
});

function createEmptyCode() {
  return Array(
    MFA_CONFIG.codeLength
  ).fill("");
}

// ==========================================
// 02. PREMIUM BACKGROUND
// ==========================================

function SecurityBackground() {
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
// 03. SECURITY FEATURE COMPONENT
// ==========================================

function SecurityFeature({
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
// 04. ADVANCED TOTP INPUT
// ==========================================

function TotpInput({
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

    const next = [...digits];

    if (!numbers) {
      next[index] = "";

      onChange(next);

      return;
    }

    const start =
      numbers.length === digits.length
        ? 0
        : index;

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

        Authentication code

      </legend>

      <div className="grid grid-cols-6 gap-2">

        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(element) => {
              inputs.current[index] = element;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={
              index === 0
                ? "one-time-code"
                : "off"
            }
            value={digit}
            disabled={disabled}
            aria-invalid={invalid}
            aria-label={
              `Authentication code digit ${index + 1}`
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
                : ""
            }`}
          />
        ))}

      </div>

      <p className="app-muted mt-3 text-xs leading-relaxed">

        Open your authenticator app and enter
        the current six-digit security code.

      </p>

    </fieldset>
  );
}

// ==========================================
// 05. SECURITY PROGRESS
// ==========================================

function SecurityProgress({
  identityVerified,
  mfaVerified,
}) {
  const steps = [
    {
      label: "Identity",
      icon: KeyRound,
      done: identityVerified,
    },
    {
      label: "Security",
      icon: Fingerprint,
      done: mfaVerified,
    },
    {
      label: "Access",
      icon: ShieldCheck,
      done: mfaVerified,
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
// 06. MAIN MFA PAGE
// ==========================================

export default function MfaPage() {
  const auth = useAuth();

  const {
    preferences,
    animationsEnabled,
    toggleTheme,
    setSound,
    feedback,
  } = useAppPreferences();

  const [factors, setFactors] =
    useState([]);

  const [factorsLoaded, setFactorsLoaded] =
    useState(false);

  const [selectedFactorId, setSelectedFactorId] =
    useState("");

  const [digits, setDigits] =
    useState(createEmptyCode);

  const [operation, setOperation] =
    useState(null);

  const [localError, setLocalError] =
    useState(null);

  const [codeError, setCodeError] =
    useState(null);

  const [notice, setNotice] =
    useState(null);

  const [cooldownUntil, setCooldownUntil] =
    useState(0);

  const [remainingSeconds, setRemainingSeconds] =
    useState(0);

  const mounted = useRef(false);

  const operationLock = useRef(false);

  const identityGeneration = useRef(0);

  const currentUserId = useRef(null);

  // ========================================
  // 07. PAGE LIFECYCLE
  // ========================================

  useEffect(() => {
    mounted.current = true;

    function clearHiddenCode() {
      if (
        document.visibilityState === "hidden"
      ) {
        setDigits(createEmptyCode());
      }
    }

    document.addEventListener(
      "visibilitychange",
      clearHiddenCode
    );

    return () => {
      mounted.current = false;

      identityGeneration.current += 1;

      document.removeEventListener(
        "visibilitychange",
        clearHiddenCode
      );
    };
  }, []);

  // ========================================
  // 08. ACCOUNT ISOLATION
  // ========================================

  useLayoutEffect(() => {
    currentUserId.current =
      auth.userId ?? null;

    identityGeneration.current += 1;

    setFactors([]);

    setFactorsLoaded(false);

    setSelectedFactorId("");

    setDigits(createEmptyCode());

    setLocalError(null);

    setCodeError(null);

    setNotice(null);
  }, [auth.userId]);

  // ========================================
  // 09. LOCAL RETRY COUNTDOWN
  //
  // Actual abuse protection must be
  // enforced by the authentication server.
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

    return () => {
      window.clearInterval(timer);
    };
  }, [cooldownUntil]);

  // ========================================
  // 10. DERIVED SECURITY STATE
  // ========================================

  const identityVerified =
    auth.hasVerifiedIdentity &&
    Boolean(auth.userId);

  const mfaVerified =
    identityVerified &&
    auth.assuranceLevel === "aal2" &&
    auth.mfaVerified;

  const accountAccessConfirmed =
    mfaVerified &&
    auth.canAccessAccount &&
    auth.emailVerified &&
    !auth.recoveryMode;

  const busy =
    Boolean(operation) ||
    auth.loading;

  const token = digits.join("");

  const codeComplete =
    /^\d{6}$/.test(token);

  const selectedFactor =
    factors.find(
      (factor) =>
        factor.id === selectedFactorId
    ) ?? null;

  const cooldownActive =
    remainingSeconds > 0;

  const canLoadFactors =
    auth.ready &&
    auth.configured &&
    auth.online &&
    identityVerified &&
    !mfaVerified &&
    !busy;

  const canVerify =
    canLoadFactors &&
    Boolean(selectedFactor) &&
    codeComplete &&
    !cooldownActive;

  // ========================================
  // 11. ACCOUNT GENERATION GUARD
  // ========================================

  function isCurrentOperation(
    generation,
    userId
  ) {
    return (
      mounted.current &&
      identityGeneration.current === generation &&
      currentUserId.current === userId
    );
  }

  // ========================================
  // 12. START RETRY COOLDOWN
  // ========================================

  function startCooldown() {
    const seconds =
      MFA_CONFIG.retryCooldownSeconds;

    setCooldownUntil(
      Date.now() + seconds * 1000
    );

    setRemainingSeconds(seconds);
  }

  // ========================================
  // 13. LOAD REGISTERED AUTHENTICATORS
  // ========================================

  async function handleLoadFactors() {
    if (
      operationLock.current ||
      !canLoadFactors
    ) {
      return;
    }

    const generation =
      identityGeneration.current;

    const userId =
      currentUserId.current;

    operationLock.current = true;

    setOperation("factors");

    setLocalError(null);

    setCodeError(null);

    setNotice(null);

    try {
      const result =
        await auth.listMfaFactors();

      if (
        !isCurrentOperation(
          generation,
          userId
        )
      ) {
        return;
      }

      if (
        !result.success ||
        !Array.isArray(result.data)
      ) {
        setFactorsLoaded(false);

        setFactors([]);

        setSelectedFactorId("");

        setLocalError(
          "Unable to load registered authenticators. Please try again."
        );

        return;
      }

      const verifiedFactors =
        result.data.filter(
          (factor) =>
            factor &&
            typeof factor.id === "string" &&
            factor.status === "verified" &&
            factor.factorType ===
              MFA_CONFIG.supportedFactorType
        );

      setFactors(verifiedFactors);

      setFactorsLoaded(true);

      setSelectedFactorId(
        verifiedFactors[0]?.id ?? ""
      );

      setDigits(createEmptyCode());

    } catch {
      if (
        isCurrentOperation(
          generation,
          userId
        )
      ) {
        setLocalError(
          "The authentication service is temporarily unavailable."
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
  // 14. SELECT SECURITY FACTOR
  // ========================================

  function handleFactorChange(event) {
    const factorId = event.target.value;

    const exists = factors.some(
      (factor) => factor.id === factorId
    );

    if (!exists || busy) {
      return;
    }

    setSelectedFactorId(factorId);

    setDigits(createEmptyCode());

    setCodeError(null);

    setLocalError(null);

    setNotice(null);

    void feedback("click");
  }

  // ========================================
  // 15. TOTP INPUT MANAGEMENT
  // ========================================

  function handleCodeChange(next) {
    setDigits(next);

    setCodeError(null);

    setLocalError(null);
  }

  // ========================================
  // 16. SECURE MFA VERIFICATION
  //
  // Create a fresh challenge per attempt.
  // Never persist OTP or challenge secrets.
  // ========================================

  async function handleVerify(event) {
    event.preventDefault();

    if (
      operationLock.current ||
      !canVerify ||
      Date.now() < cooldownUntil
    ) {
      return;
    }

    const generation =
      identityGeneration.current;

    const userId =
      currentUserId.current;

    const factorId =
      selectedFactor.id;

    const submittedCode = token;

    operationLock.current = true;

    setOperation("verify");

    setLocalError(null);

    setCodeError(null);

    setNotice(null);

    setDigits(createEmptyCode());

    startCooldown();

    try {
      // Step 1: Request server challenge.

      const challenge =
        await auth.createMfaChallenge(
          factorId
        );

      if (
        !isCurrentOperation(
          generation,
          userId
        )
      ) {
        return;
      }

      if (
        !challenge.success ||
        !challenge.data?.challengeId ||
        challenge.data?.factorId !== factorId
      ) {
        setLocalError(
          "Unable to create a security challenge. Please try again."
        );

        return;
      }

      // Step 2: Submit TOTP to Supabase.

      const result =
        await auth.verifyMfa({
          factorId,

          challengeId:
            challenge.data.challengeId,

          code: submittedCode,
        });

      if (
        !isCurrentOperation(
          generation,
          userId
        )
      ) {
        return;
      }

      if (!result.success) {
        setCodeError(
          "The security code is invalid, expired or could not be verified. Enter a new code from your authenticator."
        );

        return;
      }

      // Step 3: AuthContext synchronizes
      // the verified assurance level.
      //
      // Do not grant access based only
      // on the challenge response.

      setNotice(
        "Verification completed. Checking your authenticated session."
      );

    } catch {
      if (
        isCurrentOperation(
          generation,
          userId
        )
      ) {
        setLocalError(
          "Security verification could not be completed. Please try again."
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
  // 17. REFRESH AUTHENTICATION STATUS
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

    setLocalError(null);

    try {
      await auth.synchronizeAuth({
        force: true,
      });

    } catch {
      if (mounted.current) {
        setLocalError(
          "Unable to refresh your security status."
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
  // 18. SECURE SIGN OUT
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

    setDigits(createEmptyCode());

    try {
      const result =
        await auth.logout();

      if (!mounted.current) {
        return;
      }

      if (!result.success) {
        setLocalError(
          "Unable to sign out. Please try again."
        );

        return;
      }

      setFactors([]);

      setFactorsLoaded(false);

      setSelectedFactorId("");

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
  // 19. SAFE CONTINUATION ROUTE
  // ========================================

  const continuationRoute =
    auth.recoveryMode
      ? MFA_CONFIG.resetPasswordReady
        ? "/reset-password"
        : "/login"
      : !auth.emailVerified
        ? "/verify-email"
        : accountAccessConfirmed
          ? "/"
          : "/login";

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

      <main className="relative isolate min-h-[80dvh] overflow-hidden px-4 py-5 sm:px-8 sm:py-8">

        <SecurityBackground />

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

                  ADVANCED ACCOUNT SECURITY

                </div>

                <h1 className="text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">

                  An additional layer of{" "}

                  <span className="gold-text">

                    account protection.

                  </span>

                </h1>

                <p className="app-muted mx-auto max-w-md text-sm leading-7">

                  Verify your identity using a
                  registered authenticator before
                  continuing to your account.

                </p>

              </div>

              <div className="premium-card space-y-6 rounded-3xl p-6">

                <SecurityFeature
                  icon={Fingerprint}
                  title="Multi-factor authentication"
                  description="Additional verification beyond your account password."
                />

                <SecurityFeature
                  icon={Smartphone}
                  title="Authenticator protection"
                  description="Use a current time-based code from your registered authenticator app."
                />

                <SecurityFeature
                  icon={ShieldCheck}
                  title="Verified assurance level"
                  description="Account access depends on confirmed authentication status."
                />

                <SecurityFeature
                  icon={LockKeyhole}
                  title="Security code privacy"
                  description="Authentication codes are not saved in local application preferences."
                />

              </div>

            </motion.section>

            {/* PREMIUM MFA CARD */}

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

                <SecurityProgress
                  identityVerified={identityVerified}
                  mfaVerified={mfaVerified}
                />

                {/* CONNECTION WARNINGS */}

                {auth.ready &&
                  !auth.configured && (
                  <div
                    role="status"
                    className="mb-5 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 text-xs"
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

                {/* ERROR MESSAGE */}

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

                {notice && !mfaVerified && (
                  <div
                    role="status"
                    className="mb-5 rounded-xl border border-gold/25 bg-gold/5 p-4 text-xs"
                  >

                    {notice}

                  </div>
                )}

                {/* ==========================
                    MFA SUCCESS STATE
                ========================== */}

                {mfaVerified ? (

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

                      <ShieldCheck
                        size={48}
                        className="text-emerald-500"
                      />

                    </div>

                    <div role="status">

                      <h2 className="text-3xl font-semibold">

                        Security verified

                      </h2>

                      <p className="app-muted mt-3 text-sm leading-relaxed">

                        Additional authentication
                        has been confirmed.

                      </p>

                    </div>

                    <div className="space-y-3 rounded-2xl border border-gold/15 bg-gold/5 p-4">

                      <div className="flex items-center justify-between gap-3">

                        <span className="app-muted text-xs">

                          Authentication level

                        </span>

                        <span className="text-xs font-semibold text-emerald-500">

                          AAL2

                        </span>

                      </div>

                      <div className="flex items-center justify-between gap-3">

                        <span className="app-muted text-xs">

                          Account access

                        </span>

                        <span className={`text-xs font-semibold ${
                          accountAccessConfirmed
                            ? "text-emerald-500"
                            : "text-amber-500"
                        }`}>

                          {accountAccessConfirmed
                            ? "Confirmed"
                            : "Additional steps required"}

                        </span>

                      </div>

                    </div>

                    <Link
                      href={continuationRoute}
                      onClick={() => {
                        void feedback("navigation");
                      }}
                      className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
                    >

                      {accountAccessConfirmed
                        ? "Continue to dashboard"
                        : "Continue account verification"}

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

                      Checking security session

                    </h2>

                    <p className="app-muted text-sm">

                      Please wait...

                    </p>

                  </div>

                ) : !identityVerified ? (

                  /* AUTHENTICATION REQUIRED */

                  <div className="space-y-5 text-center">

                    <div className="mx-auto flex size-20 items-center justify-center rounded-3xl border border-amber-500/25 bg-amber-500/10">

                      <ShieldAlert
                        size={36}
                        className="text-amber-500"
                      />

                    </div>

                    <h2 className="text-2xl font-semibold">

                      Sign in required

                    </h2>

                    <p className="app-muted text-sm leading-relaxed">

                      Sign in to your account before
                      completing two-factor authentication.

                    </p>

                    <Link
                      href="/login"
                      className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-2xl"
                    >

                      Return to login

                      <ArrowRight size={18} />

                    </Link>

                  </div>

                ) : (

                  /* AUTHENTICATOR FORM */

                  <>

                    <div className="mb-7">

                      <div className="mb-5 flex size-16 items-center justify-center rounded-2xl border border-gold/25 bg-gold/10 text-gold">

                        <Fingerprint size={32} />

                      </div>

                      <h2 className="text-3xl font-semibold tracking-tight">

                        Two-factor authentication

                      </h2>

                      <p className="app-muted mt-3 text-sm leading-relaxed">

                        Complete additional security
                        verification using your registered
                        authenticator app.

                      </p>

                    </div>

                    <div className="mb-5 flex items-center gap-3 rounded-xl border border-gold/20 bg-gold/5 p-3">

                      <ShieldCheck
                        size={20}
                        className="shrink-0 text-gold"
                      />

                      <div>

                        <p className="text-xs font-medium">

                          Account session recognized

                        </p>

                        <p className="app-muted mt-1 text-[11px]">

                          Additional authentication
                          is required for AAL2 access.

                        </p>

                      </div>

                    </div>

                    {/* LOAD AUTHENTICATORS */}

                    {!factorsLoaded ? (

                      <button
                        type="button"
                        disabled={!canLoadFactors}
                        onClick={handleLoadFactors}
                        className="gold-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl disabled:cursor-not-allowed disabled:opacity-50"
                      >

                        {operation === "factors" ? (

                          <>
                            <LoaderCircle
                              size={20}
                              className="motion-safe:animate-spin"
                            />

                            Loading authenticators...
                          </>

                        ) : (

                          <>
                            <Smartphone size={20} />

                            Load registered authenticators
                          </>

                        )}

                      </button>

                    ) : factors.length === 0 ? (

                      /* NO VERIFIED TOTP FACTORS */

                      <div className="space-y-4 rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4">

                        <ShieldAlert
                          size={25}
                          className="text-amber-500"
                        />

                        <p className="text-sm font-semibold">

                          No verified TOTP authenticator

                        </p>

                        <p className="app-muted text-xs leading-relaxed">

                          No supported authenticator
                          is available for this account.
                          Another verification method
                          or security setup may be required.

                        </p>

                        <button
                          type="button"
                          disabled={!canLoadFactors}
                          onClick={handleLoadFactors}
                          className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:opacity-50"
                        >

                          <RefreshCw size={17} />

                          Check again

                        </button>

                        {MFA_CONFIG.securityPageReady &&
                          auth.canAccessAccount && (

                          <Link
                            href="/security"
                            className="text-sm font-medium text-gold"
                          >

                            Open security settings

                          </Link>

                        )}

                      </div>

                    ) : (

                      /* AUTHENTICATOR SELECTION */

                      <form
                        onSubmit={handleVerify}
                        noValidate
                        className="space-y-5"
                      >

                        <div className="space-y-2">

                          <label
                            htmlFor="mfa-factor"
                            className="app-label text-sm font-medium"
                          >

                            Registered authenticator

                          </label>

                          <div className="relative">

                            <Smartphone
                              size={19}
                              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gold"
                            />

                            <select
                              id="mfa-factor"
                              value={selectedFactorId}
                              onChange={handleFactorChange}
                              disabled={busy}
                              className="app-select min-h-[58px] w-full rounded-2xl pl-12 pr-4"
                            >

                              {factors.map(
                                (factor) => (
                                  <option
                                    key={factor.id}
                                    value={factor.id}
                                  >

                                    {factor.friendlyName ||
                                      "Authenticator"}

                                  </option>
                                )
                              )}

                            </select>

                          </div>

                        </div>

                        <TotpInput
                          digits={digits}
                          onChange={handleCodeChange}
                          disabled={
                            busy ||
                            !auth.online ||
                            !selectedFactor
                          }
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

                              Verifying security...
                            </>

                          ) : cooldownActive ? (

                            <>
                              <Clock3 size={19} />

                              Retry in {remainingSeconds}s
                            </>

                          ) : (

                            <>
                              <ShieldCheck size={21} />

                              Verify and continue

                              <ArrowRight size={19} />
                            </>

                          )}

                        </motion.button>

                        <button
                          type="button"
                          disabled={!canLoadFactors}
                          onClick={handleLoadFactors}
                          className="flex min-h-11 w-full items-center justify-center gap-2 text-sm font-medium text-gold disabled:opacity-50"
                        >

                          <RefreshCw size={16} />

                          Refresh authenticators

                        </button>

                      </form>

                    )}

                    {/* AUTHENTICATOR INSTRUCTIONS */}

                    <div className="mt-6 space-y-3 rounded-2xl border border-gold/15 bg-gold/5 p-4">

                      <p className="text-sm font-semibold">

                        How to get your code

                      </p>

                      <div className="app-muted flex items-start gap-3 text-xs leading-relaxed">

                        <Smartphone
                          size={17}
                          className="shrink-0 text-gold"
                        />

                        Open your registered
                        authenticator app.

                      </div>

                      <div className="app-muted flex items-start gap-3 text-xs leading-relaxed">

                        <KeyRound
                          size={17}
                          className="shrink-0 text-gold"
                        />

                        Find your SPL Tradex Pro account.

                      </div>

                      <div className="app-muted flex items-start gap-3 text-xs leading-relaxed">

                        <Clock3
                          size={17}
                          className="shrink-0 text-gold"
                        />

                        Enter the current code before
                        it expires.

                      </div>

                    </div>

                  </>

                )}

                {/* SESSION REFRESH */}

                {!mfaVerified && (
                  <button
                    type="button"
                    disabled={
                      busy ||
                      !auth.configured ||
                      !auth.online
                    }
                    onClick={handleRefresh}
                    className="mt-5 flex min-h-11 w-full items-center justify-center gap-2 text-sm font-medium text-gold disabled:opacity-50"
                  >

                    <RefreshCw
                      size={16}
                      className={
                        operation === "refresh"
                          ? "motion-safe:animate-spin"
                          : ""
                      }
                    />

                    Check security status

                  </button>
                )}

                {/* SIGN OUT */}

                {identityVerified && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSignOut}
                    className="glass-button mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:opacity-50"
                  >

                    {operation === "logout" ? (

                      <LoaderCircle
                        size={18}
                        className="motion-safe:animate-spin"
                      />

                    ) : (

                      <LogOut size={18} />

                    )}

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

                {/* SECURITY DISCLOSURE */}

                <div className="mt-7 flex items-start gap-3 rounded-xl border border-gold/15 bg-gold/5 p-4">

                  <ShieldCheck
                    size={19}
                    className="shrink-0 text-gold"
                  />

                  <p className="app-muted text-[11px] leading-relaxed">

                    Never share your authentication
                    code or authenticator setup secret.
                    Multi-factor verification does not
                    establish KYC or financial trading
                    eligibility.

                  </p>

                </div>

              </div>

              {/* PAGE FOOTER */}

              <div className="mt-6 space-y-3 text-center">

                <p className="text-xs tracking-[0.2em] text-gold">

                  ADVANCED ACCOUNT SECURITY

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
// ADVANCED TWO-FACTOR AUTHENTICATION V1
// ==========================================


"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED PREMIUM LOGIN PAGE
// VERSION 2.0
// ==========================================

import {
  useState,
  useEffect,
  useRef,
} from "react";

import Link from "next/link";

import {
  useRouter,
} from "next/navigation";

import {
  motion,
  MotionConfig,
} from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  Fingerprint,
  Globe,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  LoaderCircle,
  AlertCircle,
  WifiOff,
  CheckCircle2,
  TrendingUp,
  Headphones,
  Sparkles,
} from "lucide-react";

import BrandLogo from "@/components/BrandLogo";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. AUTHENTICATION CONFIGURATION
// ==========================================

const LOGIN_CONFIG = Object.freeze({
  version: 2,

  registrationReady: true,

  passwordRecoveryReady: true,

  emailVerificationReady: true,

  mfaPageReady: true,

  resetPasswordReady: true,

  supportPageReady: false,

  defaultRedirect: "/",
});

const ALLOWED_REDIRECTS = new Set([
  "/",
  "/settings",
]);

const CALLBACK_ERROR_MESSAGES = Object.freeze({
  invalid_request:
    "The authentication request is invalid.",

  invalid_link:
    "This authentication link is invalid.",

  expired_link:
    "This authentication link has expired. Request a new link.",

  auth_unavailable:
    "Authentication is temporarily unavailable.",

  session_failed:
    "Unable to establish a verified account session.",

  verification_failed:
    "Authentication verification could not be completed.",

  security_check_failed:
    "Additional security verification is required.",
});

// ==========================================
// 02. PREMIUM MARKET BACKGROUND
// ==========================================

function MarketBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div
        className="absolute -left-32 -top-32 h-96 w-96 rounded-full blur-[130px]"
        style={{
          background: "#efc87212",
        }}
      />

      <div
        className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full blur-[130px]"
        style={{
          background: "#b9954315",
        }}
      />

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
        className="absolute bottom-0 left-0 w-full opacity-10"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient
            id="login-chart-gradient"
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor="#efc872"
              stopOpacity="0.5"
            />

            <stop
              offset="100%"
              stopColor="#efc872"
              stopOpacity="0"
            />
          </linearGradient>
        </defs>

        <path
          d="M0 220 L45 195 L80 210 L120 150 L165 175 L210 110 L255 145 L300 85 L345 110 L390 45 L435 80 L480 30 L525 60 L600 5 V240 H0 Z"
          fill="url(#login-chart-gradient)"
        />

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
// 03. PREMIUM AUTHENTICATION INPUT
// ==========================================

function LoginInput({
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
            error
              ? `${id}-error`
              : undefined
          }
          className={`app-input min-h-[58px] w-full rounded-2xl pl-12 ${
            trailing
              ? "pr-14"
              : "pr-4"
          } ${
            error
              ? "!border-red-500"
              : ""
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
// 04. SECURITY INFORMATION COMPONENT
// ==========================================

function SecurityItem({
  icon: Icon,
  title,
  description,
}) {
  return (
    <div className="flex items-center gap-3">

      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-gold/20 bg-gold/5 text-gold">

        <Icon size={20} />

      </div>

      <div>

        <p className="text-sm font-medium">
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
// 05. AUTHENTICATION ROUTE LINK
// ==========================================

function AuthRouteLink({
  href,
  enabled,
  children,
  onClick,
}) {
  if (!enabled) {
    return (
      <button
        type="button"
        disabled
        title="This page is under development."
        className="cursor-not-allowed text-sm font-medium text-gold opacity-50"
      >
        {children}
      </button>
    );
  }

  return (
    <Link
      href={href}
      onClick={onClick}
      className="text-sm font-medium text-gold hover:underline"
    >
      {children}
    </Link>
  );
}

// ==========================================
// 06. SAFE VERIFICATION ROUTING
// ==========================================

function getVerificationRoute(auth) {
  if (
    auth.requiresMfa &&
    LOGIN_CONFIG.mfaPageReady
  ) {
    return "/auth/mfa";
  }

  if (
    auth.recoveryMode &&
    LOGIN_CONFIG.resetPasswordReady
  ) {
    return "/reset-password";
  }

  if (
    auth.requiresEmailVerification &&
    LOGIN_CONFIG.emailVerificationReady
  ) {
    return "/verify-email";
  }

  return null;
}

// ==========================================
// 07. MAIN PREMIUM LOGIN PAGE
// ==========================================

export default function LoginPage() {
  const router = useRouter();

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

  const [password, setPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [signingOut, setSigningOut] =
    useState(false);

  const [refreshing, setRefreshing] =
    useState(false);

  const [formErrors, setFormErrors] =
    useState({});

  const [localError, setLocalError] =
    useState(null);

  const [redirectPath, setRedirectPath] =
    useState(LOGIN_CONFIG.defaultRedirect);

  const [routeReady, setRouteReady] =
    useState(false);

  const submitLock = useRef(false);

  const mounted = useRef(false);

  // ========================================
  // 08. PAGE INITIALIZATION
  // ========================================

  useEffect(() => {
    mounted.current = true;

    const params =
      new URLSearchParams(
        window.location.search
      );

    const requested =
      auth.normalizeRedirect(
        params.get("next") || "/"
      );

    setRedirectPath(
      ALLOWED_REDIRECTS.has(requested)
        ? requested
        : LOGIN_CONFIG.defaultRedirect
    );

    const callbackError =
      params.get("auth_error");

    if (callbackError) {
      setLocalError(
        Object.prototype.hasOwnProperty.call(
          CALLBACK_ERROR_MESSAGES,
          callbackError
        )
          ? CALLBACK_ERROR_MESSAGES[callbackError]
          : "Authentication could not be completed."
      );
    }

    setRouteReady(true);

    return () => {
      mounted.current = false;
    };

  }, [auth.normalizeRedirect]);

  // ========================================
  // 09. VERIFIED AUTHENTICATION NAVIGATION
  // ========================================

  const verificationRoute =
    getVerificationRoute(auth);

  useEffect(() => {
    if (
      !routeReady ||
      !auth.ready ||
      auth.isBusy ||
      auth.isVerifying ||
      submitting ||
      signingOut
    ) {
      return;
    }

    if (verificationRoute) {
      router.replace(verificationRoute);

      return;
    }

    if (
      auth.requiresMfa ||
      auth.requiresEmailVerification ||
      auth.recoveryMode
    ) {
      return;
    }

    if (
      auth.isAuthenticated &&
      auth.canAccessAccount &&
      auth.hasVerifiedIdentity
    ) {
      router.replace(redirectPath);
    }

  }, [
    routeReady,
    auth.ready,
    auth.isBusy,
    auth.isVerifying,
    auth.isAuthenticated,
    auth.canAccessAccount,
    auth.hasVerifiedIdentity,
    auth.requiresMfa,
    auth.requiresEmailVerification,
    auth.recoveryMode,
    verificationRoute,
    submitting,
    signingOut,
    redirectPath,
    router,
  ]);

  // ========================================
  // 10. PASSWORD PRIVACY
  // ========================================

  useEffect(() => {
    function hidePassword() {
      if (
        document.visibilityState === "hidden"
      ) {
        setShowPassword(false);
      }
    }

    function handlePageHide() {
      setShowPassword(false);

      setPassword("");
    }

    document.addEventListener(
      "visibilitychange",
      hidePassword
    );

    window.addEventListener(
      "pagehide",
      handlePageHide
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        hidePassword
      );

      window.removeEventListener(
        "pagehide",
        handlePageHide
      );
    };
  }, []);

  // ========================================
  // 11. FORM ERROR MANAGEMENT
  // ========================================

  function clearFieldError(field) {
    setFormErrors((previous) => {
      const next = {
        ...previous,
      };

      delete next[field];

      delete next.form;

      return next;
    });

    setLocalError(null);

    if (auth.error) {
      auth.clearError();
    }
  }

  // ========================================
  // 12. SECURE LOGIN SUBMISSION
  // ========================================

  async function handleLogin(event) {
    event.preventDefault();

    if (
      submitLock.current ||
      auth.loading ||
      !auth.ready ||
      !auth.configured ||
      !auth.online ||
      auth.hasVerifiedIdentity
    ) {
      return;
    }

    setLocalError(null);

    auth.clearError();

    const validation =
      auth.validateLoginForm({
        email,
        password,
      });

    if (!validation.valid) {
      setFormErrors(
        validation.errors ?? {
          form: "Check your login information.",
        }
      );

      void feedback("error");

      return;
    }

    submitLock.current = true;

    setSubmitting(true);

    setShowPassword(false);

    setFormErrors({});

    try {
      const result =
        await auth.login({
          email: email.trim(),
          password,
        });

      if (!mounted.current) {
        return;
      }

      if (!result.success) {
        setLocalError(
          result.error?.message ??
          "Unable to sign in. Please try again."
        );

        return;
      }

      // Authentication navigation is handled
      // only after AuthContext verifies
      // the account and session.

      setPassword("");

    } catch {
      if (mounted.current) {
        setLocalError(
          "Unable to complete sign in. Please try again."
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
  // 13. SECURE SIGN OUT
  // ========================================

  async function handleSignOut() {
    if (
      submitLock.current ||
      auth.loading ||
      signingOut
    ) {
      return;
    }

    submitLock.current = true;

    setSigningOut(true);

    setLocalError(null);

    setPassword("");

    setShowPassword(false);

    try {
      const result =
        await auth.logout();

      if (
        mounted.current &&
        !result.success
      ) {
        setLocalError(
          result.error?.message ??
          "Unable to sign out."
        );
      }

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
  // 14. REFRESH VERIFIED SESSION
  // ========================================

  async function handleRefreshSession() {
    if (
      submitLock.current ||
      auth.loading ||
      refreshing ||
      !auth.configured ||
      !auth.online
    ) {
      return;
    }

    submitLock.current = true;

    setRefreshing(true);

    setLocalError(null);

    try {
      await auth.synchronizeAuth({
        force: true,
      });

    } catch {
      if (mounted.current) {
        setLocalError(
          "Unable to refresh your account session."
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
  // 15. DERIVED PAGE STATE
  // ========================================

  const busy =
    submitting ||
    signingOut ||
    refreshing ||
    auth.loading;

  const requiresAction =
    auth.requiresMfa ||
    auth.requiresEmailVerification ||
    auth.recoveryMode;

  const accountAccessConfirmed =
    auth.isAuthenticated &&
    auth.canAccessAccount &&
    auth.hasVerifiedIdentity &&
    !requiresAction;

  const formDisabled =
    busy ||
    !auth.ready ||
    !auth.configured ||
    !auth.online ||
    auth.hasVerifiedIdentity;

  const errorMessage =
    localError ||
    auth.operationError?.message ||
    auth.verificationError?.message ||
    formErrors.form ||
    null;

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

        <MarketBackground />

        <div className="relative z-10 mx-auto max-w-6xl">

          {/* PREMIUM TOP NAVIGATION */}

          <div className="mb-8 flex items-center justify-between gap-3">

            <Link
              href="/"
              onClick={() => {
                void feedback("navigation");
              }}
              className="glass-button inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm"
            >

              <ArrowLeft size={17} />

              <span>Back</span>

            </Link>

            <div className="flex items-center gap-2">

              {/* GLOBAL THEME SWITCH */}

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

              {/* GLOBAL SOUND SWITCH */}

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
                  ? {
                      opacity: 0,
                      x: -20,
                    }
                  : false
              }
              animate={{
                opacity: 1,
                x: 0,
              }}
              transition={{
                duration: 0.45,
              }}
              className="hidden space-y-8 px-6 lg:block"
            >

              <BrandLogo />

              <div className="space-y-4 text-center">

                <div className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-gold/5 px-4 py-2 text-xs font-medium text-gold">

                  <Sparkles size={14} />

                  PREMIUM FINANCIAL EXPERIENCE

                </div>

                <h1 className="text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">

                  Your gateway to{" "}

                  <span className="gold-text">
                    global markets.
                  </span>

                </h1>

                <p className="app-muted mx-auto max-w-md text-sm leading-7">

                  Explore cryptocurrency and forex
                  markets, advanced analytics,
                  personalized watchlists and
                  professional paper trading tools.

                </p>

              </div>

              <div className="premium-card space-y-5 rounded-3xl p-6">

                <SecurityItem
                  icon={ShieldCheck}
                  title="Account authentication"
                  description="Supabase identity and session management."
                />

                <SecurityItem
                  icon={Fingerprint}
                  title="Multi-factor authentication"
                  description="Additional account verification when configured."
                />

                <SecurityItem
                  icon={Globe}
                  title="Global market experience"
                  description="Cryptocurrency and forex market tools."
                />

              </div>

            </motion.section>

            {/* PREMIUM LOGIN CARD */}

            <motion.section
              initial={
                animationsEnabled
                  ? {
                      opacity: 0,
                      y: 20,
                    }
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

                {/* GOLD TOP BORDER EFFECT */}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-8 top-0 h-px"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent, #efc872, transparent)",
                  }}
                />

                {/* LOGIN HEADING */}

                <div className="mb-7">

                  <div className="mb-5 flex size-14 items-center justify-center rounded-2xl border border-gold/25 bg-gold/10 text-gold">

                    <LockKeyhole size={26} />

                  </div>

                  <h2 className="text-3xl font-semibold tracking-tight">

                    Welcome back

                  </h2>

                  <p className="app-muted mt-2 text-sm leading-relaxed">

                    Sign in to your SPL Tradex Pro account.

                  </p>

                </div>

                {/* SUPABASE CONFIGURATION WARNING */}

                {auth.ready &&
                  !auth.configured && (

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

                        Authentication unavailable

                      </p>

                      <p className="app-muted mt-1 text-xs leading-relaxed">

                        Supabase authentication has not
                        been configured.

                      </p>

                    </div>

                  </div>

                )}

                {/* OFFLINE WARNING */}

                {!auth.online && (

                  <div
                    role="status"
                    className="mb-5 flex items-center gap-3 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4"
                  >

                    <WifiOff
                      size={19}
                      className="shrink-0 text-amber-500"
                    />

                    <p className="text-sm">

                      No internet connection.

                    </p>

                  </div>

                )}

                {/* AUTHENTICATION ERRORS */}

                {errorMessage && (

                  <div
                    role="alert"
                    className="mb-5 flex gap-3 rounded-xl border border-red-500/25 bg-red-500/5 p-4"
                  >

                    <AlertCircle
                      size={19}
                      className="shrink-0 text-red-500"
                    />

                    <p className="text-sm leading-relaxed text-red-500">

                      {errorMessage}

                    </p>

                  </div>

                )}

                {/* ==========================
                    ADDITIONAL VERIFICATION
                ========================== */}

                {requiresAction ? (

                  <div className="space-y-5">

                    <div className="rounded-2xl border border-gold/25 bg-gold/5 p-5">

                      <ShieldCheck
                        size={30}
                        className="mb-3 text-gold"
                      />

                      <h3 className="font-semibold">

                        {auth.requiresMfa
                          ? "Two-factor authentication required"
                          : auth.recoveryMode
                            ? "Password recovery required"
                            : "Email verification required"}

                      </h3>

                      <p className="app-muted mt-2 text-sm leading-relaxed">

                        Additional account verification
                        is required before you can continue.

                      </p>

                    </div>

                    {/* VERIFICATION CONTINUATION */}

                    {verificationRoute && (

                      <Link
                        href={verificationRoute}
                        onClick={() => {
                          void feedback("navigation");
                        }}
                        className="gold-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl"
                      >

                        {auth.requiresMfa
                          ? "Verify security code"
                          : auth.recoveryMode
                            ? "Reset password"
                            : "Verify email"}

                        <ArrowRight size={19} />

                      </Link>

                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSignOut}
                      className="glass-button min-h-12 w-full rounded-xl disabled:opacity-50"
                    >

                      {signingOut
                        ? "Signing out..."
                        : "Sign out"}

                    </button>

                  </div>

                ) : accountAccessConfirmed ? (

                  /* VERIFIED LOGIN SUCCESS */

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
                    role="status"
                    className="space-y-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 text-center"
                  >

                    <CheckCircle2
                      size={40}
                      className="mx-auto text-emerald-500"
                    />

                    <p className="font-medium">

                      Account authenticated

                    </p>

                    <p className="app-muted text-sm">

                      Opening your dashboard...

                    </p>

                    <Link
                      href={redirectPath}
                      className="gold-button flex min-h-12 items-center justify-center gap-2 rounded-xl"
                    >

                      Continue

                      <ArrowRight size={18} />

                    </Link>

                  </motion.div>

                ) : auth.hasVerifiedIdentity ? (

                  /* SESSION VERIFICATION FALLBACK */

                  <div className="space-y-4">

                    <div className="rounded-2xl border border-gold/20 bg-gold/5 p-5 text-center">

                      <ShieldCheck
                        size={32}
                        className="mx-auto mb-3 text-gold"
                      />

                      <p className="font-medium">

                        Account session detected

                      </p>

                      <p className="app-muted mt-2 text-sm">

                        Refresh your session to complete
                        account verification.

                      </p>

                    </div>

                    <button
                      type="button"
                      disabled={
                        busy ||
                        !auth.configured ||
                        !auth.online
                      }
                      onClick={handleRefreshSession}
                      className="gold-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl disabled:opacity-50"
                    >

                      {refreshing && (

                        <LoaderCircle
                          size={19}
                          className="motion-safe:animate-spin"
                        />

                      )}

                      {refreshing
                        ? "Checking session..."
                        : "Refresh session"}

                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSignOut}
                      className="glass-button min-h-12 w-full rounded-xl disabled:opacity-50"
                    >

                      {signingOut
                        ? "Signing out..."
                        : "Sign out"}

                    </button>

                  </div>

                ) : (

                  /* ==========================
                      PREMIUM LOGIN FORM
                  ========================== */}

                  <form
                    onSubmit={handleLogin}
                    noValidate
                    className="space-y-5"
                  >

                    {/* EMAIL ADDRESS */}

                    <LoginInput
                      id="login-email"
                      label="Email address"
                      icon={Mail}
                      type="email"
                      name="email"
                      autoComplete="username"
                      inputMode="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="Enter your email"
                      value={email}
                      maxLength={254}
                      required
                      disabled={formDisabled}
                      error={formErrors.email}
                      onChange={(event) => {
                        setEmail(event.target.value);

                        clearFieldError("email");
                      }}
                    />

                    {/* PASSWORD FIELD */}

                    <LoginInput
                      id="login-password"
                      label="Password"
                      icon={LockKeyhole}
                      type={
                        showPassword
                          ? "text"
                          : "password"
                      }
                      name="password"
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      required
                      disabled={formDisabled}
                      error={formErrors.password}
                      onChange={(event) => {
                        setPassword(
                          event.target.value
                        );

                        clearFieldError("password");
                      }}
                      trailing={

                        <button
                          type="button"
                          disabled={formDisabled}
                          aria-label={
                            showPassword
                              ? "Hide password"
                              : "Show password"
                          }
                          aria-pressed={showPassword}
                          onClick={() => {
                            setShowPassword(
                              (previous) => !previous
                            );

                            void feedback("click");
                          }}
                          className="flex size-10 items-center justify-center rounded-lg text-gold"
                        >

                          {showPassword
                            ? <EyeOff size={19} />
                            : <Eye size={19} />}

                        </button>

                      }
                    />

                    {/* CONNECTED FORGOT PASSWORD */}

                    <div className="flex justify-end">

                      <AuthRouteLink
                        href="/forgot-password"
                        enabled={
                          LOGIN_CONFIG.passwordRecoveryReady
                        }
                        onClick={() => {
                          void feedback("navigation");
                        }}
                      >

                        Forgot password?

                      </AuthRouteLink>

                    </div>

                    {/* PREMIUM SIGN IN BUTTON */}

                    <motion.button
                      type="submit"
                      disabled={formDisabled}
                      whileTap={
                        animationsEnabled &&
                        !formDisabled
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
                            ? "Signing in..."
                            : "Checking session..."}

                        </>

                      ) : (

                        <>

                          Sign in

                          <ArrowRight size={20} />

                        </>

                      )}

                    </motion.button>

                  </form>

                )}

                {/* CONNECTED REGISTRATION PAGE */}

                <div className="my-7 border-t border-gold/15" />

                <div className="text-center">

                  <p className="app-muted text-sm">

                    New to SPL Tradex Pro?

                  </p>

                  <div className="mt-3">

                    <AuthRouteLink
                      href="/register"
                      enabled={
                        LOGIN_CONFIG.registrationReady
                      }
                      onClick={() => {
                        void feedback("navigation");
                      }}
                    >

                      Create an account

                    </AuthRouteLink>

                  </div>

                </div>

                {/* DEVELOPMENT MODE DISCLOSURE */}

                <div className="mt-7 flex items-center justify-center gap-2 rounded-xl border border-gold/15 bg-gold/5 p-3">

                  <ShieldCheck
                    size={16}
                    className="shrink-0 text-gold"
                  />

                  <span className="app-muted text-center text-[11px]">

                    Authentication · Development edition

                  </span>

                </div>

              </div>

              {/* ==========================
                  PREMIUM PAGE FOOTER
              ========================== */}

              <div className="mt-6 space-y-4 text-center">

                <div className="flex items-center justify-center gap-2 text-gold">

                  <TrendingUp size={15} />

                  <span className="text-[11px] tracking-[0.2em]">

                    CRYPTO · FOREX

                  </span>

                </div>

                <p className="app-muted text-xs leading-relaxed">

                  Sample market data and paper trading.
                  Real-money operations are disabled.

                </p>

                {/* SUPPORT PAGE */}

                <button
                  type="button"
                  disabled={
                    !LOGIN_CONFIG.supportPageReady
                  }
                  onClick={() => {
                    if (
                      LOGIN_CONFIG.supportPageReady
                    ) {
                      void feedback("navigation");

                      router.push("/support");
                    }
                  }}
                  className="app-muted inline-flex items-center gap-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                >

                  <Headphones size={15} />

                  Need help?

                </button>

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
// ADVANCED PREMIUM LOGIN PAGE V2
// ==========================================

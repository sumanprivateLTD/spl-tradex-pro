
"use client";

// ==========================================
// SPL TRADEX PRO
// PREMIUM SECURE LOGIN PAGE
// VERSION 3.0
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
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Fingerprint,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  LogOut,
  Globe,
  ChartCandlestick,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. CONFIGURATION
// ==========================================

const LOGIN_CONFIG = Object.freeze({
  version: 3,

  applicationName: "SPL Tradex Pro",

  defaultRedirect: "/",

  registrationPath: "/register",

  recoveryPath: "/forgot-password",

  resetPasswordPath: "/reset-password",

  verificationPath: "/verify-email",

  mfaPath: "/auth/mfa",

  maximumEmailLength: 254,

  maximumPasswordLength: 72,
});

const ALLOWED_REDIRECTS = new Set([
  "/",
  "/markets",
  "/watchlist",
  "/settings",
]);

// ==========================================
// 02. SAFE AUTHENTICATION ROUTING
// ==========================================

function getVerificationRoute(auth) {
  if (!auth.hasVerifiedIdentity) {
    return null;
  }

  if (auth.requiresMfa) {
    return LOGIN_CONFIG.mfaPath;
  }

  if (auth.recoveryMode) {
    return LOGIN_CONFIG.resetPasswordPath;
  }

  if (auth.requiresEmailVerification) {
    return LOGIN_CONFIG.verificationPath;
  }

  return null;
}

function hasAccountAccess(auth) {
  return Boolean(
    auth.ready &&
    auth.isAuthenticated &&
    auth.hasVerifiedIdentity &&
    auth.canAccessAccount &&
    auth.emailVerified &&
    !auth.requiresMfa &&
    !auth.requiresEmailVerification &&
    !auth.recoveryMode
  );
}

// ==========================================
// 03. PREMIUM BACKGROUND
// ==========================================

function LoginBackground({ dark }) {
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
        className="absolute -left-32 -top-32 size-[420px] rounded-full blur-[120px]"
        style={{
          background: dark
            ? "rgba(212,175,55,0.12)"
            : "rgba(212,175,55,0.10)",
        }}
      />

      <div
        className="absolute -bottom-40 -right-32 size-[450px] rounded-full blur-[140px]"
        style={{
          background: dark
            ? "rgba(212,175,55,0.08)"
            : "rgba(212,175,55,0.06)",
        }}
      />

      <div
        className="absolute inset-0"
        style={{
          opacity: dark ? 0.035 : 0.025,

          backgroundImage:
            "linear-gradient(#b99543 1px,transparent 1px),linear-gradient(90deg,#b99543 1px,transparent 1px)",

          backgroundSize: "48px 48px",
        }}
      />
    </div>
  );
}

// ==========================================
// 04. PREMIUM BRAND LOGO
// ==========================================

function LoginBrand({ gold }) {
  return (
    <div className="space-y-4 text-center">
      <div
        className="mx-auto flex size-[76px] items-center justify-center rounded-[24px] border"
        style={{
          background:
            "linear-gradient(145deg,#fff0ae,#d4af37,#94651d)",

          borderColor: "#e8c878",

          boxShadow:
            "0 12px 40px rgba(212,175,55,0.20)",
        }}
      >
        <ChartCandlestick
          size={38}
          strokeWidth={2}
          color="#17130b"
        />
      </div>

      <div>
        <h1
          className="text-2xl font-bold tracking-[0.04em] sm:text-3xl"
          style={{ color: gold }}
        >
          SPL TRADEX PRO
        </h1>

        <p className="app-muted mt-2 text-[10px] font-medium uppercase tracking-[0.22em]">
          Professional Global Market Terminal
        </p>
      </div>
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

  const Icon = success
    ? CheckCircle2
    : AlertCircle;

  const color = success
    ? "#10b981"
    : "#ef4444";

  return (
    <div
      role={success ? "status" : "alert"}
      className="flex items-start gap-3 rounded-2xl border p-4"
      style={{
        color,

        background: success
          ? "rgba(16,185,129,0.07)"
          : "rgba(239,68,68,0.07)",

        borderColor: success
          ? "rgba(16,185,129,0.25)"
          : "rgba(239,68,68,0.25)",
      }}
    >
      <Icon
        size={19}
        className="mt-0.5 shrink-0"
      />

      <p className="text-xs leading-relaxed">
        {children}
      </p>
    </div>
  );
}

// ==========================================
// 06. LOADING SCREEN
// ==========================================

function LoadingState({ gold }) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center gap-4 py-12"
    >
      <LoaderCircle
        size={32}
        className="motion-safe:animate-spin"
        style={{ color: gold }}
      />

      <p className="app-muted text-sm">
        Checking secure session...
      </p>
    </div>
  );
}

// ==========================================
// 07. PREMIUM INPUT
// ==========================================

function LoginInput({
  id,
  label,
  icon: Icon,
  type,
  value,
  onChange,
  placeholder,
  autoComplete,
  maxLength,
  disabled,
  gold,
  action,
}) {
  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="block text-xs font-medium"
      >
        {label}
      </label>

      <div className="relative">
        <Icon
          size={19}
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
          autoCapitalize="none"
          spellCheck={false}
          maxLength={maxLength}
          disabled={disabled}
          required
          className="app-input min-h-14 w-full rounded-2xl border !pl-12 !pr-12 text-sm outline-none disabled:opacity-50"
        />

        {action && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            {action}
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 08. SECURITY INFORMATION
// ==========================================

function SecurityInformation({ gold }) {
  const features = [
    {
      icon: ShieldCheck,
      label: "Secure authentication",
    },
    {
      icon: Fingerprint,
      label: "Account verification",
    },
    {
      icon: Globe,
      label: "Crypto & Forex",
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-2">
      {features.map((feature) => {
        const Icon = feature.icon;

        return (
          <div
            key={feature.label}
            className="flex flex-col items-center gap-2 rounded-2xl border px-2 py-4 text-center"
            style={{
              borderColor: "var(--app-border)",
            }}
          >
            <Icon
              size={21}
              style={{ color: gold }}
            />

            <span className="app-muted text-[10px] leading-relaxed">
              {feature.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ==========================================
// 09. MAIN LOGIN PAGE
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

  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [refreshing, setRefreshing] =
    useState(false);

  const [signingOut, setSigningOut] =
    useState(false);

  const [message, setMessage] = useState("");

  const [routeReady, setRouteReady] =
    useState(false);

  const [redirectPath, setRedirectPath] =
    useState(LOGIN_CONFIG.defaultRedirect);

  const operationLock = useRef(false);

  const mounted = useRef(false);

  const dark = preferences.theme === "dark";

  const gold = dark
    ? "#efc872"
    : "#94651d";

  const busy = Boolean(
    submitting ||
    refreshing ||
    signingOut ||
    auth.isBusy ||
    auth.isVerifying
  );

  const formDisabled = Boolean(
    busy ||
    !routeReady ||
    !auth.ready ||
    !auth.configured ||
    !auth.online ||
    auth.hasVerifiedIdentity
  );

  const verificationRoute =
    getVerificationRoute(auth);

  const accountAccess =
    hasAccountAccess(auth);

  // ========================================
  // 10. COMPONENT LIFECYCLE
  // ========================================

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  // ========================================
  // 11. SAFE URL PARAMETERS
  // ========================================

  useEffect(() => {
    const params = new URLSearchParams(
      window.location.search
    );

    const next = params.get("next");

    if (
      next &&
      ALLOWED_REDIRECTS.has(next)
    ) {
      setRedirectPath(next);
    }

    if (params.has("auth_error")) {
      setMessage(
        "Unable to complete authentication. Please sign in again."
      );
    }

    setRouteReady(true);
  }, []);

  // ========================================
  // 12. PASSWORD PRIVACY
  // ========================================

  useEffect(() => {
    function handlePageHide() {
      setPassword("");
      setShowPassword(false);
    }

    function handleVisibility() {
      if (document.hidden) {
        setShowPassword(false);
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

  // ========================================
  // 13. VERIFIED SESSION REDIRECTION
  // ========================================

  useEffect(() => {
    if (
      !routeReady ||
      !auth.ready ||
      busy
    ) {
      return;
    }

    if (verificationRoute) {
      router.replace(verificationRoute);
      return;
    }

    if (accountAccess) {
      router.replace(redirectPath);
    }
  }, [
    routeReady,
    auth.ready,
    busy,
    verificationRoute,
    accountAccess,
    redirectPath,
    router,
  ]);

  // ========================================
  // 14. LOGIN HANDLER
  // ========================================

  async function handleLogin(event) {
    event.preventDefault();

    if (
      operationLock.current ||
      formDisabled
    ) {
      return;
    }

    const normalizedEmail = email.trim();

    setMessage("");

    if (!normalizedEmail || !password) {
      setMessage(
        "Please enter your email and password."
      );

      void feedback("error");
      return;
    }

    const validation =
      auth.validateLoginForm({
        email: normalizedEmail,
        password,
      });

    if (!validation?.valid) {
      setMessage(
        "Please enter a valid email address and password."
      );

      void feedback("error");
      return;
    }

    operationLock.current = true;

    setSubmitting(true);

    setShowPassword(false);

    try {
      auth.clearError();

      const result = await auth.login({
        email: normalizedEmail,
        password,
      });

      if (!mounted.current) {
        return;
      }

      setPassword("");

      if (!result?.success) {
        setMessage(
          "Unable to sign in. Check your credentials or account verification and try again."
        );

        void feedback("error");
        return;
      }

      void feedback("success");
    } catch {
      if (mounted.current) {
        setPassword("");

        setMessage(
          "Authentication could not be completed. Please try again."
        );

        void feedback("error");
      }
    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setSubmitting(false);
      }
    }
  }

  // ========================================
  // 15. REFRESH VERIFIED SESSION
  // ========================================

  async function handleRefreshSession() {
    if (
      operationLock.current ||
      busy ||
      !auth.configured ||
      !auth.online
    ) {
      return;
    }

    operationLock.current = true;

    setRefreshing(true);

    setMessage("");

    try {
      await auth.synchronizeAuth({
        force: true,
      });
    } catch {
      if (mounted.current) {
        setMessage(
          "Unable to refresh the session. Please try again."
        );
      }
    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setRefreshing(false);
      }
    }
  }

  // ========================================
  // 16. SIGN OUT HANDLER
  // ========================================

  async function handleSignOut() {
    if (
      operationLock.current ||
      busy
    ) {
      return;
    }

    operationLock.current = true;

    setSigningOut(true);

    setMessage("");

    setPassword("");

    setShowPassword(false);

    try {
      const result = await auth.logout();

      if (
        mounted.current &&
        result?.success === false
      ) {
        setMessage(
          "Unable to sign out. Please try again."
        );
      }
    } catch {
      if (mounted.current) {
        setMessage(
          "Unable to sign out. Please try again."
        );
      }
    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setSigningOut(false);
      }
    }
  }

  // ========================================
  // 17. LOGIN FORM CONTENT
  // ========================================

  function renderLoginContent() {
    if (
      !routeReady ||
      !auth.ready ||
      auth.isInitializing
    ) {
      return <LoadingState gold={gold} />;
    }

    if (accountAccess) {
      return (
        <div className="space-y-5 text-center">
          <CheckCircle2
            size={44}
            className="mx-auto text-emerald-500"
          />

          <h2 className="text-xl font-semibold">
            Authentication successful
          </h2>

          <p className="app-muted text-xs">
            Your account session has been verified.
          </p>

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              router.replace(redirectPath);
            }}
            className="gold-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl font-semibold disabled:opacity-50"
          >
            Continue to dashboard

            <ArrowRight size={19} />
          </button>
        </div>
      );
    }

    if (verificationRoute) {
      return (
        <div className="space-y-5">
          <div className="text-center">
            <ShieldCheck
              size={44}
              className="mx-auto"
              style={{ color: gold }}
            />

            <h2 className="mt-4 text-xl font-semibold">
              Verification required
            </h2>

            <p className="app-muted mt-3 text-xs leading-relaxed">
              Complete the required account
              security verification to continue.
            </p>
          </div>

          <Link
            href={verificationRoute}
            className="gold-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl font-semibold"
          >
            Continue verification

            <ArrowRight size={19} />
          </Link>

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
      );
    }

    if (auth.hasVerifiedIdentity) {
      return (
        <div className="space-y-4">
          <StatusMessage>
            Your account session exists, but
            access has not been confirmed.
            Refresh your session or sign out.
          </StatusMessage>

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
            <RefreshCw
              size={18}
              className={
                refreshing
                  ? "motion-safe:animate-spin"
                  : ""
              }
            />

            {refreshing
              ? "Checking session..."
              : "Refresh session"}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={handleSignOut}
            className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:opacity-50"
          >
            <LogOut size={17} />

            {signingOut
              ? "Signing out..."
              : "Sign out"}
          </button>
        </div>
      );
    }

    return (
      <form
        onSubmit={handleLogin}
        noValidate
        className="space-y-5"
      >
        <LoginInput
          id="email"
          label="Email address"
          icon={Mail}
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setMessage("");
          }}
          placeholder="Enter your email"
          autoComplete="username"
          maxLength={
            LOGIN_CONFIG.maximumEmailLength
          }
          disabled={formDisabled}
          gold={gold}
        />

        <LoginInput
          id="password"
          label="Password"
          icon={LockKeyhole}
          type={
            showPassword
              ? "text"
              : "password"
          }
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setMessage("");
          }}
          placeholder="Enter your password"
          autoComplete="current-password"
          maxLength={
            LOGIN_CONFIG.maximumPasswordLength
          }
          disabled={formDisabled}
          gold={gold}
          action={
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
              className="flex size-9 items-center justify-center rounded-xl"
              style={{ color: gold }}
            >
              {showPassword ? (
                <EyeOff size={19} />
              ) : (
                <Eye size={19} />
              )}
            </button>
          }
        />

        <div className="flex justify-end">
          <Link
            href={LOGIN_CONFIG.recoveryPath}
            onClick={() => {
              void feedback("navigation");
            }}
            className="text-xs font-medium"
            style={{ color: gold }}
          >
            Forgot password?
          </Link>
        </div>

        <motion.button
          type="submit"
          disabled={formDisabled}
          whileTap={
            animationsEnabled && !formDisabled
              ? { scale: 0.98 }
              : undefined
          }
          className="gold-button flex min-h-[58px] w-full items-center justify-center gap-3 rounded-2xl text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? (
            <LoaderCircle
              size={20}
              className="motion-safe:animate-spin"
            />
          ) : (
            <LockKeyhole size={19} />
          )}

          {submitting
            ? "Signing in securely..."
            : "Secure Sign In"}

          {!submitting && (
            <ArrowRight size={19} />
          )}
        </motion.button>

        <div className="flex items-center gap-4 py-2">
          <div
            className="h-px flex-1"
            style={{
              background: "var(--app-border)",
            }}
          />

          <span className="app-muted text-[10px]">
            NEW TO SPL TRADEX PRO?
          </span>

          <div
            className="h-px flex-1"
            style={{
              background: "var(--app-border)",
            }}
          />
        </div>

        <Link
          href={LOGIN_CONFIG.registrationPath}
          onClick={() => {
            void feedback("navigation");
          }}
          className="glass-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border text-sm font-semibold"
          style={{
            color: gold,
            borderColor: `${gold}50`,
          }}
        >
          Create an account

          <ArrowRight size={18} />
        </Link>
      </form>
    );
  }

  // ========================================
  // 18. MAIN PAGE INTERFACE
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
        className="relative isolate flex min-h-[100dvh] w-full items-center justify-center overflow-hidden px-4 py-8 sm:px-6"
        style={{
          color: dark
            ? "#f6f4ef"
            : "#17191f",
        }}
      >
        <LoginBackground dark={dark} />

        <motion.div
          initial={
            animationsEnabled
              ? {
                  opacity: 0,
                  y: 16,
                }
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
          className="relative z-10 w-full max-w-[460px] space-y-6"
        >
          <div className="flex justify-end gap-2">
            <button
              type="button"
              aria-label="Toggle theme"
              onClick={() => {
                toggleTheme();

                void feedback("click");
              }}
              className="glass-button flex size-11 items-center justify-center rounded-xl border"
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
              className="glass-button flex size-11 items-center justify-center rounded-xl border"
              style={{ color: gold }}
            >
              {preferences.sound ? (
                <Volume2 size={19} />
              ) : (
                <VolumeX size={19} />
              )}
            </button>
          </div>

          <LoginBrand gold={gold} />

          <section
            className="relative overflow-hidden rounded-[30px] border p-6 backdrop-blur-xl sm:p-8"
            style={{
              background: dark
                ? "rgba(25,26,29,0.92)"
                : "rgba(255,255,255,0.94)",

              borderColor: `${gold}35`,

              boxShadow: dark
                ? "0 24px 80px rgba(0,0,0,0.45)"
                : "0 24px 80px rgba(148,101,29,0.10)",
            }}
          >
            <div
              aria-hidden="true"
              className="absolute left-12 right-12 top-0 h-px"
              style={{
                background:
                  "linear-gradient(90deg,transparent,#d4af37,transparent)",
              }}
            />

            <header className="mb-7 text-center">
              <div
                className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-semibold"
                style={{
                  color: gold,

                  borderColor: `${gold}40`,

                  background: `${gold}08`,
                }}
              >
                <ShieldCheck size={13} />

                SECURE ACCOUNT ACCESS
              </div>

              <h2 className="text-3xl font-semibold tracking-tight">
                Welcome back
              </h2>

              <p className="app-muted mt-3 text-xs leading-relaxed">
                Sign in to your professional
                crypto and forex workspace.
              </p>
            </header>

            <div className="mb-4 space-y-3">
              {auth.ready &&
                !auth.configured && (
                  <StatusMessage>
                    Authentication service is not
                    configured. Please contact
                    the application administrator.
                  </StatusMessage>
                )}

              {auth.ready &&
                !auth.online && (
                  <StatusMessage>
                    Network connection unavailable.
                    Please reconnect to continue.
                  </StatusMessage>
                )}

              {message && (
                <StatusMessage>
                  {message}
                </StatusMessage>
              )}
            </div>

            {renderLoginContent()}
          </section>

          <SecurityInformation gold={gold} />

          <footer className="space-y-3 text-center">
            <p
              className="flex items-center justify-center gap-2 text-[10px] font-semibold tracking-[0.15em]"
              style={{ color: gold }}
            >
              <Sparkles size={13} />

              SPL TRADEX PRO
            </p>

            <p className="app-muted text-[10px] leading-relaxed">
              Sample market data and paper trading.
              Real financial transactions are disabled.
            </p>

            <p className="app-muted text-[10px]">
              © {new Date().getFullYear()} SPL Tradex Pro
            </p>
          </footer>
        </motion.div>
      </main>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// PREMIUM SECURE LOGIN PAGE V3
// ==========================================


"use client";

import {
  useState,
  useRef,
  useEffect,
} from "react";

import Link from "next/link";
import { motion } from "motion/react";

import {
  ShieldCheck,
  Shield,
  LockKeyhole,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  LoaderCircle,
  Fingerprint,
  Smartphone,
  AlertCircle,
  Globe,
  LogOut,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import {
  PARTNER_RETURN_CONFIG,
  readPartnerReturnPath,
  partnerVerificationPath,
} from "@/lib/partner/return-path";

// ==========================================
// SPL TRADEX PRO
// PREMIUM PARTNER LOGIN
// VERSION 1.1
// SECURE RETURN PATH INTEGRATION
// ==========================================

export default function PartnerLoginPage() {
  const auth = useAuth();

  const {
    preferences,
    animationsEnabled,
    toggleTheme,
    setSound,
    feedback,
  } = useAppPreferences();

  // ========================================
  // 01. LOGIN STATE
  // ========================================

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const [navigationReady, setNavigationReady] =
    useState(false);

  const [returnPath, setReturnPath] = useState(
    PARTNER_RETURN_CONFIG.fallback
  );

  const operationLock = useRef(false);
  const mounted = useRef(false);

  // ========================================
  // 02. SECURE NAVIGATION INITIALIZATION
  // ========================================

  useEffect(() => {
    mounted.current = true;

    function synchronizeReturnPath() {
      const validatedPath = readPartnerReturnPath(
        window.location.search
      );

      setReturnPath(
        validatedPath ??
          PARTNER_RETURN_CONFIG.fallback
      );

      setNavigationReady(true);
    }

    synchronizeReturnPath();

    window.addEventListener(
      "popstate",
      synchronizeReturnPath
    );

    return () => {
      mounted.current = false;

      window.removeEventListener(
        "popstate",
        synchronizeReturnPath
      );
    };
  }, []);

  // ========================================
  // 03. PREMIUM THEME
  // ========================================

  const dark = preferences.theme !== "light";

  const gold = dark
    ? "#EFC872"
    : "#94651D";

  // ========================================
  // 04. AUTHENTICATION STATUS
  // ========================================

  const busy = Boolean(
    !navigationReady ||
    submitting ||
    !auth.ready ||
    auth.isInitializing ||
    auth.isVerifying ||
    auth.isBusy
  );

  const identityVerified =
    auth.hasVerifiedIdentity === true;

  const accountReady = Boolean(
    identityVerified &&
    auth.isAuthenticated &&
    auth.emailVerified &&
    auth.canAccessAccount &&
    auth.authenticatorEnabled &&
    auth.mfaVerified &&
    auth.assuranceLevel === "aal2" &&
    !auth.requiresMfa &&
    !auth.recoveryMode
  );

  const verificationPath = auth.recoveryMode
    ? "/reset-password"
    : identityVerified && !auth.emailVerified
      ? "/verify-email"
      : identityVerified && auth.requiresMfa
        ? "/auth/mfa"
        : null;

  // ========================================
  // 05. SECURE VERIFICATION DESTINATION
  // ========================================

  const returnQuery = new URLSearchParams({
    next: returnPath,
  }).toString();

  const verificationHref = verificationPath
    ? verificationPath === "/reset-password"
      ? "/reset-password"
      : partnerVerificationPath(
          verificationPath,
          returnQuery
        )
    : null;

  const formDisabled = Boolean(
    busy ||
    !auth.configured ||
    !auth.online ||
    identityVerified
  );

  // ========================================
  // 06. OPTIONAL SOUND FEEDBACK
  // ========================================

  function playFeedback(event) {
    try {
      void Promise.resolve(
        feedback(event)
      ).catch(() => {});
    } catch {
      // Feedback must never interrupt authentication.
    }
  }

  // ========================================
  // 07. SECURE LOGIN
  // ========================================

  async function handleLogin(event) {
    event.preventDefault();

    if (
      operationLock.current ||
      formDisabled
    ) {
      return;
    }

    setMessage("");

    const normalizedEmail =
      email.trim().toLowerCase();

    const validation = auth.validateLoginForm({
      email: normalizedEmail,
      password,
    });

    if (!validation?.valid) {
      setMessage(
        "Enter a valid email address and password."
      );

      playFeedback("error");
      return;
    }

    operationLock.current = true;

    setSubmitting(true);
    setVisible(false);

    try {
      auth.clearError();

      const result = await auth.login({
        email: normalizedEmail,
        password,
      });

      if (!mounted.current) return;

      setPassword("");

      if (!result?.success) {
        setMessage(
          "Sign-in failed. Check your credentials and try again."
        );

        playFeedback("error");
      }
    } catch {
      if (mounted.current) {
        setPassword("");

        setMessage(
          "Authentication is temporarily unavailable."
        );

        playFeedback("error");
      }
    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setSubmitting(false);
      }
    }
  }

  // ========================================
  // 08. SECURE ACCOUNT SWITCH
  // ========================================

  async function handleLogout() {
    if (
      operationLock.current ||
      busy
    ) {
      return;
    }

    operationLock.current = true;

    setSubmitting(true);
    setMessage("");

    try {
      const result = await auth.logout();

      if (!mounted.current) return;

      setPassword("");
      setEmail("");
      setVisible(false);

      if (!result?.success) {
        setMessage(
          "Sign-out could not be confirmed. Please retry."
        );
      }
    } catch {
      if (mounted.current) {
        setMessage(
          "Unable to sign out. Please retry."
        );
      }
    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setSubmitting(false);
      }
    }
  }

  // ========================================
  // 09. SESSION VERIFICATION RETRY
  // ========================================

  async function retryVerification() {
    if (
      operationLock.current ||
      busy
    ) {
      return;
    }

    operationLock.current = true;

    setSubmitting(true);
    setMessage("");

    try {
      const result = await auth.synchronizeAuth({
        force: true,
      });

      if (
        mounted.current &&
        !result?.success
      ) {
        setMessage(
          "Session verification could not be completed."
        );
      }
    } catch {
      if (mounted.current) {
        setMessage(
          "Please retry session verification."
        );
      }
    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setSubmitting(false);
      }
    }
  }

  // ========================================
  // 10. LIQUID GLASS DESIGN
  // ========================================

  const panelStyle = {
    background: dark
      ? "linear-gradient(145deg,rgba(30,31,35,.94),rgba(12,13,15,.96))"
      : "linear-gradient(145deg,rgba(255,255,255,.98),rgba(247,243,234,.95))",

    borderColor: dark
      ? "rgba(239,200,114,.20)"
      : "rgba(148,101,29,.20)",

    boxShadow: dark
      ? "0 30px 90px rgba(0,0,0,.48)"
      : "0 25px 70px rgba(95,71,32,.12)",
  };

  // ========================================
  // 11. MAIN PARTNER LOGIN INTERFACE
  // ========================================

  return (
    <main
      className="relative min-h-dvh overflow-hidden"
      style={{
        background: dark
          ? "#08090b"
          : "#f7f8fa",

        color: "var(--app-text)",
      }}
    >
      {/* PREMIUM AMBIENT BACKGROUND */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: dark
            ? "radial-gradient(ellipse at 15% 20%,rgba(212,175,55,.12),transparent 48%),radial-gradient(ellipse at 90% 85%,rgba(212,175,55,.08),transparent 40%)"
            : "radial-gradient(ellipse at 15% 20%,rgba(212,175,55,.13),transparent 48%)",
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(currentColor 1px,transparent 1px),linear-gradient(90deg,currentColor 1px,transparent 1px)",

          backgroundSize: "44px 44px",
        }}
      />

      <div className="relative mx-auto flex min-h-dvh max-w-[1440px] flex-col px-5 py-6 sm:px-10">

        {/* TOP BRAND HEADER */}

        <header className="flex items-center justify-between gap-3">

          <div className="flex items-center gap-3">

            <div
              className="flex size-12 shrink-0 items-center justify-center rounded-2xl border"
              style={{
                color: gold,
                borderColor: `${gold}45`,
                background: `${gold}12`,
              }}
            >
              <ShieldCheck size={27} />
            </div>

            <div>
              <p className="text-sm font-bold tracking-wider">
                SPL TRADEX PRO
              </p>

              <p
                className="text-[10px] tracking-[.22em]"
                style={{ color: gold }}
              >
                PARTNER PORTAL
              </p>
            </div>

          </div>

          {/* THEME AND SOUND CONTROLS */}

          <div className="flex gap-2">

            <button
              type="button"
              aria-label="Switch theme"
              className="glass-button flex size-11 items-center justify-center rounded-xl"
              onClick={() => {
                toggleTheme();
                playFeedback("click");
              }}
              style={{ color: gold }}
            >
              {dark
                ? <Sun size={19} />
                : <Moon size={19} />}
            </button>

            <button
              type="button"
              aria-label="Toggle sound"
              aria-pressed={Boolean(
                preferences.sound
              )}
              className="glass-button flex size-11 items-center justify-center rounded-xl"
              onClick={() => {
                setSound(!preferences.sound);
              }}
              style={{ color: gold }}
            >
              {preferences.sound
                ? <Volume2 size={19} />
                : <VolumeX size={19} />}
            </button>

          </div>

        </header>

        {/* MAIN AUTHENTICATION AREA */}

        <div className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-2 lg:py-20">

          {/* EXECUTIVE BRAND PANEL */}

          <motion.section
            initial={
              animationsEnabled
                ? { opacity: 0, y: 16 }
                : false
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: animationsEnabled
                ? 0.45
                : 0,
            }}
            className="hidden space-y-8 lg:block"
          >

            <div
              className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium"
              style={{
                color: gold,
                borderColor: `${gold}35`,
                background: `${gold}09`,
              }}
            >
              <Shield size={14} />

              RESTRICTED ADMINISTRATIVE ACCESS
            </div>

            <h1 className="text-6xl font-semibold leading-[1.12] tracking-tight">
              Executive
              <br />

              <span style={{ color: gold }}>
                Control Center.
              </span>
            </h1>

            <p className="app-muted max-w-lg text-base leading-8">
              A dedicated workspace for authorized
              administrators, security officers and
              operational partners.
            </p>

            <div className="grid max-w-lg grid-cols-2 gap-4">

              {[
                {
                  icon: Fingerprint,
                  title: "Verified Identity",
                  text: "Account authentication",
                },
                {
                  icon: Smartphone,
                  title: "Mandatory MFA",
                  text: "Authenticator verification",
                },
                {
                  icon: ShieldCheck,
                  title: "Role Security",
                  text: "Database permissions",
                },
                {
                  icon: Globe,
                  title: "Partner Workspace",
                  text: "Dedicated administration",
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border p-5"
                    style={{
                      borderColor: `${gold}22`,
                      background: `${gold}06`,
                    }}
                  >

                    <Icon
                      size={23}
                      style={{ color: gold }}
                    />

                    <p className="mt-4 text-sm font-semibold">
                      {item.title}
                    </p>

                    <p className="app-muted mt-1 text-xs">
                      {item.text}
                    </p>

                  </div>
                );
              })}

            </div>

          </motion.section>

          {/* LIQUID GLASS LOGIN CARD */}

          <motion.section
            initial={
              animationsEnabled
                ? { opacity: 0, y: 18 }
                : false
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: animationsEnabled
                ? 0.4
                : 0,
            }}
            className="mx-auto w-full max-w-[470px] rounded-[30px] border p-6 backdrop-blur-xl sm:p-9"
            style={panelStyle}
          >

            <div
              className="mx-auto flex size-20 items-center justify-center rounded-[24px] border"
              style={{
                color: gold,
                background: `${gold}12`,
                borderColor: `${gold}40`,
                boxShadow: `0 0 40px ${gold}12`,
              }}
            >
              <LockKeyhole size={34} />
            </div>

            <div className="mb-8 mt-6 text-center">

              <p
                className="text-[10px] font-semibold tracking-[.3em]"
                style={{ color: gold }}
              >
                AUTHORIZED PERSONNEL ONLY
              </p>

              <h2 className="mt-3 text-3xl font-bold tracking-tight">
                Partner Sign In
              </h2>

              <p className="app-muted mt-3 text-sm leading-6">
                Sign in using your registered account.
                Administrative permissions are
                verified separately.
              </p>

            </div>

            {/* ERROR MESSAGE */}

            {message && (
              <div
                role="alert"
                className="mb-5 flex gap-3 rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-sm"
                style={{
                  color: "var(--app-fall)",
                }}
              >
                <AlertCircle
                  size={18}
                  className="shrink-0"
                />

                {message}
              </div>
            )}

            {/* AUTHENTICATION LOADING */}

            {busy ? (

              <div
                role="status"
                className="space-y-4 py-8 text-center"
              >
                <LoaderCircle
                  size={30}
                  className="mx-auto motion-safe:animate-spin"
                  style={{ color: gold }}
                />

                <p className="app-muted text-sm">
                  Verifying account session...
                </p>
              </div>

            ) : !auth.configured || !auth.online ? (

              /* SERVICE UNAVAILABLE */

              <div className="space-y-4 text-center">

                <AlertCircle
                  className="mx-auto"
                  style={{ color: gold }}
                />

                <p className="app-muted text-sm">
                  Authentication service is unavailable.
                  Check your connection and retry.
                </p>

                <button
                  type="button"
                  onClick={retryVerification}
                  className="gold-button min-h-12 w-full rounded-xl"
                >
                  Retry verification
                </button>

              </div>

            ) : identityVerified ? (

              /* VERIFIED ACCOUNT SESSION */

              <div className="space-y-4">

                <div
                  className="rounded-2xl border p-4"
                  style={{
                    borderColor: `${gold}30`,
                    background: `${gold}08`,
                  }}
                >

                  <p
                    className="text-xs font-semibold"
                    style={{ color: gold }}
                  >
                    ACCOUNT IDENTITY VERIFIED
                  </p>

                  <p className="mt-2 break-all text-sm">
                    {preferences.privacyMode
                      ? "••••••••"
                      : auth.user?.email ||
                        "Verified account"}
                  </p>

                  <p className="app-muted mt-2 text-xs leading-5">
                    Partner authorization must still
                    be confirmed by the server.
                  </p>

                </div>

                {/* SECURE VERIFICATION NAVIGATION */}

                {verificationHref ? (

                  <Link
                    href={verificationHref}
                    prefetch={false}
                    className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-xl text-sm font-semibold"
                  >
                    Complete account verification

                    <ArrowRight size={18} />
                  </Link>

                ) : accountReady ? (

                  /*
                   * Full navigation ensures the
                   * protected destination receives
                   * a fresh server request.
                   *
                   * Client-side identity is not
                   * administrative authorization.
                   */

                  <a
                    href={returnPath}
                    className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-xl text-sm font-semibold"
                  >
                    Continue to Partner Portal

                    <ArrowRight size={18} />
                  </a>

                ) : (

                  <button
                    type="button"
                    onClick={retryVerification}
                    className="gold-button min-h-14 w-full rounded-xl text-sm font-semibold"
                  >
                    Verify account session
                  </button>

                )}

                {/* SWITCH ACCOUNT */}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm"
                >
                  <LogOut size={17} />

                  Use another account
                </button>

              </div>

            ) : (

              /* SECURE LOGIN FORM */

              <form
                onSubmit={handleLogin}
                className="space-y-5"
              >

                {/* EMAIL FIELD */}

                <div>

                  <label
                    htmlFor="partner-email"
                    className="app-label mb-2 block text-xs font-semibold"
                  >
                    Registered email
                  </label>

                  <div className="relative">

                    <Mail
                      size={18}
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2"
                      style={{ color: gold }}
                    />

                    <input
                      id="partner-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      maxLength={254}
                      required
                      disabled={formDisabled}
                      value={email}
                      onChange={(event) =>
                        setEmail(event.target.value)
                      }
                      placeholder="Enter registered email"
                      className="app-input min-h-14 w-full rounded-xl pl-12 pr-4"
                    />

                  </div>

                </div>

                {/* PASSWORD FIELD */}

                <div>

                  <label
                    htmlFor="partner-password"
                    className="app-label mb-2 block text-xs font-semibold"
                  >
                    Account password
                  </label>

                  <div className="relative">

                    <LockKeyhole
                      size={18}
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2"
                      style={{ color: gold }}
                    />

                    <input
                      id="partner-password"
                      name="password"
                      type={
                        visible
                          ? "text"
                          : "password"
                      }
                      autoComplete="current-password"
                      required
                      disabled={formDisabled}
                      value={password}
                      onChange={(event) =>
                        setPassword(
                          event.target.value
                        )
                      }
                      placeholder="Enter your password"
                      className="app-input min-h-14 w-full rounded-xl pl-12 pr-12"
                    />

                    <button
                      type="button"
                      disabled={formDisabled}
                      aria-label={
                        visible
                          ? "Hide password"
                          : "Show password"
                      }
                      onClick={() => {
                        setVisible(
                          (value) => !value
                        );

                        playFeedback("click");
                      }}
                      className="absolute right-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg"
                      style={{ color: gold }}
                    >
                      {visible
                        ? <EyeOff size={19} />
                        : <Eye size={19} />}
                    </button>

                  </div>

                </div>

                {/* SECURE SIGN IN BUTTON */}

                <motion.button
                  type="submit"
                  disabled={formDisabled}
                  whileTap={
                    animationsEnabled &&
                    !formDisabled
                      ? { scale: 0.98 }
                      : undefined
                  }
                  className="gold-button flex min-h-14 w-full items-center justify-center gap-3 rounded-xl font-semibold disabled:opacity-50"
                >

                  <ShieldCheck size={19} />

                  Secure Sign In

                  <ArrowRight size={18} />

                </motion.button>

                <p className="app-muted text-center text-xs leading-6">
                  Contact your authorized administrator
                  for account recovery assistance.
                </p>

              </form>

            )}

            {/* SECURITY NOTICE */}

            <div
              className="mt-7 flex items-start gap-3 rounded-xl border p-4"
              style={{
                borderColor: `${gold}22`,
                background: `${gold}07`,
              }}
            >

              <ShieldCheck
                size={21}
                className="shrink-0"
                style={{ color: gold }}
              />

              <div>

                <p className="text-xs font-semibold">
                  Protected administrative workspace
                </p>

                <p className="app-muted mt-1 text-[11px] leading-5">
                  Verified email, authenticator MFA and
                  database-assigned Partner permissions
                  are required.
                </p>

              </div>

            </div>

            {/* RETURN TO CUSTOMER LOGIN */}

            <Link
              href="/login"
              className="mt-6 flex items-center justify-center gap-2 text-xs"
              style={{ color: gold }}
            >
              <ArrowLeft size={14} />

              Return to customer login
            </Link>

          </motion.section>

        </div>

        {/* PREMIUM FOOTER */}

        <footer
          className="flex flex-wrap items-center justify-between gap-3 border-t py-5 text-[11px] app-muted"
          style={{
            borderColor: `${gold}20`,
          }}
        >

          <span>
            © {new Date().getFullYear()} SPL Tradex Pro
          </span>

          <span className="flex items-center gap-2">

            <ShieldCheck
              size={14}
              style={{ color: gold }}
            />

            Partner Authentication V1.1

          </span>

          <Link href="/privacy">
            Privacy Policy
          </Link>

        </footer>

      </div>

    </main>
  );
}

// ==========================================
// END — PREMIUM PARTNER LOGIN V1.1
// SPL TRADEX PRO
// ==========================================

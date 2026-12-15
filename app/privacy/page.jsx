
"use client";

// ==========================================
// SPL TRADEX PRO
// PREMIUM PRIVACY POLICY V1.0
// ==========================================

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
  LockKeyhole,
  Database,
  UserRound,
  Eye,
  Globe,
  Mail,
  Fingerprint,
  Server,
  Cookie,
  FileText,
  Clock3,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  ChartCandlestick,
} from "lucide-react";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. PRIVACY POLICY CONTENT
// ==========================================

const PRIVACY_CONFIG = Object.freeze({
  version: "1.0",
  applicationName: "SPL Tradex Pro",
  environment: "Development and testing",
});

const PRIVACY_SECTIONS = [
  {
    id: "information",
    icon: UserRound,
    title: "Information We Collect",
    content:
      "When you register for an account, the application may collect your name, email address and authentication information. Additional information may be collected when you interact with account settings and platform features.",
  },
  {
    id: "authentication",
    icon: Fingerprint,
    title: "Authentication and Identity",
    content:
      "SPL Tradex Pro uses Supabase Authentication to manage account registration, email verification, password authentication and supported security features. Verification codes and passwords must never be shared with another person.",
  },
  {
    id: "usage",
    icon: Database,
    title: "How Information Is Used",
    content:
      "Account information is used to provide authentication, maintain account functionality, manage user preferences, improve platform performance and support security-related operations.",
  },
  {
    id: "security",
    icon: LockKeyhole,
    title: "Information Security",
    content:
      "The application is designed to use secure authentication and access controls. However, no online service can guarantee absolute security. Users should maintain strong passwords and protect their authentication credentials.",
  },
  {
    id: "storage",
    icon: Server,
    title: "Data Storage and Service Providers",
    content:
      "The application uses Supabase for authentication and backend services, Vercel for application hosting, and configured email services for authentication communications. These providers may process information necessary to deliver their services.",
  },
  {
    id: "preferences",
    icon: Cookie,
    title: "Cookies and Local Storage",
    content:
      "Cookies and browser storage may be used to maintain authentication sessions and remember preferences such as theme, currency, sound, privacy mode and chart settings.",
  },
  {
    id: "financial",
    icon: ChartCandlestick,
    title: "Trading and Financial Information",
    content:
      "The current application provides sample market information and simulated trading features. Demo balances do not represent actual funds. Real-money deposits, withdrawals and trading are currently disabled.",
  },
  {
    id: "communications",
    icon: Mail,
    title: "Email and Security Communications",
    content:
      "Your registered email address may be used to deliver account verification codes, password recovery messages, authentication communications and account security notifications.",
  },
  {
    id: "sharing",
    icon: Globe,
    title: "Information Sharing",
    content:
      "Information may be processed by service providers required to operate the application or disclosed where required by applicable law. Any additional data-sharing arrangements must be documented before public launch.",
  },
  {
    id: "retention",
    icon: Clock3,
    title: "Data Retention",
    content:
      "Account information may be retained while an account remains active and where necessary for security, service operations or legal obligations. Specific retention periods will be established before public launch.",
  },
  {
    id: "rights",
    icon: Eye,
    title: "Your Privacy Rights",
    content:
      "Depending on applicable law, you may have rights to access, correct or request deletion of your personal information. Procedures for submitting and processing these requests will be established before public launch.",
  },
  {
    id: "eligibility",
    icon: ShieldCheck,
    title: "Age Requirements",
    content:
      "SPL Tradex Pro is intended for individuals aged 18 years or older who are legally eligible to use the application in their jurisdiction.",
  },
  {
    id: "changes",
    icon: FileText,
    title: "Changes to This Policy",
    content:
      "This Privacy Policy may be updated as platform functionality and data-processing practices develop. Material changes should be communicated before they take effect.",
  },
];

// ==========================================
// 02. PREMIUM BACKGROUND
// ==========================================

function PrivacyBackground({ dark }) {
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
          background: "rgba(212,175,55,0.10)",
        }}
      />

      <div
        className="absolute -bottom-32 -right-32 size-[420px] rounded-full blur-[120px]"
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

          backgroundSize: "48px 48px",
        }}
      />
    </div>
  );
}

// ==========================================
// 03. PRIVACY SECTION CARD
// ==========================================

function PrivacySection({
  section,
  index,
  gold,
  dark,
  animationsEnabled,
}) {
  const Icon = section.icon;

  return (
    <motion.section
      id={section.id}
      initial={
        animationsEnabled
          ? { opacity: 0, y: 12 }
          : false
      }
      whileInView={{
        opacity: 1,
        y: 0,
      }}
      viewport={{
        once: true,
        amount: 0.15,
      }}
      transition={{
        duration: animationsEnabled ? 0.3 : 0,
      }}
      className="scroll-mt-24 rounded-2xl border p-5 sm:p-6"
      style={{
        background: dark
          ? "rgba(25,26,29,0.92)"
          : "rgba(255,255,255,0.95)",

        borderColor: `${gold}25`,
      }}
    >
      <div className="flex items-start gap-4">

        <div
          className="flex size-12 shrink-0 items-center justify-center rounded-xl border"
          style={{
            color: gold,

            background: `${gold}10`,

            borderColor: `${gold}30`,
          }}
        >
          <Icon size={22} />
        </div>

        <div className="min-w-0 flex-1 space-y-3">

          <p
            className="text-[10px] font-semibold tracking-widest"
            style={{ color: gold }}
          >
            SECTION {String(index + 1).padStart(2, "0")}
          </p>

          <h2 className="text-base font-semibold sm:text-lg">
            {section.title}
          </h2>

          <p className="app-muted text-sm leading-relaxed">
            {section.content}
          </p>

        </div>
      </div>
    </motion.section>
  );
}

// ==========================================
// 04. MAIN PRIVACY POLICY PAGE
// ==========================================

export default function PrivacyPage() {
  const {
    preferences,
    animationsEnabled,
    toggleTheme,
    setSound,
    feedback,
  } = useAppPreferences();

  const dark =
    preferences.theme === "dark";

  const gold = dark
    ? "#efc872"
    : "#94651d";

  const cardStyle = {
    background: dark
      ? "rgba(25,26,29,0.94)"
      : "rgba(255,255,255,0.96)",

    borderColor: `${gold}35`,

    boxShadow: dark
      ? "0 20px 60px rgba(0,0,0,0.30)"
      : "0 20px 60px rgba(148,101,29,0.08)",
  };

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled
          ? "user"
          : "always"
      }
    >
      <main
        className="relative isolate min-h-[100dvh] w-full px-4 py-6 sm:px-8"
        style={{
          color: dark
            ? "#f6f4ef"
            : "#17191f",
        }}
      >
        <PrivacyBackground dark={dark} />

        <div className="relative z-10 mx-auto w-full max-w-3xl space-y-6">

          {/* NAVIGATION HEADER */}

          <div className="flex items-center justify-between gap-3">

            <Link
              href="/register"
              onClick={() => {
                void feedback("navigation");
              }}
              className="glass-button inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-xs sm:px-4"
            >
              <ArrowLeft size={17} />

              Registration
            </Link>

            <div className="flex gap-2">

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
          </div>

          {/* PREMIUM PRIVACY HEADER */}

          <motion.header
            initial={
              animationsEnabled
                ? { opacity: 0, y: 15 }
                : false
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: animationsEnabled
                ? 0.35
                : 0,
            }}
            className="relative overflow-hidden rounded-[30px] border p-6 text-center sm:p-10"
            style={cardStyle}
          >
            <div
              className="absolute left-12 right-12 top-0 h-px"
              style={{
                background:
                  "linear-gradient(90deg,transparent,#d4af37,transparent)",
              }}
            />

            <div
              className="mx-auto flex size-20 items-center justify-center rounded-[25px]"
              style={{
                background:
                  "linear-gradient(145deg,#fff0ae,#d4af37,#94651d)",

                color: "#17130b",

                boxShadow:
                  "0 12px 40px rgba(212,175,55,0.20)",
              }}
            >
              <ShieldCheck size={40} />
            </div>

            <p
              className="mt-6 text-xs font-semibold tracking-[0.20em]"
              style={{ color: gold }}
            >
              SPL TRADEX PRO
            </p>

            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              Privacy Policy
            </h1>

            <p className="app-muted mx-auto mt-4 max-w-md text-sm leading-relaxed">
              Learn how your personal information,
              authentication details and application
              preferences may be processed.
            </p>

            <div
              className="mt-6 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[10px] font-semibold"
              style={{
                color: gold,

                borderColor: `${gold}35`,

                background: `${gold}08`,
              }}
            >
              <LockKeyhole size={14} />

              PRIVACY & DATA PROTECTION
            </div>

            <p className="app-muted mt-4 text-xs">
              Policy version {PRIVACY_CONFIG.version}
              {" • "}
              Development draft
            </p>

          </motion.header>

          {/* PRIVACY OVERVIEW CARDS */}

          <div className="grid grid-cols-3 gap-2 sm:gap-4">

            {[
              {
                icon: LockKeyhole,
                title: "Security",
              },
              {
                icon: Eye,
                title: "Privacy",
              },
              {
                icon: ShieldCheck,
                title: "Protection",
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="flex flex-col items-center gap-3 rounded-2xl border p-4 text-center"
                  style={cardStyle}
                >
                  <Icon
                    size={24}
                    style={{ color: gold }}
                  />

                  <span className="text-xs font-medium">
                    {item.title}
                  </span>
                </div>
              );
            })}

          </div>

          {/* DEVELOPMENT NOTICE */}

          <div
            className="flex items-start gap-3 rounded-2xl border p-5"
            style={{
              background: `${gold}08`,

              borderColor: `${gold}30`,
            }}
          >
            <ShieldAlert
              size={23}
              className="shrink-0"
              style={{ color: gold }}
            />

            <div className="space-y-2">

              <h2
                className="text-sm font-semibold"
                style={{ color: gold }}
              >
                Development Environment
              </h2>

              <p className="app-muted text-xs leading-relaxed">
                SPL Tradex Pro is currently under
                development. Real-money trading,
                deposits and withdrawals are disabled.
                This draft policy must be reviewed
                before public launch.
              </p>

            </div>
          </div>

          {/* TABLE OF CONTENTS */}

          <nav
            aria-label="Privacy policy contents"
            className="rounded-3xl border p-5 sm:p-6"
            style={cardStyle}
          >
            <h2 className="mb-4 flex items-center gap-2 text-base font-semibold">

              <FileText
                size={19}
                style={{ color: gold }}
              />

              Policy Contents
            </h2>

            <div className="grid gap-2 sm:grid-cols-2">

              {PRIVACY_SECTIONS.map(
                (section, index) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    onClick={() => {
                      void feedback("navigation");
                    }}
                    className="flex min-h-11 items-center gap-3 rounded-xl border px-3 py-2 text-xs"
                    style={{
                      borderColor: `${gold}20`,

                      background: `${gold}05`,
                    }}
                  >
                    <span
                      className="font-semibold tabular-nums"
                      style={{ color: gold }}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <span className="flex-1">
                      {section.title}
                    </span>

                    <ArrowRight
                      size={14}
                      style={{ color: gold }}
                    />

                  </a>
                )
              )}

            </div>
          </nav>

          {/* COMPLETE PRIVACY SECTIONS */}

          <article className="space-y-4">

            {PRIVACY_SECTIONS.map(
              (section, index) => (
                <PrivacySection
                  key={section.id}
                  section={section}
                  index={index}
                  gold={gold}
                  dark={dark}
                  animationsEnabled={animationsEnabled}
                />
              )
            )}

          </article>

          {/* RELATED LEGAL INFORMATION */}

          <section
            className="space-y-4 rounded-3xl border p-6"
            style={cardStyle}
          >
            <h2 className="text-lg font-semibold">
              Related Legal Information
            </h2>

            <Link
              href="/terms"
              onClick={() => {
                void feedback("navigation");
              }}
              className="glass-button flex min-h-14 items-center gap-3 rounded-xl px-4"
            >
              <FileText
                size={20}
                style={{ color: gold }}
              />

              <span className="flex-1 text-sm">
                Terms & Conditions
              </span>

              <ArrowRight size={18} />
            </Link>

            <motion.div
              whileTap={
                animationsEnabled
                  ? { scale: 0.98 }
                  : undefined
              }
            >
              <Link
                href="/register"
                onClick={() => {
                  void feedback("navigation");
                }}
                className="gold-button flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl font-semibold"
              >
                Return to registration

                <ArrowRight size={19} />
              </Link>
            </motion.div>

            <Link
              href="/login"
              onClick={() => {
                void feedback("navigation");
              }}
              className="block text-center text-sm font-medium"
              style={{ color: gold }}
            >
              Back to sign in
            </Link>

          </section>

          {/* PREMIUM FOOTER */}

          <footer className="space-y-3 pb-8 pt-4 text-center">

            <ShieldCheck
              size={25}
              className="mx-auto"
              style={{ color: gold }}
            />

            <p
              className="text-xs font-semibold tracking-[0.18em]"
              style={{ color: gold }}
            >
              SPL TRADEX PRO
            </p>

            <p className="app-muted text-[11px]">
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
// PRIVACY POLICY V1.0
// ==========================================

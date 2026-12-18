
"use client";

import Link from "next/link";
import { motion } from "motion/react";

import {
  ShieldCheck,
  ServerCrash,
  RefreshCw,
  LockKeyhole,
  ArrowLeft,
  Sun,
  Moon,
} from "lucide-react";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// SPL TRADEX PRO
// PARTNER SERVICE UNAVAILABLE V1.0

export default function PartnerUnavailablePage() {
  const {
    preferences,
    toggleTheme,
    animationsEnabled,
    feedback,
  } = useAppPreferences();

  const dark = preferences.theme !== "light";
  const gold = dark ? "#EFC872" : "#94651D";

  return (
    <main
      className="relative flex min-h-dvh flex-col overflow-hidden px-5 py-6 sm:px-10"
      style={{
        background: dark ? "#08090b" : "#f7f8fa",
        color: "var(--app-text)",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 35%,rgba(212,175,55,.10),transparent 60%)",
        }}
      />

      {/* BRAND HEADER */}

      <header className="relative mx-auto flex w-full max-w-[1440px] items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className="flex size-12 items-center justify-center rounded-2xl border"
            style={{
              color: gold,
              borderColor: `${gold}40`,
              background: `${gold}10`,
            }}
          >
            <ShieldCheck size={27} />
          </div>

          <div>
            <p className="text-sm font-bold tracking-wider">
              SPL TRADEX PRO
            </p>

            <p
              className="text-[10px] tracking-[.2em]"
              style={{ color: gold }}
            >
              PARTNER PORTAL
            </p>
          </div>
        </div>

        <button
          type="button"
          aria-label="Switch theme"
          className="glass-button flex size-11 items-center justify-center rounded-xl"
          style={{ color: gold }}
          onClick={() => {
            toggleTheme();
            void feedback("click");
          }}
        >
          {dark
            ? <Sun size={20} />
            : <Moon size={20} />}
        </button>
      </header>

      {/* SERVICE RECOVERY CARD */}

      <div className="relative flex flex-1 items-center justify-center py-12">

        <motion.section
          initial={
            animationsEnabled
              ? { opacity: 0, y: 16 }
              : false
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-[480px] rounded-[30px] border p-7 text-center backdrop-blur-xl sm:p-10"
          style={{
            background: dark
              ? "linear-gradient(145deg,#1b1c20,#101113)"
              : "linear-gradient(145deg,#ffffff,#f7f3ea)",
            borderColor: `${gold}30`,
            boxShadow: dark
              ? "0 30px 90px rgba(0,0,0,.45)"
              : "0 25px 70px rgba(95,71,32,.12)",
          }}
        >
          <div
            className="mx-auto flex size-24 items-center justify-center rounded-[28px] border"
            style={{
              color: gold,
              background: `${gold}10`,
              borderColor: `${gold}35`,
              boxShadow: `0 0 35px ${gold}10`,
            }}
          >
            <ServerCrash size={43} />
          </div>

          <p
            className="mt-7 text-[10px] font-semibold tracking-[.25em]"
            style={{ color: gold }}
          >
            SECURITY VERIFICATION UNAVAILABLE
          </p>

          <h1 className="mt-3 text-3xl font-bold">
            Service Unavailable
          </h1>

          <p className="app-muted mt-4 text-sm leading-7">
            We could not complete administrative
            authorization at this time.
            Please retry in a moment.
          </p>

          {/* FAIL-CLOSED SECURITY NOTICE */}

          <div
            className="mt-6 flex items-start gap-3 rounded-2xl border p-4 text-left"
            style={{
              borderColor: `${gold}25`,
              background: `${gold}08`,
            }}
          >
            <LockKeyhole
              size={21}
              className="shrink-0"
              style={{ color: gold }}
            />

            <div>
              <p className="text-xs font-semibold">
                Administrative access restricted
              </p>

              <p className="app-muted mt-2 text-xs leading-5">
                Access remains blocked until identity,
                session security and administrative
                permissions can be verified.
              </p>
            </div>
          </div>

          {/* RECOVERY ACTIONS */}

          <div className="mt-7 space-y-3">

            <motion.a
              href="/partner/dashboard"
              whileTap={
                animationsEnabled
                  ? { scale: 0.98 }
                  : undefined
              }
              onClick={() => {
                void feedback("click");
              }}
              className="gold-button flex min-h-14 items-center justify-center gap-2 rounded-xl text-sm font-semibold"
            >
              <RefreshCw size={19} />
              Retry Verification
            </motion.a>

            <Link
              href="/partner/login"
              prefetch={false}
              className="glass-button flex min-h-14 items-center justify-center gap-2 rounded-xl text-sm"
            >
              <ArrowLeft size={18} />
              Return to Partner Login
            </Link>

          </div>

          <p className="app-muted mt-6 text-xs leading-5">
            If the problem continues, contact your
            authorized administrator.
          </p>
        </motion.section>
      </div>

      {/* FOOTER */}

      <footer
        className="app-muted relative flex flex-wrap items-center justify-between gap-3 border-t py-5 text-[11px]"
        style={{ borderColor: `${gold}20` }}
      >
        <span>SPL Tradex Pro</span>

        <span className="flex items-center gap-2">
          <ShieldCheck size={15} style={{ color: gold }} />
          Partner Security V1.0
        </span>
      </footer>
    </main>
  );
}

// END — PARTNER SERVICE UNAVAILABLE V1.0

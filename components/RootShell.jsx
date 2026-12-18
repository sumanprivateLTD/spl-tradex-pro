
"use client";

import { usePathname } from "next/navigation";
import { MotionConfig } from "motion/react";

import AppShell from "./AppShell";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// SPL TRADEX PRO
// ADVANCED ROOT SHELL ROUTER
// VERSION 1.0

const ROOT_SHELL_CONFIG = Object.freeze({
  version: "1.0",
  customerShellEnabled: true,
  partnerShellEnabled: true,
  sharedPreferences: true,
  sharedAuthentication: true,
  independentPartnerAuthorization: true,
});

function normalizePathname(value) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/")
  ) {
    return "/";
  }

  return value === "/"
    ? "/"
    : value.replace(/\/+$/, "");
}

function isPartnerRoute(pathname) {
  return (
    pathname === "/partner" ||
    pathname.startsWith("/partner/")
  );
}

function PartnerRootShell({ children }) {
  const {
    ready,
    preferences,
    animationsEnabled,
  } = useAppPreferences();

  const enableMotion = Boolean(
    ready && animationsEnabled
  );

  return (
    <MotionConfig
      reducedMotion={
        enableMotion ? "user" : "always"
      }
    >
      <div
        data-root-shell="v1"
        data-shell-mode="partner"
        data-partner-theme={
          preferences?.theme === "light"
            ? "light"
            : "dark"
        }
        className="relative min-h-dvh w-full"
        style={{
          background: "var(--app-background)",
          color: "var(--app-text)",
        }}
      >
        <a
          href="#partner-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:px-4 focus:py-3"
          style={{
            background: "var(--app-accent)",
            color: "#111111",
          }}
        >
          Skip to Partner content
        </a>

        <div
          id="partner-content"
          tabIndex={-1}
          className="min-h-dvh min-w-0 outline-none"
        >
          {children}
        </div>
      </div>
    </MotionConfig>
  );
}

export default function RootShell({
  children,
}) {
  const pathname = normalizePathname(
    usePathname()
  );

  if (
    ROOT_SHELL_CONFIG.partnerShellEnabled &&
    isPartnerRoute(pathname)
  ) {
    return (
      <PartnerRootShell>
        {children}
      </PartnerRootShell>
    );
  }

  return (
    <AppShell>
      {children}
    </AppShell>
  );
}

// END — ADVANCED ROOT SHELL V1.0

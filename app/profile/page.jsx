"use client";

// ============================================
// SPL TRADEX PRO
// PREMIUM COMPACT PROFILE V2.3
// SECURE PUBLIC ACCOUNT IDENTITY
// ============================================

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, MotionConfig } from "motion/react";

import {
  ArrowLeft,
  UserRound,
  UserRoundPen,
  ShieldCheck,
  ShieldAlert,
  Fingerprint,
  Smartphone,
  Landmark,
  Wallet,
  ChartPie,
  ClipboardList,
  Receipt,
  FileText,
  BellRing,
  Users,
  Gift,
  Headphones,
  Scale,
  Settings,
  Handshake,
  LogOut,
  ChevronRight,
  CheckCircle2,
  LockKeyhole,
  Mail,
  Sun,
  Moon,
  Eye,
  EyeOff,
  Volume2,
  VolumeX,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  Copy,
  Globe,
  ChartCandlestick,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useSecurity } from "@/context/SecurityContext";
import { useWallet } from "@/context/WalletContext";
import { useAppPreferences } from "@/context/AppPreferencesContext";
import { usePublicAccountIdentity } from "@/hooks/usePublicAccountIdentity";

// ============================================
// 01. PROFILE CONFIGURATION
// ============================================

const CONFIG = Object.freeze({
  version: "2.3",

  personalInformationReady: true,
  identityVerificationReady: true,
  securityCenterReady: true,
  devicesReady: true,
  paymentMethodsReady: true,
  walletReady: true,

  portfolioReady: false,
  ordersReady: false,
  transactionsReady: false,
  statementsReady: false,
  priceAlertsReady: false,
  referralReady: false,
  rewardsReady: false,
  supportReady: false,

  settingsReady: true,
  partnerPortalReady: true,
  legalPagesReady: true,

  realTradingEnabled: false,
  realWalletEnabled: false,
  realPaymentsEnabled: false,
});

const PARTNER_ENTRY_PATH =
  "/partner/login?next=%2Fpartner%2Fdashboard";

// ============================================
// 02. FEATURE DIRECTORY
// ============================================

const SECTIONS = [
  {
    title: "Account Services",
    items: [
      {
        icon: Wallet,
        title: "My Wallet",
        subtitle: "Wallet overview",
        href: "/wallet",
        ready: CONFIG.walletReady,
        key: "wallet",
      },
      {
        icon: Fingerprint,
        title: "Identity Verification",
        subtitle: "KYC center",
        href: "/profile/verification",
        ready: CONFIG.identityVerificationReady,
      },
      {
        icon: ShieldCheck,
        title: "Security Center",
        subtitle: "Account protection",
        href: "/profile/security",
        ready: CONFIG.securityCenterReady,
        key: "security",
      },
      {
        icon: Smartphone,
        title: "Devices & Sessions",
        subtitle: "Manage sessions",
        href: "/profile/devices",
        ready: CONFIG.devicesReady,
      },
      {
        icon: Landmark,
        title: "Bank & Payments",
        subtitle: "Payment methods",
        href: "/profile/payment-methods",
        ready: CONFIG.paymentMethodsReady,
      },
      {
        icon: Handshake,
        title: "Partner Portal",
        subtitle: "Protected access",
        href: PARTNER_ENTRY_PATH,
        ready: CONFIG.partnerPortalReady,
      },
      {
        icon: UserRoundPen,
        title: "Personal Information",
        subtitle: "Account details",
        href: "/profile/personal-information",
        ready: CONFIG.personalInformationReady,
      },
      {
        icon: Settings,
        title: "Settings",
        subtitle: "App preferences",
        href: "/settings",
        ready: CONFIG.settingsReady,
      },
    ],
  },
  {
    title: "Trading & Finance",
    items: [
      {
        icon: ChartPie,
        title: "My Portfolio",
        href: "/portfolio",
        ready: CONFIG.portfolioReady,
      },
      {
        icon: ClipboardList,
        title: "Orders & Positions",
        href: "/trade/orders",
        ready: CONFIG.ordersReady,
      },
      {
        icon: Receipt,
        title: "Transactions",
        href: "/wallet/transactions",
        ready: CONFIG.transactionsReady,
      },
      {
        icon: FileText,
        title: "Account Statements",
        href: "/profile/statements",
        ready: CONFIG.statementsReady,
      },
      {
        icon: BellRing,
        title: "Price Alerts",
        href: "/notifications/alerts",
        ready: CONFIG.priceAlertsReady,
      },
    ],
  },
  {
    title: "Rewards & Support",
    items: [
      {
        icon: Users,
        title: "Refer & Earn",
        href: "/profile/referrals",
        ready: CONFIG.referralReady,
      },
      {
        icon: Gift,
        title: "Rewards Center",
        href: "/profile/rewards",
        ready: CONFIG.rewardsReady,
      },
      {
        icon: Headphones,
        title: "Help & Support",
        href: "/support",
        ready: CONFIG.supportReady,
      },
    ],
  },
  {
    title: "Legal & Privacy",
    items: [
      {
        icon: Scale,
        title: "Terms & Conditions",
        subtitle: "Platform terms",
        href: "/terms",
        ready: CONFIG.legalPagesReady,
      },
      {
        icon: LockKeyhole,
        title: "Privacy Policy",
        subtitle: "Data protection",
        href: "/privacy",
        ready: CONFIG.legalPagesReady,
      },
    ],
  },
];

// ============================================
// 03. DISPLAY UTILITIES
// ============================================

function maskEmail(value) {
  const email = String(value || "");
  const index = email.lastIndexOf("@");

  return index > 0
    ? email.slice(0, 1) +
        "••••" +
        email.slice(index)
    : "Unavailable";
}

function formatDate(value) {
  if (!value) return "Unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatAmount(value, currency) {
  if (
    value === null ||
    value === undefined ||
    String(value).trim() === "" ||
    !Number.isFinite(Number(value))
  ) {
    return "Unavailable";
  }

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 2,
    }).format(Number(value));
  } catch {
    return "Unavailable";
  }
}

// ============================================
// 04. PREMIUM THEME ENGINE
// ============================================

function createTheme(dark) {
  const gold = dark ? "#efc872" : "#94651d";
  const text = dark ? "#f5f3ee" : "#17191f";
  const muted = dark ? "#a6a8ae" : "#686b73";
  const border = dark ? "#39352e" : "#e5d9bf";
  const surface = dark ? "#1b1d21" : "#fffaf1";

  return {
    dark,
    gold,
    text,
    muted,
    border,
    surface,

    green: dark ? "#4ade80" : "#15803d",
    warning: dark ? "#fbbf24" : "#b45309",
    red: dark ? "#f87171" : "#b91c1c",

    card: {
      color: text,
      background: dark
        ? "linear-gradient(145deg,#202125,#17191d)"
        : "linear-gradient(145deg,#ffffff,#fffaf0)",
      borderColor: border,
      boxShadow: dark
        ? "0 5px 18px rgba(0,0,0,.18)"
        : "0 5px 18px rgba(148,101,29,.06)",
    },

    profile: {
      color: text,
      background: dark
        ? "linear-gradient(135deg,#342919 0%,#24221e 35%,#17191d 85%)"
        : "linear-gradient(135deg,#fff0c2,#fffaf0 45%,#ffffff 85%)",
      borderColor: `${gold}55`,
      boxShadow: `0 10px 32px ${gold}12`,
    },

    icon: {
      background: `${gold}10`,
      borderColor: `${gold}25`,
      color: gold,
    },

    button: {
      background:
        "linear-gradient(110deg,#fff0b9,#e9bf55,#bc841c)",
      color: "#17130b",
      borderColor: "#d4af37",
    },

    glass: {
      color: text,
      background: dark
        ? "rgba(255,255,255,.035)"
        : "rgba(255,255,255,.65)",
      borderColor: border,
    },
  };
}

// ============================================
// 05. VISIBLE ICON SYSTEM
// ============================================

function IconGlyph({
  icon: Icon,
  color,
  size = 22,
  className = "",
}) {
  return (
    <Icon
      aria-hidden="true"
      size={size}
      strokeWidth={1.9}
      color={color}
      className={className}
      style={{
        display: "block",
        width: size,
        height: size,
        flexShrink: 0,
        color,
        stroke: color,
        opacity: 1,
        visibility: "visible",
      }}
    />
  );
}

// ============================================
// 06. PREMIUM ICON BUTTON
// ============================================

function IconButton({
  icon,
  label,
  href,
  onClick,
  disabled = false,
  spinning = false,
  theme,
}) {
  const className =
    "inline-flex size-11 shrink-0 items-center " +
    "justify-center rounded-2xl border " +
    "transition-transform active:scale-95 " +
    "focus-visible:outline focus-visible:outline-2 " +
    "focus-visible:outline-offset-2 " +
    "disabled:opacity-40";

  const content = (
    <IconGlyph
      icon={icon}
      color={theme.gold}
      size={20}
      className={
        spinning
          ? "motion-safe:animate-spin"
          : ""
      }
    />
  );

  if (href) {
    return (
      <Link
        href={href}
        aria-label={label}
        title={label}
        onClick={onClick}
        className={className}
        style={theme.glass}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={className}
      style={theme.glass}
    >
      {content}
    </button>
  );
}

// ============================================
// 07. STATUS LABEL
// ============================================

function Status({
  icon,
  children,
  color,
}) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold"
      style={{
        color,
        background: `${color}10`,
        borderColor: `${color}25`,
      }}
    >
      {icon && (
        <IconGlyph
          icon={icon}
          color={color}
          size={12}
        />
      )}

      {children}
    </span>
  );
}

// ============================================
// 08. SECTION TITLE
// ============================================

function SectionTitle({
  children,
  theme,
}) {
  return (
    <h2
      className="text-[11px] font-semibold uppercase tracking-[0.15em]"
      style={{ color: theme.gold }}
    >
      {children}
    </h2>
  );
}

// ============================================
// 09. COMPACT SERVICE CARD
// ============================================

function ServiceCard({
  item,
  theme,
  animationsEnabled,
  feedback,
  subtitle,
}) {
  const ready = item.ready === true;

  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <div
          className="flex size-10 shrink-0 items-center justify-center rounded-xl border"
          style={theme.icon}
        >
          <IconGlyph
            icon={item.icon}
            color={theme.gold}
            size={22}
          />
        </div>

        <IconGlyph
          icon={ready ? ChevronRight : LockKeyhole}
          color={ready ? theme.gold : theme.muted}
          size={15}
        />
      </div>

      <div className="min-w-0 space-y-1">
        <h3
          className="line-clamp-2 text-[13px] font-semibold leading-tight"
          style={{ color: theme.text }}
        >
          {item.title}
        </h3>

        <p
          className="truncate text-[10px] leading-relaxed"
          style={{
            color: ready
              ? theme.muted
              : theme.warning,
          }}
        >
          {ready
            ? subtitle ||
              item.subtitle ||
              "View details"
            : "Coming soon"}
        </p>
      </div>
    </>
  );

  const className =
    "relative flex h-full min-h-[132px] min-w-0 " +
    "flex-col justify-between gap-3 " +
    "overflow-hidden rounded-2xl border p-3.5";

  if (!ready) {
    return (
      <div
        aria-disabled="true"
        className={className}
        style={theme.card}
      >
        {content}
      </div>
    );
  }

  return (
    <motion.div
      className="h-full min-w-0"
      whileTap={
        animationsEnabled
          ? { scale: 0.97 }
          : undefined
      }
    >
      <Link
        href={item.href}
        prefetch={
          item.href.startsWith("/partner/")
            ? false
            : undefined
        }
        aria-label={`Open ${item.title}`}
        onClick={() => feedback("navigation")}
        className={`${className} transition-shadow hover:shadow-lg focus-visible:outline focus-visible:outline-2`}
        style={theme.card}
      >
        {content}
      </Link>
    </motion.div>
  );
}

// ============================================
// 10. SECURE PUBLIC ACCOUNT IDENTITY
// ============================================

function PublicIdentityCard({
  theme,
  privacyMode,
  publicAccountId,
  identityLoading,
  identityError,
  onIdentityRetry,
  handleCopy,
}) {
  return (
    <div
      className="space-y-3 rounded-2xl border p-3.5"
      style={theme.glass}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <p
            className="text-[10px] uppercase tracking-wider"
            style={{ color: theme.muted }}
          >
            Public Account ID
          </p>

          <p
            aria-live="polite"
            className="break-all font-mono text-sm font-semibold"
            style={{ color: theme.gold }}
          >
            {privacyMode
              ? "••••••••"
              : identityLoading
                ? "Loading..."
                : publicAccountId ||
                  "Unavailable"}
          </p>

          {!privacyMode &&
            publicAccountId &&
            !identityLoading && (
              <div
                className="flex items-center gap-1.5 text-[10px]"
                style={{ color: theme.green }}
              >
                <IconGlyph
                  icon={ShieldCheck}
                  color={theme.green}
                  size={12}
                />

                <span>
                  Verified account identity
                </span>
              </div>
            )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {!privacyMode &&
            identityLoading && (
              <IconGlyph
                icon={LoaderCircle}
                color={theme.gold}
                size={18}
                className="motion-safe:animate-spin"
              />
            )}

          {!privacyMode &&
            !identityLoading &&
            identityError && (
              <IconButton
                icon={RefreshCw}
                label="Retry account identity"
                onClick={onIdentityRetry}
                theme={theme}
              />
            )}

          <IconButton
            icon={Copy}
            label="Copy Public Account ID"
            disabled={
              privacyMode ||
              identityLoading ||
              !publicAccountId
            }
            onClick={handleCopy}
            theme={theme}
          />
        </div>
      </div>

      {!privacyMode && identityError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border p-2.5"
          style={{
            color: theme.red,
            background: `${theme.red}08`,
            borderColor: `${theme.red}25`,
          }}
        >
          <IconGlyph
            icon={AlertCircle}
            color={theme.red}
            size={14}
          />

          <p className="text-[10px] leading-relaxed">
            {identityError}
          </p>
        </div>
      )}
    </div>
  );
}

// ============================================
// 11. PREMIUM PROFILE IDENTITY CARD
// ============================================

function ProfileIdentityCard({
  auth,
  theme,
  privacyMode,
  publicAccountId,
  identityLoading,
  identityError,
  onIdentityRetry,
  handleCopy,
  feedback,
}) {
  const initials = String(
    auth.initials || "SPL"
  ).slice(0, 3);

  const accountName = privacyMode
    ? "Private account"
    : auth.displayName || "Account holder";

  const accountEmail = privacyMode
    ? "••••••••"
    : maskEmail(auth.user?.email);

  const assurance =
    auth.assuranceLevel === "aal2"
      ? "MFA verified"
      : auth.assuranceLevel === "aal1"
        ? "Standard"
        : "Unavailable";

  return (
    <section
      className="relative isolate overflow-hidden rounded-[28px] border p-5"
      style={theme.profile}
    >
      {/* Golden highlight */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-8 right-8 top-0 h-px"
        style={{
          background:
            "linear-gradient(90deg,transparent,#d4af37,transparent)",
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full border"
        style={{
          borderColor: `${theme.gold}12`,
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-8 -right-8 opacity-[0.045]"
        style={{ color: theme.gold }}
      >
        <ChartCandlestick size={180} />
      </div>

      <div className="relative space-y-5">
        {/* Brand */}

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <IconGlyph
              icon={ChartCandlestick}
              color={theme.gold}
              size={19}
            />

            <span
              className="text-[10px] font-bold tracking-[0.15em]"
              style={{ color: theme.gold }}
            >
              SPL TRADEX PRO
            </span>
          </div>

          <IconGlyph
            icon={ShieldCheck}
            color={theme.gold}
            size={23}
          />
        </div>

        {/* Customer identity */}

        <div className="flex items-center gap-4">
          <Link
            href="/profile/personal-information"
            aria-label="Open personal information"
            onClick={() => feedback("navigation")}
            className="relative flex size-[72px] shrink-0 items-center justify-center rounded-[22px] border text-2xl font-bold"
            style={{
              ...theme.button,
              boxShadow:
                "0 8px 24px rgba(212,175,55,.20)",
            }}
          >
            {privacyMode ? (
              <IconGlyph
                icon={UserRound}
                color="#17130b"
                size={30}
              />
            ) : (
              initials
            )}
          </Link>

          <div className="min-w-0 flex-1 space-y-2">
            <h2
              className="break-words text-xl font-bold tracking-tight"
              style={{ color: theme.text }}
            >
              {accountName}
            </h2>

            <p
              className="break-all text-xs"
              style={{ color: theme.muted }}
            >
              {accountEmail}
            </p>

            <Status
              icon={CheckCircle2}
              color={theme.green}
            >
              Email verified
            </Status>
          </div>
        </div>

        {/* Actual public identity */}

        <PublicIdentityCard
          theme={theme}
          privacyMode={privacyMode}
          publicAccountId={publicAccountId}
          identityLoading={identityLoading}
          identityError={identityError}
          onIdentityRetry={onIdentityRetry}
          handleCopy={handleCopy}
        />

        {/* Compact account information */}

        <div
          className="grid grid-cols-2 gap-3 border-t pt-4"
          style={{ borderColor: theme.border }}
        >
          <div className="min-w-0 space-y-1.5">
            <p
              className="text-[10px]"
              style={{ color: theme.muted }}
            >
              Member since
            </p>

            <p className="text-xs font-semibold">
              {privacyMode
                ? "••••••"
                : formatDate(
                    auth.user?.createdAt
                  )}
            </p>
          </div>

          <div className="min-w-0 space-y-1.5">
            <p
              className="text-[10px]"
              style={{ color: theme.muted }}
            >
              Session assurance
            </p>

            <p
              className="text-xs font-semibold"
              style={{
                color:
                  auth.assuranceLevel === "aal2"
                    ? theme.green
                    : theme.gold,
              }}
            >
              {assurance}
            </p>
          </div>
        </div>

        <Link
          href="/profile/personal-information"
          onClick={() => feedback("navigation")}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold"
          style={theme.button}
        >
          <IconGlyph
            icon={UserRoundPen}
            color="#17130b"
            size={17}
          />

          View Personal Information

          <IconGlyph
            icon={ChevronRight}
            color="#17130b"
            size={15}
          />
        </Link>
      </div>
    </section>
  );
}

// ============================================
// 12. COMPACT ACCOUNT OVERVIEW
// ============================================

function OverviewTile({
  icon,
  label,
  value,
  color,
  href,
  theme,
  feedback,
}) {
  const content = (
    <>
      <IconGlyph
        icon={icon}
        color={color || theme.gold}
        size={20}
      />

      <p
        className="text-[10px]"
        style={{ color: theme.muted }}
      >
        {label}
      </p>

      <p
        className="break-words text-xs font-semibold"
        style={{ color: color || theme.text }}
      >
        {value}
      </p>
    </>
  );

  const className =
    "flex min-h-[96px] h-full min-w-0 " +
    "flex-col justify-between gap-2 " +
    "rounded-2xl border p-3";

  if (href) {
    return (
      <Link
        href={href}
        onClick={() => feedback("navigation")}
        className={className}
        style={theme.card}
      >
        {content}
      </Link>
    );
  }

  return (
    <div
      className={className}
      style={theme.card}
    >
      {content}
    </div>
  );
}

// ============================================
// 13. QUICK PREFERENCE BUTTON
// ============================================

function PreferenceButton({
  icon,
  label,
  pressed,
  onClick,
  theme,
  animationsEnabled,
}) {
  return (
    <motion.button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      whileTap={
        animationsEnabled
          ? { scale: 0.96 }
          : undefined
      }
      className="flex min-h-[78px] min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border p-2"
      style={theme.glass}
    >
      <IconGlyph
        icon={icon}
        color={theme.gold}
        size={22}
      />

      <span
        className="text-center text-[10px] font-medium"
        style={{ color: theme.text }}
      >
        {label}
      </span>
    </motion.button>
  );
}

// ============================================
// 14. QUICK PREFERENCES PANEL
// ============================================

function QuickPreferences({
  theme,
  preferences,
  currency,
  toggleTheme,
  togglePrivacyMode,
  setSound,
  animationsEnabled,
  feedback,
}) {
  return (
    <section
      className="space-y-3 rounded-[24px] border p-4"
      style={theme.card}
    >
      <SectionTitle theme={theme}>
        Quick Preferences
      </SectionTitle>

      <div className="grid grid-cols-3 gap-2">
        <PreferenceButton
          icon={theme.dark ? Sun : Moon}
          label={
            theme.dark
              ? "Light mode"
              : "Dark mode"
          }
          pressed={theme.dark}
          theme={theme}
          animationsEnabled={animationsEnabled}
          onClick={() => {
            toggleTheme();
            feedback("click");
          }}
        />

        <PreferenceButton
          icon={
            preferences.privacyMode
              ? EyeOff
              : Eye
          }
          label={
            preferences.privacyMode
              ? "Privacy on"
              : "Privacy off"
          }
          pressed={Boolean(
            preferences.privacyMode
          )}
          theme={theme}
          animationsEnabled={animationsEnabled}
          onClick={() => {
            togglePrivacyMode();
            feedback("click");
          }}
        />

        <PreferenceButton
          icon={
            preferences.sound
              ? Volume2
              : VolumeX
          }
          label={
            preferences.sound
              ? "Sound on"
              : "Sound off"
          }
          pressed={Boolean(preferences.sound)}
          theme={theme}
          animationsEnabled={animationsEnabled}
          onClick={() => {
            setSound(!preferences.sound);
          }}
        />
      </div>

      <Link
        href="/settings"
        onClick={() => feedback("navigation")}
        className="flex min-h-12 items-center gap-3 rounded-xl border p-3"
        style={theme.glass}
      >
        <IconGlyph
          icon={Globe}
          color={theme.gold}
          size={21}
        />

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold">
            Display Currency
          </p>
        </div>

        <span
          className="text-xs font-semibold"
          style={{ color: theme.gold }}
        >
          {currency}
        </span>

        <IconGlyph
          icon={ChevronRight}
          color={theme.gold}
          size={15}
        />
      </Link>
    </section>
  );
}

// ============================================
// 15. SECURE LOGOUT DIALOG
// ============================================

function LogoutDialog({
  open,
  busy,
  error,
  onCancel,
  onConfirm,
  theme,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    }

    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="logout-title"
      aria-describedby="logout-description"
      onCancel={(event) => {
        event.preventDefault();

        if (!busy) {
          onCancel();
        }
      }}
      className="fixed inset-0 m-auto w-[calc(100%-32px)] max-w-sm rounded-[26px] border p-6 backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      style={theme.card}
    >
      <div className="space-y-5 text-center">
        <div
          className="mx-auto flex size-16 items-center justify-center rounded-2xl border"
          style={{
            color: theme.red,
            background: `${theme.red}10`,
            borderColor: `${theme.red}25`,
          }}
        >
          <IconGlyph
            icon={LogOut}
            color={theme.red}
            size={30}
          />
        </div>

        <h2
          id="logout-title"
          className="text-xl font-bold"
        >
          Sign out?
        </h2>

        <p
          id="logout-description"
          className="text-sm leading-relaxed"
          style={{ color: theme.muted }}
        >
          You can sign in again using your
          registered credentials.
        </p>

        {error && (
          <p
            role="alert"
            className="text-xs"
            style={{ color: theme.red }}
          >
            {error}
          </p>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          <IconGlyph
            icon={busy ? LoaderCircle : LogOut}
            color="#ffffff"
            size={18}
            className={
              busy
                ? "motion-safe:animate-spin"
                : ""
            }
          />

          {busy
            ? "Signing out..."
            : "Confirm logout"}
        </button>

        <button
          type="button"
          autoFocus
          disabled={busy}
          onClick={onCancel}
          className="min-h-12 w-full rounded-xl border text-sm disabled:opacity-50"
          style={theme.glass}
        >
          Cancel
        </button>
      </div>
    </dialog>
  );
}

// ============================================
// 16. MAIN PROFILE PAGE
// ============================================

export default function ProfilePage() {
  const router = useRouter();

  const auth = useAuth();
  const security = useSecurity();
  const wallet = useWallet();

  const {
    preferences,
    animationsEnabled,
    toggleTheme,
    togglePrivacyMode,
    setSound,
    feedback,
  } = useAppPreferences();

  const [message, setMessage] = useState(null);

  const [refreshing, setRefreshing] =
    useState(false);

  const [signingOut, setSigningOut] =
    useState(false);

  const [logoutOpen, setLogoutOpen] =
    useState(false);

  const [logoutError, setLogoutError] =
    useState("");

  const mounted = useRef(false);
  const operationLock = useRef(false);
  const accountRef = useRef(auth.userId);

  const dark = preferences.theme === "dark";

  const privacyMode = Boolean(
    preferences.privacyMode
  );

  const currency =
    preferences.currency || "USD";

  const theme = createTheme(dark);

  // ==========================================
  // 17. SAFE INTERACTION FEEDBACK
  // ==========================================

  function playFeedback(type) {
    try {
      Promise.resolve(
        feedback(type)
      ).catch(() => {});
    } catch {
      // Feedback must never interrupt
      // navigation or account operations.
    }
  }

  const busy = Boolean(
    refreshing ||
    signingOut ||
    auth.loading ||
    auth.isBusy ||
    auth.isVerifying
  );

  // ==========================================
  // 18. VERIFIED ACCOUNT PROTECTION
  // ==========================================

  const verified = Boolean(
    auth.ready &&
    auth.isAuthenticated &&
    auth.hasVerifiedIdentity &&
    auth.canAccessAccount &&
    auth.emailVerified &&
    auth.userId &&
    !auth.requiresMfa &&
    !auth.requiresEmailVerification &&
    !auth.recoveryMode
  );

  // ==========================================
  // 19. SECURE PUBLIC ACCOUNT IDENTITY
  // ==========================================

  const identityEnabled = Boolean(
    verified &&
    auth.mfaVerified === true &&
    auth.assuranceLevel === "aal2" &&
    !auth.isVerifying &&
    !signingOut &&
    !refreshing &&
    !privacyMode
  );

  const accountIdentity =
    usePublicAccountIdentity({
      userId: auth.userId,
      enabled: identityEnabled,
    });

  const publicAccountId =
    identityEnabled
      ? accountIdentity.publicId
      : null;

  // Never display the internal
  // authentication UUID.
  //
  // Public identity is retrieved only
  // through the secure server API.

  // ==========================================
  // 20. SECURITY ASSESSMENT
  // ==========================================

  const securityComplete =
    security.snapshotComplete === true;

  const securityScore =
    securityComplete &&
    typeof security.securityScore === "number" &&
    Number.isFinite(security.securityScore)
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(security.securityScore)
          )
        )
      : null;

  const mfaEnabled =
    securityComplete &&
    typeof security.mfaEnabled === "boolean"
      ? security.mfaEnabled
      : null;

  const assurance =
    auth.assuranceLevel === "aal2"
      ? "MFA verified"
      : auth.assuranceLevel === "aal1"
        ? "Standard"
        : "Unavailable";

  // ==========================================
  // 21. COMPACT WALLET INFORMATION
  // ==========================================

  const walletReady = Boolean(
    wallet.ready &&
    wallet.wallet &&
    wallet.isDemo === true
  );

  function getWalletSubtitle() {
    if (privacyMode) {
      return "•••••• · Demo";
    }

    if (wallet.loading && !walletReady) {
      return "Loading...";
    }

    if (!walletReady) {
      return "Wallet overview";
    }

    const formatted =
      wallet.displayBalances?.total?.formatted;

    const amount =
      typeof formatted === "string" &&
      formatted.trim() &&
      formatted !== "—"
        ? formatted
        : formatAmount(
            wallet.wallet?.totalBalance,
            wallet.ledgerCurrency || "USD"
          );

    return amount === "Unavailable"
      ? "Demo wallet"
      : `${amount} · Demo`;
  }

  function getServiceSubtitle(item) {
    if (item.key === "wallet") {
      return getWalletSubtitle();
    }

    if (item.key === "security") {
      return securityScore === null
        ? "Account protection"
        : `Security score ${securityScore}/100`;
    }

    return item.subtitle;
  }

  // ==========================================
  // 22. ACCOUNT LIFECYCLE
  // ==========================================

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    accountRef.current = auth.userId;

    setMessage(null);
    setLogoutOpen(false);
    setLogoutError("");
  }, [auth.userId]);

  useEffect(() => {
    if (privacyMode) {
      setMessage(null);
    }
  }, [privacyMode]);

  useEffect(() => {
    if (!auth.ready || busy) return;

    if (
      auth.hasVerifiedIdentity &&
      auth.recoveryMode
    ) {
      router.replace("/reset-password");
      return;
    }

    if (
      auth.hasVerifiedIdentity &&
      auth.requiresEmailVerification
    ) {
      router.replace("/verify-email");
      return;
    }

    if (
      auth.hasVerifiedIdentity &&
      auth.requiresMfa
    ) {
      router.replace("/auth/mfa");
      return;
    }

    if (
      auth.configured &&
      auth.online &&
      auth.status === "unauthenticated"
    ) {
      router.replace("/login");
    }
  }, [
    auth.ready,
    auth.configured,
    auth.online,
    auth.status,
    auth.hasVerifiedIdentity,
    auth.requiresMfa,
    auth.recoveryMode,
    auth.requiresEmailVerification,
    busy,
    router,
  ]);

  // ==========================================
  // 23. ACCOUNT REFRESH
  // ==========================================

  async function handleRefresh() {
    if (
      busy ||
      operationLock.current ||
      !auth.configured ||
      !auth.online
    ) {
      return;
    }

    operationLock.current = true;

    const requestedUserId = auth.userId;

    setRefreshing(true);
    setMessage(null);

    try {
      const result =
        await auth.synchronizeAuth({
          force: true,
        });

      if (
        !mounted.current ||
        accountRef.current !== requestedUserId
      ) {
        return;
      }

      if (result?.success === false) {
        throw new Error(
          "Account refresh failed"
        );
      }

      setMessage({
        type: "success",
        text: "Account status refreshed.",
      });

      playFeedback("success");
    } catch {
      if (
        mounted.current &&
        accountRef.current === requestedUserId
      ) {
        setMessage({
          type: "error",
          text:
            "Unable to refresh account status.",
        });

        playFeedback("error");
      }
    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setRefreshing(false);
      }
    }
  }

  // ==========================================
  // 24. RETRY PUBLIC IDENTITY
  // ==========================================

  function handleIdentityRetry() {
    if (
      !identityEnabled ||
      accountIdentity.loading ||
      busy
    ) {
      return;
    }

    setMessage(null);

    accountIdentity.refresh();

    playFeedback("click");
  }

  // ==========================================
  // 25. COPY PUBLIC ACCOUNT ID
  // ==========================================

  async function handleCopy() {
    if (
      privacyMode ||
      !identityEnabled ||
      accountIdentity.loading ||
      !publicAccountId ||
      !/^SPL-UID-[0-9]{10}$/.test(
        publicAccountId
      )
    ) {
      return;
    }

    const requestedUserId = auth.userId;

    try {
      if (
        typeof navigator === "undefined" ||
        !navigator.clipboard?.writeText
      ) {
        throw new Error(
          "Clipboard unavailable"
        );
      }

      await navigator.clipboard.writeText(
        publicAccountId
      );

      if (
        mounted.current &&
        accountRef.current === requestedUserId
      ) {
        setMessage({
          type: "success",
          text: "Public Account ID copied.",
        });

        playFeedback("success");
      }
    } catch {
      if (
        mounted.current &&
        accountRef.current === requestedUserId
      ) {
        setMessage({
          type: "error",
          text:
            "Unable to copy Public Account ID.",
        });

        playFeedback("error");
      }
    }
  }

  // ==========================================
  // 26. SECURE LOGOUT
  // ==========================================

  async function handleLogout() {
    if (
      busy ||
      operationLock.current ||
      !verified ||
      !logoutOpen
    ) {
      return;
    }

    operationLock.current = true;

    const requestedUserId = auth.userId;

    setSigningOut(true);
    setLogoutError("");
    setMessage(null);

    try {
      const result = await auth.logout();

      if (!mounted.current) return;

      if (
        accountRef.current &&
        accountRef.current !== requestedUserId
      ) {
        return;
      }

      if (result?.success !== true) {
        throw new Error("Logout failed");
      }

      setLogoutOpen(false);

      playFeedback("success");

      router.replace("/login");
    } catch {
      if (
        mounted.current &&
        accountRef.current === requestedUserId
      ) {
        setLogoutError(
          "Unable to sign out. Please try again."
        );

        playFeedback("error");
      }
    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setSigningOut(false);
      }
    }
  }

  // ==========================================
  // 27. LOADING SCREEN
  // ==========================================

  if (
    !auth.ready ||
    auth.isInitializing ||
    (auth.isVerifying && !verified)
  ) {
    return (
      <main className="app-page flex min-h-[60vh] items-center justify-center p-5">
        <div
          role="status"
          className="w-full max-w-sm space-y-4 rounded-3xl border p-8 text-center"
          style={theme.card}
        >
          <div className="flex justify-center">
            <IconGlyph
              icon={UserRound}
              color={theme.gold}
              size={42}
            />
          </div>

          <div className="flex justify-center">
            <IconGlyph
              icon={LoaderCircle}
              color={theme.gold}
              size={25}
              className="motion-safe:animate-spin"
            />
          </div>

          <h1 className="text-lg font-bold">
            Loading your profile
          </h1>

          <p
            className="text-xs"
            style={{ color: theme.muted }}
          >
            Verifying account information...
          </p>
        </div>
      </main>
    );
  }

  // ==========================================
  // 28. PROTECTED ACCOUNT FALLBACK
  // ==========================================

  if (!verified) {
    return (
      <main className="app-page mx-auto max-w-lg p-5">
        <section
          className="space-y-5 rounded-3xl border p-6 text-center"
          style={theme.card}
        >
          <div className="flex justify-center">
            <IconGlyph
              icon={ShieldAlert}
              color={theme.gold}
              size={44}
            />
          </div>

          <h1 className="text-xl font-bold">
            Account verification required
          </h1>

          <p
            className="text-sm"
            style={{ color: theme.muted }}
          >
            A verified account session is required.
          </p>

          <button
            type="button"
            disabled={
              busy ||
              !auth.online ||
              !auth.configured
            }
            onClick={handleRefresh}
            className="min-h-12 w-full rounded-xl border text-sm font-semibold disabled:opacity-50"
            style={theme.button}
          >
            Refresh account status
          </button>

          <Link
            href="/login"
            className="flex min-h-12 items-center justify-center rounded-xl border text-sm"
            style={theme.glass}
          >
            Return to sign in
          </Link>

          {message && (
            <p
              role="status"
              className="text-xs"
              style={{
                color:
                  message.type === "error"
                    ? theme.red
                    : theme.green,
              }}
            >
              {message.text}
            </p>
          )}
        </section>
      </main>
    );
  }

  // ==========================================
  // 29. PREMIUM COMPACT INTERFACE
  // ==========================================

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled
          ? "user"
          : "always"
      }
    >
      <main
        className="app-page relative isolate min-h-[75vh] overflow-hidden px-4 pb-36 pt-5 sm:px-6"
        style={{ color: theme.text }}
      >
        {/* Ambient golden background */}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 size-[350px] rounded-full blur-[130px]"
          style={{
            background: `${theme.gold}12`,
          }}
        />

        <motion.div
          initial={
            animationsEnabled
              ? { opacity: 0, y: 8 }
              : false
          }
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration:
              animationsEnabled ? 0.25 : 0,
          }}
          className="relative mx-auto max-w-5xl space-y-6"
        >
          {/* PAGE HEADER */}

          <header className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <IconButton
                icon={ArrowLeft}
                label="Back to dashboard"
                href="/"
                theme={theme}
                onClick={() =>
                  playFeedback("navigation")
                }
              />

              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight">
                  My Profile
                </h1>

                <p
                  className="text-[11px]"
                  style={{
                    color: theme.muted,
                  }}
                >
                  Account Control Center
                </p>
              </div>
            </div>

            <IconButton
              icon={RefreshCw}
              label="Refresh profile"
              disabled={
                busy || !auth.online
              }
              spinning={refreshing}
              onClick={handleRefresh}
              theme={theme}
            />
          </header>

          {/* NETWORK STATUS */}

          {!auth.online && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border p-3"
              style={{
                color: theme.warning,
                borderColor:
                  `${theme.warning}30`,
              }}
            >
              <IconGlyph
                icon={AlertCircle}
                color={theme.warning}
                size={17}
              />

              <p className="text-xs">
                Network unavailable
              </p>
            </div>
          )}

          {/* OPERATION FEEDBACK */}

          {message && (
            <div
              role={
                message.type === "error"
                  ? "alert"
                  : "status"
              }
              className="flex items-center gap-2 rounded-xl border p-3"
              style={{
                color:
                  message.type === "error"
                    ? theme.red
                    : theme.green,
                borderColor: theme.border,
              }}
            >
              <IconGlyph
                icon={
                  message.type === "error"
                    ? AlertCircle
                    : CheckCircle2
                }
                color={
                  message.type === "error"
                    ? theme.red
                    : theme.green
                }
                size={18}
              />

              <p className="text-xs">
                {message.text}
              </p>
            </div>
          )}

          {/* PREMIUM PROFILE CARD */}

          <ProfileIdentityCard
            auth={auth}
            theme={theme}
            privacyMode={privacyMode}
            publicAccountId={publicAccountId}
            identityLoading={
              accountIdentity.loading
            }
            identityError={
              accountIdentity.error
            }
            onIdentityRetry={
              handleIdentityRetry
            }
            handleCopy={handleCopy}
            feedback={playFeedback}
          />

          {/* ACCOUNT OVERVIEW */}

          <section className="space-y-3">
            <SectionTitle theme={theme}>
              Account Overview
            </SectionTitle>

            <div className="grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-4">
              <OverviewTile
                icon={Mail}
                label="Email verification"
                value="Verified"
                color={theme.green}
                theme={theme}
                feedback={playFeedback}
              />

              <OverviewTile
                icon={Fingerprint}
                label="Authenticator"
                value={
                  mfaEnabled === true
                    ? "Enabled"
                    : mfaEnabled === false
                      ? "Not enabled"
                      : "Unavailable"
                }
                color={
                  mfaEnabled === true
                    ? theme.green
                    : theme.warning
                }
                href="/profile/security"
                theme={theme}
                feedback={playFeedback}
              />

              <OverviewTile
                icon={ShieldCheck}
                label="Session assurance"
                value={assurance}
                href="/profile/security"
                theme={theme}
                feedback={playFeedback}
              />

              <OverviewTile
                icon={Globe}
                label="Display currency"
                value={currency}
                href="/settings"
                theme={theme}
                feedback={playFeedback}
              />
            </div>
          </section>

          {/* SERVICE DIRECTORY */}

          {SECTIONS.map((section, index) => (
            <section
              key={section.title}
              className="space-y-3"
            >
              <SectionTitle theme={theme}>
                {section.title}
              </SectionTitle>

              <div className="grid auto-rows-fr grid-cols-2 items-stretch gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {section.items.map((item) => (
                  <ServiceCard
                    key={item.href}
                    item={item}
                    theme={theme}
                    animationsEnabled={
                      animationsEnabled
                    }
                    feedback={playFeedback}
                    subtitle={
                      getServiceSubtitle(item)
                    }
                  />
                ))}
              </div>

              {index === 0 && (
                <div className="pt-3">
                  <QuickPreferences
                    theme={theme}
                    preferences={preferences}
                    currency={currency}
                    toggleTheme={toggleTheme}
                    togglePrivacyMode={
                      togglePrivacyMode
                    }
                    setSound={setSound}
                    animationsEnabled={
                      animationsEnabled
                    }
                    feedback={playFeedback}
                  />
                </div>
              )}
            </section>
          ))}

          {/* SECURE LOGOUT */}

          <section className="space-y-3">
            <SectionTitle theme={theme}>
              Account Controls
            </SectionTitle>

            <motion.button
              type="button"
              disabled={busy}
              whileTap={
                animationsEnabled && !busy
                  ? { scale: 0.985 }
                  : undefined
              }
              onClick={() => {
                setLogoutError("");
                setLogoutOpen(true);
                playFeedback("click");
              }}
              className="flex min-h-[68px] w-full items-center gap-3 rounded-2xl border p-3 text-left disabled:opacity-50"
              style={{
                background:
                  `${theme.red}08`,
                borderColor:
                  `${theme.red}25`,
              }}
            >
              <div
                className="flex size-10 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  background:
                    `${theme.red}10`,
                  borderColor:
                    `${theme.red}25`,
                }}
              >
                <IconGlyph
                  icon={LogOut}
                  color={theme.red}
                  size={21}
                />
              </div>

              <div className="min-w-0 flex-1">
                <h3
                  className="text-sm font-semibold"
                  style={{
                    color: theme.red,
                  }}
                >
                  Secure Logout
                </h3>

                <p
                  className="mt-1 text-[10px]"
                  style={{
                    color: theme.muted,
                  }}
                >
                  Sign out of your account
                </p>
              </div>

              <IconGlyph
                icon={ChevronRight}
                color={theme.red}
                size={18}
              />
            </motion.button>
          </section>

          {/* PLATFORM SECURITY NOTICE */}

          <div
            className="flex items-start gap-2 rounded-xl border p-3"
            style={theme.glass}
          >
            <IconGlyph
              icon={ShieldCheck}
              color={theme.gold}
              size={17}
            />

            <p
              className="text-[10px] leading-relaxed"
              style={{ color: theme.muted }}
            >
              Wallet balances are demonstration
              data. Real-money operations remain
              disabled. Partner access requires
              server authorization and mandatory
              MFA.
            </p>
          </div>

          {/* PREMIUM FOOTER */}

          <footer className="space-y-2 py-5 text-center">
            <div className="flex justify-center">
              <IconGlyph
                icon={ShieldCheck}
                color={theme.gold}
                size={25}
              />
            </div>

            <p
              className="text-[11px] font-bold tracking-[0.18em]"
              style={{ color: theme.gold }}
            >
              SPL TRADEX PRO
            </p>

            <p
              className="text-[10px]"
              style={{ color: theme.muted }}
            >
              Professional Account Control Center
            </p>

            <p
              className="text-[10px]"
              style={{ color: theme.muted }}
            >
              Profile V{CONFIG.version}
            </p>
          </footer>
        </motion.div>

        {/* LOGOUT CONFIRMATION */}

        <LogoutDialog
          open={logoutOpen}
          busy={busy}
          error={logoutError}
          theme={theme}
          onCancel={() => {
            if (!operationLock.current) {
              setLogoutOpen(false);
              setLogoutError("");
            }
          }}
          onConfirm={handleLogout}
        />
      </main>
    </MotionConfig>
  );
}

// ============================================
// END — SPL TRADEX PRO
// PREMIUM COMPACT PROFILE V2.3
// SECURE PUBLIC ACCOUNT IDENTITY
// ============================================


"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED PERSONAL INFORMATION
// VERSION 1.0
// ==========================================

import {
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";

import {
  motion,
  MotionConfig,
} from "motion/react";

import {
  ArrowLeft,
  UserRound,
  Camera,
  Mail,
  CalendarDays,
  Fingerprint,
  ShieldCheck,
  ShieldAlert,
  Clock3,
  Pencil,
  Save,
  X,
  LockKeyhole,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  RefreshCw,
  Globe2,
  Phone,
  MapPin,
} from "lucide-react";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. PERSONAL INFORMATION CONFIGURATION
// ==========================================

const PROFILE_CONFIG = Object.freeze({
  version: "1.0",

  nameUpdateEnabled: true,

  avatarUploadEnabled: false,

  emailChangeEnabled: false,

  phoneUpdateEnabled: false,

  addressUpdateEnabled: false,

  countryUpdateEnabled: false,

  maximumNameLength: 80,
});

// ==========================================
// 02. SAFE DISPLAY UTILITIES
// ==========================================

function formatDate(value) {
  if (!value) {
    return "Not available";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function maskValue(value, privacyMode) {
  if (privacyMode) {
    return "••••••••";
  }

  return value || "Not available";
}

function maskAccountId(value) {
  if (!value) {
    return "Not available";
  }

  return `${value.slice(0, 8)}...${value.slice(-4)}`;
}

// ==========================================
// 03. PREMIUM INFORMATION CARD
// ==========================================

function InformationCard({
  icon: Icon,
  label,
  value,
  description,
  gold,
  cardStyle,
  children,
}) {
  return (
    <div
      className="min-w-0 rounded-[22px] border p-4 sm:p-5"
      style={cardStyle}
    >
      <div className="flex items-start gap-3">

        <div
          className="flex size-11 shrink-0 items-center justify-center rounded-xl border"
          style={{
            background: `${gold}12`,
            borderColor: `${gold}30`,
            color: gold,
          }}
        >
          <Icon
            size={21}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </div>

        <div className="min-w-0 flex-1">

          <p className="app-muted text-xs font-medium">
            {label}
          </p>

          <p className="mt-1.5 break-words text-sm font-semibold sm:text-base">
            {value}
          </p>

          {description && (
            <p className="app-muted mt-2 text-[11px] leading-relaxed">
              {description}
            </p>
          )}

        </div>

        {children}

      </div>
    </div>
  );
}

// ==========================================
// 04. PREMIUM SECTION TITLE
// ==========================================

function SectionTitle({
  icon: Icon,
  title,
  description,
  gold,
}) {
  return (
    <div className="flex items-start gap-3">

      <div
        className="flex size-10 shrink-0 items-center justify-center rounded-xl"
        style={{
          background: `${gold}15`,
          color: gold,
        }}
      >
        <Icon size={21} aria-hidden="true" />
      </div>

      <div>
        <h2 className="text-base font-bold sm:text-lg">
          {title}
        </h2>

        <p className="app-muted mt-1 text-xs leading-relaxed">
          {description}
        </p>
      </div>

    </div>
  );
}

// ==========================================
// 05. STATUS MESSAGE
// ==========================================

function StatusMessage({ message }) {
  if (!message) {
    return null;
  }

  const success =
    message.type === "success";

  const Icon = success
    ? CheckCircle2
    : AlertCircle;

  const color = success
    ? "var(--app-rise, #16a34a)"
    : "var(--app-fall, #dc2626)";

  return (
    <div
      role={success ? "status" : "alert"}
      className="flex items-start gap-3 rounded-xl border p-3"
      style={{
        background:
          `color-mix(in srgb,${color} 8%,transparent)`,

        borderColor:
          `color-mix(in srgb,${color} 25%,transparent)`,

        color,
      }}
    >
      <Icon
        size={19}
        className="mt-0.5 shrink-0"
        aria-hidden="true"
      />

      <p className="text-xs font-medium leading-relaxed">
        {message.text}
      </p>

    </div>
  );
}

// ==========================================
// 06. MAIN PERSONAL INFORMATION PAGE
// ==========================================

export default function PersonalInformationPage() {
  const auth = useAuth();

  const {
    preferences,
    animationsEnabled,
    togglePrivacyMode,
    feedback,
  } = useAppPreferences();

  const dark =
    preferences.theme === "dark";

  const privacyMode =
    preferences.privacyMode;

  const gold = dark
    ? "#efc872"
    : "#94651d";

  const user = auth.user;

  const userId =
    auth.userId || "";

  const currentName =
    user?.fullName || "";

  const accountReady = Boolean(
    auth.ready &&
    auth.isAuthenticated &&
    auth.hasVerifiedIdentity &&
    auth.canAccessAccount &&
    auth.emailVerified &&
    !auth.requiresMfa &&
    !auth.requiresEmailVerification &&
    !auth.recoveryMode &&
    userId
  );

  // ========================================
  // 07. LOCAL FORM STATE
  // ========================================

  const [editing, setEditing] =
    useState(false);

  const [fullName, setFullName] =
    useState(currentName);

  const [saving, setSaving] =
    useState(false);

  const [refreshing, setRefreshing] =
    useState(false);

  const [message, setMessage] =
    useState(null);

  const mounted = useRef(false);

  const operationLock = useRef(false);

  const accountRef = useRef(userId);

  const inputRef = useRef(null);

  // ========================================
  // 08. COMPONENT LIFECYCLE
  // ========================================

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    accountRef.current = userId;

    setEditing(false);
    setFullName("");
    setMessage(null);
  }, [userId]);

  useEffect(() => {
    if (!editing) {
      setFullName(currentName);
    }
  }, [currentName, editing, userId]);

  useEffect(() => {
    if (privacyMode) {
      setEditing(false);
      setFullName("");
      setMessage(null);
    }
  }, [privacyMode]);

  useEffect(() => {
    if (editing && !privacyMode) {
      inputRef.current?.focus();
    }
  }, [editing, privacyMode]);

  // ========================================
  // 09. FORM VALIDATION
  // ========================================

  const normalizedName =
    fullName.trim().replace(/\s+/g, " ");

  const nameValidation =
    auth.validateFullName(fullName);

  const nameChanged =
    normalizedName !== currentName;

  const busy = Boolean(
    saving ||
    refreshing ||
    auth.isBusy ||
    auth.isVerifying
  );

  const canSave = Boolean(
    PROFILE_CONFIG.nameUpdateEnabled &&
    accountReady &&
    editing &&
    !privacyMode &&
    !busy &&
    nameChanged &&
    nameValidation.valid
  );

  // ========================================
  // 10. EDIT PERSONAL INFORMATION
  // ========================================

  function startEditing() {
    if (
      !accountReady ||
      busy ||
      privacyMode ||
      !PROFILE_CONFIG.nameUpdateEnabled
    ) {
      return;
    }

    void feedback("click");

    setMessage(null);

    setFullName(currentName);

    setEditing(true);
  }

  function cancelEditing() {
    if (saving) {
      return;
    }

    void feedback("click");

    setEditing(false);

    setFullName(currentName);

    setMessage(null);
  }

  // ========================================
  // 11. REAL SUPABASE NAME UPDATE
  // ========================================

  async function handleSave(event) {
    event.preventDefault();

    if (
      !canSave ||
      operationLock.current
    ) {
      return;
    }

    operationLock.current = true;

    const requestedUserId = userId;

    const requestedName = normalizedName;

    setSaving(true);

    setMessage(null);

    try {
      // AuthContext expects a string.
      // Do not pass an object here.

      const result =
        await auth.updateFullName(
          requestedName
        );

      if (
        !mounted.current ||
        accountRef.current !== requestedUserId
      ) {
        return;
      }

      if (!result?.success) {
        setMessage({
          type: "error",

          text:
            "Unable to update your name. Please try again.",
        });

        void feedback("error");

        return;
      }

      setEditing(false);

      setMessage({
        type: "success",

        text:
          "Name update accepted. Your account details will synchronize automatically.",
      });

      void feedback("success");

    } catch {
      if (
        mounted.current &&
        accountRef.current === requestedUserId
      ) {
        setMessage({
          type: "error",

          text:
            "The update could not be completed. Please refresh your account and try again.",
        });

        void feedback("error");
      }

    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setSaving(false);
      }
    }
  }

  // ========================================
  // 12. REFRESH VERIFIED ACCOUNT
  // ========================================

  async function handleRefresh() {
    if (
      busy ||
      operationLock.current
    ) {
      return;
    }

    operationLock.current = true;

    const requestedUserId = userId;

    setRefreshing(true);

    setMessage(null);

    try {
      await auth.synchronizeAuth({
        force: true,
      });

    } catch {
      if (
        mounted.current &&
        accountRef.current === requestedUserId
      ) {
        setMessage({
          type: "error",

          text:
            "Unable to refresh your account. Please try again.",
        });
      }

    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setRefreshing(false);
      }
    }
  }

  // ========================================
  // 13. PREMIUM DUAL THEME DESIGN
  // ========================================

  const cardStyle = {
    background: dark
      ? "#191a1d"
      : "#ffffff",

    borderColor: `${gold}30`,

    boxShadow: dark
      ? "0 8px 30px rgba(0,0,0,0.18)"
      : "0 8px 30px rgba(148,101,29,0.06)",
  };

  const buttonStyle = {
    color: gold,

    background: `${gold}10`,

    borderColor: `${gold}35`,
  };

  // ========================================
  // 14. PROTECTED ACCOUNT LOADING
  // ========================================

  if (!accountReady) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center p-5">

        <div
          className="w-full max-w-sm rounded-3xl border p-6 text-center"
          style={cardStyle}
        >
          <ShieldCheck
            size={36}
            className="mx-auto"
            style={{ color: gold }}
          />

          <h1 className="mt-4 text-lg font-bold">
            Account verification
          </h1>

          <p className="app-muted mt-2 text-xs leading-relaxed">
            Personal information is available
            only after your account session
            has been verified.
          </p>

          <Link
            href="/profile"
            className="glass-button mt-5 flex min-h-11 items-center justify-center rounded-xl text-sm"
          >
            Return to Profile
          </Link>

        </div>

      </div>
    );
  }

  // ========================================
  // 15. PREMIUM PAGE INTERFACE
  // ========================================

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled
          ? "user"
          : "always"
      }
    >
      <motion.main
        initial={
          animationsEnabled
            ? { opacity: 0, y: 10 }
            : false
        }
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          duration:
            animationsEnabled ? 0.28 : 0,
        }}
        className="mx-auto w-full max-w-5xl space-y-6 px-4 py-5 sm:px-6 sm:py-8"
      >

        {/* =================================
            16. PAGE HEADER
        ================================= */}

        <div className="flex items-center justify-between gap-3">

          <div className="flex min-w-0 items-center gap-3">

            <Link
              href="/profile"
              aria-label="Return to Profile"
              onClick={() => {
                void feedback("navigation");
              }}
              className="flex size-11 shrink-0 items-center justify-center rounded-xl border"
              style={buttonStyle}
            >
              <ArrowLeft size={21} />
            </Link>

            <div className="min-w-0">

              <h1 className="text-lg font-bold sm:text-2xl">
                Personal Information
              </h1>

              <p className="app-muted mt-1 text-[11px] sm:text-xs">
                Manage your account details
              </p>

            </div>

          </div>

          <button
            type="button"
            aria-label="Refresh account information"
            disabled={busy}
            onClick={handleRefresh}
            className="flex size-11 shrink-0 items-center justify-center rounded-xl border disabled:opacity-40"
            style={buttonStyle}
          >
            <RefreshCw
              size={19}
              className={
                refreshing && animationsEnabled
                  ? "animate-spin"
                  : ""
              }
            />
          </button>

        </div>

        {/* =================================
            17. PREMIUM IDENTITY CARD
        ================================= */}

        <section
          className="relative overflow-hidden rounded-[28px] border p-5 sm:p-8"
          style={{
            ...cardStyle,

            background: dark
              ? "linear-gradient(145deg,#252117,#191a1d 60%,#111214)"
              : "linear-gradient(145deg,#fff9e9,#ffffff 65%,#f7f8fa)",
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full blur-3xl"
            style={{
              background: `${gold}12`,
            }}
          />

          <div className="relative flex flex-col items-center text-center sm:flex-row sm:gap-6 sm:text-left">

            {/* PROFILE AVATAR */}

            <div className="relative shrink-0">

              <div
                className="flex size-24 items-center justify-center rounded-[28px] border-2 text-3xl font-bold sm:size-28"
                style={{
                  background:
                    "linear-gradient(145deg,#fff0b5,#d4af37,#9e6e22)",

                  borderColor: "#e8c878",

                  color: "#08090b",

                  boxShadow:
                    "0 8px 30px rgba(212,175,55,0.20)",
                }}
              >
                {privacyMode ? (
                  <UserRound size={42} />
                ) : (
                  String(
                    auth.initials || "SPL"
                  ).slice(0, 3)
                )}
              </div>

              <button
                type="button"
                disabled
                aria-label="Profile photo upload is not available yet"
                title="Profile photo upload — Coming soon"
                className="absolute -bottom-2 -right-2 flex size-9 items-center justify-center rounded-xl border"
                style={{
                  background: dark
                    ? "#191a1d"
                    : "#ffffff",

                  borderColor: gold,

                  color: gold,
                }}
              >
                <Camera size={17} />
              </button>

            </div>

            {/* VERIFIED ACCOUNT DETAILS */}

            <div className="mt-5 min-w-0 flex-1 sm:mt-0">

              <p
                className="text-[10px] font-bold tracking-[0.2em]"
                style={{ color: gold }}
              >
                SPL TRADEX PRO
              </p>

              <h2 className="mt-2 break-words text-xl font-bold sm:text-2xl">
                {privacyMode
                  ? "Private account"
                  : auth.displayName || "Account holder"}
              </h2>

              <p className="app-muted mt-2 break-all text-xs sm:text-sm">
                {maskValue(
                  user?.email,
                  privacyMode
                )}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">

                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-semibold"
                  style={{
                    color:
                      "var(--app-rise,#16a34a)",

                    background:
                      "rgba(22,163,74,0.08)",

                    borderColor:
                      "rgba(22,163,74,0.25)",
                  }}
                >
                  <ShieldCheck size={14} />

                  Email verified
                </span>

                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-semibold"
                  style={buttonStyle}
                >
                  Account holder
                </span>

              </div>

            </div>

          </div>

          <div
            className="relative mt-6 border-t pt-4"
            style={{
              borderColor: `${gold}25`,
            }}
          >
            <p className="app-muted text-[11px] leading-relaxed">
              Email verification confirms access
              to your registered email address.
              It does not constitute identity or
              KYC verification.
            </p>
          </div>

        </section>

        {/* =================================
            18. PRIVACY CONTROL
        ================================= */}

        <section
          className="flex items-center gap-3 rounded-[22px] border p-4"
          style={cardStyle}
        >
          <div
            className="flex size-11 shrink-0 items-center justify-center rounded-xl"
            style={{
              color: gold,
              background: `${gold}12`,
            }}
          >
            {privacyMode
              ? <EyeOff size={21} />
              : <Eye size={21} />}
          </div>

          <div className="min-w-0 flex-1">

            <h2 className="text-sm font-bold">
              Privacy Mode
            </h2>

            <p className="app-muted mt-1 text-[11px]">
              Hide personal account information
            </p>

          </div>

          <button
            type="button"
            role="switch"
            aria-label="Privacy mode"
            aria-checked={privacyMode}
            onClick={() => {
              void feedback("click");

              togglePrivacyMode();
            }}
            className="relative h-7 w-12 shrink-0 rounded-full border"
            style={{
              background: privacyMode
                ? gold
                : dark
                  ? "#303136"
                  : "#dedfe4",

              borderColor: `${gold}30`,
            }}
          >
            <motion.span
              initial={false}
              animate={{
                x: privacyMode ? 22 : 2,
              }}
              transition={{
                duration:
                  animationsEnabled ? 0.18 : 0,
              }}
              className="absolute left-0 top-[3px] size-5 rounded-full"
              style={{
                background: privacyMode
                  ? "#08090b"
                  : "#ffffff",
              }}
            />
          </button>

        </section>

        {/* =================================
            19. EDITABLE PERSONAL DETAILS
        ================================= */}

        <section className="space-y-4">

          <SectionTitle
            icon={UserRound}
            title="Personal Details"
            description="View and manage your registered information."
            gold={gold}
          />

          <div
            className="rounded-[24px] border p-5 sm:p-6"
            style={cardStyle}
          >

            <div className="flex items-center justify-between gap-3">

              <div className="flex min-w-0 items-center gap-3">

                <div
                  className="flex size-11 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    background: `${gold}12`,
                    color: gold,
                  }}
                >
                  <UserRound size={21} />
                </div>

                <div className="min-w-0">

                  <p className="app-muted text-xs">
                    Full name
                  </p>

                  <p className="mt-1 break-words text-sm font-semibold">
                    {maskValue(
                      currentName,
                      privacyMode
                    )}
                  </p>

                </div>

              </div>

              {!editing && (
                <button
                  type="button"
                  disabled={
                    busy ||
                    privacyMode ||
                    !PROFILE_CONFIG.nameUpdateEnabled
                  }
                  onClick={startEditing}
                  className="flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold disabled:opacity-40"
                  style={buttonStyle}
                >
                  <Pencil size={14} />

                  Edit
                </button>
              )}

            </div>

            {editing && !privacyMode && (
              <form
                onSubmit={handleSave}
                className="mt-5 space-y-4 border-t pt-5"
                style={{
                  borderColor: `${gold}25`,
                }}
              >
                <label
                  htmlFor="profile-full-name"
                  className="block text-xs font-semibold"
                >
                  Enter your full name
                </label>

                <input
                  ref={inputRef}
                  id="profile-full-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  disabled={busy}
                  maxLength={
                    PROFILE_CONFIG.maximumNameLength
                  }
                  aria-invalid={
                    Boolean(
                      fullName &&
                      !nameValidation.valid
                    )
                  }
                  aria-describedby="profile-name-hint"
                  onChange={(event) => {
                    setFullName(
                      event.target.value
                    );

                    setMessage(null);
                  }}
                  className="app-input min-h-12 w-full rounded-xl px-4 text-sm"
                  placeholder="Your full name"
                />

                <p
                  id="profile-name-hint"
                  className="app-muted text-[11px]"
                >
                  {fullName && !nameValidation.valid
                    ? "Enter a valid name between 2 and 80 characters."
                    : "Use your actual full name."}
                </p>

                <div className="grid grid-cols-2 gap-3">

                  <button
                    type="button"
                    disabled={saving}
                    onClick={cancelEditing}
                    className="glass-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs font-semibold disabled:opacity-40"
                  >
                    <X size={17} />

                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={!canSave}
                    className="gold-button flex min-h-12 items-center justify-center gap-2 rounded-xl text-xs font-bold disabled:opacity-40"
                  >
                    {saving ? (
                      <LoaderCircle
                        size={17}
                        className={
                          animationsEnabled
                            ? "animate-spin"
                            : ""
                        }
                      />
                    ) : (
                      <Save size={17} />
                    )}

                    {saving
                      ? "Saving..."
                      : "Save Changes"}
                  </button>

                </div>

              </form>
            )}

            {!privacyMode && message && (
              <div className="mt-4">
                <StatusMessage message={message} />
              </div>
            )}

          </div>

          {/* REGISTERED EMAIL */}

          <InformationCard
            icon={Mail}
            label="Registered email address"
            value={maskValue(
              user?.email,
              privacyMode
            )}
            description="Email changes require a separate secure verification process."
            gold={gold}
            cardStyle={cardStyle}
          >
            <ShieldCheck
              size={19}
              className="shrink-0"
              style={{
                color:
                  "var(--app-rise,#16a34a)",
              }}
              aria-label="Email verified"
            />
          </InformationCard>

        </section>

        {/* =================================
            20. ADDITIONAL PROFILE FIELDS
        ================================= */}

        <section className="space-y-4">

          <SectionTitle
            icon={Globe2}
            title="Additional Information"
            description="Additional fields will be available after secure profile storage is configured."
            gold={gold}
          />

          <div className="grid gap-3 sm:grid-cols-2">

            {[
              {
                icon: Phone,
                label: "Phone number",
              },
              {
                icon: Globe2,
                label: "Country of residence",
              },
              {
                icon: MapPin,
                label: "Residential address",
              },
              {
                icon: Camera,
                label: "Profile photograph",
              },
            ].map((field) => (
              <InformationCard
                key={field.label}
                icon={field.icon}
                label={field.label}
                value="Not configured"
                description="Secure storage pending"
                gold={gold}
                cardStyle={cardStyle}
              >
                <LockKeyhole
                  size={16}
                  className="shrink-0"
                  style={{ color: gold }}
                  aria-label="Not available"
                />
              </InformationCard>
            ))}

          </div>

        </section>

        {/* =================================
            21. ACCOUNT INFORMATION
        ================================= */}

        <section className="space-y-4">

          <SectionTitle
            icon={Fingerprint}
            title="Account Information"
            description="Information retrieved from your authenticated account."
            gold={gold}
          />

          <div className="grid gap-3 sm:grid-cols-2">

            <InformationCard
              icon={Fingerprint}
              label="Account ID"
              value={
                privacyMode
                  ? "••••••••"
                  : maskAccountId(userId)
              }
              description="Unique account reference"
              gold={gold}
              cardStyle={cardStyle}
            />

            <InformationCard
              icon={CalendarDays}
              label="Account created"
              value={
                privacyMode
                  ? "••••••••"
                  : formatDate(user?.createdAt)
              }
              description="Original registration date"
              gold={gold}
              cardStyle={cardStyle}
            />

            <InformationCard
              icon={Clock3}
              label="Last sign-in date"
              value={
                privacyMode
                  ? "••••••••"
                  : formatDate(user?.lastSignInAt)
              }
              description="Last sign-in reported by the authentication service"
              gold={gold}
              cardStyle={cardStyle}
            />

            <InformationCard
              icon={ShieldCheck}
              label="Authentication status"
              value="Authenticated"
              description="Verified account session"
              gold={gold}
              cardStyle={cardStyle}
            />

          </div>

        </section>

        {/* =================================
            22. SECURITY INFORMATION
        ================================= */}

        <section
          className="rounded-[24px] border p-5"
          style={cardStyle}
        >
          <div className="flex items-start gap-3">

            <ShieldAlert
              size={24}
              className="shrink-0"
              style={{ color: gold }}
            />

            <div>

              <h2 className="text-sm font-bold">
                Account Security
              </h2>

              <p className="app-muted mt-2 text-xs leading-relaxed">
                Never share your password,
                verification codes or security
                credentials with anyone.
                Personal information changes do
                not automatically update legal
                identity or financial records.
              </p>

              <Link
                href="/privacy"
                className="mt-3 inline-block text-xs font-semibold"
                style={{ color: gold }}
              >
                View Privacy Policy
              </Link>

            </div>

          </div>
        </section>

        {/* =================================
            23. RETURN TO PROFILE
        ================================= */}

        <Link
          href="/profile"
          onClick={() => {
            void feedback("navigation");
          }}
          className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold"
        >
          <ArrowLeft size={17} />

          Back to Profile
        </Link>

        <p className="app-muted pb-2 text-center text-[10px]">
          SPL Tradex Pro · Personal Information
          V{PROFILE_CONFIG.version}
        </p>

      </motion.main>
    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED PERSONAL INFORMATION V1.0
// ==========================================

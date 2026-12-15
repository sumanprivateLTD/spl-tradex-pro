
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED IDENTITY VERIFICATION CENTER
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
  AnimatePresence,
} from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  Fingerprint,
  ShieldCheck,
  ShieldAlert,
  UserRound,
  Mail,
  IdCard,
  ScanFace,
  MapPin,
  FileText,
  ClipboardCheck,
  LockKeyhole,
  CheckCircle2,
  Clock3,
  ChevronRight,
  ChevronDown,
  AlertCircle,
  Info,
  Globe,
  RefreshCw,
  LoaderCircle,
  Eye,
  EyeOff,
  History,
  Database,
  Camera,
  CircleHelp,
  ChartCandlestick,
} from "lucide-react";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. VERIFICATION CONFIGURATION
// ==========================================

const KYC_CONFIG = Object.freeze({
  version: "1.0",

  applicationName: "SPL Tradex Pro",

  identityProviderReady: false,

  secureDatabaseReady: false,

  secureStorageReady: false,

  legalComplianceReady: false,

  personalDetailsReady: false,

  documentVerificationReady: false,

  livenessVerificationReady: false,

  addressVerificationReady: false,

  applicationSubmissionReady: false,

  verificationHistoryReady: false,

  realFinancialServicesEnabled: false,
});

// ==========================================
// 02. VERIFICATION STATUS DEFINITIONS
// ==========================================

const VERIFICATION_STATUS = Object.freeze({
  UNAVAILABLE: "unavailable",

  NOT_STARTED: "not_started",

  PENDING: "pending",

  UNDER_REVIEW: "under_review",

  ACTION_REQUIRED: "action_required",

  VERIFIED: "verified",

  REJECTED: "rejected",

  EXPIRED: "expired",
});

const STATUS_DETAILS = Object.freeze({
  unavailable: {
    label: "Unavailable",
    color: "#94a3b8",
    icon: LockKeyhole,
  },

  not_started: {
    label: "Not started",
    color: "#94a3b8",
    icon: Clock3,
  },

  pending: {
    label: "Pending",
    color: "#d97706",
    icon: Clock3,
  },

  under_review: {
    label: "Under review",
    color: "#d97706",
    icon: ClipboardCheck,
  },

  action_required: {
    label: "Action required",
    color: "#d97706",
    icon: AlertCircle,
  },

  verified: {
    label: "Verified",
    color: "#16a34a",
    icon: CheckCircle2,
  },

  rejected: {
    label: "Rejected",
    color: "#dc2626",
    icon: ShieldAlert,
  },

  expired: {
    label: "Expired",
    color: "#dc2626",
    icon: Clock3,
  },
});

// ==========================================
// 03. VERIFICATION STEP DIRECTORY
// ==========================================

const VERIFICATION_STEPS = [
  {
    id: "personal",

    number: "01",

    icon: UserRound,

    title: "Legal Personal Information",

    description:
      "Verify your legal name, date of birth and required personal details.",

    details:
      "Legal identity information will be collected through an approved verification workflow.",

    status:
      VERIFICATION_STATUS.UNAVAILABLE,
  },

  {
    id: "document",

    number: "02",

    icon: IdCard,

    title: "Identity Document",

    description:
      "Verify an eligible government-issued identity document.",

    details:
      "Supported documents will depend on your jurisdiction and the verification provider.",

    status:
      VERIFICATION_STATUS.UNAVAILABLE,
  },

  {
    id: "liveness",

    number: "03",

    icon: ScanFace,

    title: "Selfie & Liveness Verification",

    description:
      "Complete secure facial and liveness verification when required.",

    details:
      "Camera access and biometric processing are disabled until an approved provider is integrated.",

    status:
      VERIFICATION_STATUS.UNAVAILABLE,
  },

  {
    id: "address",

    number: "04",

    icon: MapPin,

    title: "Residential Address",

    description:
      "Verify your residential address and eligible proof of address.",

    details:
      "Address verification requirements will depend on applicable regulations.",

    status:
      VERIFICATION_STATUS.UNAVAILABLE,
  },

  {
    id: "review",

    number: "05",

    icon: ClipboardCheck,

    title: "Application Review",

    description:
      "Submit your completed verification application for authorized review.",

    details:
      "Application submission and verification decisions require a secure backend and authorized verification service.",

    status:
      VERIFICATION_STATUS.UNAVAILABLE,
  },
];

// ==========================================
// 04. FREQUENTLY ASKED QUESTIONS
// ==========================================

const VERIFICATION_FAQS = [
  {
    id: "what",

    question:
      "What is identity verification?",

    answer:
      "Identity verification, also known as KYC, is a process used to establish a customer's identity and meet applicable compliance requirements.",
  },

  {
    id: "email",

    question:
      "Is email verification the same as KYC?",

    answer:
      "No. Email verification confirms access to your registered email address. KYC is a separate process used to establish your legal identity.",
  },

  {
    id: "documents",

    question:
      "Which documents will be accepted?",

    answer:
      "Accepted documents will be determined by your jurisdiction, applicable regulations and the approved verification provider. Document collection is not currently available.",
  },

  {
    id: "duration",

    question:
      "How long does verification take?",

    answer:
      "Processing times depend on the verification provider, document quality and any additional compliance reviews. No processing time is currently guaranteed.",
  },

  {
    id: "security",

    question:
      "How will my information be protected?",

    answer:
      "Before document collection is enabled, the platform requires restricted access, secure storage, appropriate retention policies and authorized verification infrastructure.",
  },

  {
    id: "financial",

    question:
      "Can I deposit or trade after verification?",

    answer:
      "Identity verification alone does not activate financial services. Deposits, withdrawals and real trading require separate regulatory, operational and security approvals.",
  },
];

// ==========================================
// 05. SAFE DISPLAY UTILITIES
// ==========================================

function maskEmail(value) {
  const email = String(value || "");

  const separator =
    email.lastIndexOf("@");

  if (separator <= 0) {
    return "Unavailable";
  }

  return (
    email.slice(0, 1) +
    "••••" +
    email.slice(separator)
  );
}

function shortenAccountId(value) {
  const id = String(value || "");

  if (!id) {
    return "Unavailable";
  }

  if (id.length <= 12) {
    return id;
  }

  return (
    id.slice(0, 8) +
    "…" +
    id.slice(-4)
  );
}

// ==========================================
// 06. PREMIUM STATUS BADGE
// ==========================================

function VerificationBadge({
  status,
}) {
  const details =
    STATUS_DETAILS[status] ||
    STATUS_DETAILS.unavailable;

  const Icon = details.icon;

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold"
      style={{
        color: details.color,

        background:
          `${details.color}10`,

        borderColor:
          `${details.color}30`,
      }}
    >
      <Icon
        size={12}
        aria-hidden="true"
      />

      {details.label}

    </span>
  );
}

// ==========================================
// 07. PREMIUM BACKGROUND
// ==========================================

function VerificationBackground({
  gold,
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div
        className="absolute -right-32 -top-32 size-[400px] rounded-full blur-[130px]"
        style={{
          background: `${gold}13`,
        }}
      />

      <div
        className="absolute -left-32 top-[500px] size-[320px] rounded-full blur-[120px]"
        style={{
          background: `${gold}09`,
        }}
      />

    </div>
  );
}

// ==========================================
// 08. PREMIUM INFORMATION MESSAGE
// ==========================================

function InformationMessage({
  icon: Icon = Info,
  title,
  children,
  color,
}) {
  return (
    <div
      className="flex items-start gap-3 rounded-2xl border p-4"
      style={{
        background: `${color}09`,

        borderColor: `${color}30`,
      }}
    >
      <Icon
        size={22}
        className="mt-0.5 shrink-0"
        style={{ color }}
        aria-hidden="true"
      />

      <div className="min-w-0 flex-1">

        <h3
          className="text-sm font-semibold"
          style={{ color }}
        >
          {title}
        </h3>

        <p className="app-muted mt-2 text-xs leading-relaxed">
          {children}
        </p>

      </div>

    </div>
  );
}

// ==========================================
// 09. SECTION HEADER
// ==========================================

function SectionHeader({
  icon: Icon,
  title,
  description,
  gold,
}) {
  return (
    <div className="flex items-start gap-3">

      <div
        className="flex size-11 shrink-0 items-center justify-center rounded-xl border"
        style={{
          background: `${gold}10`,

          borderColor: `${gold}25`,

          color: gold,
        }}
      >
        <Icon
          size={22}
          aria-hidden="true"
        />
      </div>

      <div className="min-w-0">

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
// 10. VERIFICATION STEP CARD
// ==========================================

function VerificationStepCard({
  step,
  expanded,
  onToggle,
  gold,
  cardStyle,
  animationsEnabled,
}) {
  const Icon = step.icon;

  const detailsId =
    `verification-details-${step.id}`;

  return (
    <motion.div
      layout={
        animationsEnabled
          ? true
          : false
      }
      className="overflow-hidden rounded-[22px] border"
      style={cardStyle}
    >

      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={detailsId}
        onClick={onToggle}
        className="flex w-full items-start gap-3 p-4 text-left sm:p-5"
      >

        <div
          className="flex size-12 shrink-0 items-center justify-center rounded-2xl border"
          style={{
            background: `${gold}12`,

            borderColor: `${gold}30`,

            color: gold,
          }}
        >
          <Icon
            size={24}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </div>

        <div className="min-w-0 flex-1">

          <p
            className="text-[10px] font-semibold tracking-widest"
            style={{ color: gold }}
          >
            STEP {step.number}
          </p>

          <h3 className="mt-1 text-sm font-bold sm:text-base">
            {step.title}
          </h3>

          <p className="app-muted mt-2 text-[11px] leading-relaxed">
            {step.description}
          </p>

          <div className="mt-3">
            <VerificationBadge
              status={step.status}
            />
          </div>

        </div>

        <motion.div
          initial={false}
          animate={{
            rotate: expanded ? 180 : 0,
          }}
          transition={{
            duration:
              animationsEnabled ? 0.2 : 0,
          }}
          className="shrink-0"
          style={{ color: gold }}
        >
          <ChevronDown size={19} />
        </motion.div>

      </button>

      <div
        id={detailsId}
        hidden={!expanded}
      >
        <AnimatePresence initial={false}>

          {expanded && (
            <motion.div
              initial={
                animationsEnabled
                  ? { opacity: 0 }
                  : false
              }
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                duration:
                  animationsEnabled ? 0.2 : 0,
              }}
              className="space-y-3 border-t p-4 sm:p-5"
              style={{
                borderColor: `${gold}25`,
              }}
            >

              <p className="app-muted text-xs leading-relaxed">
                {step.details}
              </p>

              <div
                className="flex items-center gap-2 rounded-xl border p-3"
                style={{
                  background: `${gold}08`,

                  borderColor: `${gold}20`,
                }}
              >
                <LockKeyhole
                  size={16}
                  style={{ color: gold }}
                />

                <p className="app-muted text-[11px]">
                  Secure verification service
                  is not configured.
                </p>

              </div>

            </motion.div>
          )}

        </AnimatePresence>
      </div>

    </motion.div>
  );
}

// ==========================================
// 11. SECURITY INFORMATION CARD
// ==========================================

function SecurityInformationCard({
  icon: Icon,
  title,
  description,
  gold,
  cardStyle,
}) {
  return (
    <div
      className="min-w-0 rounded-2xl border p-4"
      style={cardStyle}
    >
      <Icon
        size={23}
        style={{ color: gold }}
        aria-hidden="true"
      />

      <h3 className="mt-3 text-sm font-semibold">
        {title}
      </h3>

      <p className="app-muted mt-2 text-[11px] leading-relaxed">
        {description}
      </p>

    </div>
  );
}

// ==========================================
// 12. FAQ CARD
// ==========================================

function FAQCard({
  item,
  expanded,
  onToggle,
  gold,
  cardStyle,
}) {
  const detailsId =
    `kyc-faq-${item.id}`;

  return (
    <div
      className="overflow-hidden rounded-2xl border"
      style={cardStyle}
    >

      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={detailsId}
        onClick={onToggle}
        className="flex w-full items-center gap-3 p-4 text-left"
      >

        <CircleHelp
          size={19}
          className="shrink-0"
          style={{ color: gold }}
        />

        <span className="flex-1 text-xs font-semibold leading-relaxed sm:text-sm">
          {item.question}
        </span>

        <ChevronDown
          size={18}
          className={
            expanded
              ? "shrink-0 rotate-180"
              : "shrink-0"
          }
          style={{ color: gold }}
        />

      </button>

      <div
        id={detailsId}
        hidden={!expanded}
        className="border-t px-4 py-4"
        style={{
          borderColor: `${gold}20`,
        }}
      >
        <p className="app-muted text-xs leading-relaxed">
          {item.answer}
        </p>
      </div>

    </div>
  );
}

// ==========================================
// 13. MAIN IDENTITY VERIFICATION PAGE
// ==========================================

export default function IdentityVerificationPage() {
  const auth = useAuth();

  const {
    preferences,

    animationsEnabled,

    togglePrivacyMode,

    feedback,
  } = useAppPreferences();

  // ========================================
  // 14. LOCAL PAGE STATE
  // ========================================

  const [expandedStep, setExpandedStep] =
    useState(null);

  const [expandedFaq, setExpandedFaq] =
    useState(null);

  const [refreshing, setRefreshing] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const mounted = useRef(false);

  const operationLock = useRef(false);

  const accountRef = useRef(auth.userId);

  // ========================================
  // 15. PREMIUM THEME CONFIGURATION
  // ========================================

  const dark =
    preferences.theme === "dark";

  const privacyMode =
    preferences.privacyMode;

  const gold = dark
    ? "#efc872"
    : "#94651d";

  const cardStyle = {
    background: dark
      ? "#191a1d"
      : "#ffffff",

    borderColor: `${gold}28`,

    boxShadow: dark
      ? "0 8px 30px rgba(0,0,0,0.18)"
      : "0 8px 30px rgba(148,101,29,0.05)",
  };

  // ========================================
  // 16. VERIFIED ACCOUNT PROTECTION
  // ========================================

  const accountVerified = Boolean(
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

  const busy = Boolean(
    refreshing ||
    auth.isBusy ||
    auth.isVerifying
  );

  const verificationStatus =
    VERIFICATION_STATUS.UNAVAILABLE;

  const accountName = privacyMode
    ? "Private account"
    : auth.displayName || "Account holder";

  const accountEmail = privacyMode
    ? "••••••••"
    : maskEmail(auth.user?.email);

  const accountId = privacyMode
    ? "••••••••"
    : shortenAccountId(auth.userId);

  // ========================================
  // 17. COMPONENT LIFECYCLE
  // ========================================

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    accountRef.current = auth.userId;

    setExpandedStep(null);

    setExpandedFaq(null);

    setMessage("");
  }, [auth.userId]);

  useEffect(() => {
    if (privacyMode) {
      setMessage("");
    }
  }, [privacyMode]);

  // ========================================
  // 18. REFRESH AUTHENTICATED ACCOUNT
  // ========================================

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

    setMessage("");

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
        setMessage(
          "Unable to refresh your account. Please try again."
        );

        void feedback("error");
      }

    } catch {
      if (
        mounted.current &&
        accountRef.current === requestedUserId
      ) {
        setMessage(
          "Account refresh could not be completed."
        );

        void feedback("error");
      }

    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setRefreshing(false);
      }
    }
  }

  // ========================================
  // 19. VERIFICATION CARD INTERACTION
  // ========================================

  function toggleStep(stepId) {
    void feedback("click");

    setExpandedStep((current) =>
      current === stepId
        ? null
        : stepId
    );
  }

  function toggleFaq(faqId) {
    void feedback("click");

    setExpandedFaq((current) =>
      current === faqId
        ? null
        : faqId
    );
  }

  // ========================================
  // 20. PROTECTED LOADING SCREEN
  // ========================================

  if (
    !auth.ready ||
    auth.isInitializing
  ) {
    return (
      <main className="app-page flex min-h-[60dvh] items-center justify-center p-5">

        <section
          role="status"
          className="w-full max-w-sm space-y-4 rounded-[28px] border p-7 text-center"
          style={cardStyle}
        >

          <Fingerprint
            size={45}
            className="mx-auto"
            style={{ color: gold }}
          />

          <LoaderCircle
            size={24}
            className="mx-auto motion-safe:animate-spin"
            style={{ color: gold }}
          />

          <h1 className="text-lg font-bold">
            Identity Verification
          </h1>

          <p className="app-muted text-xs">
            Verifying your account session...
          </p>

        </section>

      </main>
    );
  }

  // ========================================
  // 21. UNVERIFIED ACCOUNT FALLBACK
  // ========================================

  if (!accountVerified) {
    return (
      <main className="app-page mx-auto max-w-lg px-4 py-10">

        <section
          className="space-y-5 rounded-[28px] border p-6 text-center"
          style={cardStyle}
        >

          <ShieldAlert
            size={44}
            className="mx-auto"
            style={{ color: gold }}
          />

          <h1 className="text-xl font-bold">
            Account verification required
          </h1>

          <p className="app-muted text-xs leading-relaxed">
            A verified account session is
            required to access the identity
            verification center.
          </p>

          <button
            type="button"
            disabled={
              busy ||
              !auth.online ||
              !auth.configured
            }
            onClick={handleRefresh}
            className="gold-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl disabled:opacity-40"
          >
            <RefreshCw size={18} />

            Refresh account status

          </button>

          {message && (
            <p
              role="alert"
              className="text-xs text-red-500"
            >
              {message}
            </p>
          )}

          <Link
            href="/profile"
            className="glass-button flex min-h-12 items-center justify-center rounded-xl text-sm"
          >
            Return to Profile
          </Link>

        </section>

      </main>
    );
  }

  // ========================================
  // 22. MAIN PREMIUM VERIFICATION INTERFACE
  // ========================================

  return (
    <MotionConfig
      reducedMotion={
        animationsEnabled
          ? "user"
          : "always"
      }
    >

      <main className="app-page relative isolate min-h-[75vh] overflow-hidden px-4 pb-10 pt-5 sm:px-6">

        <VerificationBackground
          gold={gold}
        />

        <motion.div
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
          className="relative z-10 mx-auto w-full max-w-5xl space-y-7"
        >

          {/* ==============================
              23. PREMIUM PAGE HEADER
          ============================== */}

          <header className="flex items-center justify-between gap-3">

            <div className="flex min-w-0 items-center gap-3">

              <Link
                href="/profile"
                aria-label="Return to Profile"
                onClick={() => {
                  void feedback("navigation");
                }}
                className="glass-button flex size-11 shrink-0 items-center justify-center rounded-xl"
                style={{ color: gold }}
              >
                <ArrowLeft size={21} />
              </Link>

              <div className="min-w-0">

                <h1 className="text-lg font-bold sm:text-2xl">
                  Identity Verification
                </h1>

                <p className="app-muted mt-1 text-[11px]">
                  KYC & Compliance Center
                </p>

              </div>

            </div>

            <button
              type="button"
              aria-label="Refresh account information"
              disabled={
                busy ||
                !auth.online
              }
              onClick={handleRefresh}
              className="glass-button flex size-11 shrink-0 items-center justify-center rounded-xl disabled:opacity-40"
              style={{ color: gold }}
            >
              <RefreshCw
                size={19}
                className={
                  refreshing &&
                  animationsEnabled
                    ? "animate-spin"
                    : ""
                }
              />
            </button>

          </header>

          {/* ==============================
              24. CONNECTION INFORMATION
          ============================== */}

          {!auth.online && (
            <InformationMessage
              icon={AlertCircle}
              title="Network unavailable"
              color="#dc2626"
            >
              Account information may not
              refresh until your internet
              connection is restored.
            </InformationMessage>
          )}

          {message && (
            <div role="alert">
              <InformationMessage
                icon={AlertCircle}
                title="Account refresh"
                color="#dc2626"
              >
                {message}
              </InformationMessage>
            </div>
          )}

          {/* ==============================
              25. PREMIUM KYC STATUS CARD
          ============================== */}

          <section
            className="relative overflow-hidden rounded-[30px] border p-5 sm:p-8"
            style={{
              ...cardStyle,

              background: dark
                ? "linear-gradient(145deg,#282218,#191a1d 55%,#111214)"
                : "linear-gradient(145deg,#fff7e2,#ffffff 60%,#f7f8fa)",
            }}
          >

            <div
              aria-hidden="true"
              className="absolute left-10 right-10 top-0 h-px"
              style={{
                background:
                  "linear-gradient(90deg,transparent,#d4af37,transparent)",
              }}
            />

            <div
              aria-hidden="true"
              className="absolute -right-16 -top-16 size-56 rounded-full blur-[70px]"
              style={{
                background: `${gold}18`,
              }}
            />

            <div className="relative space-y-6">

              <div className="flex items-center justify-between gap-3">

                <div className="flex items-center gap-2">

                  <ChartCandlestick
                    size={19}
                    style={{ color: gold }}
                  />

                  <p
                    className="text-[10px] font-bold tracking-[0.15em]"
                    style={{ color: gold }}
                  >
                    SPL TRADEX PRO
                  </p>

                </div>

                <ShieldCheck
                  size={23}
                  style={{ color: gold }}
                />

              </div>

              <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">

                <div
                  className="flex size-24 shrink-0 items-center justify-center rounded-[28px] border"
                  style={{
                    background:
                      "linear-gradient(145deg,#fff0b5,#d4af37,#94651d)",

                    borderColor: "#e8c878",

                    color: "#17130b",

                    boxShadow:
                      "0 10px 35px rgba(212,175,55,0.22)",
                  }}
                >
                  <Fingerprint
                    size={49}
                    strokeWidth={1.6}
                  />
                </div>

                <div className="min-w-0 flex-1">

                  <p
                    className="text-[10px] font-semibold uppercase tracking-widest"
                    style={{ color: gold }}
                  >
                    Identity status
                  </p>

                  <h2 className="mt-2 text-xl font-bold sm:text-2xl">
                    Verification Unavailable
                  </h2>

                  <p className="app-muted mt-2 text-xs leading-relaxed">
                    Identity verification services
                    are not configured yet.
                  </p>

                  <div className="mt-3">

                    <VerificationBadge
                      status={verificationStatus}
                    />

                  </div>

                </div>

              </div>

              <div
                className="space-y-3 rounded-2xl border p-4"
                style={{
                  background: `${gold}08`,

                  borderColor: `${gold}25`,
                }}
              >

                <div className="flex items-center justify-between gap-3">

                  <p className="text-xs font-semibold">
                    Verification progress
                  </p>

                  <p className="app-muted text-xs">
                    Not available
                  </p>

                </div>

                <div
                  className="grid grid-cols-5 gap-2"
                  aria-label="Verification progress is unavailable"
                >

                  {VERIFICATION_STEPS.map(
                    (step) => (
                      <div
                        key={step.id}
                        className="h-2 rounded-full"
                        style={{
                          background:
                            dark
                              ? "#37383c"
                              : "#e4e4e7",
                        }}
                      />
                    )
                  )}

                </div>

                <p className="app-muted text-[10px] leading-relaxed">
                  Progress will appear after
                  an actual verification
                  application is available.
                </p>

              </div>

              <button
                type="button"
                disabled
                className="gold-button flex min-h-13 w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold opacity-50"
              >
                <LockKeyhole size={18} />

                Start Verification

                <ArrowRight size={17} />

              </button>

              <p className="app-muted text-center text-[11px]">
                Verification service integration pending
              </p>

            </div>

          </section>

          {/* ==============================
              26. VERIFIED ACCOUNT INFORMATION
          ============================== */}

          <section
            className="space-y-4 rounded-[24px] border p-5"
            style={cardStyle}
          >

            <div className="flex items-center justify-between gap-3">

              <div className="flex items-center gap-3">

                <ShieldCheck
                  size={24}
                  style={{ color: gold }}
                />

                <h2 className="text-sm font-bold">
                  Account Information
                </h2>

              </div>

              <button
                type="button"
                aria-label="Toggle privacy mode"
                aria-pressed={privacyMode}
                onClick={() => {
                  togglePrivacyMode();

                  void feedback("click");
                }}
                className="glass-button flex size-10 items-center justify-center rounded-xl"
                style={{ color: gold }}
              >
                {privacyMode ? (
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}
              </button>

            </div>

            <div
              className="grid gap-4 border-t pt-4 sm:grid-cols-2"
              style={{
                borderColor: `${gold}20`,
              }}
            >

              <div className="flex items-start gap-3">

                <UserRound
                  size={19}
                  className="shrink-0"
                  style={{ color: gold }}
                />

                <div className="min-w-0">

                  <p className="app-muted text-[11px]">
                    Registered name
                  </p>

                  <p className="mt-1 break-words text-sm font-semibold">
                    {accountName}
                  </p>

                </div>

              </div>

              <div className="flex items-start gap-3">

                <Mail
                  size={19}
                  className="shrink-0"
                  style={{ color: gold }}
                />

                <div className="min-w-0">

                  <p className="app-muted text-[11px]">
                    Registered email
                  </p>

                  <p className="mt-1 break-all text-sm font-semibold">
                    {accountEmail}
                  </p>

                </div>

              </div>

              <div className="flex items-start gap-3">

                <Fingerprint
                  size={19}
                  className="shrink-0"
                  style={{ color: gold }}
                />

                <div className="min-w-0">

                  <p className="app-muted text-[11px]">
                    Account ID
                  </p>

                  <p className="mt-1 break-all font-mono text-xs font-semibold">
                    {accountId}
                  </p>

                </div>

              </div>

              <div className="flex items-start gap-3">

                <CheckCircle2
                  size={19}
                  className="shrink-0 text-emerald-500"
                />

                <div>

                  <p className="app-muted text-[11px]">
                    Email verification
                  </p>

                  <p className="mt-1 text-sm font-semibold text-emerald-500">
                    Verified
                  </p>

                </div>

              </div>

            </div>

            <Link
              href="/profile/personal-information"
              onClick={() => {
                void feedback("navigation");
              }}
              className="glass-button flex min-h-11 items-center justify-between gap-3 rounded-xl px-4 text-xs font-semibold"
              style={{ color: gold }}
            >
              View Personal Information

              <ChevronRight size={17} />

            </Link>

          </section>

          {/* ==============================
              27. IMPORTANT COMPLIANCE NOTICE
          ============================== */}

          <InformationMessage
            icon={ShieldAlert}
            title="Identity verification is separate"
            color={gold}
          >
            Your email address has been verified,
            but your legal identity has not been
            established by this platform.
            Real-money financial services remain
            disabled.
          </InformationMessage>

          {/* ==============================
              28. VERIFICATION STEPS
          ============================== */}

          <section className="space-y-4">

            <SectionHeader
              icon={ClipboardCheck}
              title="Verification Requirements"
              description="Explore the planned identity verification process."
              gold={gold}
            />

            {VERIFICATION_STEPS.map(
              (step) => (
                <VerificationStepCard
                  key={step.id}
                  step={step}
                  expanded={
                    expandedStep === step.id
                  }
                  onToggle={() => {
                    toggleStep(step.id);
                  }}
                  gold={gold}
                  cardStyle={cardStyle}
                  animationsEnabled={
                    animationsEnabled
                  }
                />
              )
            )}

          </section>

          {/* ==============================
              29. DOCUMENT INFORMATION
          ============================== */}

          <section className="space-y-4">

            <SectionHeader
              icon={FileText}
              title="Document Requirements"
              description="Potential document categories, subject to provider and jurisdiction requirements."
              gold={gold}
            />

            <div className="grid grid-cols-2 gap-3">

              {[
                {
                  icon: IdCard,

                  title: "Identity document",

                  description:
                    "Eligible government-issued identification.",
                },

                {
                  icon: Globe,

                  title: "Passport",

                  description:
                    "Where supported by the verification provider.",
                },

                {
                  icon: MapPin,

                  title: "Proof of address",

                  description:
                    "Eligible residential address evidence.",
                },

                {
                  icon: Camera,

                  title: "Live verification",

                  description:
                    "Selfie or liveness check where required.",
                },
              ].map((item) => (
                <SecurityInformationCard
                  key={item.title}
                  icon={item.icon}
                  title={item.title}
                  description={item.description}
                  gold={gold}
                  cardStyle={cardStyle}
                />
              ))}

            </div>

            <InformationMessage
              icon={LockKeyhole}
              title="Document collection disabled"
              color={gold}
            >
              Do not send identity documents,
              identification numbers or selfies
              through email, chat or unofficial
              channels. This page does not
              collect documents or biometric data.
            </InformationMessage>

          </section>

          {/* ==============================
              30. VERIFICATION HISTORY
          ============================== */}

          <section className="space-y-4">

            <SectionHeader
              icon={History}
              title="Verification History"
              description="Application records and verification decisions."
              gold={gold}
            />

            <div
              className="space-y-4 rounded-[24px] border p-7 text-center"
              style={cardStyle}
            >

              <div
                className="mx-auto flex size-16 items-center justify-center rounded-2xl"
                style={{
                  background: `${gold}12`,

                  color: gold,
                }}
              >
                <History size={31} />
              </div>

              <h3 className="text-sm font-bold">
                Verification history unavailable
              </h3>

              <p className="app-muted mx-auto max-w-sm text-xs leading-relaxed">
                Verification records will become
                available after secure application
                storage and verification services
                are integrated.
              </p>

            </div>

          </section>

          {/* ==============================
              31. SECURITY & DATA PROTECTION
          ============================== */}

          <section className="space-y-4">

            <SectionHeader
              icon={ShieldCheck}
              title="Security & Data Protection"
              description="Required safeguards before identity collection can begin."
              gold={gold}
            />

            <div className="grid grid-cols-2 gap-3">

              <SecurityInformationCard
                icon={LockKeyhole}
                title="Restricted access"
                description="Identity records require authorized access and account-level permissions."
                gold={gold}
                cardStyle={cardStyle}
              />

              <SecurityInformationCard
                icon={Database}
                title="Secure storage"
                description="Private document storage and database access policies are required."
                gold={gold}
                cardStyle={cardStyle}
              />

              <SecurityInformationCard
                icon={ShieldCheck}
                title="Authorized review"
                description="Verification decisions require an approved service and authorized reviewers."
                gold={gold}
                cardStyle={cardStyle}
              />

              <SecurityInformationCard
                icon={EyeOff}
                title="Data minimization"
                description="Collect only information necessary for applicable verification requirements."
                gold={gold}
                cardStyle={cardStyle}
              />

            </div>

          </section>

          {/* ==============================
              32. FREQUENTLY ASKED QUESTIONS
          ============================== */}

          <section className="space-y-4">

            <SectionHeader
              icon={CircleHelp}
              title="Frequently Asked Questions"
              description="Learn about identity verification and account eligibility."
              gold={gold}
            />

            {VERIFICATION_FAQS.map(
              (item) => (
                <FAQCard
                  key={item.id}
                  item={item}
                  expanded={
                    expandedFaq === item.id
                  }
                  onToggle={() => {
                    toggleFaq(item.id);
                  }}
                  gold={gold}
                  cardStyle={cardStyle}
                />
              )
            )}

          </section>

          {/* ==============================
              33. LEGAL INFORMATION
          ============================== */}

          <section
            className="space-y-4 rounded-[24px] border p-5"
            style={cardStyle}
          >

            <div className="flex items-start gap-3">

              <FileText
                size={23}
                className="shrink-0"
                style={{ color: gold }}
              />

              <div>

                <h2 className="text-sm font-bold">
                  Legal & Compliance
                </h2>

                <p className="app-muted mt-2 text-xs leading-relaxed">
                  Identity verification and
                  financial service eligibility
                  are subject to applicable
                  regulations and platform
                  requirements.
                </p>

              </div>

            </div>

            <div className="grid grid-cols-2 gap-3">

              <Link
                href="/terms"
                className="glass-button flex min-h-12 items-center justify-center rounded-xl px-3 text-center text-xs font-semibold"
              >
                Terms & Conditions
              </Link>

              <Link
                href="/privacy"
                className="glass-button flex min-h-12 items-center justify-center rounded-xl px-3 text-center text-xs font-semibold"
              >
                Privacy Policy
              </Link>

            </div>

          </section>

          {/* ==============================
              34. RETURN TO PROFILE
          ============================== */}

          <Link
            href="/profile"
            onClick={() => {
              void feedback("navigation");
            }}
            className="glass-button flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold"
          >
            <ArrowLeft size={18} />

            Back to Profile

          </Link>

          {/* ==============================
              35. PREMIUM FOOTER
          ============================== */}

          <footer className="space-y-3 pb-6 pt-4 text-center">

            <Fingerprint
              size={28}
              className="mx-auto"
              style={{ color: gold }}
            />

            <p
              className="text-[11px] font-bold tracking-[0.18em]"
              style={{ color: gold }}
            >
              SPL TRADEX PRO
            </p>

            <p className="app-muted text-[10px]">
              Identity Verification & Compliance Center
            </p>

            <p className="app-muted text-[10px]">
              Verification V{KYC_CONFIG.version}
            </p>

          </footer>

        </motion.div>

      </main>

    </MotionConfig>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED IDENTITY VERIFICATION CENTER
// VERSION 1.0
// ==========================================

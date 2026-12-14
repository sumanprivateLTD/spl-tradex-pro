
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED PREMIUM NOTIFICATION TOAST
// VERSION 1.0
// ==========================================

import {
  useEffect,
  useState,
} from "react";

import { createPortal } from "react-dom";

import Link from "next/link";

import {
  motion,
  AnimatePresence,
  MotionConfig,
} from "motion/react";

import {
  Bell,
  BellRing,
  ChartCandlestick,
  ArrowLeftRight,
  Wallet,
  ChartPie,
  ShieldCheck,
  Settings,
  AlertTriangle,
  LockKeyhole,
  ChevronRight,
  X,
} from "lucide-react";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import {
  useNotificationToasts,
  NOTIFICATION_CONTEXT_CONFIG,
} from "@/context/NotificationContext";

// ==========================================
// 01. PREMIUM TOAST CONFIGURATION
// ==========================================

export const TOAST_UI_CONFIG =
  Object.freeze({
    version: 1,

    duration:
      NOTIFICATION_CONTEXT_CONFIG
        .toastDurationMs,

    maximumVisible:
      NOTIFICATION_CONTEXT_CONFIG
        .maximumToasts,

    desktopWidth: 420,

    mobileSpacing: 12,

    desktopSpacing: 24,

    spring: {
      type: "spring",

      stiffness: 320,

      damping: 30,

      mass: 0.8,
    },
  });

// ==========================================
// 02. CATEGORY DESIGN SYSTEM
// ==========================================

const CATEGORY_STYLES = {
  market: {
    icon: ChartCandlestick,

    label: "Market alert",

    color: "var(--app-accent)",
  },

  trading: {
    icon: ArrowLeftRight,

    label: "Paper trading",

    color: "var(--app-rise)",
  },

  wallet: {
    icon: Wallet,

    label: "Demo wallet",

    color: "var(--app-rise)",
  },

  portfolio: {
    icon: ChartPie,

    label: "Portfolio",

    color: "var(--app-info)",
  },

  security: {
    icon: ShieldCheck,

    label: "Security notice",

    color: "var(--app-warning)",
  },

  system: {
    icon: Settings,

    label: "System",

    color: "var(--app-accent)",
  },
};

const DEFAULT_CATEGORY = {
  icon: Bell,

  label: "Notification",

  color: "var(--app-accent)",
};

// ==========================================
// 03. PRIORITY DESIGN SYSTEM
// ==========================================

const PRIORITY_STYLES = {
  low: {
    label: "Low",

    color: "var(--app-muted)",
  },

  normal: {
    label: "Normal",

    color: "var(--app-accent)",
  },

  high: {
    label: "High priority",

    color: "var(--app-warning)",
  },

  critical: {
    label: "Critical",

    color: "var(--app-fall)",
  },
};

// ==========================================
// 04. MODE LABELS
// ==========================================

const MODE_LABELS = {
  sample: "Sample data",

  paper: "Paper trading",

  demo: "Demo event",

  local: "Local notice",
};

// ==========================================
// 05. TOAST APPEARANCE
// ==========================================

function getToastAppearance(notification) {
  const category =
    CATEGORY_STYLES[notification.category] ??
    DEFAULT_CATEGORY;

  const priority =
    PRIORITY_STYLES[notification.priority] ??
    PRIORITY_STYLES.normal;

  const isCritical =
    notification.priority === "critical";

  const isHigh =
    notification.priority === "high";

  const Icon =
    notification.masked
      ? LockKeyhole
      : isCritical
        ? AlertTriangle
        : category.icon;

  return {
    Icon,

    categoryLabel: category.label,

    priorityLabel: priority.label,

    color:
      isCritical || isHigh
        ? priority.color
        : category.color,

    isCritical,

    isHigh,
  };
}

// ==========================================
// 06. PREMIUM TOAST ANIMATIONS
// ==========================================

function getToastAnimations(enabled) {
  if (!enabled) {
    return {
      initial: false,

      animate: {
        opacity: 1,
      },

      exit: {
        opacity: 0,
      },

      transition: {
        duration: 0,
      },
    };
  }

  return {
    initial: {
      opacity: 0,

      y: -18,

      scale: 0.96,
    },

    animate: {
      opacity: 1,

      y: 0,

      scale: 1,
    },

    exit: {
      opacity: 0,

      x: 35,

      scale: 0.96,

      transition: {
        duration: 0.18,
      },
    },

    transition:
      TOAST_UI_CONFIG.spring,
  };
}

// ==========================================
// 07. ANIMATED TOAST PROGRESS
//
// Visual countdown only.
// Actual dismissal is controlled by
// NotificationContext.
// ==========================================

function ToastProgress({
  color,

  animationsEnabled,
}) {
  if (!animationsEnabled) {
    return (
      <div
        aria-hidden="true"
        className="h-[3px] w-full"
        style={{
          background: color,

          opacity: 0.65,
        }}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="h-[3px] w-full overflow-hidden"
      style={{
        background: "var(--app-border)",
      }}
    >
      <motion.div
        initial={{
          scaleX: 1,
        }}
        animate={{
          scaleX: 0,
        }}
        transition={{
          duration:
            TOAST_UI_CONFIG.duration / 1000,

          ease: "linear",
        }}
        className="h-full w-full origin-left"
        style={{
          background: color,

          boxShadow: `0 0 12px ${color}`,
        }}
      />
    </div>
  );
}

// ==========================================
// 08. PREMIUM NOTIFICATION ICON
// ==========================================

function ToastIcon({
  Icon,

  color,

  animationsEnabled,
}) {
  return (
    <motion.div
      initial={
        animationsEnabled
          ? {
              scale: 0.8,

              opacity: 0,
            }
          : false
      }
      animate={{
        scale: 1,

        opacity: 1,
      }}
      transition={
        animationsEnabled
          ? {
              type: "spring",

              stiffness: 350,

              damping: 22,
            }
          : {
              duration: 0,
            }
      }
      className="
        relative
        flex
        h-11
        w-11
        shrink-0
        items-center
        justify-center
        rounded-2xl
        border
        sm:h-12
        sm:w-12
      "
      style={{
        color,

        borderColor:
          `color-mix(in srgb, ${color} 30%, transparent)`,

        background:
          `color-mix(in srgb, ${color} 12%, transparent)`,

        boxShadow:
          `0 0 18px color-mix(in srgb, ${color} 12%, transparent)`,
      }}
    >
      <Icon
        size={21}
        strokeWidth={1.8}
        aria-hidden="true"
      />
    </motion.div>
  );
}

// ==========================================
// 09. INDIVIDUAL PREMIUM TOAST CARD
// ==========================================

export function NotificationToastCard({
  notification,

  onDismiss,

  onSelect,

  animationsEnabled = true,

  navigationEnabled = false,
}) {
  const { feedback } =
    useAppPreferences();

  const {
    Icon,

    categoryLabel,

    priorityLabel,

    color,

    isCritical,

    isHigh,
  } = getToastAppearance(notification);

  const masked =
    notification.masked === true;

  const canNavigate =
    navigationEnabled &&
    !masked &&
    typeof notification.id === "string";

  const detailsHref =
    canNavigate
      ? `/notifications/${encodeURIComponent(
          notification.id
        )}`
      : null;

  function handleDismiss() {
    void feedback("click");

    onDismiss?.(notification.id);
  }

  function handleOpen() {
    onSelect?.(notification.id);
  }

  return (
    <motion.article
      layout={animationsEnabled}
      {...getToastAnimations(
        animationsEnabled
      )}
      className="
        pointer-events-auto
        relative
        isolate
        w-full
        shrink-0
        overflow-hidden
        rounded-[22px]
        border
      "
      style={{
        color: "var(--app-text)",

        borderColor:
          isCritical
            ? `color-mix(in srgb, ${color} 55%, transparent)`
            : "var(--app-gold-border)",

        background: "var(--app-surface)",

        boxShadow:
          "var(--app-shadow), var(--app-gold-shadow)",
      }}
    >
      {/* PREMIUM LIQUID GLASS LAYER */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          inset-0
          -z-10
          backdrop-blur-2xl
        "
        style={{
          background: `
            linear-gradient(
              135deg,
              color-mix(
                in srgb,
                ${color} 9%,
                transparent
              ),
              transparent 65%
            ),
            var(--app-glass)
          `,
        }}
      />

      {/* GOLDEN TOP HIGHLIGHT */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          inset-x-8
          top-0
          h-px
        "
        style={{
          background: `
            linear-gradient(
              90deg,
              transparent,
              var(--app-accent),
              transparent
            )
          `,

          opacity: 0.75,
        }}
      />

      {/* NOTIFICATION CONTENT */}

      <div className="p-3.5 sm:p-4">
        <div className="flex items-start gap-3">

          <ToastIcon
            Icon={Icon}
            color={color}
            animationsEnabled={
              animationsEnabled
            }
          />

          <div className="min-w-0 flex-1">

            {/* CATEGORY AND PRIORITY */}

            <div className="
              mb-1.5
              flex
              flex-wrap
              items-center
              gap-2
            ">
              <span
                className="
                  text-[10px]
                  font-semibold
                  uppercase
                  tracking-[0.12em]
                "
                style={{ color }}
              >
                {masked
                  ? "Private notice"
                  : categoryLabel}
              </span>

              {(isHigh || isCritical) && (
                <span
                  className="
                    rounded-full
                    border
                    px-2
                    py-0.5
                    text-[9px]
                    font-medium
                  "
                  style={{
                    color,

                    borderColor:
                      `color-mix(in srgb, ${color} 25%, transparent)`,

                    background:
                      `color-mix(in srgb, ${color} 8%, transparent)`,
                  }}
                >
                  {priorityLabel}
                </span>
              )}
            </div>

            {/* ACCESSIBLE ANNOUNCEMENT */}

            <div
              role={
                isCritical
                  ? "alert"
                  : "status"
              }
              aria-atomic="true"
            >
              <h3 className="
                break-words
                text-sm
                font-semibold
                leading-snug
                sm:text-[15px]
              ">
                {masked
                  ? "Private notification"
                  : notification.title}
              </h3>

              <p
                className="
                  mt-1.5
                  max-h-24
                  overflow-y-auto
                  break-words
                  text-xs
                  leading-relaxed
                  sm:text-[13px]
                "
                style={{
                  color: "var(--app-muted)",
                }}
              >
                {masked
                  ? "Disable privacy mode to view details."
                  : notification.message}
              </p>
            </div>
          </div>

          {/* DISMISS BUTTON */}

          <motion.button
            type="button"
            aria-label="Dismiss notification"
            title="Dismiss notification"
            whileHover={
              animationsEnabled
                ? { scale: 1.05 }
                : undefined
            }
            whileTap={
              animationsEnabled
                ? { scale: 0.92 }
                : undefined
            }
            onClick={handleDismiss}
            className="
              flex
              h-9
              w-9
              shrink-0
              items-center
              justify-center
              rounded-xl
              border
            "
            style={{
              color: "var(--app-muted)",

              borderColor:
                "var(--app-border)",

              background:
                "var(--app-highlight)",
            }}
          >
            <X
              size={16}
              aria-hidden="true"
            />
          </motion.button>
        </div>

        {/* NOTIFICATION FOOTER */}

        <div
          className="
            mt-3
            flex
            flex-wrap
            items-center
            justify-between
            gap-2
            border-t
            pt-3
          "
          style={{
            borderColor: "var(--app-border)",
          }}
        >
          <div
            className="
              flex
              items-center
              gap-1.5
              text-[10px]
            "
            style={{
              color: "var(--app-muted)",
            }}
          >
            <BellRing
              size={12}
              aria-hidden="true"
            />

            <span>
              {masked
                ? "Private"
                : MODE_LABELS[notification.mode] ??
                  "Local notice"}
            </span>

            <span aria-hidden="true">•</span>

            <span>SPL Tradex Pro</span>
          </div>

          {/* DETAILS PAGE NAVIGATION */}

          {canNavigate && (
            <Link
              href={detailsHref}
              onClick={handleOpen}
              className="
                flex
                items-center
                gap-1
                rounded-lg
                px-2
                py-1.5
                text-xs
                font-semibold
              "
              style={{
                color: "var(--app-accent)",
              }}
            >
              View details

              <ChevronRight
                size={14}
                aria-hidden="true"
              />
            </Link>
          )}
        </div>
      </div>

      {/* AUTOMATIC DISMISS COUNTDOWN */}

      <ToastProgress
        color={color}
        animationsEnabled={
          animationsEnabled
        }
      />
    </motion.article>
  );
}

// ==========================================
// 10. GLOBAL TOAST CONTAINER
//
// Uses a React portal to avoid clipping
// inside animated page containers.
//
// Mount only once in the application.
// ==========================================

export default function NotificationToast({
  navigationEnabled = false,
}) {
  const {
    animationsEnabled,

    ready,
  } = useAppPreferences();

  const {
    toasts,

    dismiss,

    select,
  } = useNotificationToasts();

  const [mounted, setMounted] =
    useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (
    !mounted ||
    !ready ||
    typeof document === "undefined"
  ) {
    return null;
  }

  const visibleToasts =
    toasts.slice(
      -TOAST_UI_CONFIG.maximumVisible
    );

  return createPortal(
    <MotionConfig
      reducedMotion={
        animationsEnabled
          ? "user"
          : "always"
      }
    >
      <section
        aria-label="Application notifications"
        className="
          pointer-events-none
          fixed
          z-[90]
          flex
          max-h-[75dvh]
          flex-col
          gap-3
          overflow-y-auto
          overscroll-contain
        "
        style={{
          top:
            "calc(env(safe-area-inset-top, 0px) + 16px)",

          right:
            "max(12px, env(safe-area-inset-right, 0px))",

          width:
            `min(${TOAST_UI_CONFIG.desktopWidth}px, calc(100vw - 24px))`,
        }}
      >
        <AnimatePresence
          initial={false}
          mode="popLayout"
        >
          {visibleToasts.map(
            (notification) => (
              <motion.div
                key={notification.id}
                layout={animationsEnabled}
                initial={false}
                exit={
                  animationsEnabled
                    ? {
                        opacity: 0,

                        height: 0,

                        marginBottom: -12,
                      }
                    : {
                        opacity: 0,
                      }
                }
                transition={{
                  duration:
                    animationsEnabled
                      ? 0.18
                      : 0,
                }}
              >
                <NotificationToastCard
                  notification={notification}
                  onDismiss={dismiss}
                  onSelect={select}
                  animationsEnabled={
                    animationsEnabled
                  }
                  navigationEnabled={
                    navigationEnabled
                  }
                />
              </motion.div>
            )
          )}
        </AnimatePresence>
      </section>
    </MotionConfig>,

    document.body
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED PREMIUM NOTIFICATION TOAST V1
// ==========================================

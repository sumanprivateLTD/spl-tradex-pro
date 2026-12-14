
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED PREMIUM UI COMPONENT LIBRARY
// VERSION 1.0
// ==========================================

import {
  useId,
  useState,
} from "react";

import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  Eye,
  EyeOff,
  Wallet,
  RefreshCw,
  Search,
  X,
  Inbox,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import {
  formatPercentage,
  getPriceDirection,
} from "@/lib/app-config";

// ==========================================
// 01. CLASS NAME UTILITIES
// ==========================================

function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

// ==========================================
// 02. PREMIUM BUTTON
// ==========================================

export function PremiumButton({
  children,
  icon: Icon,
  variant = "gold",
  size = "md",
  loading = false,
  disabled = false,
  fullWidth = false,
  feedbackEvent = "click",
  className = "",
  onClick,
  type = "button",
  ...props
}) {
  const { feedback } =
    useAppPreferences();

  const variants = {
    gold: "gold-button",
    glass: "glass-button",
    outline: "outline-button",
    danger: "danger-button",
  };

  const sizes = {
    sm: "text-xs",
    md: "text-sm",
    lg: "text-base",
  };

  function handleClick(event) {
    if (disabled || loading) return;

    if (feedbackEvent) {
      void feedback(feedbackEvent);
    }

    onClick?.(event);
  }

  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      onClick={handleClick}
      className={cx(
        variants[variant] || variants.gold,
        sizes[size] || sizes.md,
        fullWidth && "w-full",
        className
      )}
    >
      {loading ? (
        <span
          className="loading-spinner"
          aria-hidden="true"
        />
      ) : Icon ? (
        <Icon size={18} aria-hidden="true" />
      ) : null}

      <span>
        {loading ? "Please wait..." : children}
      </span>
    </button>
  );
}

// ==========================================
// 03. PREMIUM ICON BUTTON
// ==========================================

export function PremiumIconButton({
  icon: Icon,
  label,
  onClick,
  disabled = false,
  className = "",
  feedbackEvent = "click",
  ...props
}) {
  const { feedback } =
    useAppPreferences();

  return (
    <button
      {...props}
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      className={cx(
        "icon-button",
        className
      )}
      onClick={(event) => {
        if (disabled) return;

        if (feedbackEvent) {
          void feedback(feedbackEvent);
        }

        onClick?.(event);
      }}
    >
      {Icon && (
        <Icon
          size={20}
          aria-hidden="true"
        />
      )}
    </button>
  );
}

// ==========================================
// 04. PREMIUM CARD
// ==========================================

export function PremiumCard({
  children,
  variant = "default",
  animated = true,
  className = "",
  ...props
}) {
  const variants = {
    default: "premium-card",
    glass: "glass-card p-5",
    gold: "gold-card p-5",
  };

  return (
    <section
      {...props}
      className={cx(
        variants[variant] ||
          variants.default,

        animated && "page-enter",

        className
      )}
    >
      {children}
    </section>
  );
}

// ==========================================
// 05. PREMIUM PAGE HEADER
// ==========================================

export function PremiumPageHeader({
  title,
  subtitle,
  icon: Icon,
  actions,
  className = "",
}) {
  return (
    <header
      className={cx(
        "page-header",
        className
      )}
    >
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="mark flex h-12 w-12 items-center justify-center">
            <Icon
              size={23}
              aria-hidden="true"
            />
          </div>
        )}

        <div>
          <h1 className="page-title">
            {title}
          </h1>

          {subtitle && (
            <p className="page-subtitle">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </header>
  );
}

// ==========================================
// 06. PREMIUM SECTION HEADER
// ==========================================

export function PremiumSectionHeader({
  title,
  subtitle,
  actionLabel,
  onAction,
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold">
          {title}
        </h2>

        {subtitle && (
          <p className="app-muted mt-1 text-xs">
            {subtitle}
          </p>
        )}
      </div>

      {actionLabel && onAction && (
        <PremiumButton
          variant="glass"
          size="sm"
          icon={ChevronRight}
          onClick={onAction}
        >
          {actionLabel}
        </PremiumButton>
      )}
    </div>
  );
}

// ==========================================
// 07. ADVANCED STATUS BADGE
// ==========================================

export function PremiumStatus({
  status = "neutral",
  children,
  showIcon = true,
}) {
  const statuses = {
    success: {
      style: "status-success",
      icon: CheckCircle2,
      label: "Completed",
    },

    pending: {
      style: "status-warning",
      icon: AlertCircle,
      label: "Pending",
    },

    failed: {
      style: "status-danger",
      icon: AlertCircle,
      label: "Failed",
    },

    warning: {
      style: "status-warning",
      icon: AlertTriangle,
      label: "Warning",
    },

    info: {
      style: "status-info",
      icon: Info,
      label: "Information",
    },

    neutral: {
      style: "app-muted",
      icon: Minus,
      label: "Inactive",
    },
  };

  const selected =
    statuses[status] || statuses.neutral;

  const Icon = selected.icon;

  return (
    <span
      className={cx(
        "status-badge",
        selected.style
      )}
    >
      {showIcon && (
        <Icon
          size={12}
          aria-hidden="true"
        />
      )}

      {children ?? selected.label}
    </span>
  );
}

// ==========================================
// 08. MARKET CONNECTION INDICATOR
// ==========================================

export function MarketConnectionStatus({
  status = "offline",
}) {
  const labels = {
    live: "Live market data",
    connecting: "Connecting",
    delayed: "Delayed data",
    sample: "Sample data",
    offline: "Offline",
  };

  const current = Object.hasOwn(
    labels,
    status
  )
    ? status
    : "offline";

  const styles = {
    live: "status-success",
    connecting: "status-info",
    delayed: "status-warning",
    sample: "status-info",
    offline: "app-muted",
  };

  return (
    <span
      role="status"
      className={cx(
        "status-badge",
        styles[current]
      )}
    >
      {current === "live" ? (
        <span
          className="live-dot"
          aria-hidden="true"
        />
      ) : (
        <span
          className="h-2 w-2 rounded-full bg-current"
          aria-hidden="true"
        />
      )}

      {labels[current]}
    </span>
  );
}

// ==========================================
// 09. MARKET PRICE MOVEMENT
// ==========================================

export function PriceChange({
  value,
  showIcon = true,
  className = "",
}) {
  if (!Number.isFinite(value)) {
    return (
      <span className="app-muted">
        —
      </span>
    );
  }

  const direction =
    getPriceDirection(value);

  const Icon =
    direction === "positive"
      ? TrendingUp
      : direction === "negative"
        ? TrendingDown
        : Minus;

  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 text-sm font-semibold",

        direction === "positive"
          ? "price-positive"
          : direction === "negative"
            ? "price-negative"
            : "price-neutral",

        className
      )}
    >
      {showIcon && (
        <Icon
          size={15}
          aria-hidden="true"
        />
      )}

      {formatPercentage(value)}
    </span>
  );
}

// ==========================================
// 10. ADVANCED FINANCIAL BALANCE CARD
// ==========================================

export function PremiumBalanceCard({
  title = "Total portfolio balance",
  balance,
  availableBalance,
  lockedBalance,
  currency = "USD",
  changePercent,
  onDeposit,
  onWithdraw,
  depositEnabled = false,
  withdrawalEnabled = false,
  loading = false,
  sample = false,
  children,
}) {
  const {
    preferences,
    togglePrivacyMode,
    formatBalance,
    feedback,
  } = useAppPreferences();

  const hidden = preferences.privacyMode;

  if (loading) {
    return (
      <PremiumCard variant="gold">
        <PremiumSkeleton
          className="mb-4 h-4 w-40"
        />

        <PremiumSkeleton
          className="mb-5 h-10 w-48"
        />

        <PremiumSkeleton
          className="h-20 w-full"
        />
      </PremiumCard>
    );
  }

  return (
    <PremiumCard variant="gold">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Wallet
            size={19}
            className="text-gold"
            aria-hidden="true"
          />

          <span className="app-muted text-sm">
            {title}
          </span>
        </div>

        <PremiumIconButton
          icon={hidden ? EyeOff : Eye}
          label={
            hidden
              ? "Show balance"
              : "Hide balance"
          }
          onClick={togglePrivacyMode}
        />
      </div>

      {sample && (
        <div className="mt-3">
          <PremiumStatus status="info">
            Sample balance
          </PremiumStatus>
        </div>
      )}

      <div className="balance-value gold-text mt-4">
        {formatBalance(balance, currency)}
      </div>

      <div className="mt-2">
        {hidden ? (
          <span className="app-muted">
            ••••••
          </span>
        ) : (
          <PriceChange
            value={changePercent}
          />
        )}
      </div>

      {children && (
        <div className="mt-4">
          {children}
        </div>
      )}

      <div
        className="mt-5 grid grid-cols-2 gap-4 border-t pt-4"
        style={{
          borderColor: "var(--app-border)",
        }}
      >
        <div>
          <p className="app-muted text-xs">
            Available balance
          </p>

          <p className="mt-1 break-words text-base font-semibold">
            {formatBalance(
              availableBalance,
              currency
            )}
          </p>
        </div>

        <div>
          <p className="app-muted text-xs">
            Locked balance
          </p>

          <p className="mt-1 break-words text-base font-semibold">
            {formatBalance(
              lockedBalance,
              currency
            )}
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <PremiumButton
          icon={ArrowDownLeft}
          fullWidth
          disabled={
            !depositEnabled ||
            typeof onDeposit !== "function"
          }
          feedbackEvent={null}
          onClick={() => {
            void feedback("navigation");
            onDeposit?.();
          }}
        >
          Deposit
        </PremiumButton>

        <PremiumButton
          variant="glass"
          icon={ArrowUpRight}
          fullWidth
          disabled={
            !withdrawalEnabled ||
            typeof onWithdraw !== "function"
          }
          feedbackEvent={null}
          onClick={() => {
            void feedback("navigation");
            onWithdraw?.();
          }}
        >
          Withdraw
        </PremiumButton>
      </div>
    </PremiumCard>
  );
}

// ==========================================
// 11. ADVANCED MARKET ASSET ROW
// ==========================================

export function PremiumMarketRow({
  symbol,
  name,
  pair,
  price,
  currency = "USD",
  priceLabel,
  changePercent,
  assetIcon,
  onClick,
  disabled = false,
}) {
  const {
    feedback,
    formatPrice,
  } = useAppPreferences();

  const content = (
    <>
      <div className="mark flex h-11 w-11 shrink-0 items-center justify-center text-lg font-bold">
        {assetIcon ||
          symbol?.slice(0, 2) ||
          "—"}
      </div>

      <div className="min-w-0 flex-1 text-left">
        <p className="market-symbol truncate">
          {name || symbol}
        </p>

        <p className="market-name truncate">
          {pair || symbol}
        </p>
      </div>

      <div className="shrink-0 text-right">
        <p className="text-sm font-semibold">
          {priceLabel ??
            formatPrice(price, currency)}
        </p>

        <PriceChange
          value={changePercent}
          showIcon={false}
        />
      </div>

      {onClick && (
        <ChevronRight
          size={17}
          className="app-muted shrink-0"
          aria-hidden="true"
        />
      )}
    </>
  );

  const rowClass =
    "glass-card flex w-full items-center gap-3 p-3";

  if (typeof onClick !== "function") {
    return (
      <div className={rowClass}>
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      className={cx(
        rowClass,
        "card-interactive"
      )}
      onClick={() => {
        void feedback("navigation");
        onClick();
      }}
    >
      {content}
    </button>
  );
}

// ==========================================
// 12. PREMIUM INPUT FIELD
// ==========================================

export function PremiumInput({
  label,
  error,
  hint,
  icon: Icon,
  id,
  className = "",
  ...props
}) {
  const generatedId = useId();

  const inputId = id || generatedId;

  const descriptionId =
    `${inputId}-description`;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="app-label"
        >
          {label}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <Icon
            size={18}
            className="app-muted pointer-events-none absolute left-4 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
        )}

        <input
          {...props}
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error || hint
              ? descriptionId
              : undefined
          }
          className={cx(
            "app-input",
            Icon && "pl-12",
            className
          )}
        />
      </div>

      {(error || hint) && (
        <p
          id={descriptionId}
          className={
            error
              ? "app-field-error"
              : "app-muted mt-2 text-xs"
          }
        >
          {error || hint}
        </p>
      )}
    </div>
  );
}

// ==========================================
// 13. PREMIUM SEARCH FIELD
// ==========================================

export function PremiumSearch({
  value = "",
  onChange,
  placeholder = "Search markets...",
  label = "Search markets",
}) {
  return (
    <div className="relative">
      <Search
        size={19}
        className="app-muted pointer-events-none absolute left-4 top-1/2 -translate-y-1/2"
        aria-hidden="true"
      />

      <input
        type="search"
        value={value}
        aria-label={label}
        placeholder={placeholder}
        onChange={(event) =>
          onChange?.(event.target.value)
        }
        className="app-input pl-12 pr-12"
      />

      {value && (
        <button
          type="button"
          aria-label="Clear search"
          className="app-muted absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center"
          onClick={() => onChange?.("")}
        >
          <X
            size={17}
            aria-hidden="true"
          />
        </button>
      )}
    </div>
  );
}

// ==========================================
// 14. PREMIUM TOGGLE SWITCH
// ==========================================

export function PremiumToggle({
  title,
  description,
  icon: Icon,
  checked = false,
  disabled = false,
  onChange,
}) {
  const { feedback } =
    useAppPreferences();

  const labelId = useId();

  const descriptionId = useId();

  return (
    <div className="flex items-center gap-3 py-3">
      {Icon && (
        <div className="glass-card flex h-11 w-11 shrink-0 items-center justify-center">
          <Icon
            size={20}
            className="text-gold"
            aria-hidden="true"
          />
        </div>
      )}

      <div className="min-w-0 flex-1">
        <p
          id={labelId}
          className="text-sm font-semibold"
        >
          {title}
        </p>

        {description && (
          <p
            id={descriptionId}
            className="app-muted mt-1 text-xs"
          >
            {description}
          </p>
        )}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={
          description
            ? descriptionId
            : undefined
        }
        disabled={disabled}
        className="flex h-11 w-14 shrink-0 items-center justify-center"
        onClick={() => {
          void feedback(
            checked
              ? "toggleOff"
              : "toggleOn"
          );

          onChange?.(!checked);
        }}
      >
        <span
          className="relative block h-7 w-12 rounded-full border"
          style={{
            background: checked
              ? "var(--gold-gradient)"
              : "var(--app-elevated)",

            borderColor: checked
              ? "var(--app-gold-border)"
              : "var(--app-border)",
          }}
        >
          <span
            className="absolute top-[3px] h-5 w-5 rounded-full bg-white shadow-md transition-transform"
            style={{
              left: "3px",

              transform: checked
                ? "translateX(20px)"
                : "translateX(0)",
            }}
          />
        </span>
      </button>
    </div>
  );
}

// ==========================================
// 15. PREMIUM SKELETON LOADER
// ==========================================

export function PremiumSkeleton({
  className = "",
}) {
  return (
    <div
      aria-hidden="true"
      className={cx(
        "skeleton",
        className
      )}
    />
  );
}

// ==========================================
// 16. ADVANCED LOADING STATE
// ==========================================

export function PremiumLoading({
  message = "Loading...",
}) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center gap-4 py-12"
    >
      <div
        className="loading-spinner"
        aria-hidden="true"
      />

      <p className="app-muted text-sm">
        {message}
      </p>
    </div>
  );
}

// ==========================================
// 17. PREMIUM EMPTY STATE
// ==========================================

export function PremiumEmptyState({
  icon: Icon = Inbox,
  title = "Nothing to display",
  description,
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center">
      <div className="glass-card flex h-16 w-16 items-center justify-center">
        <Icon
          size={28}
          className="text-gold"
          aria-hidden="true"
        />
      </div>

      <h3 className="text-lg font-semibold">
        {title}
      </h3>

      {description && (
        <p className="app-muted max-w-sm text-sm">
          {description}
        </p>
      )}

      {actionLabel && onAction && (
        <PremiumButton
          className="mt-3"
          onClick={onAction}
        >
          {actionLabel}
        </PremiumButton>
      )}
    </div>
  );
}

// ==========================================
// 18. PREMIUM ERROR STATE
// ==========================================

export function PremiumErrorState({
  title = "Something went wrong",
  description = "Please try again.",
  onRetry,
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 px-4 py-10 text-center"
    >
      <AlertCircle
        size={36}
        className="price-negative"
        aria-hidden="true"
      />

      <h3 className="text-lg font-semibold">
        {title}
      </h3>

      <p className="app-muted text-sm">
        {description}
      </p>

      {onRetry && (
        <PremiumButton
          variant="glass"
          icon={RefreshCw}
          onClick={onRetry}
        >
          Try again
        </PremiumButton>
      )}
    </div>
  );
}

// ==========================================
// 19. PREMIUM INFORMATION BANNER
// ==========================================

export function PremiumBanner({
  variant = "info",
  title,
  children,
  dismissible = false,
}) {
  const [dismissed, setDismissed] =
    useState(false);

  if (dismissed) return null;

  const styles = {
    info: {
      icon: Info,
      color: "var(--app-info)",
    },

    success: {
      icon: CheckCircle2,
      color: "var(--app-rise)",
    },

    warning: {
      icon: AlertTriangle,
      color: "var(--app-warning)",
    },

    error: {
      icon: AlertCircle,
      color: "var(--app-fall)",
    },
  };

  const selected =
    styles[variant] || styles.info;

  const Icon = selected.icon;

  return (
    <div
      role={
        variant === "error"
          ? "alert"
          : "status"
      }
      className="flex items-start gap-3 rounded-2xl border p-4"
      style={{
        borderColor: selected.color,

        background:
          `color-mix(in srgb, ${selected.color} 8%, transparent)`,
      }}
    >
      <Icon
        size={21}
        style={{
          color: selected.color,
        }}
        className="shrink-0"
        aria-hidden="true"
      />

      <div className="min-w-0 flex-1">
        {title && (
          <p className="text-sm font-semibold">
            {title}
          </p>
        )}

        {children && (
          <div className="app-muted mt-1 text-sm">
            {children}
          </div>
        )}
      </div>

      {dismissible && (
        <PremiumIconButton
          icon={X}
          label="Dismiss message"
          onClick={() => setDismissed(true)}
        />
      )}
    </div>
  );
}

// ==========================================
// 20. PREMIUM SEGMENTED CONTROL
// ==========================================

export function PremiumSegmentedControl({
  options = [],
  value,
  onChange,
  label = "Select an option",
}) {
  const { feedback } =
    useAppPreferences();

  return (
    <div
      role="group"
      aria-label={label}
      className="glass-card flex flex-wrap gap-1 p-1"
    >
      {options.map((option) => {
        const selected =
          value === option.value;

        return (
          <button
            key={option.value}
            type="button"
            disabled={option.disabled}
            aria-pressed={selected}
            className={cx(
              "min-h-11 flex-1 rounded-xl px-4 py-2 text-sm font-semibold",

              selected
                ? "mark"
                : "app-muted"
            )}
            onClick={() => {
              if (selected) return;

              void feedback("click");

              onChange?.(option.value);
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

// ==========================================
// END — SPL TRADEX PRO PREMIUM UI LIBRARY
// ==========================================

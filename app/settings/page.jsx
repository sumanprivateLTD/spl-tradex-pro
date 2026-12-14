
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED USER SETTINGS PAGE
// VERSION 1.0
// ==========================================

import { useState } from "react";
import Link from "next/link";

import {
  Settings,
  Palette,
  Moon,
  Sun,
  Coins,
  Volume2,
  Vibrate,
  Sparkles,
  EyeOff,
  LayoutGrid,
  ChartCandlestick,
  Bell,
  ShieldCheck,
  Wallet,
  Activity,
  RotateCcw,
  CheckCircle2,
  Globe,
  Database,
  Info,
  ArrowLeft,
  Play,
  Clock,
  Grid3X3,
  BarChart3,
} from "lucide-react";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import {
  APP_CONFIG,
  THEMES,
  CURRENCIES,
  CURRENCY_DETAILS,
  CHART_TYPES,
  CHART_TIMEFRAMES,
} from "@/lib/app-config";

import {
  PremiumButton,
  PremiumCard,
  PremiumPageHeader,
  PremiumToggle,
  PremiumStatus,
  PremiumBanner,
  PremiumLoading,
  PremiumSegmentedControl,
} from "@/components/ui/PremiumUI";

// ==========================================
// 01. SETTINGS SECTION
// ==========================================

function SettingsSection({
  icon: Icon,
  title,
  description,
  children,
}) {
  return (
    <PremiumCard className="p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="mark flex h-12 w-12 shrink-0 items-center justify-center">
          <Icon
            size={22}
            aria-hidden="true"
          />
        </div>

        <div>
          <h2 className="text-base font-semibold">
            {title}
          </h2>

          <p className="app-muted mt-1 text-xs">
            {description}
          </p>
        </div>
      </div>

      {children}
    </PremiumCard>
  );
}

// ==========================================
// 02. SETTINGS DIVIDER
// ==========================================

function SettingsDivider() {
  return (
    <div
      className="my-2 border-t"
      style={{
        borderColor: "var(--app-border)",
      }}
    />
  );
}

// ==========================================
// 03. PREMIUM THEME PREVIEW
// ==========================================

function ThemePreview({
  theme,
  selected,
  onSelect,
}) {
  const dark = theme.id === "dark";

  const Icon = dark ? Moon : Sun;

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className="relative w-full rounded-2xl border p-3 text-left transition-colors"
      style={{
        background: theme.background,

        color: theme.text,

        borderColor: selected
          ? theme.accent
          : theme.border,

        boxShadow: selected
          ? `0 0 20px ${theme.accent}20`
          : "none",
      }}
    >
      <div className="mb-3 flex items-center justify-between">
        <Icon
          size={20}
          style={{
            color: theme.accent,
          }}
          aria-hidden="true"
        />

        {selected && (
          <CheckCircle2
            size={18}
            style={{
              color: theme.accent,
            }}
            aria-hidden="true"
          />
        )}
      </div>

      <div
        className="mb-3 rounded-xl border p-3"
        style={{
          background: theme.surface,
          borderColor: theme.border,
        }}
      >
        <div
          className="mb-2 h-2 w-1/2 rounded-full"
          style={{
            background: theme.accent,
          }}
        />

        <div
          className="mb-3 h-1.5 w-3/4 rounded-full"
          style={{
            background: theme.text,
            opacity: 0.18,
          }}
        />

        <svg
          viewBox="0 0 140 48"
          className="h-12 w-full"
          aria-hidden="true"
        >
          <path
            d="M0 42 L15 33 L30 37 L45 21 L60 27 L75 15 L90 23 L105 9 L120 15 L140 2"
            fill="none"
            stroke={theme.accent}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <div
            className="h-5 rounded-md"
            style={{
              background: theme.accent,
            }}
          />

          <div
            className="h-5 rounded-md border"
            style={{
              borderColor: theme.accent,
            }}
          />
        </div>
      </div>

      <p className="text-xs font-semibold sm:text-sm">
        {theme.label}
      </p>

      <p
        className="mt-1 text-[11px]"
        style={{
          color: selected
            ? theme.accent
            : theme.text,

          opacity: selected ? 1 : 0.6,
        }}
      >
        {selected
          ? "Active theme"
          : "Select theme"}
      </p>
    </button>
  );
}

// ==========================================
// 04. PREMIUM SELECT FIELD
// ==========================================

function SettingsSelect({
  id,
  label,
  description,
  value,
  options,
  onChange,
}) {
  return (
    <div className="py-2">
      <label
        htmlFor={id}
        className="app-label"
      >
        {label}
      </label>

      {description && (
        <p
          id={`${id}-description`}
          className="app-muted mb-3 text-xs"
        >
          {description}
        </p>
      )}

      <select
        id={id}
        value={value}
        aria-describedby={
          description
            ? `${id}-description`
            : undefined
        }
        onChange={(event) =>
          onChange(event.target.value)
        }
        className="app-select w-full"
      >
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

// ==========================================
// 05. CHART DESIGN PREVIEW
// ==========================================

function ChartPreview({
  type,
  showGrid,
  showVolume,
}) {
  const candles = [
    [15, 72, 54, 80, 44],
    [39, 56, 65, 72, 48],
    [63, 64, 43, 72, 35],
    [87, 44, 50, 59, 37],
    [111, 50, 31, 59, 24],
    [135, 31, 39, 48, 24],
    [159, 40, 21, 48, 14],
    [183, 22, 31, 40, 14],
    [207, 32, 15, 40, 8],
    [231, 16, 25, 34, 9],
    [255, 26, 12, 34, 5],
    [279, 13, 7, 22, 2],
  ];

  return (
    <div className="glass-card mt-4 p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold">
          Chart preview
        </span>

        <PremiumStatus status="info">
          Sample
        </PremiumStatus>
      </div>

      <svg
        viewBox="0 0 300 115"
        className="w-full"
        role="img"
        aria-label={`${type} chart with illustrative data`}
      >
        {showGrid &&
          [15, 35, 55, 75, 95].map((y) => (
            <line
              key={y}
              x1="0"
              y1={y}
              x2="300"
              y2={y}
              stroke="var(--app-border)"
              strokeDasharray="4 4"
            />
          ))}

        {(type === "candlestick" ||
          type === "bar") &&
          candles.map(
            ([x, open, close, low, high]) => {
              const rising = close < open;

              const color = rising
                ? "#56dcb0"
                : "#ff7b85";

              return (
                <g key={x}>
                  <line
                    x1={x}
                    x2={x}
                    y1={high}
                    y2={low}
                    stroke={color}
                    strokeWidth="1.5"
                  />

                  {type === "candlestick" ? (
                    <rect
                      x={x - 5}
                      y={Math.min(open, close)}
                      width="10"
                      height={Math.max(
                        2,
                        Math.abs(open - close)
                      )}
                      rx="1"
                      fill={color}
                    />
                  ) : (
                    <path
                      d={`M${x - 5} ${open} H${x} M${x} ${close} H${x + 5}`}
                      fill="none"
                      stroke={color}
                      strokeWidth="2"
                    />
                  )}
                </g>
              );
            }
          )}

        {type === "area" && (
          <path
            d="M0 80 L25 65 L50 72 L75 45 L100 55 L125 34 L150 45 L175 25 L200 35 L225 18 L250 27 L300 5 V95 H0 Z"
            fill="var(--app-accent)"
            opacity="0.12"
          />
        )}

        {(type === "line" ||
          type === "area") && (
          <path
            d="M0 80 L25 65 L50 72 L75 45 L100 55 L125 34 L150 45 L175 25 L200 35 L225 18 L250 27 L300 5"
            fill="none"
            stroke="var(--app-accent)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}

        {showVolume &&
          candles.map(
            ([x, open, close], index) => {
              const height =
                5 + ((index * 7) % 16);

              return (
                <rect
                  key={`volume-${x}`}
                  x={x - 5}
                  y={115 - height}
                  width="10"
                  height={height}
                  rx="1"
                  fill={
                    close < open
                      ? "#56dcb0"
                      : "#ff7b85"
                  }
                  opacity="0.45"
                />
              );
            }
          )}
      </svg>
    </div>
  );
}

// ==========================================
// 06. MAIN SETTINGS PAGE
// ==========================================

export default function SettingsPage() {
  const {
    preferences,
    ready,
    storageAvailable,
    capabilities,
    activeCurrency,
    systemReducedMotion,

    setTheme,
    setCurrency,
    setLanguage,

    setSound,
    setSoundVolume,
    setHaptics,
    setAnimations,

    setPrivacyMode,
    setCompactMode,

    setChartType,
    setChartTimeframe,
    setShowVolume,
    setShowChartGrid,

    setNotificationPreference,
    resetPreferences,
    feedback,
  } = useAppPreferences();

  const [testResult, setTestResult] =
    useState("");

  const [testing, setTesting] =
    useState(false);

  const [confirmReset, setConfirmReset] =
    useState(false);

  // ========================================
  // 07. INTERACTION TEST
  // ========================================

  async function testFeedback() {
    if (testing) return;

    setTesting(true);
    setTestResult("");

    try {
      const result = await feedback("success");

      if (
        result.soundPlayed ||
        result.hapticPlayed
      ) {
        setTestResult(
          [
            result.soundPlayed
              ? "Sound played"
              : null,

            result.hapticPlayed
              ? "Haptic feedback triggered"
              : null,
          ]
            .filter(Boolean)
            .join(" • ")
        );
      } else {
        setTestResult(
          "Feedback unavailable. Check your volume, browser permissions and device support."
        );
      }
    } catch {
      setTestResult(
        "Feedback test could not be completed."
      );
    } finally {
      setTesting(false);
    }
  }

  // ========================================
  // 08. RESET HANDLER
  // ========================================

  function handleReset() {
    resetPreferences();
    setConfirmReset(false);
    setTestResult("");
  }

  // ========================================
  // 09. LOADING STATE
  // ========================================

  if (!ready) {
    return (
      <main className="app-page">
        <PremiumLoading
          message="Loading your preferences..."
        />
      </main>
    );
  }

  // ========================================
  // 10. SETTINGS PAGE UI
  // ========================================

  return (
    <main className="app-page page-enter mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">

      {/* PAGE HEADER */}

      <Link
        href="/"
        className="app-muted mb-5 inline-flex items-center gap-2 text-sm"
        onClick={() => {
          void feedback("navigation");
        }}
      >
        <ArrowLeft
          size={17}
          aria-hidden="true"
        />

        Back to dashboard
      </Link>

      <PremiumPageHeader
        title="Settings"
        subtitle="Your platform. Your preferences."
        icon={Settings}
        actions={
          <PremiumStatus
            status={
              storageAvailable
                ? "success"
                : "warning"
            }
          >
            {storageAvailable
              ? "Saved on device"
              : "Session only"}
          </PremiumStatus>
        }
      />

      {!storageAvailable && (
        <div className="mb-5">
          <PremiumBanner
            variant="warning"
            title="Storage unavailable"
          >
            Preferences will remain active
            for this session, but may not
            survive a page refresh.
          </PremiumBanner>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 items-start gap-5 lg:grid-cols-2">

        {/* =================================
            11. APPEARANCE
        ================================= */}

        <SettingsSection
          icon={Palette}
          title="Appearance"
          description="Personalize the visual experience"
        >
          <div className="grid grid-cols-2 gap-3">
            {THEMES.map((theme) => (
              <ThemePreview
                key={theme.id}
                theme={theme}
                selected={
                  preferences.theme === theme.id
                }
                onSelect={() => {
                  if (
                    preferences.theme !== theme.id
                  ) {
                    void feedback("click");
                    setTheme(theme.id);
                  }
                }}
              />
            ))}
          </div>

          <SettingsDivider />

          <PremiumToggle
            icon={Sparkles}
            title="Premium animations"
            description={
              systemReducedMotion
                ? "Reduced motion is enabled on your device."
                : "Smooth transitions and visual effects"
            }
            checked={preferences.animations}
            onChange={setAnimations}
          />

          <SettingsDivider />

          <PremiumToggle
            icon={LayoutGrid}
            title="Compact mode"
            description="Preferred information density"
            checked={preferences.compactMode}
            onChange={setCompactMode}
          />
        </SettingsSection>

        {/* =================================
            12. CURRENCY & LANGUAGE
        ================================= */}

        <SettingsSection
          icon={Coins}
          title="Currency & language"
          description="Manage regional preferences"
        >
          <SettingsSelect
            id="display-currency"
            label="Preferred display currency"
            description="Select your preferred reporting currency."
            value={preferences.currency}
            options={CURRENCIES.map((code) => ({
              value: code,

              label:
                `${code} — ${CURRENCY_DETAILS[code].name}`,
            }))}
            onChange={(currency) => {
              void feedback("click");
              setCurrency(currency);
            }}
          />

          <div className="glass-card mt-3 p-4">
            <p className="app-muted text-xs">
              Selected currency
            </p>

            <div className="mt-2 flex items-center justify-between">
              <div>
                <p className="gold-text text-xl font-bold">
                  {activeCurrency.code}
                </p>

                <p className="app-muted text-xs">
                  {activeCurrency.name}
                </p>
              </div>

              <span className="gold-text text-3xl font-bold">
                {activeCurrency.symbol}
              </span>
            </div>
          </div>

          <SettingsDivider />

          <div className="flex items-center gap-3">
            <Globe
              size={20}
              className="app-muted"
              aria-hidden="true"
            />

            <div className="flex-1">
              <SettingsSelect
                id="app-language"
                label="Application language"
                value={preferences.language}
                options={[
                  {
                    value: "en",
                    label: "English",
                  },
                ]}
                onChange={setLanguage}
              />
            </div>
          </div>

          <div className="mt-3">
            <PremiumBanner
              variant="info"
              title="Currency conversion"
            >
              Currency preference is saved.
              Actual balance conversion will
              become available after exchange-rate
              integration.
            </PremiumBanner>
          </div>
        </SettingsSection>

        {/* =================================
            13. SOUND & HAPTICS
        ================================= */}

        <SettingsSection
          icon={Volume2}
          title="Sound & haptics"
          description="Customize interaction feedback"
        >
          <PremiumToggle
            icon={Volume2}
            title="Premium sound effects"
            description={
              capabilities.audio
                ? "Digital tones and confirmation sounds"
                : "Audio is unsupported on this browser"
            }
            checked={preferences.sound}
            disabled={!capabilities.audio}
            onChange={setSound}
          />

          <SettingsDivider />

          <div className="py-3">
            <div className="mb-3 flex items-center justify-between">
              <label
                htmlFor="sound-volume"
                className="text-sm font-semibold"
              >
                Sound volume
              </label>

              <span className="gold-text text-sm font-semibold">
                {preferences.soundVolume}%
              </span>
            </div>

            <input
              id="sound-volume"
              type="range"
              min="0"
              max="100"
              step="5"
              value={preferences.soundVolume}
              disabled={
                !preferences.sound ||
                !capabilities.audio
              }
              onChange={(event) =>
                setSoundVolume(
                  Number(event.target.value)
                )
              }
              className="w-full cursor-pointer disabled:opacity-40"
              style={{
                accentColor: "var(--app-accent)",
              }}
            />

            <div className="app-muted mt-2 flex justify-between text-xs">
              <span>Silent</span>
              <span>Maximum</span>
            </div>
          </div>

          <SettingsDivider />

          <PremiumToggle
            icon={Vibrate}
            title="Haptic feedback"
            description={
              capabilities.haptics
                ? "Subtle vibration during interactions"
                : "Vibration is unsupported on this device"
            }
            checked={preferences.haptics}
            disabled={!capabilities.haptics}
            onChange={setHaptics}
          />

          <PremiumButton
            variant="glass"
            icon={Play}
            fullWidth
            className="mt-4"
            loading={testing}
            feedbackEvent={null}
            disabled={
              !(
                preferences.sound &&
                capabilities.audio &&
                preferences.soundVolume > 0
              ) &&
              !(
                preferences.haptics &&
                capabilities.haptics
              )
            }
            onClick={testFeedback}
          >
            Test interaction feedback
          </PremiumButton>

          {testResult && (
            <p
              role="status"
              className="app-muted mt-3 text-xs"
            >
              {testResult}
            </p>
          )}
        </SettingsSection>

        {/* =================================
            14. PRIVACY
        ================================= */}

        <SettingsSection
          icon={ShieldCheck}
          title="Privacy"
          description="Manage financial display privacy"
        >
          <PremiumToggle
            icon={EyeOff}
            title="Privacy mode"
            description="Mask balances in supported components"
            checked={preferences.privacyMode}
            onChange={setPrivacyMode}
          />

          <div className="glass-card mt-4 p-5">
            <div className="flex items-center justify-between">
              <p className="app-muted text-xs">
                Sample portfolio balance
              </p>

              <EyeOff
                size={18}
                className="app-muted"
                aria-hidden="true"
              />
            </div>

            <p className="gold-text mt-3 text-2xl font-bold">
              {preferences.privacyMode
                ? "••••••••"
                : "$128,450.80"}
            </p>

            <p className="app-muted mt-2 text-xs">
              Illustrative preview in USD
            </p>
          </div>

          <div className="mt-4">
            <PremiumBanner
              variant="info"
              title="Display protection"
            >
              Privacy mode hides values in
              supported interfaces. It does
              not encrypt financial information
              or replace account security.
            </PremiumBanner>
          </div>
        </SettingsSection>

        {/* =================================
            15. TRADING CHART SETTINGS
        ================================= */}

        <SettingsSection
          icon={ChartCandlestick}
          title="Trading chart preferences"
          description="Configure your preferred chart workspace"
        >
          <p className="app-label">
            Default chart type
          </p>

          <PremiumSegmentedControl
            label="Chart type"
            value={preferences.chartType}
            options={CHART_TYPES.map((type) => ({
              value: type,

              label:
                type.charAt(0).toUpperCase() +
                type.slice(1),
            }))}
            onChange={setChartType}
          />

          <div className="mt-4">
            <SettingsSelect
              id="chart-timeframe"
              label="Default chart timeframe"
              value={preferences.chartTimeframe}
              options={CHART_TIMEFRAMES.map(
                (timeframe) => ({
                  value: timeframe,
                  label: timeframe,
                })
              )}
              onChange={setChartTimeframe}
            />
          </div>

          <SettingsDivider />

          <PremiumToggle
            icon={BarChart3}
            title="Show trading volume"
            description="Display volume bars"
            checked={preferences.showVolume}
            onChange={setShowVolume}
          />

          <SettingsDivider />

          <PremiumToggle
            icon={Grid3X3}
            title="Show chart grid"
            description="Display chart reference lines"
            checked={preferences.showChartGrid}
            onChange={setShowChartGrid}
          />

          <ChartPreview
            type={preferences.chartType}
            showGrid={preferences.showChartGrid}
            showVolume={preferences.showVolume}
          />
        </SettingsSection>

        {/* =================================
            16. NOTIFICATION PREFERENCES
        ================================= */}

        <SettingsSection
          icon={Bell}
          title="Notifications"
          description="Manage optional event feedback"
        >
          <PremiumToggle
            icon={Activity}
            title="Price alerts"
            description="Preferred price alert feedback"
            checked={preferences.priceAlerts}
            onChange={(enabled) =>
              setNotificationPreference(
                "priceAlerts",
                enabled
              )
            }
          />

          <SettingsDivider />

          <PremiumToggle
            icon={ChartCandlestick}
            title="Order notifications"
            description="Order placement and execution feedback"
            checked={preferences.orderNotifications}
            onChange={(enabled) =>
              setNotificationPreference(
                "orderNotifications",
                enabled
              )
            }
          />

          <SettingsDivider />

          <PremiumToggle
            icon={Wallet}
            title="Wallet notifications"
            description="Confirmed transaction feedback"
            checked={preferences.walletNotifications}
            onChange={(enabled) =>
              setNotificationPreference(
                "walletNotifications",
                enabled
              )
            }
          />

          <SettingsDivider />

          <PremiumToggle
            icon={ShieldCheck}
            title="Security feedback"
            description="Optional sound and vibration for security events"
            checked={preferences.securityNotifications}
            onChange={(enabled) =>
              setNotificationPreference(
                "securityNotifications",
                enabled
              )
            }
          />

          <div className="mt-4">
            <PremiumBanner
              variant="info"
              title="Notification preferences"
            >
              Preferences are saved locally.
              Live alerts and notification delivery
              require backend integration.
              Mandatory security notices must
              remain available.
            </PremiumBanner>
          </div>
        </SettingsSection>

        {/* =================================
            17. DATA & STORAGE
        ================================= */}

        <SettingsSection
          icon={Database}
          title="Data & preferences"
          description="Manage your saved application settings"
        >
          <div className="flex items-center justify-between gap-3 py-3">
            <div>
              <p className="text-sm font-semibold">
                Automatic saving
              </p>

              <p className="app-muted mt-1 text-xs">
                Local device storage
              </p>
            </div>

            <PremiumStatus
              status={
                storageAvailable
                  ? "success"
                  : "warning"
              }
            >
              {storageAvailable
                ? "Available"
                : "Unavailable"}
            </PremiumStatus>
          </div>

          <SettingsDivider />

          <div className="flex items-center justify-between gap-3 py-3">
            <div>
              <p className="text-sm font-semibold">
                Account synchronization
              </p>

              <p className="app-muted mt-1 text-xs">
                Cross-device preferences
              </p>
            </div>

            <PremiumStatus status="neutral">
              Not connected
            </PremiumStatus>
          </div>

          <SettingsDivider />

          {!confirmReset ? (
            <PremiumButton
              variant="outline"
              icon={RotateCcw}
              fullWidth
              className="mt-3"
              onClick={() =>
                setConfirmReset(true)
              }
            >
              Reset all preferences
            </PremiumButton>
          ) : (
            <div className="mt-4">
              <PremiumBanner
                variant="warning"
                title="Reset preferences?"
              >
                This will restore the default
                theme, currency, interaction
                and chart settings. It will
                not delete account data.
              </PremiumBanner>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <PremiumButton
                  variant="glass"
                  onClick={() =>
                    setConfirmReset(false)
                  }
                >
                  Cancel
                </PremiumButton>

                <PremiumButton
                  variant="danger"
                  onClick={handleReset}
                >
                  Confirm reset
                </PremiumButton>
              </div>
            </div>
          )}
        </SettingsSection>

        {/* =================================
            18. APPLICATION INFORMATION
        ================================= */}

        <SettingsSection
          icon={Info}
          title="About SPL Tradex Pro"
          description="Application information"
        >
          <div className="gold-card rounded-2xl p-5">
            <div className="mark mb-4 flex h-14 w-14 items-center justify-center">
              <Activity
                size={28}
                aria-hidden="true"
              />
            </div>

            <h3 className="gold-text text-xl font-bold">
              SPL Tradex Pro
            </h3>

            <p className="app-muted mt-2 text-xs">
              Premium Crypto & Forex Platform
            </p>

            <div className="mt-4">
              <PremiumStatus status="info">
                Development edition
              </PremiumStatus>
            </div>
          </div>

          <div className="mt-4 space-y-4 text-sm">
            <div className="flex justify-between">
              <span className="app-muted">
                Application version
              </span>

              <span className="font-semibold">
                {APP_CONFIG.version}
              </span>
            </div>

            <SettingsDivider />

            <div className="flex justify-between">
              <span className="app-muted">
                Supported markets
              </span>

              <span className="font-semibold">
                Crypto & Forex
              </span>
            </div>

            <SettingsDivider />

            <div className="flex justify-between">
              <span className="app-muted">
                Trading mode
              </span>

              <span className="font-semibold">
                Disabled
              </span>
            </div>

            <SettingsDivider />

            <div className="flex justify-between">
              <span className="app-muted">
                Market data
              </span>

              <span className="font-semibold">
                Sample
              </span>
            </div>
          </div>
        </SettingsSection>
      </div>

      {/* ===================================
          19. SETTINGS FOOTER
      =================================== */}

      <footer className="app-muted mt-8 pb-5 text-center text-xs">
        <div className="mb-2 flex items-center justify-center gap-2">
          <ShieldCheck
            size={15}
            aria-hidden="true"
          />

          <span>
            Device-local preferences
          </span>
        </div>

        <p>
          © {new Date().getFullYear()} SPL Tradex Pro
        </p>

        <p className="mt-1">
          Premium Edition • Version {APP_CONFIG.version}
        </p>
      </footer>
    </main>
  );
}

// ==========================================
// END — SPL TRADEX PRO SETTINGS PAGE
// ==========================================

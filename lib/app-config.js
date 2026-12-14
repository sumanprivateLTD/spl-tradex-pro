
// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL APPLICATION CONFIGURATION
// VERSION 2.0
// ==========================================

// 01. PREMIUM APPLICATION THEMES

export const THEMES = [
  {
    id: "dark",
    label: "Black & Ultra Gold",
    background: "#08090b",
    surface: "#191a1d",
    text: "#f6f4ef",
    accent: "#efc872",
    border: "#ffffff17",
  },
  {
    id: "light",
    label: "Premium White & Gold",
    background: "#f7f8fa",
    surface: "#ffffff",
    text: "#17191f",
    accent: "#94651d",
    border: "#dedfe4",
  },
];

// ==========================================
// 02. SUPPORTED DISPLAY CURRENCIES
// ==========================================

export const CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "INR",
  "JPY",
  "AUD",
  "CAD",
  "CHF",
  "SGD",
  "AED",
];

export const CURRENCY_DETAILS = {
  USD: {
    name: "US Dollar",
    symbol: "$",
    locale: "en-US",
  },
  EUR: {
    name: "Euro",
    symbol: "€",
    locale: "en-IE",
  },
  GBP: {
    name: "British Pound",
    symbol: "£",
    locale: "en-GB",
  },
  INR: {
    name: "Indian Rupee",
    symbol: "₹",
    locale: "en-IN",
  },
  JPY: {
    name: "Japanese Yen",
    symbol: "¥",
    locale: "ja-JP",
  },
  AUD: {
    name: "Australian Dollar",
    symbol: "A$",
    locale: "en-AU",
  },
  CAD: {
    name: "Canadian Dollar",
    symbol: "C$",
    locale: "en-CA",
  },
  CHF: {
    name: "Swiss Franc",
    symbol: "CHF",
    locale: "en-CH",
  },
  SGD: {
    name: "Singapore Dollar",
    symbol: "S$",
    locale: "en-SG",
  },
  AED: {
    name: "UAE Dirham",
    symbol: "AED",
    locale: "en-AE",
  },
};

// Additional languages will be enabled
// after translation dictionaries are ready.

export const LANGUAGES = ["en"];

// ==========================================
// 03. CHART PREFERENCES
// ==========================================

export const CHART_TYPES = [
  "candlestick",
  "line",
  "area",
  "bar",
];

export const CHART_TIMEFRAMES = [
  "1m",
  "5m",
  "15m",
  "30m",
  "1h",
  "4h",
  "1d",
  "1w",
  "1M",
];

// ==========================================
// 04. DEFAULT USER PREFERENCES
// ==========================================

export const DEFAULT_PREFERENCES = Object.freeze({
  theme: "dark",

  currency: "USD",

  language: "en",

  sound: false,

  haptics: false,

  soundVolume: 40,

  animations: true,

  privacyMode: false,

  compactMode: false,

  chartType: "candlestick",

  chartTimeframe: "1h",

  showVolume: true,

  showChartGrid: true,

  priceAlerts: false,

  orderNotifications: true,

  walletNotifications: true,

  securityNotifications: true,
});

// ==========================================
// 05. GLOBAL APPLICATION SETTINGS
// ==========================================

export const APP_CONFIG = {
  name: "SPL Tradex Pro",

  shortName: "SPL Tradex",

  version: "0.2.0",

  preferencesVersion: 2,

  // Preserve existing saved preferences.
  storageKey:
    "spl_tradex_pro_preferences_v1",

  baseCurrency: "USD",

  marketCategories: [
    "crypto",
    "forex",
  ],

  motion: {
    buttonMs: 180,
    cardMs: 480,
    chartMs: 850,
    modalMs: 280,
    pageMs: 350,
  },

  sound: {
    volume: 0.04,
    maxVolume: 0.1,
    durationMs: 200,
    cooldownMs: 100,
  },

  haptics: {
    defaultEnabled: false,
    clickDurationMs: 8,
  },

  colors: {
    rise: "#56dcb0",
    fall: "#ff7b85",
    gold: "#efc872",
    warning: "#f4b942",
    info: "#70aaff",
  },

  marketData: {
    defaultTimeframe: "1h",
    refreshIntervalMs: 15000,
    staleAfterMs: 60000,
    defaultChartType: "candlestick",
  },
};

// ==========================================
// 06. DEVELOPMENT FEATURE FLAGS
// ==========================================

// UI flags are not security controls.
// Real-money operations must also be
// blocked and validated by the backend.

export const FEATURE_FLAGS = Object.freeze({
  cryptoMarket: true,

  forexMarket: true,

  indianMarket: false,

  sampleMarketData: true,

  liveMarketData: false,

  paperTrading: false,

  realTrading: false,

  realDeposits: false,

  realWithdrawals: false,

  wallet: false,

  portfolioAnalytics: false,

  priceAlerts: false,

  advancedCharts: false,

  adminPanel: false,

  kycVerification: false,

  twoFactorAuthentication: false,
});

// ==========================================
// 07. INTERNAL VALIDATION UTILITIES
// ==========================================

function normalizeBoolean(
  value,
  fallback
) {
  return typeof value === "boolean"
    ? value
    : fallback;
}

function normalizeOption(
  value,
  allowedValues,
  fallback
) {
  return allowedValues.includes(value)
    ? value
    : fallback;
}

function normalizeNumber(
  value,
  fallback,
  min,
  max
) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value)
  ) {
    return fallback;
  }

  return Math.min(
    max,
    Math.max(min, value)
  );
}

// ==========================================
// 08. ADVANCED PREFERENCE VALIDATION
// ==========================================

export function normalizePreferences(value) {
  const input =
    value &&
    typeof value === "object" &&
    !Array.isArray(value)
      ? value
      : {};

  const defaults = DEFAULT_PREFERENCES;

  return {
    theme: normalizeOption(
      input.theme,
      THEMES.map((theme) => theme.id),
      defaults.theme
    ),

    currency: normalizeOption(
      input.currency,
      CURRENCIES,
      defaults.currency
    ),

    language: normalizeOption(
      input.language,
      LANGUAGES,
      defaults.language
    ),

    sound: normalizeBoolean(
      input.sound,
      defaults.sound
    ),

    haptics: normalizeBoolean(
      input.haptics,
      defaults.haptics
    ),

    soundVolume: Math.round(
      normalizeNumber(
        input.soundVolume,
        defaults.soundVolume,
        0,
        100
      )
    ),

    animations: normalizeBoolean(
      input.animations,
      defaults.animations
    ),

    privacyMode: normalizeBoolean(
      input.privacyMode,
      defaults.privacyMode
    ),

    compactMode: normalizeBoolean(
      input.compactMode,
      defaults.compactMode
    ),

    chartType: normalizeOption(
      input.chartType,
      CHART_TYPES,
      defaults.chartType
    ),

    chartTimeframe: normalizeOption(
      input.chartTimeframe,
      CHART_TIMEFRAMES,
      defaults.chartTimeframe
    ),

    showVolume: normalizeBoolean(
      input.showVolume,
      defaults.showVolume
    ),

    showChartGrid: normalizeBoolean(
      input.showChartGrid,
      defaults.showChartGrid
    ),

    priceAlerts: normalizeBoolean(
      input.priceAlerts,
      defaults.priceAlerts
    ),

    orderNotifications: normalizeBoolean(
      input.orderNotifications,
      defaults.orderNotifications
    ),

    walletNotifications: normalizeBoolean(
      input.walletNotifications,
      defaults.walletNotifications
    ),

    securityNotifications: normalizeBoolean(
      input.securityNotifications,
      defaults.securityNotifications
    ),
  };
}

// ==========================================
// 09. GLOBAL THEME RESOLVER
// ==========================================

export function getTheme(themeId) {
  return (
    THEMES.find(
      (theme) => theme.id === themeId
    ) ?? THEMES[0]
  );
}

// ==========================================
// 10. CURRENCY INFORMATION RESOLVER
// ==========================================

export function getCurrencyDetails(currency) {
  const code = CURRENCIES.includes(currency)
    ? currency
    : APP_CONFIG.baseCurrency;

  return {
    code,
    ...CURRENCY_DETAILS[code],
  };
}

// ==========================================
// 11. GLOBAL CURRENCY FORMATTER
// ==========================================

// Formats an amount already denominated
// in the selected currency.
// Does not convert exchange rates.

export function formatCurrency(
  amount,
  currency = "USD",
  locale = "en-US",
  options = {}
) {
  if (!Number.isFinite(amount)) {
    return "—";
  }

  const code = CURRENCIES.includes(currency)
    ? currency
    : APP_CONFIG.baseCurrency;

  try {
    return new Intl.NumberFormat(locale, {
      ...options,
      style: "currency",
      currency: code,
    }).format(amount);
  } catch {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
    }).format(amount);
  }
}

// ==========================================
// 12. MARKET PRICE FORMATTER
// ==========================================

export function formatMarketPrice(
  amount,
  currency = "USD"
) {
  if (!Number.isFinite(amount)) {
    return "—";
  }

  const absoluteAmount = Math.abs(amount);

  let decimals = 2;

  if (
    absoluteAmount > 0 &&
    absoluteAmount < 0.0001
  ) {
    decimals = 10;
  } else if (
    absoluteAmount > 0 &&
    absoluteAmount < 0.01
  ) {
    decimals = 8;
  } else if (
    absoluteAmount > 0 &&
    absoluteAmount < 1
  ) {
    decimals = 6;
  }

  return formatCurrency(
    amount,
    currency,
    "en-US",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: decimals,
    }
  );
}

// ==========================================
// 13. FOREX QUOTE FORMATTER
// ==========================================

export function formatForexQuote(
  amount,
  quoteCurrency = "USD"
) {
  if (!Number.isFinite(amount)) {
    return "—";
  }

  const decimals =
    quoteCurrency === "JPY" ? 3 : 5;

  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

// ==========================================
// 14. GLOBAL NUMBER FORMATTER
// ==========================================

export function formatNumber(
  value,
  decimals = 2
) {
  if (!Number.isFinite(value)) {
    return "—";
  }

  const digits = Math.round(
    normalizeNumber(decimals, 2, 0, 12)
  );

  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

// ==========================================
// 15. COMPACT MARKET NUMBER FORMATTER
// ==========================================

export function formatCompactNumber(value) {
  if (!Number.isFinite(value)) {
    return "—";
  }

  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

// ==========================================
// 16. PROFIT AND LOSS FORMATTER
// ==========================================

// Input example: 2.5 represents 2.5%.

export function formatPercentage(
  value,
  decimals = 2
) {
  if (!Number.isFinite(value)) {
    return "—";
  }

  const digits = Math.round(
    normalizeNumber(decimals, 2, 0, 8)
  );

  return new Intl.NumberFormat("en-US", {
    style: "percent",
    signDisplay: "exceptZero",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value / 100);
}

// ==========================================
// 17. MARKET MOVEMENT STATUS
// ==========================================

export function getPriceDirection(value) {
  if (
    !Number.isFinite(value) ||
    value === 0
  ) {
    return "neutral";
  }

  return value > 0
    ? "positive"
    : "negative";
}

// ==========================================
// 18. PRIVACY MODE FORMATTER
// ==========================================

export function formatPrivateBalance(
  amount,
  currency = "USD",
  privacyMode = false
) {
  if (privacyMode) {
    return "••••••";
  }

  return formatCurrency(
    amount,
    currency
  );
}

// ==========================================
// 19. SOUND VOLUME CONVERSION
// ==========================================

// Convert UI volume (0–100)
// to audio engine gain (0–0.1).

export function getSoundGain(volume) {
  const safeVolume = normalizeNumber(
    volume,
    DEFAULT_PREFERENCES.soundVolume,
    0,
    100
  );

  return (
    (safeVolume / 100) *
    APP_CONFIG.sound.maxVolume
  );
}

// ==========================================
// 20. FEATURE AVAILABILITY
// ==========================================

export function isFeatureEnabled(feature) {
  return (
    Object.hasOwn(FEATURE_FLAGS, feature) &&
    FEATURE_FLAGS[feature] === true
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED APPLICATION CONFIGURATION
// ==========================================

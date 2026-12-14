// ==========================================
// SPL TRADEX PRO
// Central Application Configuration
// ==========================================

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
    label: "Premium White",
    background: "#f7f8fa",
    surface: "#ffffff",
    text: "#17191f",
    accent: "#94651d",
    border: "#dedfe4",
  },
];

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

export const LANGUAGES = ["en"];

// ==========================================
// DEFAULT USER PREFERENCES
// ==========================================

export const DEFAULT_PREFERENCES = Object.freeze({
  theme: "dark",
  currency: "USD",
  language: "en",
  sound: false,
  animations: true,
});

// ==========================================
// GLOBAL APPLICATION SETTINGS
// ==========================================

export const APP_CONFIG = {
  name: "SPL Tradex Pro",

  storageKey: "spl_tradex_pro_preferences_v1",

  marketCategories: ["crypto", "forex"],

  motion: {
    buttonMs: 180,
    cardMs: 480,
    chartMs: 850,
  },

  sound: {
    volume: 0.04,
    durationMs: 200,
  },

  colors: {
    rise: "#56dcb0",
    fall: "#ff7b85",
  },
};

// ==========================================
// USER PREFERENCES VALIDATION
// ==========================================

export function normalizePreferences(value) {
  const input =
    value && typeof value === "object"
      ? value
      : {};

  return {
    theme:
      THEMES.find(
        (theme) => theme.id === input.theme
      )?.id ?? DEFAULT_PREFERENCES.theme,

    currency:
      CURRENCIES.find(
        (currency) => currency === input.currency
      ) ?? DEFAULT_PREFERENCES.currency,

    language:
      LANGUAGES.find(
        (language) => language === input.language
      ) ?? DEFAULT_PREFERENCES.language,

    sound:
      typeof input.sound === "boolean"
        ? input.sound
        : DEFAULT_PREFERENCES.sound,

    animations:
      typeof input.animations === "boolean"
        ? input.animations
        : DEFAULT_PREFERENCES.animations,
  };
}

// ==========================================
// GLOBAL CURRENCY FORMATTER
// ==========================================

// Formats an amount already denominated
// in the selected currency.
// Does not perform exchange-rate conversion.

export function formatCurrency(
  amount,
  currency,
  locale = "en-US"
) {
  if (!Number.isFinite(amount)) {
    return "—";
  }

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(amount);
}

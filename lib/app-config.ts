// SPL TRADEX PRO — Central application configuration

export const THEMES = [
  { id: 'dark', label: 'Black & Ultra Gold', background: '#08090b', surface: '#191a1d', text: '#f6f4ef', accent: '#efc872', border: '#ffffff17' },
  { id: 'light', label: 'Premium White', background: '#f7f8fa', surface: '#ffffff', text: '#17191f', accent: '#94651d', border: '#dedfe4' },
] as const;

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD', 'CHF', 'SGD', 'AED'] as const;
export const LANGUAGES = ['en'] as const;
export type AppTheme = (typeof THEMES)[number]['id'];
export type AppCurrency = (typeof CURRENCIES)[number];
export type AppLanguage = (typeof LANGUAGES)[number];

export interface AppPreferences {
  theme: AppTheme;
  currency: AppCurrency;
  language: AppLanguage;
  sound: boolean;
  animations: boolean;
}

export const DEFAULT_PREFERENCES: Readonly<AppPreferences> = Object.freeze({
  theme: 'dark',
  currency: 'USD',
  language: 'en',
  sound: false,
  animations: true,
});

export const APP_CONFIG = {
  name: 'SPL Tradex Pro',
  storageKey: 'spl_tradex_pro_preferences_v1',
  marketCategories: ['crypto', 'forex'],
  motion: { buttonMs: 180, cardMs: 480, chartMs: 850 },
  sound: { volume: 0.04, durationMs: 200 },
  colors: { rise: '#56dcb0', fall: '#ff7b85' },
} as const;

// Validate persisted preferences before using them in the UI.
export function normalizePreferences(value: unknown): AppPreferences {
  const input = value && typeof value === 'object'
    ? value as Record<string, unknown> : {};
  return {
    theme: THEMES.find(theme => theme.id === input.theme)?.id ?? DEFAULT_PREFERENCES.theme,
    currency: CURRENCIES.find(currency => currency === input.currency) ?? DEFAULT_PREFERENCES.currency,
    language: LANGUAGES.find(language => language === input.language) ?? DEFAULT_PREFERENCES.language,
    sound: typeof input.sound === 'boolean' ? input.sound : DEFAULT_PREFERENCES.sound,
    animations: typeof input.animations === 'boolean' ? input.animations : DEFAULT_PREFERENCES.animations,
  };
}

// Formats an amount already denominated in the selected currency.
// This function does not perform exchange-rate conversion.
export function formatCurrency(amount: number, currency: AppCurrency, locale = 'en-US'): string {
  if (!Number.isFinite(amount)) return '—';
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
}

"use client";

// ==========================================
// SPL TRADEX PRO
// Global App Preferences Context
// ==========================================

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  APP_CONFIG,
  DEFAULT_PREFERENCES,
  THEMES,
  normalizePreferences,
} from "@/lib/app-config";

// ==========================================
// CREATE GLOBAL CONTEXT
// ==========================================

const PreferencesContext = createContext(null);

// ==========================================
// APP PREFERENCES PROVIDER
// ==========================================

export function AppPreferencesProvider({ children }) {
  const [preferences, setPreferences] = useState(
    () => ({ ...DEFAULT_PREFERENCES })
  );

  const [ready, setReady] = useState(false);

  // Load saved user preferences
  useEffect(() => {
    try {
      const stored = localStorage.getItem(
        APP_CONFIG.storageKey
      );

      if (stored) {
        setPreferences(
          normalizePreferences(JSON.parse(stored))
        );
      }
    } catch {
      // Storage unavailable or invalid JSON.
    } finally {
      setReady(true);
    }
  }, []);

  // Save user preferences
  useEffect(() => {
    if (!ready) return;

    try {
      localStorage.setItem(
        APP_CONFIG.storageKey,
        JSON.stringify(preferences)
      );
    } catch {
      // Keep preferences available for this session.
    }
  }, [preferences, ready]);

  // ==========================================
  // GLOBAL THEME ENGINE
  // ==========================================

  useEffect(() => {
    const root = document.documentElement;

    const theme =
      THEMES.find(
        (item) => item.id === preferences.theme
      ) ?? THEMES[0];

    root.dataset.theme = theme.id;

    root.dataset.animations =
      preferences.animations ? "on" : "off";

    root.style.colorScheme = theme.id;

    root.lang = preferences.language;

    root.style.setProperty(
      "--app-background",
      theme.background
    );

    root.style.setProperty(
      "--app-surface",
      theme.surface
    );

    root.style.setProperty(
      "--app-text",
      theme.text
    );

    root.style.setProperty(
      "--app-accent",
      theme.accent
    );

    root.style.setProperty(
      "--app-border",
      theme.border
    );
  }, [
    preferences.theme,
    preferences.animations,
    preferences.language,
  ]);

  // ==========================================
  // UPDATE USER PREFERENCES
  // ==========================================

  const updatePreferences = useCallback((patch) => {
    setPreferences((previous) =>
      normalizePreferences({
        ...previous,
        ...patch,
      })
    );
  }, []);

  // ==========================================
  // RESET USER PREFERENCES
  // ==========================================

  const resetPreferences = useCallback(() => {
    setPreferences({
      ...DEFAULT_PREFERENCES,
    });
  }, []);

  // ==========================================
  // GLOBAL PREFERENCES CONTROLS
  // ==========================================

  const value = useMemo(
    () => ({
      preferences,

      ready,

      updatePreferences,

      setTheme: (theme) =>
        updatePreferences({ theme }),

      setCurrency: (currency) =>
        updatePreferences({ currency }),

      setLanguage: (language) =>
        updatePreferences({ language }),

      setSound: (sound) =>
        updatePreferences({ sound }),

      setAnimations: (animations) =>
        updatePreferences({ animations }),

      resetPreferences,
    }),
    [
      preferences,
      ready,
      updatePreferences,
      resetPreferences,
    ]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

// ==========================================
// GLOBAL PREFERENCES HOOK
// ==========================================

export function useAppPreferences() {
  const context = useContext(PreferencesContext);

  if (!context) {
    throw new Error(
      "useAppPreferences must be used within AppPreferencesProvider"
    );
  }

  return context;
}

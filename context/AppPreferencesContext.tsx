"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { APP_CONFIG, DEFAULT_PREFERENCES, THEMES, normalizePreferences, type AppPreferences, type AppTheme, type AppCurrency, type AppLanguage } from "@/lib/app-config";

type PreferencesContextValue = {
  preferences: AppPreferences;
  ready: boolean;
  updatePreferences: (patch: Partial<AppPreferences>) => void;
  setTheme: (theme: AppTheme) => void;
  setCurrency: (currency: AppCurrency) => void;
  setLanguage: (language: AppLanguage) => void;
  setSound: (sound: boolean) => void;
  setAnimations: (animations: boolean) => void;
  resetPreferences: () => void;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function AppPreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<AppPreferences>(() => ({ ...DEFAULT_PREFERENCES }));
  const [ready, setReady] = useState(false);

  // Load saved preferences after hydration.
  useEffect(() => {
    try {
      const stored = localStorage.getItem(APP_CONFIG.storageKey);
      if (stored) setPreferences(normalizePreferences(JSON.parse(stored)));
    } catch {
      // Storage may be unavailable or contain invalid JSON.
    } finally {
      setReady(true);
    }
  }, []);

  // Never overwrite saved settings before the initial read completes.
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(APP_CONFIG.storageKey, JSON.stringify(preferences));
    } catch {
      // Preferences remain available for the current session.
    }
  }, [preferences, ready]);

  // Expose theme tokens for the global CSS design system.
  useEffect(() => {
    const root = document.documentElement;
    const theme = THEMES.find(item => item.id === preferences.theme) ?? THEMES[0];
    root.dataset.theme = theme.id;
    root.dataset.animations = preferences.animations ? "on" : "off";
    root.style.colorScheme = theme.id;
    root.lang = preferences.language;
    root.style.setProperty("--app-background", theme.background);
    root.style.setProperty("--app-surface", theme.surface);
    root.style.setProperty("--app-text", theme.text);
    root.style.setProperty("--app-accent", theme.accent);
    root.style.setProperty("--app-border", theme.border);
  }, [preferences.theme, preferences.animations, preferences.language]);

  const updatePreferences = useCallback((patch: Partial<AppPreferences>) => {
    setPreferences(previous => normalizePreferences({ ...previous, ...patch }));
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences({ ...DEFAULT_PREFERENCES });
  }, []);

  const value = useMemo<PreferencesContextValue>(() => ({
    preferences,
    ready,
    updatePreferences,
    setTheme: theme => updatePreferences({ theme }),
    setCurrency: currency => updatePreferences({ currency }),
    setLanguage: language => updatePreferences({ language }),
    setSound: sound => updatePreferences({ sound }),
    setAnimations: animations => updatePreferences({ animations }),
    resetPreferences,
  }), [preferences, ready, updatePreferences, resetPreferences]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function useAppPreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error("useAppPreferences must be used within AppPreferencesProvider");
  return context;
}

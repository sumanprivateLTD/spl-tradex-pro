
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL PREFERENCES CONTEXT
// VERSION 2.0
// ==========================================

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";

import {
  APP_CONFIG,
  DEFAULT_PREFERENCES,
  normalizePreferences,
  getTheme,
  getCurrencyDetails,
  getSoundGain,
  formatCurrency,
  formatMarketPrice,
  formatPrivateBalance,
} from "@/lib/app-config";

import {
  configureInteractions,
  getInteractionCapabilities,
  playInteraction,
  stopAllSounds,
  stopHaptics,
  disposeInteractions,
} from "@/lib/interaction-engine";

// ==========================================
// 01. GLOBAL CONTEXT
// ==========================================

const PreferencesContext = createContext(null);

// ==========================================
// 02. SAFE STORAGE UTILITIES
// ==========================================

function readStoredPreferences() {
  if (typeof window === "undefined") {
    return { ...DEFAULT_PREFERENCES };
  }

  try {
    const stored = window.localStorage.getItem(
      APP_CONFIG.storageKey
    );

    return stored
      ? normalizePreferences(JSON.parse(stored))
      : { ...DEFAULT_PREFERENCES };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

function saveStoredPreferences(preferences) {
  try {
    const serialized = JSON.stringify(preferences);

    if (
      window.localStorage.getItem(
        APP_CONFIG.storageKey
      ) !== serialized
    ) {
      window.localStorage.setItem(
        APP_CONFIG.storageKey,
        serialized
      );
    }

    return true;
  } catch {
    return false;
  }
}

// ==========================================
// 03. GLOBAL THEME ENGINE
// ==========================================

function applyDocumentPreferences(preferences) {
  if (typeof document === "undefined") {
    return;
  }

  const root = document.documentElement;

  const theme = getTheme(preferences.theme);

  root.dataset.theme = theme.id;

  root.dataset.animations =
    preferences.animations ? "on" : "off";

  root.dataset.privacy =
    preferences.privacyMode ? "on" : "off";

  root.dataset.density =
    preferences.compactMode
      ? "compact"
      : "comfortable";

  root.dataset.currency =
    preferences.currency;

  root.dataset.sound =
    preferences.sound ? "on" : "off";

  root.dataset.haptics =
    preferences.haptics ? "on" : "off";

  root.style.colorScheme = theme.id;

  root.lang = preferences.language;

  const themeVariables = {
    "--app-background": theme.background,
    "--app-surface": theme.surface,
    "--app-text": theme.text,
    "--app-accent": theme.accent,
    "--app-border": theme.border,
  };

  Object.entries(themeVariables).forEach(
    ([property, value]) => {
      root.style.setProperty(property, value);
    }
  );

  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((element) => {
      element.setAttribute(
        "content",
        theme.background
      );
    });
}

// ==========================================
// 04. GLOBAL PREFERENCES PROVIDER
// ==========================================

export function AppPreferencesProvider({
  children,
}) {
  const [preferences, setPreferences] =
    useState(() => ({
      ...DEFAULT_PREFERENCES,
    }));

  const [ready, setReady] = useState(false);

  const [storageAvailable, setStorageAvailable] =
    useState(true);

  const [capabilities, setCapabilities] =
    useState({
      audio: false,
      haptics: false,
    });

  const [systemReducedMotion, setSystemReducedMotion] =
    useState(false);

  // ========================================
  // 05. INITIALIZE USER PREFERENCES
  // ========================================

  useLayoutEffect(() => {
    const saved = readStoredPreferences();

    applyDocumentPreferences(saved);

    setPreferences(saved);

    setCapabilities(
      getInteractionCapabilities()
    );

    setReady(true);
  }, []);

  // ========================================
  // 06. PERSIST USER PREFERENCES
  // ========================================

  useEffect(() => {
    if (!ready) return;

    const saved =
      saveStoredPreferences(preferences);

    setStorageAvailable(saved);
  }, [preferences, ready]);

  // ========================================
  // 07. MULTI-TAB SYNCHRONIZATION
  // ========================================

  useEffect(() => {
    function handleStorage(event) {
      if (
        event.key !== APP_CONFIG.storageKey &&
        event.key !== null
      ) {
        return;
      }

      try {
        if (event.storageArea !== window.localStorage) {
          return;
        }

        const next = event.newValue
          ? normalizePreferences(
              JSON.parse(event.newValue)
            )
          : { ...DEFAULT_PREFERENCES };

        setPreferences((previous) => {
          if (
            JSON.stringify(previous) ===
            JSON.stringify(next)
          ) {
            return previous;
          }

          return next;
        });
      } catch {
        // Ignore invalid or unavailable storage.
      }
    }

    window.addEventListener(
      "storage",
      handleStorage
    );

    return () => {
      window.removeEventListener(
        "storage",
        handleStorage
      );
    };
  }, []);

  // ========================================
  // 08. SYSTEM ACCESSIBILITY DETECTION
  // ========================================

  useEffect(() => {
    if (
      typeof window.matchMedia !== "function"
    ) {
      return;
    }

    const media = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    function handleChange() {
      setSystemReducedMotion(media.matches);
    }

    handleChange();

    if (media.addEventListener) {
      media.addEventListener(
        "change",
        handleChange
      );

      return () => {
        media.removeEventListener(
          "change",
          handleChange
        );
      };
    }

    if (media.addListener) {
      media.addListener(handleChange);

      return () => {
        media.removeListener(handleChange);
      };
    }
  }, []);

  // ========================================
  // 09. EFFECTIVE ANIMATION SETTINGS
  // ========================================

  const animationsEnabled =
    preferences.animations &&
    !systemReducedMotion;

  // ========================================
  // 10. APPLY GLOBAL DESIGN SETTINGS
  // ========================================

  useLayoutEffect(() => {
    if (!ready) return;

    applyDocumentPreferences({
      ...preferences,
      animations: animationsEnabled,
    });
  }, [
    preferences,
    animationsEnabled,
    ready,
  ]);

  // ========================================
  // 11. SOUND & HAPTIC INTEGRATION
  // ========================================

  useEffect(() => {
    if (!ready) return;

    configureInteractions({
      sound:
        preferences.sound &&
        capabilities.audio,

      haptics:
        preferences.haptics &&
        capabilities.haptics,

      volume: getSoundGain(
        preferences.soundVolume
      ),
    });
  }, [
    ready,
    preferences.sound,
    preferences.haptics,
    preferences.soundVolume,
    capabilities.audio,
    capabilities.haptics,
  ]);

  // ========================================
  // 12. BACKGROUND TAB PROTECTION
  // ========================================

  useEffect(() => {
    function stopFeedback() {
      stopAllSounds();
      stopHaptics();
    }

    function handleVisibility() {
      if (
        document.visibilityState !== "visible"
      ) {
        stopFeedback();
      }
    }

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    window.addEventListener(
      "pagehide",
      stopFeedback
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );

      window.removeEventListener(
        "pagehide",
        stopFeedback
      );

      void disposeInteractions();
    };
  }, []);

  // ========================================
  // 13. SAFE PREFERENCE UPDATES
  // ========================================

  const updatePreferences = useCallback(
    (patch) => {
      if (
        !patch ||
        typeof patch !== "object" ||
        Array.isArray(patch)
      ) {
        return;
      }

      setPreferences((previous) =>
        normalizePreferences({
          ...previous,
          ...patch,
        })
      );
    },
    []
  );

  const resetPreferences = useCallback(() => {
    stopAllSounds();

    stopHaptics();

    configureInteractions({
      sound: false,
      haptics: false,
      volume: getSoundGain(
        DEFAULT_PREFERENCES.soundVolume
      ),
    });

    setPreferences({
      ...DEFAULT_PREFERENCES,
    });
  }, []);

  // ========================================
  // 14. THEME CONTROLS
  // ========================================

  const setTheme = useCallback(
    (theme) => {
      updatePreferences({ theme });
    },
    [updatePreferences]
  );

  const toggleTheme = useCallback(() => {
    setPreferences((previous) =>
      normalizePreferences({
        ...previous,

        theme:
          previous.theme === "dark"
            ? "light"
            : "dark",
      })
    );
  }, []);

  // ========================================
  // 15. CURRENCY & LANGUAGE CONTROLS
  // ========================================

  const setCurrency = useCallback(
    (currency) => {
      updatePreferences({ currency });
    },
    [updatePreferences]
  );

  const setLanguage = useCallback(
    (language) => {
      updatePreferences({ language });
    },
    [updatePreferences]
  );

  // ========================================
  // 16. SOUND CONTROLS
  // ========================================

  const setSound = useCallback(
    (sound) => {
      if (typeof sound !== "boolean") {
        return;
      }

      configureInteractions({
        sound: sound && capabilities.audio,
      });

      updatePreferences({ sound });
    },
    [updatePreferences, capabilities.audio]
  );

  const setSoundVolume = useCallback(
    (soundVolume) => {
      if (!Number.isFinite(soundVolume)) {
        return;
      }

      const volume = Math.round(
        Math.min(
          100,
          Math.max(0, soundVolume)
        )
      );

      configureInteractions({
        volume: getSoundGain(volume),
      });

      updatePreferences({
        soundVolume: volume,
      });
    },
    [updatePreferences]
  );

  // ========================================
  // 17. HAPTIC CONTROLS
  // ========================================

  const setHaptics = useCallback(
    (haptics) => {
      if (typeof haptics !== "boolean") {
        return;
      }

      configureInteractions({
        haptics:
          haptics && capabilities.haptics,
      });

      updatePreferences({ haptics });
    },
    [
      updatePreferences,
      capabilities.haptics,
    ]
  );

  // ========================================
  // 18. ANIMATION CONTROLS
  // ========================================

  const setAnimations = useCallback(
    (animations) => {
      updatePreferences({ animations });
    },
    [updatePreferences]
  );

  // ========================================
  // 19. PRIVACY MODE
  // ========================================

  const setPrivacyMode = useCallback(
    (privacyMode) => {
      updatePreferences({ privacyMode });
    },
    [updatePreferences]
  );

  const togglePrivacyMode = useCallback(() => {
    setPreferences((previous) =>
      normalizePreferences({
        ...previous,
        privacyMode: !previous.privacyMode,
      })
    );
  }, []);

  // ========================================
  // 20. COMPACT DISPLAY MODE
  // ========================================

  const setCompactMode = useCallback(
    (compactMode) => {
      updatePreferences({ compactMode });
    },
    [updatePreferences]
  );

  // ========================================
  // 21. ADVANCED CHART PREFERENCES
  // ========================================

  const setChartType = useCallback(
    (chartType) => {
      updatePreferences({ chartType });
    },
    [updatePreferences]
  );

  const setChartTimeframe = useCallback(
    (chartTimeframe) => {
      updatePreferences({ chartTimeframe });
    },
    [updatePreferences]
  );

  const setShowVolume = useCallback(
    (showVolume) => {
      updatePreferences({ showVolume });
    },
    [updatePreferences]
  );

  const setShowChartGrid = useCallback(
    (showChartGrid) => {
      updatePreferences({ showChartGrid });
    },
    [updatePreferences]
  );

  // ========================================
  // 22. NOTIFICATION PREFERENCES
  // ========================================

  const setNotificationPreference =
    useCallback(
      (category, enabled) => {
        const allowedCategories = [
          "priceAlerts",
          "orderNotifications",
          "walletNotifications",
          "securityNotifications",
        ];

        if (
          !allowedCategories.includes(category) ||
          typeof enabled !== "boolean"
        ) {
          return;
        }

        updatePreferences({
          [category]: enabled,
        });
      },
      [updatePreferences]
    );

  // ========================================
  // 23. UNIFIED INTERACTION FEEDBACK
  // ========================================

  const feedback = useCallback(
    async (event = "click", options = {}) => {
      if (!ready) {
        return {
          event,
          soundPlayed: false,
          hapticPlayed: false,
        };
      }

      // Respect notification preferences.
      const notificationPreferences = {
        priceAlert: "priceAlerts",
        orderPlaced: "orderNotifications",
        orderExecuted: "orderNotifications",
        orderCancelled: "orderNotifications",
        deposit: "walletNotifications",
        withdrawal: "walletNotifications",
        securityAlert: "securityNotifications",
      };

      const preferenceKey =
        notificationPreferences[event];

      if (
        preferenceKey &&
        !preferences[preferenceKey]
      ) {
        return {
          event,
          soundPlayed: false,
          hapticPlayed: false,
        };
      }

      return playInteraction(event, {
        sound:
          preferences.sound &&
          capabilities.audio &&
          options.sound !== false,

        haptics:
          preferences.haptics &&
          capabilities.haptics &&
          options.haptics !== false,
      });
    },
    [preferences, capabilities, ready]
  );

  // ========================================
  // 24. ACTIVE THEME & CURRENCY
  // ========================================

  const activeTheme = useMemo(
    () => getTheme(preferences.theme),
    [preferences.theme]
  );

  const activeCurrency = useMemo(
    () => getCurrencyDetails(
      preferences.currency
    ),
    [preferences.currency]
  );

  // ========================================
  // 25. SAFE FINANCIAL DISPLAY FORMATTERS
  // ========================================

  // Amount must already be denominated in
  // the supplied currency.
  // These functions do not convert money.

  const formatMoney = useCallback(
    (
      amount,
      amountCurrency = APP_CONFIG.baseCurrency
    ) => {
      const currency =
        getCurrencyDetails(amountCurrency);

      return formatCurrency(
        amount,
        currency.code,
        currency.locale
      );
    },
    []
  );

  const formatPrice = useCallback(
    (
      amount,
      amountCurrency = APP_CONFIG.baseCurrency
    ) => {
      return formatMarketPrice(
        amount,
        amountCurrency
      );
    },
    []
  );

  const formatBalance = useCallback(
    (
      amount,
      amountCurrency = APP_CONFIG.baseCurrency
    ) => {
      return formatPrivateBalance(
        amount,
        amountCurrency,
        preferences.privacyMode
      );
    },
    [preferences.privacyMode]
  );

  // ========================================
  // 26. GLOBAL CONTEXT VALUE
  // ========================================

  const value = useMemo(
    () => ({
      preferences,

      ready,

      storageAvailable,

      capabilities,

      activeTheme,

      activeCurrency,

      animationsEnabled,

      systemReducedMotion,

      isDarkMode:
        preferences.theme === "dark",

      isLightMode:
        preferences.theme === "light",

      updatePreferences,

      resetPreferences,

      setTheme,

      toggleTheme,

      setCurrency,

      setLanguage,

      setSound,

      setSoundVolume,

      setHaptics,

      setAnimations,

      setPrivacyMode,

      togglePrivacyMode,

      setCompactMode,

      setChartType,

      setChartTimeframe,

      setShowVolume,

      setShowChartGrid,

      setNotificationPreference,

      feedback,

      formatMoney,

      formatPrice,

      formatBalance,
    }),
    [
      preferences,
      ready,
      storageAvailable,
      capabilities,
      activeTheme,
      activeCurrency,
      animationsEnabled,
      systemReducedMotion,
      updatePreferences,
      resetPreferences,
      setTheme,
      toggleTheme,
      setCurrency,
      setLanguage,
      setSound,
      setSoundVolume,
      setHaptics,
      setAnimations,
      setPrivacyMode,
      togglePrivacyMode,
      setCompactMode,
      setChartType,
      setChartTimeframe,
      setShowVolume,
      setShowChartGrid,
      setNotificationPreference,
      feedback,
      formatMoney,
      formatPrice,
      formatBalance,
    ]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

// ==========================================
// 27. MAIN GLOBAL PREFERENCES HOOK
// ==========================================

export function useAppPreferences() {
  const context = useContext(
    PreferencesContext
  );

  if (!context) {
    throw new Error(
      "useAppPreferences must be used within AppPreferencesProvider"
    );
  }

  return context;
}

// ==========================================
// 28. GLOBAL THEME HOOK
// ==========================================

export function useAppTheme() {
  const context = useAppPreferences();

  return {
    theme: context.preferences.theme,

    activeTheme: context.activeTheme,

    isDarkMode: context.isDarkMode,

    isLightMode: context.isLightMode,

    setTheme: context.setTheme,

    toggleTheme: context.toggleTheme,
  };
}

// ==========================================
// 29. GLOBAL CURRENCY HOOK
// ==========================================

export function useAppCurrency() {
  const context = useAppPreferences();

  return {
    currency: context.preferences.currency,

    activeCurrency: context.activeCurrency,

    setCurrency: context.setCurrency,

    formatMoney: context.formatMoney,

    formatPrice: context.formatPrice,

    formatBalance: context.formatBalance,
  };
}

// ==========================================
// 30. GLOBAL INTERACTION HOOK
// ==========================================

export function useAppInteraction() {
  const context = useAppPreferences();

  return {
    sound: context.preferences.sound,

    haptics: context.preferences.haptics,

    volume: context.preferences.soundVolume,

    capabilities: context.capabilities,

    setSound: context.setSound,

    setHaptics: context.setHaptics,

    setVolume: context.setSoundVolume,

    feedback: context.feedback,
  };
}

// ==========================================
// 31. GLOBAL PRIVACY HOOK
// ==========================================

export function useAppPrivacy() {
  const context = useAppPreferences();

  return {
    privacyMode:
      context.preferences.privacyMode,

    setPrivacyMode:
      context.setPrivacyMode,

    togglePrivacyMode:
      context.togglePrivacyMode,

    formatBalance:
      context.formatBalance,
  };
}

// ==========================================
// 32. GLOBAL CHART PREFERENCES HOOK
// ==========================================

export function useAppChartPreferences() {
  const context = useAppPreferences();

  return {
    chartType:
      context.preferences.chartType,

    timeframe:
      context.preferences.chartTimeframe,

    showVolume:
      context.preferences.showVolume,

    showGrid:
      context.preferences.showChartGrid,

    setChartType:
      context.setChartType,

    setTimeframe:
      context.setChartTimeframe,

    setShowVolume:
      context.setShowVolume,

    setShowGrid:
      context.setShowChartGrid,
  };
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL PREFERENCES CONTEXT
// ==========================================

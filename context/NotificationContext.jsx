
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL NOTIFICATION CONTEXT
// VERSION 1.0
// ==========================================

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import {
  useMarket,
} from "@/context/MarketContext";

import {
  usePortfolio,
} from "@/context/PortfolioContext";

import {
  NOTIFICATION_CONFIG,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_PRIORITIES,
  ALERT_CONDITIONS,
  ALERT_FREQUENCIES,
  PORTFOLIO_ALERT_METRICS,
  notificationEngine as engine,
} from "@/lib/notification-engine";

// ==========================================
// 01. GLOBAL CONFIGURATION
// ==========================================

export const NOTIFICATION_CONTEXT_CONFIG =
  Object.freeze({
    version: 1,

    mode: "local",

    evaluationIntervalMs: 15000,

    toastDurationMs: 5000,

    maximumToasts: 4,

    maximumNotifications:
      NOTIFICATION_CONFIG.maximumNotifications,

    maximumAlerts:
      NOTIFICATION_CONFIG.maximumAlerts,

    backgroundMonitoring: false,

    pushNotifications: false,

    backendConnected: false,
  });

const NotificationContext =
  createContext(null);

// ==========================================
// 02. DEFAULT FILTERS
// ==========================================

export const DEFAULT_NOTIFICATION_FILTERS =
  Object.freeze({
    category: "all",

    status: "inbox",

    priority: "all",

    search: "",

    sort: "newest",

    page: 1,

    pageSize: 20,
  });

export const DEFAULT_ALERT_FILTERS =
  Object.freeze({
    kind: "all",

    status: "all",

    marketId: "all",

    search: "",
  });

// ==========================================
// 03. STANDARD OPERATION RESULTS
// ==========================================

function success(data = null) {
  return {
    success: true,
    data,
    error: null,
  };
}

function failure(code, message) {
  return {
    success: false,

    data: null,

    error: {
      code,
      message,
    },
  };
}

function normalizeError(error) {
  return failure(
    error?.code ?? "NOTIFICATION_ERROR",

    error?.message ??
      "Notification operation failed."
  );
}

// ==========================================
// 04. FILTER VALIDATION
// ==========================================

function normalizeFilters(input = {}) {
  return {
    category:
      NOTIFICATION_CATEGORIES.some(
        (item) =>
          item.id === input.category
      )
        ? input.category
        : "all",

    status: [
      "all",
      "inbox",
      "unread",
      "read",
      "archived",
    ].includes(input.status)
      ? input.status
      : "inbox",

    priority:
      [
        "all",
        ...NOTIFICATION_PRIORITIES,
      ].includes(input.priority)
        ? input.priority
        : "all",

    search:
      String(input.search ?? "")
        .slice(0, 150),

    sort: [
      "newest",
      "oldest",
      "priority",
    ].includes(input.sort)
      ? input.sort
      : "newest",

    page: Math.max(
      1,
      Math.floor(Number(input.page)) || 1
    ),

    pageSize: Math.min(
      100,

      Math.max(
        1,
        Math.floor(Number(input.pageSize)) || 20
      )
    ),
  };
}

function normalizeAlertFilters(input = {}) {
  return {
    kind: [
      "all",
      "price",
      "portfolio",
    ].includes(input.kind)
      ? input.kind
      : "all",

    status: [
      "all",
      "active",
      "paused",
      "triggered",
      "expired",
    ].includes(input.status)
      ? input.status
      : "all",

    marketId:
      typeof input.marketId === "string"
        ? input.marketId.slice(0, 150)
        : "all",

    search:
      String(input.search ?? "")
        .slice(0, 150),
  };
}

// ==========================================
// 05. GLOBAL NOTIFICATION PROVIDER
// ==========================================

export function NotificationProvider({
  children,
}) {
  const {
    ready: preferencesReady,

    preferences,

    feedback,

    setNotificationPreference,
  } = useAppPreferences();

  const marketContext = useMarket();

  const portfolioContext = usePortfolio();

  const privacyMode =
    preferences.privacyMode === true;

  // ========================================
  // 06. INITIALIZATION STATE
  // ========================================

  const [initialized, setInitialized] =
    useState(false);

  const [storageAvailable, setStorageAvailable] =
    useState(true);

  const [error, setError] =
    useState(null);

  const [monitoringEnabled, setMonitoringEnabled] =
    useState(true);

  const [lastEvaluatedAt, setLastEvaluatedAt] =
    useState(null);

  // ========================================
  // 07. CENTRALIZED NOTIFICATION STATE
  // ========================================

  const [notifications, setNotifications] =
    useState([]);

  const notificationsRef =
    useRef([]);

  const [alerts, setAlerts] =
    useState([]);

  const alertsRef =
    useRef([]);

  const [toasts, setToasts] =
    useState([]);

  const toastTimers =
    useRef(new Map());

  const evaluationLock =
    useRef(false);

  const initializationRef =
    useRef(false);

  const storageWritableRef =
    useRef(false);

  const evaluationCallbackRef =
    useRef(null);

  const [selectedNotificationId, setSelectedNotificationId] =
    useState(null);

  const [selectedAlertId, setSelectedAlertId] =
    useState(null);

  // ========================================
  // 08. GLOBAL FILTER STATE
  // ========================================

  const [filters, setFilters] =
    useState({
      ...DEFAULT_NOTIFICATION_FILTERS,
    });

  const [alertFilters, setAlertFilters] =
    useState({
      ...DEFAULT_ALERT_FILTERS,
    });

  const ready =
    initialized &&
    preferencesReady;

  // ========================================
  // 09. LOCAL STORAGE INITIALIZATION
  // ========================================

  useEffect(() => {
    if (initializationRef.current) {
      return;
    }

    initializationRef.current = true;

    try {
      const savedNotifications =
        engine.readNotifications();

      const savedAlerts =
        engine.readAlerts();

      notificationsRef.current =
        savedNotifications.data ?? [];

      alertsRef.current =
        savedAlerts.data ?? [];

      setNotifications(
        notificationsRef.current
      );

      setAlerts(
        alertsRef.current
      );

      const available =
        savedNotifications.success &&
        savedAlerts.success;

      storageWritableRef.current =
        available;

      setStorageAvailable(available);

      if (!available) {
        setError({
          code: "STORAGE_UNAVAILABLE",

          message:
            "Saved notification data could not be loaded. Session-only mode is active.",
        });
      }
    } catch (error) {
      storageWritableRef.current = false;

      setStorageAvailable(false);

      setError(
        normalizeError(error).error
      );
    } finally {
      setInitialized(true);
    }
  }, []);

  // ========================================
  // 10. CENTRALIZED STATE COMMIT
  //
  // Refs prevent stale state when multiple
  // events arrive within the same render.
  // ========================================

  const commitNotifications =
    useCallback((records) => {
      const normalized =
        engine.normalizeNotificationHistory(
          records
        );

      notificationsRef.current =
        normalized;

      setNotifications(normalized);

      return normalized;
    }, []);

  const commitAlerts =
    useCallback((records) => {
      const normalized =
        engine.normalizeAlerts(records);

      alertsRef.current =
        normalized;

      setAlerts(normalized);

      return normalized;
    }, []);

  // ========================================
  // 11. NOTIFICATION PERSISTENCE
  //
  // Sensitive notifications are excluded
  // by the notification engine.
  // ========================================

  useEffect(() => {
    if (
      !initialized ||
      !storageWritableRef.current
    ) {
      return;
    }

    const result =
      engine.saveNotifications(
        notifications
      );

    if (!result.success) {
      storageWritableRef.current = false;

      setStorageAvailable(false);

      setError({
        code: "STORAGE_WRITE_FAILED",

        message:
          "Notification history could not be saved.",
      });
    }
  }, [
    initialized,
    notifications,
  ]);

  // ========================================
  // 12. ALERT PERSISTENCE
  //
  // Portfolio alerts remain session-only.
  // ========================================

  useEffect(() => {
    if (
      !initialized ||
      !storageWritableRef.current
    ) {
      return;
    }

    const result =
      engine.saveAlerts(alerts);

    if (!result.success) {
      storageWritableRef.current = false;

      setStorageAvailable(false);

      setError({
        code: "ALERT_STORAGE_FAILED",

        message:
          "Alert preferences could not be saved.",
      });
    }
  }, [
    initialized,
    alerts,
  ]);

  // ========================================
  // 13. TOAST DISMISSAL
  // ========================================

  const dismissToast =
    useCallback((id) => {
      const timer =
        toastTimers.current.get(id);

      if (timer !== undefined) {
        window.clearTimeout(timer);

        toastTimers.current.delete(id);
      }

      setToasts((previous) =>
        previous.filter(
          (toast) => toast.id !== id
        )
      );
    }, []);

  const clearToasts =
    useCallback(() => {
      for (
        const timer of
        toastTimers.current.values()
      ) {
        window.clearTimeout(timer);
      }

      toastTimers.current.clear();

      setToasts([]);
    }, []);

  // ========================================
  // 14. TOAST QUEUE MANAGEMENT
  // ========================================

  const enqueueToast =
    useCallback((notification) => {
      if (
        typeof window === "undefined" ||
        document.visibilityState !== "visible"
      ) {
        return false;
      }

      const id = notification.id;

      if (toastTimers.current.has(id)) {
        return false;
      }

      while (
        toastTimers.current.size >=
        NOTIFICATION_CONTEXT_CONFIG.maximumToasts
      ) {
        const oldest =
          toastTimers.current.keys().next().value;

        dismissToast(oldest);
      }

      // Store identifiers only.
      // Display text is derived using
      // the current privacy preference.

      setToasts((previous) => [
        ...previous,

        {
          id,

          createdAt: Date.now(),
        },
      ]);

      const timer =
        window.setTimeout(() => {
          dismissToast(id);
        },

        NOTIFICATION_CONTEXT_CONFIG
          .toastDurationMs);

      toastTimers.current.set(
        id,
        timer
      );

      return true;
    }, [dismissToast]);

  // ========================================
  // 15. RESOURCE CLEANUP
  // ========================================

  useEffect(() => {
    return () => {
      for (
        const timer of
        toastTimers.current.values()
      ) {
        window.clearTimeout(timer);
      }

      toastTimers.current.clear();
    };
  }, []);

  // ========================================
  // 16. GLOBAL EVENT PUBLISHER
  // ========================================

  const publishNotification =
    useCallback((
      input,
      {
        showToast = true,

        playFeedback = true,
      } = {}
    ) => {
      if (!ready) {
        return failure(
          "NOTIFICATIONS_NOT_READY",

          "Notification system is not ready."
        );
      }

      try {
        const notification =
          engine.normalizeNotification(
            input
          );

        const result =
          engine.addNotification(
            notificationsRef.current,

            notification,

            {
              preferences,
            }
          );

        if (!result.added) {
          return success({
            added: false,

            reason: result.reason,
          });
        }

        commitNotifications(
          result.notifications
        );

        if (showToast) {
          enqueueToast(notification);
        }

        if (
          playFeedback &&
          document.visibilityState === "visible"
        ) {
          const interaction =
            engine.getNotificationFeedback(
              notification,

              preferences
            );

          if (interaction.enabled) {
            void feedback(
              interaction.event,

              {
                sound: interaction.sound,

                haptics: interaction.haptics,
              }
            );
          }
        }

        return success({
          added: true,

          notification,
        });
      } catch (error) {
        const result =
          normalizeError(error);

        setError(result.error);

        return result;
      }
    }, [
      ready,
      preferences,
      feedback,
      commitNotifications,
      enqueueToast,
    ]);

  // ========================================
  // 17. CUSTOM NOTIFICATION CREATION
  // ========================================

  const notify =
    useCallback((input, options) => {
      try {
        return publishNotification(
          engine.createNotification(input),

          options
        );
      } catch (error) {
        return normalizeError(error);
      }
    }, [publishNotification]);

  // ========================================
  // 18. PAPER TRADING EVENT BRIDGE
  //
  // Call only after successful simulated
  // order or position state changes.
  // ========================================

  const notifyTrading =
    useCallback((input, options) => {
      try {
        return publishNotification(
          engine.createTradingNotification(
            input
          ),

          options
        );
      } catch (error) {
        return normalizeError(error);
      }
    }, [publishNotification]);

  // ========================================
  // 19. DEMO WALLET EVENT BRIDGE
  //
  // Never treat a draft as a completed
  // financial transaction.
  // ========================================

  const notifyWallet =
    useCallback((input, options) => {
      try {
        return publishNotification(
          engine.createWalletNotification(
            input
          ),

          options
        );
      } catch (error) {
        return normalizeError(error);
      }
    }, [publishNotification]);

  // ========================================
  // 20. LOCAL SECURITY EVENT BRIDGE
  // ========================================

  const notifySecurity =
    useCallback((input, options) => {
      try {
        return publishNotification(
          engine.createSecurityNotification(
            input
          ),

          options
        );
      } catch (error) {
        return normalizeError(error);
      }
    }, [publishNotification]);

  // ========================================
  // 21. SYSTEM EVENT BRIDGE
  // ========================================

  const notifySystem =
    useCallback((input, options) => {
      try {
        return publishNotification(
          engine.createSystemNotification(
            input
          ),

          options
        );
      } catch (error) {
        return normalizeError(error);
      }
    }, [publishNotification]);

  // ========================================
  // 22. NOTIFICATION LOOKUP
  // ========================================

  const getNotification =
    useCallback((id) => {
      return engine.getNotificationById(
        notificationsRef.current,

        id
      );
    }, []);

  const getDisplayNotification =
    useCallback((id) => {
      const item = getNotification(id);

      return item
        ? engine.getNotificationDisplay(
            item,

            { privacyMode }
          )
        : null;
    }, [
      getNotification,
      privacyMode,
    ]);

  // ========================================
  // 23. MARK AS READ
  // ========================================

  const markRead =
    useCallback((id) => {
      if (!ready || !getNotification(id)) {
        return false;
      }

      commitNotifications(
        engine.markNotificationRead(
          notificationsRef.current,

          id
        )
      );

      return true;
    }, [
      ready,
      getNotification,
      commitNotifications,
    ]);

  // ========================================
  // 24. MARK AS UNREAD
  // ========================================

  const markUnread =
    useCallback((id) => {
      if (!ready || !getNotification(id)) {
        return false;
      }

      commitNotifications(
        engine.markNotificationUnread(
          notificationsRef.current,

          id
        )
      );

      return true;
    }, [
      ready,
      getNotification,
      commitNotifications,
    ]);

  // ========================================
  // 25. MARK ALL AS READ
  // ========================================

  const markAllRead =
    useCallback(() => {
      if (!ready) return false;

      commitNotifications(
        engine.markAllNotificationsRead(
          notificationsRef.current
        )
      );

      void feedback("click");

      return true;
    }, [
      ready,
      feedback,
      commitNotifications,
    ]);

  // ========================================
  // 26. ARCHIVE & RESTORE
  // ========================================

  const archive =
    useCallback((id) => {
      if (!ready || !getNotification(id)) {
        return false;
      }

      commitNotifications(
        engine.archiveNotification(
          notificationsRef.current,

          id
        )
      );

      dismissToast(id);

      void feedback("click");

      return true;
    }, [
      ready,
      getNotification,
      commitNotifications,
      dismissToast,
      feedback,
    ]);

  const restore =
    useCallback((id) => {
      if (!ready || !getNotification(id)) {
        return false;
      }

      commitNotifications(
        engine.restoreNotification(
          notificationsRef.current,

          id
        )
      );

      void feedback("click");

      return true;
    }, [
      ready,
      getNotification,
      commitNotifications,
      feedback,
    ]);

  // ========================================
  // 27. DELETE NOTIFICATION
  // ========================================

  const removeNotification =
    useCallback((id) => {
      if (!ready || !getNotification(id)) {
        return false;
      }

      commitNotifications(
        engine.deleteNotification(
          notificationsRef.current,

          id
        )
      );

      dismissToast(id);

      setSelectedNotificationId(
        (previous) =>
          previous === id
            ? null
            : previous
      );

      return true;
    }, [
      ready,
      getNotification,
      commitNotifications,
      dismissToast,
    ]);

  // ========================================
  // 28. CLEAR ARCHIVED NOTIFICATIONS
  // ========================================

  const clearArchived =
    useCallback((confirmation) => {
      if (!ready) {
        return failure(
          "NOT_READY",

          "Notification system is not ready."
        );
      }

      if (
        confirmation !==
        "CLEAR_ARCHIVED_NOTIFICATIONS"
      ) {
        return failure(
          "CONFIRMATION_REQUIRED",

          "Confirm archived notification removal."
        );
      }

      commitNotifications(
        engine.clearArchivedNotifications(
          notificationsRef.current
        )
      );

      return success({
        cleared: true,
      });
    }, [
      ready,
      commitNotifications,
    ]);

  // ========================================
  // 29. CLEAR ALL NOTIFICATIONS
  // ========================================

  const clearAll =
    useCallback((confirmation) => {
      if (!ready) {
        return failure(
          "NOT_READY",

          "Notification system is not ready."
        );
      }

      const result =
        engine.clearAllNotifications(
          notificationsRef.current,

          confirmation
        );

      if (!result.cleared) {
        return failure(
          result.reason,

          "Confirm notification history removal."
        );
      }

      commitNotifications([]);

      clearToasts();

      setSelectedNotificationId(null);

      return success({
        cleared: true,
      });
    }, [
      ready,
      commitNotifications,
      clearToasts,
    ]);

  // ========================================
  // 30. SELECT NOTIFICATION
  // ========================================

  const selectNotification =
    useCallback((id) => {
      if (id === null) {
        setSelectedNotificationId(null);

        return true;
      }

      if (!ready || !getNotification(id)) {
        return false;
      }

      setSelectedNotificationId(id);

      markRead(id);

      dismissToast(id);

      void feedback("navigation");

      return true;
    }, [
      ready,
      getNotification,
      markRead,
      dismissToast,
      feedback,
    ]);

  // ========================================
  // 31. FILTER CONTROLLER
  // ========================================

  const updateFilters =
    useCallback((patch) => {
      setFilters((previous) =>
        normalizeFilters({
          ...previous,

          ...patch,

          page: patch.page ?? 1,
        })
      );
    }, []);

  const resetFilters =
    useCallback(() => {
      setFilters({
        ...DEFAULT_NOTIFICATION_FILTERS,
      });
    }, []);

  const updateAlertFilters =
    useCallback((patch) => {
      setAlertFilters((previous) =>
        normalizeAlertFilters({
          ...previous,

          ...patch,
        })
      );
    }, []);

  const resetAlertFilters =
    useCallback(() => {
      setAlertFilters({
        ...DEFAULT_ALERT_FILTERS,
      });
    }, []);

  // ========================================
  // 32. NOTIFICATION QUERY
  // ========================================

  const history =
    useMemo(() => {
      const result =
        engine.queryNotifications(
          notifications,

          {
            ...filters,

            privacyMode,
          }
        );

      return {
        ...result,

        items: result.items.map(
          (item) =>
            engine.getNotificationDisplay(
              item,

              { privacyMode }
            )
        ),
      };
    }, [
      notifications,
      filters,
      privacyMode,
    ]);

  const setPage =
    useCallback((page) => {
      updateFilters({ page });
    }, [updateFilters]);

  const nextPage =
    useCallback(() => {
      if (history.hasNext) {
        setPage(history.page + 1);
      }
    }, [
      history.hasNext,
      history.page,
      setPage,
    ]);

  const previousPage =
    useCallback(() => {
      if (history.hasPrevious) {
        setPage(history.page - 1);
      }
    }, [
      history.hasPrevious,
      history.page,
      setPage,
    ]);

  // ========================================
  // 33. NOTIFICATION STATISTICS
  // ========================================

  const statistics =
    useMemo(
      () =>
        engine.getNotificationStatistics(
          notifications
        ),

      [notifications]
    );

  const unreadCount =
    statistics.unread;

  const unreadBadge =
    unreadCount > 99
      ? "99+"
      : String(unreadCount);

  // ========================================
  // 34. PRIVACY-SAFE DISPLAY RECORDS
  // ========================================

  const displayNotifications =
    useMemo(
      () =>
        notifications.map(
          (item) =>
            engine.getNotificationDisplay(
              item,

              { privacyMode }
            )
        ),

      [
        notifications,
        privacyMode,
      ]
    );

  const recentNotifications =
    useMemo(
      () =>
        displayNotifications
          .filter(
            (item) =>
              item.status !== "archived"
          )
          .slice(0, 5),

      [displayNotifications]
    );

  const selectedNotification =
    useMemo(
      () =>
        displayNotifications.find(
          (item) =>
            item.id === selectedNotificationId
        ) ?? null,

      [
        displayNotifications,
        selectedNotificationId,
      ]
    );

  const displayToasts =
    useMemo(() => {
      const records = new Map(
        displayNotifications.map(
          (item) => [item.id, item]
        )
      );

      return toasts
        .map(
          (toast) =>
            records.get(toast.id)
        )
        .filter(
          (item) =>
            item &&
            item.status !== "archived"
        );
    }, [
      toasts,
      displayNotifications,
    ]);

  // ========================================
  // 35. CREATE CUSTOM ALERT
  // ========================================

  const createAlert =
    useCallback((input) => {
      if (!ready) {
        return failure(
          "NOT_READY",

          "Alert system is not ready."
        );
      }

      try {
        if (
          input.kind !== "portfolio"
        ) {
          const market =
            marketContext.markets.find(
              (item) =>
                item.id === input.marketId
            );

          if (
            !market ||
            market.source !== "sample"
          ) {
            return failure(
              "INVALID_MARKET",

              "Select a supported sample market."
            );
          }
        }

        const result =
          engine.tryCreateAlert(input);

        if (!result.success) {
          return result;
        }

        const added =
          engine.addAlert(
            alertsRef.current,

            result.data
          );

        if (!added.added) {
          return failure(
            added.reason,

            "Unable to create alert."
          );
        }

        commitAlerts(added.alerts);

        void feedback("click");

        return success({
          alert: added.alert,

          monitoringEnabled,

          preferenceEnabled:
            added.alert.kind === "portfolio" ||
            preferences.priceAlerts === true,
        });
      } catch (error) {
        const result =
          normalizeError(error);

        setError(result.error);

        return result;
      }
    }, [
      ready,
      marketContext.markets,
      commitAlerts,
      feedback,
      monitoringEnabled,
      preferences.priceAlerts,
    ]);

  // ========================================
  // 36. PRICE & PORTFOLIO ALERT HELPERS
  // ========================================

  const createPriceAlert =
    useCallback(
      (input) =>
        createAlert({
          ...input,

          kind: "price",
        }),

      [createAlert]
    );

  const createPortfolioAlert =
    useCallback(
      (input) =>
        createAlert({
          ...input,

          kind: "portfolio",
        }),

      [createAlert]
    );

  // ========================================
  // 37. ALERT LOOKUP
  // ========================================

  const getAlert =
    useCallback(
      (id) =>
        engine.getAlertById(
          alertsRef.current,

          id
        ),

      []
    );

  const selectAlert =
    useCallback((id) => {
      if (id === null) {
        setSelectedAlertId(null);

        return true;
      }

      if (!ready || !getAlert(id)) {
        return false;
      }

      setSelectedAlertId(id);

      void feedback("navigation");

      return true;
    }, [
      ready,
      getAlert,
      feedback,
    ]);

  // ========================================
  // 38. PAUSE ALERT
  // ========================================

  const pause =
    useCallback((id) => {
      const alert = getAlert(id);

      if (
        !ready ||
        alert?.status !== "active"
      ) {
        return false;
      }

      commitAlerts(
        engine.pauseAlert(
          alertsRef.current,

          id
        )
      );

      void feedback("click");

      return true;
    }, [
      ready,
      getAlert,
      commitAlerts,
      feedback,
    ]);

  // ========================================
  // 39. RESUME ALERT
  // ========================================

  const resume =
    useCallback((id) => {
      const alert = getAlert(id);

      if (
        !ready ||
        alert?.status !== "paused"
      ) {
        return false;
      }

      const updated =
        commitAlerts(
          engine.resumeAlert(
            alertsRef.current,

            id
          )
        );

      void feedback("click");

      return updated.some(
        (item) =>
          item.id === id &&
          item.status === "active"
      );
    }, [
      ready,
      getAlert,
      commitAlerts,
      feedback,
    ]);

  // ========================================
  // 40. DELETE ALERT
  // ========================================

  const removeAlert =
    useCallback((id) => {
      if (!ready || !getAlert(id)) {
        return false;
      }

      commitAlerts(
        engine.deleteAlert(
          alertsRef.current,

          id
        )
      );

      setSelectedAlertId(
        (previous) =>
          previous === id
            ? null
            : previous
      );

      void feedback("click");

      return true;
    }, [
      ready,
      getAlert,
      commitAlerts,
      feedback,
    ]);

  // ========================================
  // 41. ALERT STATISTICS
  // ========================================

  const alertStatistics =
    useMemo(
      () =>
        engine.getAlertStatistics(alerts),

      [alerts]
    );

  const filteredAlerts =
    useMemo(
      () =>
        engine.filterAlerts(
          alerts,

          alertFilters
        ),

      [
        alerts,
        alertFilters,
      ]
    );

  const selectedAlert =
    useMemo(
      () =>
        alerts.find(
          (item) =>
            item.id === selectedAlertId
        ) ?? null,

      [
        alerts,
        selectedAlertId,
      ]
    );

  // ========================================
  // 42. ALERT EVALUATION CONTROLLER
  //
  // Sample prices and paper portfolio only.
  // No live execution or network requests.
  // ========================================

  const evaluateAlerts =
    useCallback(() => {
      if (
        !ready ||
        !monitoringEnabled
      ) {
        return failure(
          "MONITORING_DISABLED",

          "Alert monitoring is unavailable."
        );
      }

      if (
        typeof document === "undefined" ||
        document.visibilityState !== "visible"
      ) {
        return success({
          skipped: true,

          reason: "PAGE_HIDDEN",
        });
      }

      if (evaluationLock.current) {
        return success({
          skipped: true,

          reason: "EVALUATION_IN_PROGRESS",
        });
      }

      evaluationLock.current = true;

      try {
        const now = Date.now();

        let current =
          alertsRef.current;

        const events = [];

        // Expire alerts even when their
        // source or preference is disabled.

        current = current.map((alert) =>
          ["active", "paused"].includes(
            alert.status
          ) &&
          alert.expiresAt !== null &&
          now >= alert.expiresAt
            ? {
                ...alert,

                status: "expired",
              }
            : alert
        );

        // Sample market observations.

        if (
          marketContext.ready &&
          preferences.priceAlerts === true
        ) {
          const observations =
            marketContext.markets
              .filter(
                (market) =>
                  market.source === "sample" &&
                  market.price != null
              )
              .map((market) => ({
                marketId: market.id,

                value: market.price,

                observedAt: now,

                source: "sample",
              }));

          const result =
            engine.evaluatePriceAlerts(
              current,

              observations,

              { preferences }
            );

          current = result.alerts;

          events.push(
            ...result.events
          );
        }

        // Paper portfolio observations.

        if (
          portfolioContext.ready &&
          portfolioContext.portfolio
        ) {
          const portfolio =
            portfolioContext.portfolio;

          const metrics = {
            equity:
              portfolio.equity,

            realizedPnL:
              portfolio.realizedPnL,

            unrealizedPnL:
              portfolio.unrealizedPnL,

            totalReturn:
              portfolio.totalReturn,

            roi:
              portfolio.roi,

            marginUtilization:
              portfolio.marginUtilization,

            maximumDrawdown:
              portfolioContext.drawdown
                ?.maximumDrawdown ?? null,
          };

          const result =
            engine.evaluatePortfolioAlerts(
              current,

              metrics,

              {
                observedAt: now,
              }
            );

          current = result.alerts;

          events.push(
            ...result.events
          );
        }

        // Publish generated notifications.
        // Preserve the previous alert state
        // if event publication fails.

        const failedAlertIds = new Set();

        let delivered = 0;

        for (const event of events) {
          try {
            const notification =
              engine.createAlertNotification(
                event
              );

            const result =
              publishNotification(
                notification,

                {
                  showToast: true,

                  playFeedback:
                    delivered === 0,
                }
              );

            if (!result.success) {
              failedAlertIds.add(
                event.alertId
              );

              continue;
            }

            if (result.data?.added) {
              delivered += 1;
            }
          } catch {
            failedAlertIds.add(
              event.alertId
            );
          }
        }

        const previousAlerts =
          new Map(
            alertsRef.current.map(
              (item) => [item.id, item]
            )
          );

        current = current.map(
          (item) =>
            failedAlertIds.has(item.id)
              ? previousAlerts.get(item.id) ?? item
              : item
        );

        if (
          JSON.stringify(current) !==
          JSON.stringify(alertsRef.current)
        ) {
          commitAlerts(current);
        }

        setLastEvaluatedAt(now);

        if (failedAlertIds.size > 0) {
          setError({
            code: "ALERT_DELIVERY_FAILED",

            message:
              "Some local alert notifications could not be created.",
          });
        }

        return success({
          evaluatedAt: now,

          triggered: events.length,

          delivered,

          failed: failedAlertIds.size,

          live: false,
        });
      } catch (error) {
        const result =
          normalizeError(error);

        setError(result.error);

        return result;
      } finally {
        evaluationLock.current = false;
      }
    }, [
      ready,
      monitoringEnabled,
      marketContext.ready,
      marketContext.markets,
      portfolioContext.ready,
      portfolioContext.portfolio,
      portfolioContext.drawdown,
      preferences,
      publishNotification,
      commitAlerts,
    ]);

  // ========================================
  // 43. STABLE MONITORING CALLBACK
  // ========================================

  useEffect(() => {
    evaluationCallbackRef.current =
      evaluateAlerts;
  }, [evaluateAlerts]);

  // ========================================
  // 44. AUTOMATIC FOREGROUND MONITORING
  //
  // Runs only while the application
  // is open and visible.
  // ========================================

  useEffect(() => {
    if (
      !ready ||
      !monitoringEnabled
    ) {
      return;
    }

    function evaluate() {
      if (
        document.visibilityState === "visible"
      ) {
        evaluationCallbackRef.current?.();
      }
    }

    function handleVisibility() {
      if (
        document.visibilityState === "visible"
      ) {
        evaluate();
      } else {
        clearToasts();
      }
    }

    evaluate();

    const timer =
      window.setInterval(
        evaluate,

        NOTIFICATION_CONTEXT_CONFIG
          .evaluationIntervalMs
      );

    document.addEventListener(
      "visibilitychange",

      handleVisibility
    );

    return () => {
      window.clearInterval(timer);

      document.removeEventListener(
        "visibilitychange",

        handleVisibility
      );
    };
  }, [
    ready,
    monitoringEnabled,
    clearToasts,
  ]);

  // ========================================
  // 45. MONITORING SETTINGS
  // ========================================

  const setMonitoring =
    useCallback((enabled) => {
      setMonitoringEnabled(
        Boolean(enabled)
      );

      void feedback("click");
    }, [feedback]);

  // ========================================
  // 46. CATEGORY PREFERENCES
  // ========================================

  const updatePreference =
    useCallback((category, enabled) => {
      const keys = {
        market: "priceAlerts",

        trading: "orderNotifications",

        wallet: "walletNotifications",

        security: "securityNotifications",
      };

      if (!Object.hasOwn(keys, category)) {
        return false;
      }

      setNotificationPreference(
        keys[category],

        Boolean(enabled)
      );

      return true;
    }, [setNotificationPreference]);

  // ========================================
  // 47. NOTIFICATION CONNECTION STATUS
  // ========================================

  const connectionStatus =
    useMemo(() => ({
      mode: "local",

      status:
        !ready
          ? "initializing"
          : monitoringEnabled
            ? "foreground"
            : "paused",

      backendConnected: false,

      liveMonitoring: false,

      backgroundMonitoring: false,

      pushNotifications: false,

      storageAvailable,

      lastEvaluatedAt,
    }), [
      ready,
      monitoringEnabled,
      storageAvailable,
      lastEvaluatedAt,
    ]);

  const clearError =
    useCallback(() => {
      setError(null);
    }, []);

  // ========================================
  // 48. GLOBAL CONTEXT VALUE
  // ========================================

  const value = {
    ready,

    loading: !ready,

    mode: "local",

    error,

    clearError,

    privacyMode,

    storageAvailable,

    connectionStatus,

    notifications:
      displayNotifications,

    recentNotifications,

    statistics,

    unreadCount,

    unreadBadge,

    hasUnread:
      unreadCount > 0,

    criticalUnread:
      statistics.criticalUnread,

    categories:
      NOTIFICATION_CATEGORIES,

    priorities:
      NOTIFICATION_PRIORITIES,

    filters,

    history,

    updateFilters,

    resetFilters,

    setPage,

    nextPage,

    previousPage,

    getNotification:
      getDisplayNotification,

    selectedNotificationId,

    selectedNotification,

    selectNotification,

    markRead,

    markUnread,

    markAllRead,

    archive,

    restore,

    removeNotification,

    clearArchived,

    clearAll,

    notify,

    publishNotification,

    notifyTrading,

    notifyWallet,

    notifySecurity,

    notifySystem,

    toasts: displayToasts,

    dismissToast,

    clearToasts,

    alerts,

    filteredAlerts,

    alertFilters,

    alertStatistics,

    alertConditions:
      ALERT_CONDITIONS,

    alertFrequencies:
      ALERT_FREQUENCIES,

    portfolioAlertMetrics:
      PORTFOLIO_ALERT_METRICS,

    updateAlertFilters,

    resetAlertFilters,

    createAlert,

    createPriceAlert,

    createPortfolioAlert,

    getAlert,

    selectedAlertId,

    selectedAlert,

    selectAlert,

    pauseAlert: pause,

    resumeAlert: resume,

    removeAlert,

    evaluateAlerts,

    monitoringEnabled,

    setMonitoring,

    lastEvaluatedAt,

    notificationPreferences: {
      market:
        preferences.priceAlerts,

      trading:
        preferences.orderNotifications,

      wallet:
        preferences.walletNotifications,

      security:
        preferences.securityNotifications,
    },

    updatePreference,

    engineStatus:
      engine.getNotificationEngineStatus(),
  };

  return (
    <NotificationContext.Provider
      value={value}
    >
      {children}
    </NotificationContext.Provider>
  );
}

// ==========================================
// 49. MAIN NOTIFICATION HOOK
// ==========================================

export function useNotifications() {
  const context =
    useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotifications must be used inside NotificationProvider."
    );
  }

  return context;
}

// ==========================================
// 50. UNREAD COUNTER HOOK
// ==========================================

export function useNotificationBadge() {
  const context =
    useNotifications();

  return {
    ready: context.ready,

    count:
      context.unreadCount,

    badge:
      context.unreadBadge,

    hasUnread:
      context.hasUnread,

    criticalUnread:
      context.criticalUnread,
  };
}

// ==========================================
// 51. NOTIFICATION HISTORY HOOK
// ==========================================

export function useNotificationHistory() {
  const context =
    useNotifications();

  return {
    ready: context.ready,

    notifications:
      context.notifications,

    recent:
      context.recentNotifications,

    statistics:
      context.statistics,

    filters:
      context.filters,

    history:
      context.history,

    updateFilters:
      context.updateFilters,

    resetFilters:
      context.resetFilters,

    setPage:
      context.setPage,

    nextPage:
      context.nextPage,

    previousPage:
      context.previousPage,

    markRead:
      context.markRead,

    markUnread:
      context.markUnread,

    markAllRead:
      context.markAllRead,

    archive:
      context.archive,

    restore:
      context.restore,

    remove:
      context.removeNotification,

    clearArchived:
      context.clearArchived,

    clearAll:
      context.clearAll,
  };
}

// ==========================================
// 52. SINGLE NOTIFICATION HOOK
// ==========================================

export function useNotification(id) {
  const context =
    useNotifications();

  const notification =
    context.notifications.find(
      (item) => item.id === id
    ) ?? null;

  return {
    ready: context.ready,

    found: notification !== null,

    notification,

    markRead:
      () => context.markRead(id),

    markUnread:
      () => context.markUnread(id),

    archive:
      () => context.archive(id),

    restore:
      () => context.restore(id),

    remove:
      () => context.removeNotification(id),
  };
}

// ==========================================
// 53. GLOBAL ALERT MANAGEMENT HOOK
// ==========================================

export function useAlerts() {
  const context =
    useNotifications();

  return {
    ready: context.ready,

    alerts:
      context.alerts,

    filteredAlerts:
      context.filteredAlerts,

    statistics:
      context.alertStatistics,

    filters:
      context.alertFilters,

    conditions:
      context.alertConditions,

    frequencies:
      context.alertFrequencies,

    portfolioMetrics:
      context.portfolioAlertMetrics,

    updateFilters:
      context.updateAlertFilters,

    resetFilters:
      context.resetAlertFilters,

    create:
      context.createAlert,

    createPriceAlert:
      context.createPriceAlert,

    createPortfolioAlert:
      context.createPortfolioAlert,

    getAlert:
      context.getAlert,

    select:
      context.selectAlert,

    pause:
      context.pauseAlert,

    resume:
      context.resumeAlert,

    remove:
      context.removeAlert,

    evaluate:
      context.evaluateAlerts,

    monitoringEnabled:
      context.monitoringEnabled,

    setMonitoring:
      context.setMonitoring,

    lastEvaluatedAt:
      context.lastEvaluatedAt,
  };
}

// ==========================================
// 54. SINGLE ALERT HOOK
// ==========================================

export function useAlert(id) {
  const context =
    useNotifications();

  const alert =
    context.alerts.find(
      (item) => item.id === id
    ) ?? null;

  return {
    ready: context.ready,

    found: alert !== null,

    alert,

    pause:
      () => context.pauseAlert(id),

    resume:
      () => context.resumeAlert(id),

    remove:
      () => context.removeAlert(id),
  };
}

// ==========================================
// 55. GLOBAL TOAST HOOK
// ==========================================

export function useNotificationToasts() {
  const context =
    useNotifications();

  return {
    toasts:
      context.toasts,

    dismiss:
      context.dismissToast,

    clear:
      context.clearToasts,

    select:
      context.selectNotification,

    privacyMode:
      context.privacyMode,
  };
}

// ==========================================
// 56. EVENT PUBLISHER HOOK
// ==========================================

export function useNotificationEvents() {
  const context =
    useNotifications();

  return {
    ready: context.ready,

    notify:
      context.notify,

    trading:
      context.notifyTrading,

    wallet:
      context.notifyWallet,

    security:
      context.notifySecurity,

    system:
      context.notifySystem,
  };
}

// ==========================================
// 57. NOTIFICATION SETTINGS HOOK
// ==========================================

export function useNotificationSettings() {
  const context =
    useNotifications();

  return {
    preferences:
      context.notificationPreferences,

    updatePreference:
      context.updatePreference,

    monitoringEnabled:
      context.monitoringEnabled,

    setMonitoring:
      context.setMonitoring,

    storageAvailable:
      context.storageAvailable,

    connectionStatus:
      context.connectionStatus,
  };
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL NOTIFICATION CONTEXT V1
// ==========================================

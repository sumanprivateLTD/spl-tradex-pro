
import Decimal from "decimal.js";

// ==========================================
// SPL TRADEX PRO
// ADVANCED NOTIFICATION & ALERT ENGINE
// VERSION 1.0
// ==========================================

const D = Decimal.clone({
  precision: 40,
  rounding: Decimal.ROUND_HALF_EVEN,
});

// ==========================================
// 01. GLOBAL CONFIGURATION
// ==========================================

export const NOTIFICATION_CONFIG = Object.freeze({
  version: 1,

  storageKey:
    "spl_tradex_pro_notifications_v1",

  alertStorageKey:
    "spl_tradex_pro_alerts_v1",

  maximumNotifications: 500,

  maximumAlerts: 100,

  maximumTitleLength: 120,

  maximumMessageLength: 1000,

  maximumSearchLength: 150,

  defaultPageSize: 20,

  maximumPageSize: 100,

  defaultCooldownMs: 60000,

  minimumCooldownMs: 10000,

  maximumCooldownMs: 86400000,

  duplicateWindowMs: 30000,

  liveMonitoringEnabled: false,

  pushNotificationsEnabled: false,

  backgroundMonitoringEnabled: false,
});

// ==========================================
// 02. NOTIFICATION CATEGORIES
// ==========================================

export const NOTIFICATION_CATEGORIES =
  Object.freeze([
    { id: "all", label: "All notifications" },
    { id: "market", label: "Market alerts" },
    { id: "trading", label: "Trading" },
    { id: "wallet", label: "Wallet" },
    { id: "portfolio", label: "Portfolio" },
    { id: "security", label: "Security" },
    { id: "system", label: "System" },
  ]);

export const NOTIFICATION_PRIORITIES =
  Object.freeze([
    "low",
    "normal",
    "high",
    "critical",
  ]);

export const NOTIFICATION_STATUS =
  Object.freeze({
    UNREAD: "unread",
    READ: "read",
    ARCHIVED: "archived",
  });

// ==========================================
// 03. EVENT TYPES
// ==========================================

export const NOTIFICATION_TYPES =
  Object.freeze({
    PRICE_ALERT: "price_alert",

    PRICE_CHANGE: "price_change",

    ORDER_PLACED: "order_placed",

    ORDER_EXECUTED: "order_executed",

    ORDER_CANCELLED: "order_cancelled",

    ORDER_REJECTED: "order_rejected",

    POSITION_CLOSED: "position_closed",

    STOP_LOSS: "stop_loss",

    TAKE_PROFIT: "take_profit",

    TRAILING_STOP: "trailing_stop",

    MARGIN_WARNING: "margin_warning",

    LIQUIDATION_WARNING:
      "liquidation_warning",

    DEPOSIT_PENDING: "deposit_pending",

    DEPOSIT_COMPLETED:
      "deposit_completed",

    DEPOSIT_FAILED: "deposit_failed",

    WITHDRAWAL_PENDING:
      "withdrawal_pending",

    WITHDRAWAL_COMPLETED:
      "withdrawal_completed",

    WITHDRAWAL_FAILED:
      "withdrawal_failed",

    PORTFOLIO_PROFIT:
      "portfolio_profit",

    PORTFOLIO_LOSS:
      "portfolio_loss",

    PORTFOLIO_DRAWDOWN:
      "portfolio_drawdown",

    LOGIN_ALERT: "login_alert",

    PASSWORD_CHANGED:
      "password_changed",

    DEVICE_ALERT: "device_alert",

    SECURITY_WARNING:
      "security_warning",

    SYSTEM_UPDATE: "system_update",

    CONNECTION_WARNING:
      "connection_warning",

    GENERAL: "general",
  });

// ==========================================
// 04. EVENT METADATA
// ==========================================

const EVENT_METADATA = Object.freeze({
  price_alert:
    ["market", "high", "priceAlert"],

  price_change:
    ["market", "normal", "priceAlert"],

  order_placed:
    ["trading", "normal", "orderPlaced"],

  order_executed:
    ["trading", "high", "orderExecuted"],

  order_cancelled:
    ["trading", "normal", "orderCancelled"],

  order_rejected:
    ["trading", "high", "error"],

  position_closed:
    ["trading", "normal", "notification"],

  stop_loss:
    ["trading", "high", "warning"],

  take_profit:
    ["trading", "high", "notification"],

  trailing_stop:
    ["trading", "high", "warning"],

  margin_warning:
    ["trading", "high", "warning"],

  liquidation_warning:
    ["trading", "critical", "warning"],

  deposit_pending:
    ["wallet", "normal", "notification"],

  deposit_completed:
    ["wallet", "high", "deposit"],

  deposit_failed:
    ["wallet", "high", "error"],

  withdrawal_pending:
    ["wallet", "normal", "notification"],

  withdrawal_completed:
    ["wallet", "high", "withdrawal"],

  withdrawal_failed:
    ["wallet", "high", "error"],

  portfolio_profit:
    ["portfolio", "normal", "notification"],

  portfolio_loss:
    ["portfolio", "high", "warning"],

  portfolio_drawdown:
    ["portfolio", "high", "warning"],

  login_alert:
    ["security", "high", "securityAlert"],

  password_changed:
    ["security", "high", "securityAlert"],

  device_alert:
    ["security", "high", "securityAlert"],

  security_warning:
    ["security", "critical", "securityAlert"],

  system_update:
    ["system", "low", "notification"],

  connection_warning:
    ["system", "high", "warning"],

  general:
    ["system", "normal", "notification"],
});

const CATEGORY_PREFERENCES =
  Object.freeze({
    market: "priceAlerts",

    trading: "orderNotifications",

    wallet: "walletNotifications",

    security: "securityNotifications",

    portfolio: null,

    system: null,
  });

// ==========================================
// 05. ALERT CONDITIONS
// ==========================================

export const ALERT_CONDITIONS =
  Object.freeze([
    "above",

    "below",

    "crosses_above",

    "crosses_below",

    "percentage_up",

    "percentage_down",
  ]);

export const ALERT_FREQUENCIES =
  Object.freeze([
    "once",

    "repeat",
  ]);

export const ALERT_STATUS =
  Object.freeze({
    ACTIVE: "active",

    PAUSED: "paused",

    TRIGGERED: "triggered",

    EXPIRED: "expired",
  });

export const PORTFOLIO_ALERT_METRICS =
  Object.freeze([
    "equity",

    "realizedPnL",

    "unrealizedPnL",

    "totalReturn",

    "roi",

    "marginUtilization",

    "maximumDrawdown",
  ]);

// ==========================================
// 06. ERROR MANAGEMENT
// ==========================================

export class NotificationError extends Error {
  constructor(code, message) {
    super(message);

    this.name = "NotificationError";

    this.code = code;
  }
}

function fail(code, message) {
  throw new NotificationError(
    code,
    message
  );
}

function success(data) {
  return {
    success: true,
    data,
    error: null,
  };
}

function failure(error) {
  return {
    success: false,

    data: null,

    error: {
      code:
        error?.code ??
        "NOTIFICATION_ERROR",

      message:
        error?.message ??
        "Notification operation failed.",
    },
  };
}

// ==========================================
// 07. VALIDATION HELPERS
// ==========================================

function cleanText(
  value,
  maximum,
  required = true
) {
  if (typeof value !== "string") {
    if (!required) return "";

    fail(
      "INVALID_TEXT",
      "A text value is required."
    );
  }

  const text = value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim();

  if (required && !text) {
    fail(
      "EMPTY_TEXT",
      "Text cannot be empty."
    );
  }

  if (text.length > maximum) {
    fail(
      "TEXT_TOO_LONG",
      "Text exceeds supported length."
    );
  }

  return text;
}

function numeric(value, label = "Value") {
  if (
    value === null ||
    value === undefined ||
    typeof value === "boolean" ||
    (
      typeof value === "string" &&
      (!value.trim() || value.length > 100)
    )
  ) {
    fail(
      "INVALID_NUMBER",
      `${label} is invalid.`
    );
  }

  let result;

  try {
    result = new D(value);
  } catch {
    fail(
      "INVALID_NUMBER",
      `${label} is invalid.`
    );
  }

  if (
    !result.isFinite() ||
    result.abs().gt("1000000000000000000")
  ) {
    fail(
      "INVALID_NUMBER",
      `${label} is outside supported limits.`
    );
  }

  return result;
}

function timeValue(value = Date.now()) {
  const result =
    typeof value === "number"
      ? value
      : Date.parse(value);

  if (
    !Number.isSafeInteger(result) ||
    result < 0 ||
    result > 8640000000000000
  ) {
    fail(
      "INVALID_TIMESTAMP",
      "Invalid timestamp."
    );
  }

  return result;
}

function createId(prefix) {
  if (
    typeof globalThis.crypto?.randomUUID
      !== "function"
  ) {
    fail(
      "ID_GENERATION_UNAVAILABLE",
      "Secure ID generation is unavailable."
    );
  }

  return `${prefix}-${globalThis.crypto.randomUUID()}`;
}

function normalizeId(value) {
  const id = cleanText(value, 150);

  if (!/^[a-zA-Z0-9_.:-]+$/.test(id)) {
    fail(
      "INVALID_ID",
      "Invalid record identifier."
    );
  }

  return id;
}

// ==========================================
// 08. SAFE INTERNAL NAVIGATION
//
// No external URLs or executable links.
// ==========================================

const ALLOWED_ROUTES = [
  "/markets",
  "/alerts",
  "/trade",
  "/orders",
  "/positions",
  "/wallet",
  "/portfolio",
  "/security",
  "/notifications",
  "/settings",
  "/profile",
  "/support",
];

export function normalizeNotificationRoute(
  route
) {
  if (
    typeof route !== "string" ||
    route.length > 250 ||
    !/^\/[a-zA-Z0-9/_-]+$/.test(route) ||
    route.includes("//")
  ) {
    return null;
  }

  const allowed = ALLOWED_ROUTES.some(
    (prefix) =>
      route === prefix ||
      route.startsWith(`${prefix}/`)
  );

  return allowed ? route : null;
}

// ==========================================
// 09. EVENT METADATA CONTROLLER
// ==========================================

export function getNotificationMetadata(type) {
  if (!Object.hasOwn(EVENT_METADATA, type)) {
    fail(
      "INVALID_EVENT_TYPE",
      "Unsupported notification event."
    );
  }

  const [
    category,
    priority,
    feedbackEvent,
  ] = EVENT_METADATA[type];

  return {
    type,

    category,

    priority,

    feedbackEvent,

    preferenceKey:
      CATEGORY_PREFERENCES[category],
  };
}

// ==========================================
// 10. USER NOTIFICATION PREFERENCES
// ==========================================

export function isNotificationEnabled(
  type,
  preferences = {}
) {
  const metadata =
    getNotificationMetadata(type);

  const key =
    metadata.preferenceKey;

  if (!key) return true;

  if (key === "priceAlerts") {
    return preferences[key] === true;
  }

  return preferences[key] !== false;
}

export function getNotificationFeedback(
  notification,
  preferences = {}
) {
  const metadata =
    getNotificationMetadata(
      notification.type
    );

  const enabled =
    isNotificationEnabled(
      notification.type,
      preferences
    );

  return {
    event: metadata.feedbackEvent,

    enabled,

    sound:
      enabled &&
      preferences.sound === true,

    haptics:
      enabled &&
      preferences.haptics === true,
  };
}

// ==========================================
// 11. NOTIFICATION NORMALIZATION
//
// Client-side events are not proof of
// payment, execution or security activity.
// ==========================================

export function normalizeNotification(input) {
  if (!input || typeof input !== "object") {
    fail(
      "INVALID_NOTIFICATION",
      "Invalid notification record."
    );
  }

  const metadata =
    getNotificationMetadata(input.type);

  const createdAt =
    timeValue(input.createdAt);

  const status =
    input.status ?? "unread";

  if (
    !Object.values(NOTIFICATION_STATUS)
      .includes(status)
  ) {
    fail(
      "INVALID_STATUS",
      "Invalid notification status."
    );
  }

  const priority =
    input.priority ?? metadata.priority;

  if (
    !NOTIFICATION_PRIORITIES
      .includes(priority)
  ) {
    fail(
      "INVALID_PRIORITY",
      "Invalid notification priority."
    );
  }

  const mode =
    input.mode ?? "local";

  if (
    !["sample", "paper", "demo", "local"]
      .includes(mode)
  ) {
    fail(
      "UNSUPPORTED_MODE",
      "Verified live events require backend integration."
    );
  }

  const readAt =
    input.readAt == null
      ? null
      : timeValue(input.readAt);

  const archivedAt =
    input.archivedAt == null
      ? null
      : timeValue(input.archivedAt);

  if (
    (readAt !== null && readAt < createdAt) ||
    (
      archivedAt !== null &&
      archivedAt < createdAt
    )
  ) {
    fail(
      "INVALID_EVENT_TIME",
      "Notification timestamps are inconsistent."
    );
  }

  return {
    id: normalizeId(input.id),

    type: input.type,

    category: metadata.category,

    priority,

    title: cleanText(
      input.title,

      NOTIFICATION_CONFIG
        .maximumTitleLength
    ),

    message: cleanText(
      input.message,

      NOTIFICATION_CONFIG
        .maximumMessageLength
    ),

    status,

    route:
      normalizeNotificationRoute(
        input.route
      ),

    entityId:
      input.entityId == null
        ? null
        : normalizeId(input.entityId),

    dedupeKey:
      input.dedupeKey == null
        ? null
        : cleanText(
            input.dedupeKey,
            200
          ),

    sensitive:
      input.sensitive === true ||
      ["wallet", "trading", "portfolio", "security"]
        .includes(metadata.category),

    mode,

    verified: false,

    createdAt,

    readAt,

    archivedAt,
  };
}

// ==========================================
// 12. CREATE NEW NOTIFICATION
// ==========================================

export function createNotification(input) {
  return normalizeNotification({
    ...input,

    id: input.id ??
      createId("spl-notification"),

    status: "unread",

    createdAt:
      input.createdAt ?? Date.now(),

    readAt: null,

    archivedAt: null,
  });
}

export function tryCreateNotification(input) {
  try {
    return success(
      createNotification(input)
    );
  } catch (error) {
    return failure(error);
  }
}

// ==========================================
// 13. PRIVACY-SAFE DISPLAY
// ==========================================

export function getNotificationDisplay(
  notification,
  { privacyMode = false } = {}
) {
  const item =
    normalizeNotification(notification);

  if (
    privacyMode &&
    item.sensitive
  ) {
    return {
      id: item.id,

      type: item.type,

      category: item.category,

      priority: item.priority,

      title: "Private notification",

      message:
        "Disable privacy mode to view details.",

      status: item.status,

      createdAt: item.createdAt,

      mode: item.mode,

      route: null,

      masked: true,
    };
  }

  return {
    ...item,

    masked: false,
  };
}

// ==========================================
// 14. NOTIFICATION HISTORY
// ==========================================

export function normalizeNotificationHistory(
  notifications = []
) {
  if (!Array.isArray(notifications)) {
    fail(
      "INVALID_HISTORY",
      "Invalid notification history."
    );
  }

  const unique = new Map();

  for (
    const record of notifications.slice(
      0,
      NOTIFICATION_CONFIG.maximumNotifications
    )
  ) {
    const item =
      normalizeNotification(record);

    if (!unique.has(item.id)) {
      unique.set(item.id, item);
    }
  }

  return [...unique.values()].sort(
    (a, b) =>
      b.createdAt - a.createdAt
  );
}

// ==========================================
// 15. DUPLICATE PREVENTION
// ==========================================

export function isDuplicateNotification(
  notifications,
  candidate,
  {
    windowMs =
      NOTIFICATION_CONFIG.duplicateWindowMs,
  } = {}
) {
  const item =
    normalizeNotification(candidate);

  return notifications.some(
    (existing) => {
      if (existing.id === item.id) {
        return true;
      }

      if (
        existing.type !== item.type ||
        existing.mode !== item.mode
      ) {
        return false;
      }

      if (
        item.dedupeKey &&
        existing.dedupeKey === item.dedupeKey
      ) {
        return true;
      }

      const difference = Math.abs(
        item.createdAt -
        existing.createdAt
      );

      return (
        difference <= windowMs &&
        existing.entityId === item.entityId &&
        existing.title === item.title &&
        existing.message === item.message
      );
    }
  );
}

// ==========================================
// 16. INSERT NOTIFICATION
// ==========================================

export function addNotification(
  notifications,
  candidate,
  { preferences = {} } = {}
) {
  const history =
    normalizeNotificationHistory(
      notifications
    );

  const item =
    normalizeNotification(candidate);

  if (
    !isNotificationEnabled(
      item.type,
      preferences
    )
  ) {
    return {
      added: false,

      reason: "PREFERENCE_DISABLED",

      notifications: history,
    };
  }

  if (
    isDuplicateNotification(
      history,
      item
    )
  ) {
    return {
      added: false,

      reason: "DUPLICATE_NOTIFICATION",

      notifications: history,
    };
  }

  return {
    added: true,

    notification: item,

    notifications: [
      item,
      ...history,
    ]
      .sort(
        (a, b) =>
          b.createdAt - a.createdAt
      )
      .slice(
        0,
        NOTIFICATION_CONFIG
          .maximumNotifications
      ),
  };
}

// ==========================================
// 17. READ / UNREAD MANAGEMENT
// ==========================================

export function markNotificationRead(
  notifications,
  id,
  now = Date.now()
) {
  return normalizeNotificationHistory(
    notifications
  ).map((item) => {
    if (
      item.id !== id ||
      item.status === "archived"
    ) {
      return item;
    }

    return {
      ...item,

      status: "read",

      readAt: Math.max(
        item.createdAt,
        timeValue(now)
      ),
    };
  });
}

export function markNotificationUnread(
  notifications,
  id
) {
  return normalizeNotificationHistory(
    notifications
  ).map((item) =>
    item.id === id &&
    item.status !== "archived"
      ? {
          ...item,

          status: "unread",

          readAt: null,
        }
      : item
  );
}

export function markAllNotificationsRead(
  notifications,
  now = Date.now()
) {
  const time = timeValue(now);

  return normalizeNotificationHistory(
    notifications
  ).map((item) =>
    item.status === "unread"
      ? {
          ...item,

          status: "read",

          readAt: Math.max(
            time,
            item.createdAt
          ),
        }
      : item
  );
}

// ==========================================
// 18. ARCHIVE MANAGEMENT
// ==========================================

export function archiveNotification(
  notifications,
  id,
  now = Date.now()
) {
  return normalizeNotificationHistory(
    notifications
  ).map((item) =>
    item.id === id
      ? {
          ...item,

          status: "archived",

          archivedAt: Math.max(
            item.createdAt,
            timeValue(now)
          ),
        }
      : item
  );
}

export function restoreNotification(
  notifications,
  id
) {
  return normalizeNotificationHistory(
    notifications
  ).map((item) =>
    item.id === id &&
    item.status === "archived"
      ? {
          ...item,

          status:
            item.readAt === null
              ? "unread"
              : "read",

          archivedAt: null,
        }
      : item
  );
}

// ==========================================
// 19. DELETE MANAGEMENT
// ==========================================

export function deleteNotification(
  notifications,
  id
) {
  return normalizeNotificationHistory(
    notifications
  ).filter(
    (item) => item.id !== id
  );
}

export function clearArchivedNotifications(
  notifications
) {
  return normalizeNotificationHistory(
    notifications
  ).filter(
    (item) =>
      item.status !== "archived"
  );
}

export function clearAllNotifications(
  notifications,
  confirmation
) {
  if (
    confirmation !==
    "CLEAR_ALL_NOTIFICATIONS"
  ) {
    return {
      cleared: false,

      notifications,

      reason: "CONFIRMATION_REQUIRED",
    };
  }

  return {
    cleared: true,

    notifications: [],
  };
}

// ==========================================
// 20. SEARCH & FILTER ENGINE
// ==========================================

export function filterNotifications(
  notifications,
  {
    category = "all",

    status = "inbox",

    priority = "all",

    search = "",

    sort = "newest",

    privacyMode = false,
  } = {}
) {
  const query = String(search)
    .slice(
      0,
      NOTIFICATION_CONFIG.maximumSearchLength
    )
    .trim()
    .toLowerCase();

  const result =
    normalizeNotificationHistory(
      notifications
    ).filter((item) => {
      if (
        category !== "all" &&
        item.category !== category
      ) {
        return false;
      }

      if (
        status === "inbox" &&
        item.status === "archived"
      ) {
        return false;
      }

      if (
        !["all", "inbox"].includes(status) &&
        item.status !== status
      ) {
        return false;
      }

      if (
        priority !== "all" &&
        item.priority !== priority
      ) {
        return false;
      }

      if (!query) return true;

      const display =
        getNotificationDisplay(
          item,
          { privacyMode }
        );

      return [
        display.title,
        display.message,
        display.category,
        display.type,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });

  if (sort === "oldest") {
    result.reverse();
  }

  if (sort === "priority") {
    result.sort(
      (a, b) =>
        NOTIFICATION_PRIORITIES.indexOf(
          b.priority
        ) -
        NOTIFICATION_PRIORITIES.indexOf(
          a.priority
        ) ||
        b.createdAt - a.createdAt
    );
  }

  return result;
}

// ==========================================
// 21. PAGINATION
// ==========================================

export function paginateNotifications(
  notifications,
  {
    page = 1,

    pageSize =
      NOTIFICATION_CONFIG.defaultPageSize,
  } = {}
) {
  const size = Math.max(
    1,

    Math.min(
      NOTIFICATION_CONFIG.maximumPageSize,

      Math.floor(Number(pageSize)) ||
        NOTIFICATION_CONFIG.defaultPageSize
    )
  );

  const total = notifications.length;

  const totalPages = Math.max(
    1,
    Math.ceil(total / size)
  );

  const current = Math.max(
    1,

    Math.min(
      totalPages,

      Math.floor(Number(page)) || 1
    )
  );

  const start =
    (current - 1) * size;

  return {
    items:
      notifications.slice(
        start,
        start + size
      ),

    total,

    page: current,

    pageSize: size,

    totalPages,

    hasNext:
      current < totalPages,

    hasPrevious:
      current > 1,
  };
}

export function queryNotifications(
  notifications,
  options = {}
) {
  return paginateNotifications(
    filterNotifications(
      notifications,
      options
    ),

    options
  );
}

// ==========================================
// 22. NOTIFICATION STATISTICS
// ==========================================

export function getNotificationStatistics(
  notifications
) {
  const history =
    normalizeNotificationHistory(
      notifications
    );

  const result = {
    total: history.length,

    unread: 0,

    read: 0,

    archived: 0,

    criticalUnread: 0,

    highPriorityUnread: 0,

    byCategory: {},
  };

  for (
    const category of NOTIFICATION_CATEGORIES
  ) {
    if (category.id === "all") continue;

    result.byCategory[category.id] = {
      total: 0,

      unread: 0,
    };
  }

  for (const item of history) {
    result[item.status] += 1;

    const category =
      result.byCategory[item.category];

    category.total += 1;

    if (item.status === "unread") {
      category.unread += 1;

      if (item.priority === "critical") {
        result.criticalUnread += 1;
      }

      if (item.priority === "high") {
        result.highPriorityUnread += 1;
      }
    }
  }

  return result;
}

export function getNotificationById(
  notifications,
  id
) {
  return normalizeNotificationHistory(
    notifications
  ).find(
    (item) => item.id === id
  ) ?? null;
}

// ==========================================
// 23. ALERT NORMALIZATION
// ==========================================

export function normalizeAlert(input) {
  if (!input || typeof input !== "object") {
    fail(
      "INVALID_ALERT",
      "Invalid alert record."
    );
  }

  const kind = input.kind ?? "price";

  if (!["price", "portfolio"].includes(kind)) {
    fail(
      "INVALID_ALERT_KIND",
      "Unsupported alert kind."
    );
  }

  const condition = input.condition;

  if (
    !ALERT_CONDITIONS.includes(condition)
  ) {
    fail(
      "INVALID_CONDITION",
      "Unsupported alert condition."
    );
  }

  const target =
    numeric(input.target, "Alert target");

  const percentageCondition =
    condition.startsWith("percentage_");

  if (
    (kind === "price" || percentageCondition) &&
    target.lte(0)
  ) {
    fail(
      "INVALID_TARGET",
      "Target must exceed zero."
    );
  }

  const referenceValue =
    input.referenceValue == null
      ? null
      : numeric(
          input.referenceValue,
          "Reference value"
        );

  if (
    percentageCondition &&
    (
      referenceValue === null ||
      referenceValue.lte(0)
    )
  ) {
    fail(
      "REFERENCE_REQUIRED",
      "Percentage alerts require a positive reference."
    );
  }

  const frequency =
    input.frequency ?? "once";

  if (
    !ALERT_FREQUENCIES.includes(frequency)
  ) {
    fail(
      "INVALID_FREQUENCY",
      "Unsupported alert frequency."
    );
  }

  const status =
    input.status ?? "active";

  if (
    !Object.values(ALERT_STATUS)
      .includes(status)
  ) {
    fail(
      "INVALID_ALERT_STATUS",
      "Invalid alert status."
    );
  }

  const cooldownMs = Number(
    input.cooldownMs ??
      NOTIFICATION_CONFIG.defaultCooldownMs
  );

  if (
    !Number.isInteger(cooldownMs) ||
    cooldownMs <
      NOTIFICATION_CONFIG.minimumCooldownMs ||
    cooldownMs >
      NOTIFICATION_CONFIG.maximumCooldownMs
  ) {
    fail(
      "INVALID_COOLDOWN",
      "Invalid alert cooldown."
    );
  }

  const createdAt =
    timeValue(input.createdAt);

  const expiresAt =
    input.expiresAt == null
      ? null
      : timeValue(input.expiresAt);

  if (
    expiresAt !== null &&
    expiresAt <= createdAt
  ) {
    fail(
      "INVALID_EXPIRY",
      "Alert expiry must follow creation."
    );
  }

  const metric =
    kind === "portfolio"
      ? input.metric
      : null;

  if (
    kind === "portfolio" &&
    !PORTFOLIO_ALERT_METRICS.includes(metric)
  ) {
    fail(
      "INVALID_METRIC",
      "Unsupported portfolio metric."
    );
  }

  const mode =
    kind === "price"
      ? "sample"
      : "paper";

  const triggerCount =
    Number(input.triggerCount ?? 0);

  if (
    !Number.isSafeInteger(triggerCount) ||
    triggerCount < 0
  ) {
    fail(
      "INVALID_TRIGGER_COUNT",
      "Invalid trigger count."
    );
  }

  return {
    id: normalizeId(input.id),

    kind,

    marketId:
      kind === "price"
        ? normalizeId(input.marketId)
        : null,

    metric,

    label: cleanText(
      input.label ?? "Custom alert",
      120
    ),

    condition,

    target: target.toFixed(),

    referenceValue:
      referenceValue?.toFixed() ?? null,

    frequency,

    status,

    cooldownMs,

    mode,

    createdAt,

    expiresAt,

    lastTriggeredAt:
      input.lastTriggeredAt == null
        ? null
        : timeValue(input.lastTriggeredAt),

    lastEvaluatedAt:
      input.lastEvaluatedAt == null
        ? null
        : timeValue(input.lastEvaluatedAt),

    lastValue:
      input.lastValue == null
        ? null
        : numeric(input.lastValue).toFixed(),

    triggerCount,
  };
}

// ==========================================
// 24. CREATE PRICE ALERT
// ==========================================

export function createPriceAlert({
  marketId,

  label,

  condition = "above",

  target,

  referenceValue = null,

  frequency = "once",

  cooldownMs,

  expiresAt = null,
}) {
  return normalizeAlert({
    id: createId("spl-price-alert"),

    kind: "price",

    marketId,

    label,

    condition,

    target,

    referenceValue,

    frequency,

    cooldownMs,

    expiresAt,

    status: "active",

    createdAt: Date.now(),

    triggerCount: 0,
  });
}

// ==========================================
// 25. CREATE PORTFOLIO ALERT
// ==========================================

export function createPortfolioAlert({
  metric,

  label,

  condition = "above",

  target,

  referenceValue = null,

  frequency = "once",

  cooldownMs,

  expiresAt = null,
}) {
  return normalizeAlert({
    id: createId("spl-portfolio-alert"),

    kind: "portfolio",

    metric,

    label,

    condition,

    target,

    referenceValue,

    frequency,

    cooldownMs,

    expiresAt,

    status: "active",

    createdAt: Date.now(),

    triggerCount: 0,
  });
}

export function tryCreateAlert(input) {
  try {
    return success(
      input.kind === "portfolio"
        ? createPortfolioAlert(input)
        : createPriceAlert(input)
    );
  } catch (error) {
    return failure(error);
  }
}

// ==========================================
// 26. ALERT COLLECTION MANAGEMENT
// ==========================================

export function normalizeAlerts(alerts = []) {
  if (!Array.isArray(alerts)) {
    fail(
      "INVALID_ALERTS",
      "Invalid alert collection."
    );
  }

  const unique = new Map();

  for (
    const record of alerts.slice(
      0,
      NOTIFICATION_CONFIG.maximumAlerts
    )
  ) {
    const alert =
      normalizeAlert(record);

    if (!unique.has(alert.id)) {
      unique.set(alert.id, alert);
    }
  }

  return [...unique.values()];
}

export function addAlert(alerts, input) {
  const records =
    normalizeAlerts(alerts);

  const alert =
    normalizeAlert(input);

  if (
    records.some(
      (item) => item.id === alert.id
    )
  ) {
    return {
      added: false,

      reason: "DUPLICATE_ALERT",

      alerts: records,
    };
  }

  if (
    records.length >=
    NOTIFICATION_CONFIG.maximumAlerts
  ) {
    return {
      added: false,

      reason: "ALERT_LIMIT_REACHED",

      alerts: records,
    };
  }

  return {
    added: true,

    alert,

    alerts: [
      alert,
      ...records,
    ],
  };
}

// ==========================================
// 27. ALERT STATUS MANAGEMENT
// ==========================================

export function pauseAlert(alerts, id) {
  return normalizeAlerts(alerts).map(
    (alert) =>
      alert.id === id &&
      alert.status === "active"
        ? {
            ...alert,

            status: "paused",
          }
        : alert
  );
}

export function resumeAlert(
  alerts,
  id,
  now = Date.now()
) {
  const time = timeValue(now);

  return normalizeAlerts(alerts).map(
    (alert) => {
      if (
        alert.id !== id ||
        alert.status !== "paused"
      ) {
        return alert;
      }

      if (
        alert.expiresAt !== null &&
        time >= alert.expiresAt
      ) {
        return {
          ...alert,

          status: "expired",
        };
      }

      return {
        ...alert,

        status: "active",

        lastValue: null,

        lastEvaluatedAt: null,
      };
    }
  );
}

export function deleteAlert(alerts, id) {
  return normalizeAlerts(alerts).filter(
    (alert) => alert.id !== id
  );
}

export function getAlertById(alerts, id) {
  return normalizeAlerts(alerts).find(
    (alert) => alert.id === id
  ) ?? null;
}

// ==========================================
// 28. ALERT CONDITION CALCULATION
// ==========================================

export function calculateAlertPercentage(
  currentValue,
  referenceValue
) {
  const current =
    numeric(currentValue);

  const reference =
    numeric(referenceValue);

  if (reference.lte(0)) {
    fail(
      "INVALID_REFERENCE",
      "Reference must exceed zero."
    );
  }

  return current
    .minus(reference)
    .div(reference)
    .mul(100)
    .toFixed();
}

export function checkAlertCondition(
  alert,
  currentValue,
  previousValue = null
) {
  const item =
    normalizeAlert(alert);

  const current =
    numeric(currentValue);

  const target =
    numeric(item.target);

  const previous =
    previousValue == null
      ? null
      : numeric(previousValue);

  switch (item.condition) {
    case "above":
      return current.gte(target);

    case "below":
      return current.lte(target);

    case "crosses_above":
      return (
        previous !== null &&
        previous.lt(target) &&
        current.gte(target)
      );

    case "crosses_below":
      return (
        previous !== null &&
        previous.gt(target) &&
        current.lte(target)
      );

    case "percentage_up":
      return numeric(
        calculateAlertPercentage(
          current,

          item.referenceValue
        )
      ).gte(target);

    case "percentage_down":
      return numeric(
        calculateAlertPercentage(
          current,

          item.referenceValue
        )
      ).lte(target.negated());

    default:
      return false;
  }
}

// ==========================================
// 29. INTELLIGENT ALERT EVALUATION
//
// Repeating threshold alerts trigger only
// when a condition changes from false
// to true, subject to cooldown.
//
// Crossing alerts require two observations.
// ==========================================

export function evaluateAlert(
  input,
  {
    value,

    observedAt = Date.now(),

    source,

    marketId = null,

    metric = null,
  }
) {
  const alert =
    normalizeAlert(input);

  const time =
    timeValue(observedAt);

  if (
    ["triggered", "expired"]
      .includes(alert.status)
  ) {
    return {
      triggered: false,

      alert,

      reason: "ALERT_INACTIVE",
    };
  }

  if (
    alert.expiresAt !== null &&
    time >= alert.expiresAt
  ) {
    return {
      triggered: false,

      alert: {
        ...alert,

        status: "expired",
      },

      reason: "ALERT_EXPIRED",
    };
  }

  if (alert.status !== "active") {
    return {
      triggered: false,

      alert,

      reason: "ALERT_INACTIVE",
    };
  }

  if (
    source !== alert.mode ||
    (
      alert.kind === "price" &&
      marketId !== alert.marketId
    ) ||
    (
      alert.kind === "portfolio" &&
      metric !== alert.metric
    )
  ) {
    return {
      triggered: false,

      alert,

      reason: "SOURCE_MISMATCH",
    };
  }

  if (
    time < alert.createdAt ||
    (
      alert.lastEvaluatedAt !== null &&
      time <= alert.lastEvaluatedAt
    )
  ) {
    return {
      triggered: false,

      alert,

      reason: "STALE_OBSERVATION",
    };
  }

  const current =
    numeric(value);

  if (
    alert.kind === "price" &&
    current.lte(0)
  ) {
    fail(
      "INVALID_PRICE",
      "Market price must exceed zero."
    );
  }

  const matched =
    checkAlertCondition(
      alert,

      current,

      alert.lastValue
    );

  const crossing =
    alert.condition.startsWith("crosses_");

  const previouslyMatched =
    !crossing &&
    alert.lastValue !== null &&
    checkAlertCondition(
      alert,
      alert.lastValue
    );

  const cooldownActive =
    alert.lastTriggeredAt !== null &&
    time - alert.lastTriggeredAt <
      alert.cooldownMs;

  const updated = {
    ...alert,

    lastValue:
      current.toFixed(),

    lastEvaluatedAt: time,
  };

  if (
    !matched ||
    previouslyMatched ||
    cooldownActive
  ) {
    return {
      triggered: false,

      alert: updated,

      reason:
        cooldownActive
          ? "COOLDOWN_ACTIVE"
          : previouslyMatched
            ? "CONDITION_ALREADY_MATCHED"
            : "CONDITION_NOT_MATCHED",
    };
  }

  return {
    triggered: true,

    alert: {
      ...updated,

      status:
        alert.frequency === "once"
          ? "triggered"
          : "active",

      lastTriggeredAt: time,

      triggerCount:
        alert.triggerCount + 1,
    },

    event: {
      alertId: alert.id,

      kind: alert.kind,

      marketId: alert.marketId,

      metric: alert.metric,

      label: alert.label,

      condition: alert.condition,

      target: alert.target,

      observedValue:
        current.toFixed(),

      observedAt: time,

      mode: alert.mode,
    },
  };
}

// ==========================================
// 30. BATCH PRICE ALERT EVALUATION
//
// Observations must be sample data.
// This engine never fetches live prices.
// ==========================================

export function evaluatePriceAlerts(
  alerts,
  observations = [],
  {
    preferences = {},
  } = {}
) {
  const records =
    normalizeAlerts(alerts);

  if (preferences.priceAlerts !== true) {
    return {
      alerts: records,

      events: [],

      skipped: true,

      reason: "PRICE_ALERTS_DISABLED",
    };
  }

  if (!Array.isArray(observations)) {
    fail(
      "INVALID_OBSERVATIONS",
      "Invalid market observations."
    );
  }

  const events = [];

  const updated = records.map((alert) => {
    if (alert.kind !== "price") {
      return alert;
    }

    let current = alert;

    const matching = observations
      .filter(
        (item) =>
          item.marketId === alert.marketId &&
          item.source === "sample"
      )
      .sort(
        (a, b) =>
          timeValue(a.observedAt) -
          timeValue(b.observedAt)
      );

    for (const observation of matching) {
      const result =
        evaluateAlert(
          current,

          observation
        );

      current = result.alert;

      if (result.triggered) {
        events.push(result.event);
      }
    }

    return current;
  });

  return {
    alerts: updated,

    events,

    skipped: false,
  };
}

// ==========================================
// 31. PORTFOLIO ALERT EVALUATION
// ==========================================

export function evaluatePortfolioAlerts(
  alerts,
  metrics = {},
  {
    observedAt = Date.now(),
  } = {}
) {
  const events = [];

  const updated =
    normalizeAlerts(alerts).map(
      (alert) => {
        if (alert.kind !== "portfolio") {
          return alert;
        }

        const value =
          metrics[alert.metric];

        if (value == null) {
          return alert;
        }

        const result =
          evaluateAlert(alert, {
            value,

            observedAt,

            source: "paper",

            metric: alert.metric,
          });

        if (result.triggered) {
          events.push(result.event);
        }

        return result.alert;
      }
    );

  return {
    alerts: updated,

    events,
  };
}

// ==========================================
// 32. ALERT NOTIFICATION FACTORY
// ==========================================

export function createAlertNotification(event) {
  if (
    !event ||
    !["price", "portfolio"]
      .includes(event.kind)
  ) {
    fail(
      "INVALID_ALERT_EVENT",
      "Invalid alert event."
    );
  }

  const isPrice =
    event.kind === "price";

  let type = "price_alert";

  if (isPrice) {
    if (
      event.condition.startsWith(
        "percentage_"
      )
    ) {
      type = "price_change";
    }
  } else {
    type =
      event.metric === "maximumDrawdown"
        ? "portfolio_drawdown"
        : event.metric === "marginUtilization"
          ? "margin_warning"
          : numeric(event.observedValue).lt(0)
            ? "portfolio_loss"
            : "portfolio_profit";
  }

  return createNotification({
    type,

    title:
      isPrice
        ? "Sample price alert triggered"
        : "Paper portfolio alert triggered",

    message:
      `${event.label}: ${event.condition} ` +
      `${event.target}. Observed value: ` +
      `${event.observedValue}.`,

    entityId: event.alertId,

    dedupeKey:
      `${event.alertId}:${event.observedAt}`,

    route: isPrice
      ? "/alerts"
      : "/portfolio",

    mode: isPrice
      ? "sample"
      : "paper",

    sensitive: !isPrice,

    createdAt: event.observedAt,
  });
}

// ==========================================
// 33. PAPER TRADING NOTIFICATIONS
// ==========================================

export function createTradingNotification({
  type,

  entityId,

  title,

  message,

  route = "/orders",

  eventId,
}) {
  const metadata =
    getNotificationMetadata(type);

  if (metadata.category !== "trading") {
    fail(
      "INVALID_TRADING_EVENT",
      "Unsupported trading notification."
    );
  }

  return createNotification({
    type,

    title: `Paper: ${title}`,

    message,

    entityId,

    dedupeKey:
      eventId == null
        ? null
        : `paper:${eventId}`,

    route,

    mode: "paper",

    sensitive: true,
  });
}

// ==========================================
// 34. DEMO WALLET NOTIFICATIONS
//
// No payment confirmation is implied.
// ==========================================

export function createWalletNotification({
  type,

  entityId,

  title,

  message,

  eventId,
}) {
  const metadata =
    getNotificationMetadata(type);

  if (metadata.category !== "wallet") {
    fail(
      "INVALID_WALLET_EVENT",
      "Unsupported wallet notification."
    );
  }

  return createNotification({
    type,

    title: `Demo: ${title}`,

    message,

    entityId,

    dedupeKey:
      eventId == null
        ? null
        : `demo:${eventId}`,

    route:
      entityId
        ? `/wallet/transactions/${entityId}`
        : "/wallet/transactions",

    mode: "demo",

    sensitive: true,
  });
}

// ==========================================
// 35. LOCAL SECURITY NOTIFICATIONS
//
// Backend verification is not implemented.
// Never include passwords, OTPs, tokens,
// bank details or authentication secrets.
// ==========================================

export function createSecurityNotification({
  type,

  eventId,
}) {
  const metadata =
    getNotificationMetadata(type);

  if (metadata.category !== "security") {
    fail(
      "INVALID_SECURITY_EVENT",
      "Unsupported security event."
    );
  }

  return createNotification({
    type,

    title: "Unverified security notice",

    message:
      "A local security event was reported. " +
      "Server verification is unavailable.",

    dedupeKey:
      eventId == null
        ? null
        : `security:${eventId}`,

    route: "/security",

    mode: "local",

    sensitive: true,
  });
}

// ==========================================
// 36. SYSTEM NOTIFICATION FACTORY
// ==========================================

export function createSystemNotification({
  type = "general",

  title,

  message,

  route = null,

  dedupeKey = null,
}) {
  const metadata =
    getNotificationMetadata(type);

  if (metadata.category !== "system") {
    fail(
      "INVALID_SYSTEM_EVENT",
      "Unsupported system notification."
    );
  }

  return createNotification({
    type,

    title,

    message,

    route,

    dedupeKey,

    mode: "local",
  });
}

// ==========================================
// 37. ALERT STATISTICS
// ==========================================

export function getAlertStatistics(alerts) {
  const records =
    normalizeAlerts(alerts);

  const result = {
    total: records.length,

    active: 0,

    paused: 0,

    triggered: 0,

    expired: 0,

    price: 0,

    portfolio: 0,

    totalTriggers: 0,
  };

  for (const alert of records) {
    result[alert.status] += 1;

    result[alert.kind] += 1;

    result.totalTriggers +=
      alert.triggerCount;
  }

  return result;
}

// ==========================================
// 38. ALERT FILTERING
// ==========================================

export function filterAlerts(
  alerts,
  {
    kind = "all",

    status = "all",

    marketId = "all",

    search = "",
  } = {}
) {
  const query = String(search)
    .slice(0, 150)
    .trim()
    .toLowerCase();

  return normalizeAlerts(alerts)
    .filter((alert) => {
      if (
        kind !== "all" &&
        alert.kind !== kind
      ) {
        return false;
      }

      if (
        status !== "all" &&
        alert.status !== status
      ) {
        return false;
      }

      if (
        marketId !== "all" &&
        alert.marketId !== marketId
      ) {
        return false;
      }

      return (
        !query ||
        [
          alert.label,
          alert.marketId,
          alert.metric,
          alert.condition,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query)
      );
    })
    .sort(
      (a, b) =>
        b.createdAt - a.createdAt
    );
}

// ==========================================
// 39. LOCAL STORAGE AVAILABILITY
// ==========================================

function getStorage() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

// ==========================================
// 40. SAFE LOCAL STORAGE READING
// ==========================================

function readStorage(key, normalize) {
  const storage = getStorage();

  if (!storage) {
    return {
      success: false,

      data: [],

      reason: "STORAGE_UNAVAILABLE",
    };
  }

  try {
    const raw = storage.getItem(key);

    if (!raw) {
      return {
        success: true,

        data: [],
      };
    }

    if (raw.length > 2000000) {
      fail(
        "STORAGE_LIMIT",
        "Stored data exceeds supported size."
      );
    }

    const parsed = JSON.parse(raw);

    if (
      parsed.version !==
      NOTIFICATION_CONFIG.version
    ) {
      fail(
        "INVALID_STORAGE_VERSION",
        "Unsupported storage version."
      );
    }

    return {
      success: true,

      data:
        normalize(parsed.records),
    };
  } catch (error) {
    return {
      success: false,

      data: [],

      reason:
        error.code ??
        "STORAGE_READ_FAILED",
    };
  }
}

// ==========================================
// 41. SAFE LOCAL STORAGE WRITING
// ==========================================

function writeStorage(
  key,
  records,
  normalize
) {
  const storage = getStorage();

  if (!storage) {
    return {
      success: false,

      reason: "STORAGE_UNAVAILABLE",
    };
  }

  try {
    const data =
      normalize(records);

    const serialized =
      JSON.stringify({
        version:
          NOTIFICATION_CONFIG.version,

        savedAt: Date.now(),

        records: data,
      });

    if (serialized.length > 2000000) {
      fail(
        "STORAGE_LIMIT",
        "Storage limit exceeded."
      );
    }

    storage.setItem(
      key,
      serialized
    );

    return {
      success: true,

      count: data.length,
    };
  } catch (error) {
    return {
      success: false,

      reason:
        error.code ??
        "STORAGE_WRITE_FAILED",
    };
  }
}

// ==========================================
// 42. NOTIFICATION PERSISTENCE
//
// Sensitive notifications remain in
// session memory. Local storage is not
// encrypted or account-isolated.
// ==========================================

export function readNotifications() {
  const result = readStorage(
    NOTIFICATION_CONFIG.storageKey,

    normalizeNotificationHistory
  );

  return {
    ...result,

    data: result.data.filter(
      (item) => !item.sensitive
    ),
  };
}

export function saveNotifications(
  notifications
) {
  try {
    const records =
      normalizeNotificationHistory(
        notifications
      ).filter(
        (item) => !item.sensitive
      );

    return writeStorage(
      NOTIFICATION_CONFIG.storageKey,

      records,

      normalizeNotificationHistory
    );
  } catch (error) {
    return failure(error);
  }
}

// ==========================================
// 43. ALERT PERSISTENCE
//
// Only sample price alerts persist.
// Paper portfolio alerts are session-only.
// ==========================================

export function readAlerts() {
  const result = readStorage(
    NOTIFICATION_CONFIG.alertStorageKey,

    normalizeAlerts
  );

  return {
    ...result,

    data: result.data
      .filter(
        (alert) => alert.kind === "price"
      )
      .map((alert) => ({
        ...alert,

        // Do not infer crossings across
        // disconnected browser sessions.

        lastValue: null,

        lastEvaluatedAt: null,
      })),
  };
}

export function saveAlerts(alerts) {
  try {
    const records =
      normalizeAlerts(alerts).filter(
        (alert) => alert.kind === "price"
      );

    return writeStorage(
      NOTIFICATION_CONFIG.alertStorageKey,

      records,

      normalizeAlerts
    );
  } catch (error) {
    return failure(error);
  }
}

// ==========================================
// 44. ENGINE STATUS
// ==========================================

export function getNotificationEngineStatus() {
  return {
    version:
      NOTIFICATION_CONFIG.version,

    mode: "local",

    samplePriceAlerts: true,

    paperPortfolioAlerts: true,

    paperTradingEvents: true,

    demoWalletEvents: true,

    notificationManagement: true,

    duplicateProtection: true,

    cooldownProtection: true,

    localPersistence: true,

    sensitivePersistence: false,

    accountIsolatedStorage: false,

    liveMarketMonitoring: false,

    backgroundMonitoring: false,

    pushNotifications: false,

    verifiedSecurityEvents: false,

    backendConnected: false,

    message:
      "Local notification and sample alert engine. " +
      "Live monitoring requires backend integration.",
  };
}

// ==========================================
// 45. PUBLIC ENGINE INTERFACE
// ==========================================

export const notificationEngine =
  Object.freeze({
    getNotificationMetadata,

    isNotificationEnabled,

    getNotificationFeedback,

    createNotification,

    tryCreateNotification,

    normalizeNotification,

    normalizeNotificationHistory,

    getNotificationDisplay,

    isDuplicateNotification,

    addNotification,

    markNotificationRead,

    markNotificationUnread,

    markAllNotificationsRead,

    archiveNotification,

    restoreNotification,

    deleteNotification,

    clearArchivedNotifications,

    clearAllNotifications,

    filterNotifications,

    paginateNotifications,

    queryNotifications,

    getNotificationStatistics,

    getNotificationById,

    createPriceAlert,

    createPortfolioAlert,

    tryCreateAlert,

    normalizeAlert,

    normalizeAlerts,

    addAlert,

    pauseAlert,

    resumeAlert,

    deleteAlert,

    getAlertById,

    calculateAlertPercentage,

    checkAlertCondition,

    evaluateAlert,

    evaluatePriceAlerts,

    evaluatePortfolioAlerts,

    createAlertNotification,

    createTradingNotification,

    createWalletNotification,

    createSecurityNotification,

    createSystemNotification,

    getAlertStatistics,

    filterAlerts,

    readNotifications,

    saveNotifications,

    readAlerts,

    saveAlerts,

    getNotificationEngineStatus,
  });

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED NOTIFICATION ENGINE V1
// ==========================================

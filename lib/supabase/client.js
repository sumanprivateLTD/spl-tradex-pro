
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED SUPABASE BROWSER CLIENT
// VERSION 1.0
// ==========================================

import {
  createBrowserClient,
} from "@supabase/ssr";

// ==========================================
// 01. PUBLIC ENVIRONMENT CONFIGURATION
//
// Never import a secret key into this file.
// Browser clients use publishable keys only.
// ==========================================

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

// ==========================================
// 02. CLIENT CONFIGURATION
// ==========================================

export const SUPABASE_CLIENT_CONFIG =
  Object.freeze({
    version: 1,

    applicationName: "SPL Tradex Pro",

    environment:
      process.env.NODE_ENV ?? "development",

    auth: Object.freeze({
      flowType: "pkce",

      persistSession: true,

      autoRefreshToken: true,

      detectSessionInUrl: true,
    }),

    database: Object.freeze({
      schema: "public",
    }),

    realtime: Object.freeze({
      eventsPerSecond: 10,
    }),
  });

// ==========================================
// 03. STANDARD CLIENT ERROR
// ==========================================

export class SupabaseClientError extends Error {
  constructor(code, message) {
    super(message);

    this.name = "SupabaseClientError";

    this.code = code;
  }
}

// ==========================================
// 04. SINGLETON CLIENT INSTANCE
// ==========================================

let browserClient = null;

// ==========================================
// 05. SUPABASE URL VALIDATION
// ==========================================

function validateSupabaseUrl(value) {
  const input =
    String(value ?? "").trim();

  if (!input) {
    return false;
  }

  try {
    const url = new URL(input);

    const isLocalhost = [
      "localhost",
      "127.0.0.1",
      "[::1]",
    ].includes(url.hostname);

    const secure =
      url.protocol === "https:";

    const localDevelopment =
      SUPABASE_CLIENT_CONFIG.environment !==
        "production" &&
      isLocalhost &&
      url.protocol === "http:";

    return (
      (secure || localDevelopment) &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      url.pathname === "/"
    );
  } catch {
    return false;
  }
}

// ==========================================
// 06. PUBLISHABLE KEY VALIDATION
//
// Reject secret keys and legacy service
// role tokens in the browser.
// ==========================================

function validatePublishableKey(value) {
  const key =
    String(value ?? "").trim();

  if (
    !key ||
    key.length > 4096
  ) {
    return false;
  }

  if (
    key.startsWith("sb_secret_")
  ) {
    return false;
  }

  return /^sb_publishable_[A-Za-z0-9_-]+$/
    .test(key);
}

// ==========================================
// 07. CONFIGURATION STATUS
//
// Does not expose keys or tokens.
// ==========================================

export function getSupabaseConfigStatus() {
  const urlConfigured =
    SUPABASE_URL.trim().length > 0;

  const keyConfigured =
    SUPABASE_PUBLISHABLE_KEY.trim().length > 0;

  const urlValid =
    validateSupabaseUrl(
      SUPABASE_URL
    );

  const keyValid =
    validatePublishableKey(
      SUPABASE_PUBLISHABLE_KEY
    );

  const configured =
    urlConfigured &&
    keyConfigured &&
    urlValid &&
    keyValid;

  const errors = [];

  if (!urlConfigured) {
    errors.push(
      "Supabase project URL is missing."
    );
  } else if (!urlValid) {
    errors.push(
      "Supabase project URL is invalid."
    );
  }

  if (!keyConfigured) {
    errors.push(
      "Supabase publishable key is missing."
    );
  } else if (!keyValid) {
    errors.push(
      "A valid Supabase publishable key is required."
    );
  }

  return {
    configured,

    urlConfigured,

    keyConfigured,

    urlValid,

    keyValid,

    environment:
      SUPABASE_CLIENT_CONFIG.environment,

    errors,
  };
}

// ==========================================
// 08. CONFIGURATION AVAILABILITY
// ==========================================

export function isSupabaseConfigured() {
  return getSupabaseConfigStatus()
    .configured;
}

// ==========================================
// 09. CREATE SECURE BROWSER CLIENT
//
// Uses Supabase SSR cookie integration.
// Server-side validation remains mandatory.
// ==========================================

export function getSupabaseBrowserClient() {
  if (
    typeof window === "undefined"
  ) {
    throw new SupabaseClientError(
      "BROWSER_REQUIRED",

      "The Supabase browser client is available only in the browser."
    );
  }

  if (browserClient) {
    return browserClient;
  }

  const status =
    getSupabaseConfigStatus();

  if (!status.configured) {
    throw new SupabaseClientError(
      "SUPABASE_NOT_CONFIGURED",

      status.errors.join(" ")
    );
  }

  try {
    browserClient =
      createBrowserClient(
        SUPABASE_URL.trim(),

        SUPABASE_PUBLISHABLE_KEY.trim(),

        {
          isSingleton: true,

          auth: {
            flowType: "pkce",

            persistSession: true,

            autoRefreshToken: true,

            detectSessionInUrl: true,
          },

          db: {
            schema:
              SUPABASE_CLIENT_CONFIG
                .database.schema,
          },

          realtime: {
            params: {
              eventsPerSecond:
                SUPABASE_CLIENT_CONFIG
                  .realtime.eventsPerSecond,
            },
          },
        }
      );

    return browserClient;
  } catch {
    throw new SupabaseClientError(
      "CLIENT_INITIALIZATION_FAILED",

      "Unable to initialize the Supabase browser client."
    );
  }
}

// ==========================================
// 10. SAFE CLIENT INITIALIZATION
//
// Missing environment variables must not
// crash the existing demo application.
// ==========================================

export function tryGetSupabaseBrowserClient() {
  try {
    return {
      success: true,

      client:
        getSupabaseBrowserClient(),

      error: null,
    };
  } catch (error) {
    return {
      success: false,

      client: null,

      error: {
        code:
          error?.code ??
          "SUPABASE_CLIENT_ERROR",

        message:
          error instanceof SupabaseClientError
            ? error.message
            : "Supabase client is unavailable.",
      },
    };
  }
}

// ==========================================
// 11. OPTIONAL CLIENT ACCESS
// ==========================================

export function getOptionalSupabaseClient() {
  const result =
    tryGetSupabaseBrowserClient();

  return result.success
    ? result.client
    : null;
}

// ==========================================
// 12. CLIENT INITIALIZATION STATUS
// ==========================================

export function isSupabaseClientInitialized() {
  return browserClient !== null;
}

// ==========================================
// 13. BROWSER NETWORK STATUS
//
// Browser online status does not prove
// that Supabase is reachable.
// ==========================================

export function getBrowserNetworkStatus() {
  if (
    typeof navigator === "undefined"
  ) {
    return {
      available: false,

      online: null,
    };
  }

  return {
    available: true,

    online:
      navigator.onLine === true,
  };
}

// ==========================================
// 14. GLOBAL CLIENT STATUS
//
// Configuration and initialization status
// must not be treated as authentication.
// ==========================================

export function getSupabaseClientStatus() {
  const config =
    getSupabaseConfigStatus();

  const network =
    getBrowserNetworkStatus();

  return {
    version:
      SUPABASE_CLIENT_CONFIG.version,

    configured:
      config.configured,

    initialized:
      isSupabaseClientInitialized(),

    browserAvailable:
      typeof window !== "undefined",

    online:
      network.online,

    authFlow: "pkce",

    sessionPersistence: true,

    automaticTokenRefresh: true,

    backendVerified: false,

    authenticationVerified: false,

    errors:
      config.errors,
  };
}

// ==========================================
// 15. PUBLIC CLIENT INTERFACE
// ==========================================

export const supabaseBrowser =
  Object.freeze({
    getClient:
      getSupabaseBrowserClient,

    tryGetClient:
      tryGetSupabaseBrowserClient,

    getOptionalClient:
      getOptionalSupabaseClient,

    isConfigured:
      isSupabaseConfigured,

    isInitialized:
      isSupabaseClientInitialized,

    getConfigStatus:
      getSupabaseConfigStatus,

    getStatus:
      getSupabaseClientStatus,

    getNetworkStatus:
      getBrowserNetworkStatus,
  });

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED SUPABASE BROWSER CLIENT V1
// ==========================================

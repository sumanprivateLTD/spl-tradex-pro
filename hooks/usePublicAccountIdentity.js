"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

// ============================================
// SPL TRADEX PRO
// SECURE PUBLIC ACCOUNT IDENTITY HOOK
// VERSION 1.0
// ============================================

const CONFIG = Object.freeze({
  version: "1.0",

  endpoint: "/api/account/identity",

  timeout: 15000,

  publicIdPattern:
    /^SPL-UID-[0-9]{10}$/,
});

// ============================================
// 01. INITIAL IDENTITY STATE
// ============================================

function createIdentityState(
  owner = null,
  revision = 0,
  status = "idle"
) {
  return {
    owner,
    revision,
    status,
    publicId: null,
    error: null,
  };
}

// ============================================
// 02. PUBLIC ID VALIDATION
// ============================================

function isValidPublicId(value) {
  return (
    typeof value === "string" &&
    CONFIG.publicIdPattern.test(value)
  );
}

// ============================================
// 03. SAFE ERROR MESSAGES
// ============================================

function getErrorMessage(status) {
  switch (status) {
    case 401:
      return "Please sign in again.";

    case 403:
      return "Secure account verification is required.";

    case 429:
      return "Please wait before trying again.";

    default:
      return "Unable to load Public Account ID.";
  }
}

// ============================================
// 04. SECURE IDENTITY HOOK
// ============================================

export function usePublicAccountIdentity({
  userId = null,
  enabled = false,
} = {}) {
  const [revision, setRevision] =
    useState(0);

  const [state, setState] =
    useState(() =>
      createIdentityState()
    );

  const active = Boolean(
    enabled === true &&
    typeof userId === "string" &&
    userId.length > 0
  );

  // ==========================================
  // 05. MANUAL REFRESH
  // ==========================================

  const refresh = useCallback(() => {
    if (!active) return;

    setRevision(
      (previous) => previous + 1
    );
  }, [active]);

  // ==========================================
  // 06. SECURE API REQUEST
  // ==========================================

  useEffect(() => {
    if (!active) {
      setState(
        createIdentityState()
      );

      return;
    }

    const owner = userId;

    const controller =
      new AbortController();

    let cancelled = false;

    let timedOut = false;

    setState(
      createIdentityState(
        owner,
        revision,
        "loading"
      )
    );

    const timer = setTimeout(() => {
      timedOut = true;

      controller.abort();
    }, CONFIG.timeout);

    async function loadIdentity() {
      try {
        const response = await fetch(
          CONFIG.endpoint,
          {
            method: "GET",

            credentials: "same-origin",

            mode: "same-origin",

            cache: "no-store",

            redirect: "error",

            headers: {
              Accept: "application/json",
            },

            signal: controller.signal,
          }
        );

        if (
          cancelled ||
          controller.signal.aborted
        ) {
          return;
        }

        if (!response.ok) {
          setState({
            owner,

            revision,

            status: "error",

            publicId: null,

            error: getErrorMessage(
              response.status
            ),
          });

          return;
        }

        const result =
          await response.json();

        if (
          cancelled ||
          controller.signal.aborted
        ) {
          return;
        }

        const publicId =
          result?.identity?.publicId;

        if (
          result?.success !== true ||
          !isValidPublicId(publicId)
        ) {
          setState({
            owner,

            revision,

            status: "error",

            publicId: null,

            error:
              "Account identity could not be verified.",
          });

          return;
        }

        setState({
          owner,

          revision,

          status: "ready",

          publicId,

          error: null,
        });
      } catch {
        if (cancelled) {
          return;
        }

        if (
          controller.signal.aborted &&
          !timedOut
        ) {
          return;
        }

        setState({
          owner,

          revision,

          status: "error",

          publicId: null,

          error: timedOut
            ? "Request timed out. Please retry."
            : "Unable to load Public Account ID.",
        });
      } finally {
        clearTimeout(timer);
      }
    }

    loadIdentity();

    // Cancel stale requests when the
    // account changes or the page closes.

    return () => {
      cancelled = true;

      clearTimeout(timer);

      controller.abort();
    };
  }, [
    active,
    userId,
    revision,
  ]);

  // ==========================================
  // 07. ACCOUNT ISOLATION
  // ==========================================

  const current = Boolean(
    active &&
    state.owner === userId &&
    state.revision === revision
  );

  const publicId =
    current &&
    state.status === "ready" &&
    isValidPublicId(state.publicId)
      ? state.publicId
      : null;

  const loading = Boolean(
    active &&
    (
      !current ||
      state.status === "loading"
    )
  );

  const error =
    current &&
    state.status === "error"
      ? state.error
      : null;

  // ==========================================
  // 08. SAFE PUBLIC INTERFACE
  // ==========================================

  return {
    publicId,

    loading,

    error,

    ready: Boolean(publicId),

    status: !active
      ? "idle"
      : loading
        ? "loading"
        : error
          ? "error"
          : publicId
            ? "ready"
            : "idle",

    refresh,
  };
}

export default usePublicAccountIdentity;

// ============================================
// END — SPL TRADEX PRO
// SECURE PUBLIC ACCOUNT IDENTITY HOOK V1.0
// ============================================

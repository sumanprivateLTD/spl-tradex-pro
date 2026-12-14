
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL SECURITY CONTEXT
// VERSION 1.0
// ==========================================

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";

import {
  securityEngine,
  SECURITY_CONFIG,
  SECURITY_STATUS,
  SECURITY_EVENT_TYPES,
  SECURITY_POLICIES,
} from "@/lib/security-engine";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. GLOBAL SECURITY CONFIGURATION
// ==========================================

export const SECURITY_CONTEXT_CONFIG =
  Object.freeze({
    version: 1,

    provider: "supabase",

    refreshIntervalMs: 60000,

    activityUpdateIntervalMs: 1000,

    enrollmentTimeoutMs: 300000,

    maximumLocalEvents: 100,

    refreshOnWindowFocus: true,

    refreshOnReconnect: true,

    persistentSecurityEvents: false,

    persistentEnrollmentSecrets: false,

    verifiedDeviceTracking: false,

    serverAuditEnabled: false,

    automaticIdleLogout: false,

    realFinancialOperationsEnabled: false,
  });

// ==========================================
// 02. GLOBAL CONTEXT
// ==========================================

const SecurityContext = createContext(null);

const EMPTY_FACTORS = Object.freeze([]);

const EMPTY_EVENTS = Object.freeze([]);

function createFailure(
  code,
  message,
  status = 400
) {
  return {
    success: false,
    data: null,
    error: {
      code,
      message,
      status,
    },
  };
}

// ==========================================
// 03. GLOBAL SECURITY PROVIDER
// ==========================================

export function SecurityProvider({
  children,
}) {
  const auth = useAuth();

  const {
    preferences,
    feedback,
  } = useAppPreferences();

  const privacyMode =
    preferences.privacyMode === true;

  const [snapshot, setSnapshot] =
    useState(null);

  const [device, setDevice] =
    useState(null);

  const [refreshing, setRefreshing] =
    useState(false);

  const [operation, setOperation] =
    useState(null);

  const [error, setError] =
    useState(null);

  const [enrollment, setEnrollment] =
    useState(null);

  const [challenge, setChallenge] =
    useState(null);

  const [events, setEvents] =
    useState([]);

  const [eventFilters, setEventFilters] =
    useState({
      type: "all",
      severity: "all",
      limit: 100,
    });

  const [lastActivityAt, setLastActivityAt] =
    useState(null);

  const [clock, setClock] =
    useState(null);

  const [lastRefreshAt, setLastRefreshAt] =
    useState(null);

  const [automaticRefresh, setAutomaticRefresh] =
    useState(true);

  const mountedRef = useRef(false);

  const authRef = useRef(auth);

  const feedbackRef = useRef(feedback);

  const identityRef = useRef(null);

  const identityVersionRef = useRef(0);

  const refreshIdRef = useRef(0);

  const operationIdRef = useRef(0);

  const operationRef = useRef(null);

  const refreshingRef = useRef(false);

  const enrollmentRef = useRef(null);

  const challengeRef = useRef(null);

  const lastActivityRef = useRef(0);

  // ========================================
  // 04. CURRENT AUTHENTICATION REFERENCES
  // ========================================

  useEffect(() => {
    authRef.current = auth;
  }, [auth]);

  useEffect(() => {
    feedbackRef.current = feedback;
  }, [feedback]);

  useEffect(() => {
    mountedRef.current = true;

    setDevice(
      securityEngine.getDeviceInfo()
    );

    setClock(Date.now());

    return () => {
      mountedRef.current = false;

      identityVersionRef.current += 1;

      refreshIdRef.current += 1;

      operationIdRef.current += 1;

      operationRef.current = null;

      refreshingRef.current = false;

      enrollmentRef.current = null;

      challengeRef.current = null;
    };
  }, []);

  // ========================================
  // 05. CLEAR TEMPORARY MFA SECRETS
  // ========================================

  const clearEnrollment = useCallback(() => {
    enrollmentRef.current = null;

    if (mountedRef.current) {
      setEnrollment(null);
    }
  }, []);

  const clearChallenge = useCallback(() => {
    challengeRef.current = null;

    if (mountedRef.current) {
      setChallenge(null);
    }
  }, []);

  // ========================================
  // 06. ACCOUNT DATA ISOLATION
  //
  // Security data belongs to the current
  // authenticated account only.
  // ========================================

  const clearSecurityState = useCallback(() => {
    identityVersionRef.current += 1;

    refreshIdRef.current += 1;

    operationIdRef.current += 1;

    operationRef.current = null;

    refreshingRef.current = false;

    clearEnrollment();

    clearChallenge();

    setSnapshot(null);

    setEvents([]);

    setError(null);

    setOperation(null);

    setRefreshing(false);

    setLastRefreshAt(null);

    setLastActivityAt(null);

    lastActivityRef.current = 0;

    setEventFilters({
      type: "all",
      severity: "all",
      limit: 100,
    });
  }, [
    clearEnrollment,
    clearChallenge,
  ]);

  useEffect(() => {
    const currentIdentity =
      auth.userId ?? null;

    if (
      identityRef.current !==
      currentIdentity
    ) {
      clearSecurityState();

      identityRef.current =
        currentIdentity;
    }
  }, [
    auth.userId,
    clearSecurityState,
  ]);

  // ========================================
  // 07. LOCAL SECURITY EVENT MANAGEMENT
  //
  // These events are temporary UI records,
  // not authoritative security audit logs.
  // ========================================

  const recordSecurityEvent = useCallback(
    (type) => {
      const currentAuth =
        authRef.current;

      if (
        !mountedRef.current ||
        !currentAuth.hasVerifiedIdentity ||
        !currentAuth.userId
      ) {
        return null;
      }

      try {
        const event =
          securityEngine.createEvent(type);

        const accountEvent = {
          ...event,

          ownerId:
            currentAuth.userId,
        };

        setEvents((previous) => [
          accountEvent,
          ...previous,
        ].slice(
          0,
          SECURITY_CONTEXT_CONFIG
            .maximumLocalEvents
        ));

        return accountEvent;

      } catch {
        return null;
      }
    },
    []
  );

  // ========================================
  // 08. SECURITY SNAPSHOT REFRESH
  // ========================================

  const refreshSecurity = useCallback(
    async ({
      silent = false,
    } = {}) => {
      const currentAuth =
        authRef.current;

      if (
        !mountedRef.current ||
        !currentAuth.hasVerifiedIdentity ||
        !currentAuth.userId
      ) {
        return createFailure(
          "VERIFIED_IDENTITY_REQUIRED",
          "Sign in before checking account security.",
          401
        );
      }

      if (refreshingRef.current) {
        return createFailure(
          "SECURITY_REFRESH_BUSY",
          "Security information is already refreshing.",
          409
        );
      }

      const ownerId =
        currentAuth.userId;

      const identityVersion =
        identityVersionRef.current;

      const refreshId =
        ++refreshIdRef.current;

      const isCurrent = () =>
        mountedRef.current &&
        refreshId ===
          refreshIdRef.current &&
        identityVersion ===
          identityVersionRef.current &&
        authRef.current.userId ===
          ownerId;

      refreshingRef.current = true;

      setRefreshing(true);

      if (!silent) {
        setError(null);
      }

      try {
        const result =
          await securityEngine.getSnapshot();

        if (!isCurrent()) {
          return createFailure(
            "SECURITY_REFRESH_CANCELLED",
            "Security refresh was superseded."
          );
        }

        if (!result.success) {
          setSnapshot(null);

          setError(result.error);

          return result;
        }

        if (
          result.data?.userId !== ownerId
        ) {
          setSnapshot(null);

          return createFailure(
            "SECURITY_IDENTITY_MISMATCH",
            "Security information belongs to another session.",
            409
          );
        }

        setSnapshot(result.data);

        setDevice(
          result.data.device ??
          securityEngine.getDeviceInfo()
        );

        setLastRefreshAt(Date.now());

        setError(
          result.data.complete
            ? null
            : result.data.errors?.[0] ??
              null
        );

        return result;

      } catch {
        const result = createFailure(
          "SECURITY_REFRESH_FAILED",
          "Unable to refresh account security.",
          503
        );

        if (isCurrent()) {
          setSnapshot(null);

          setError(result.error);
        }

        return result;

      } finally {
        if (isCurrent()) {
          refreshingRef.current = false;

          setRefreshing(false);
        }
      }
    },
    []
  );

  // ========================================
  // 09. INITIAL SECURITY SYNCHRONIZATION
  // ========================================

  useEffect(() => {
    if (
      auth.ready &&
      auth.hasVerifiedIdentity &&
      auth.userId
    ) {
      void refreshSecurity({
        silent: true,
      });
    }
  }, [
    auth.ready,
    auth.userId,
    auth.hasVerifiedIdentity,
    auth.assuranceLevel,
    auth.emailVerified,
    refreshSecurity,
  ]);

  // ========================================
  // 10. AUTOMATIC SECURITY REFRESH
  // ========================================

  useEffect(() => {
    if (
      !automaticRefresh ||
      !auth.hasVerifiedIdentity ||
      !auth.userId
    ) {
      return;
    }

    const refreshWhenVisible = () => {
      if (
        document.visibilityState ===
          "visible" &&
        navigator.onLine &&
        !operationRef.current
      ) {
        void refreshSecurity({
          silent: true,
        });
      }
    };

    const timer = setInterval(
      refreshWhenVisible,

      SECURITY_CONTEXT_CONFIG
        .refreshIntervalMs
    );

    window.addEventListener(
      "focus",
      refreshWhenVisible
    );

    window.addEventListener(
      "online",
      refreshWhenVisible
    );

    document.addEventListener(
      "visibilitychange",
      refreshWhenVisible
    );

    return () => {
      clearInterval(timer);

      window.removeEventListener(
        "focus",
        refreshWhenVisible
      );

      window.removeEventListener(
        "online",
        refreshWhenVisible
      );

      document.removeEventListener(
        "visibilitychange",
        refreshWhenVisible
      );
    };
  }, [
    automaticRefresh,
    auth.hasVerifiedIdentity,
    auth.userId,
    refreshSecurity,
  ]);

  // ========================================
  // 11. LOCAL ACTIVITY MONITORING
  //
  // No keystroke content or personal
  // activity details are recorded.
  // ========================================

  useEffect(() => {
    if (!auth.userId) {
      return;
    }

    const registerActivity = () => {
      const now = Date.now();

      if (
        now - lastActivityRef.current <
        SECURITY_CONTEXT_CONFIG
          .activityUpdateIntervalMs
      ) {
        return;
      }

      lastActivityRef.current = now;

      setLastActivityAt(now);
    };

    registerActivity();

    const activityEvents = [
      "pointerdown",
      "keydown",
      "touchstart",
      "scroll",
    ];

    for (const name of activityEvents) {
      window.addEventListener(
        name,
        registerActivity,
        { passive: true }
      );
    }

    return () => {
      for (const name of activityEvents) {
        window.removeEventListener(
          name,
          registerActivity
        );
      }
    };
  }, [auth.userId]);

  // ========================================
  // 12. SESSION AND ENROLLMENT CLOCK
  // ========================================

  useEffect(() => {
    if (
      !auth.userId &&
      !enrollment &&
      !challenge
    ) {
      return;
    }

    const timer = setInterval(() => {
      setClock(Date.now());
    }, 1000);

    return () => {
      clearInterval(timer);
    };
  }, [
    auth.userId,
    enrollment,
    challenge,
  ]);

  // ========================================
  // 13. TEMPORARY SECRET EXPIRATION
  //
  // Clearing local secrets does not remove
  // pending factors from Supabase.
  // ========================================

  useEffect(() => {
    if (
      enrollment &&
      clock !== null &&
      clock >= enrollment.expiresAt
    ) {
      clearEnrollment();

      setError({
        code: "ENROLLMENT_EXPIRED",

        message:
          "Authenticator setup expired. Remove the pending factor or restart setup.",

        status: 400,
      });
    }

    if (
      challenge &&
      clock !== null &&
      challenge.expiresAt &&
      clock >= challenge.expiresAt
    ) {
      clearChallenge();
    }
  }, [
    clock,
    enrollment,
    challenge,
    clearEnrollment,
    clearChallenge,
  ]);

  // ========================================
  // 14. PRIVACY PROTECTION
  // ========================================

  useEffect(() => {
    if (privacyMode) {
      clearEnrollment();

      clearChallenge();
    }
  }, [
    privacyMode,
    clearEnrollment,
    clearChallenge,
  ]);

  useEffect(() => {
    const handlePageHide = () => {
      clearEnrollment();

      clearChallenge();
    };

    window.addEventListener(
      "pagehide",
      handlePageHide
    );

    return () => {
      window.removeEventListener(
        "pagehide",
        handlePageHide
      );
    };
  }, [
    clearEnrollment,
    clearChallenge,
  ]);

  // ========================================
  // 15. CENTRAL SECURITY OPERATION RUNNER
  // ========================================

  const runSecurityOperation = useCallback(
    async (
      name,
      action,
      {
        eventType = null,
        synchronize = false,
        refresh = true,
        playFeedback = true,
        afterSuccess = null,
      } = {}
    ) => {
      const currentAuth =
        authRef.current;

      if (
        !mountedRef.current ||
        !currentAuth.hasVerifiedIdentity ||
        !currentAuth.userId
      ) {
        return createFailure(
          "VERIFIED_IDENTITY_REQUIRED",
          "A verified account session is required.",
          401
        );
      }

      if (
        operationRef.current ||
        currentAuth.isBusy
      ) {
        return createFailure(
          "SECURITY_OPERATION_BUSY",
          "Another account operation is in progress.",
          409
        );
      }

      const ownerId =
        currentAuth.userId;

      const identityVersion =
        identityVersionRef.current;

      const operationId =
        ++operationIdRef.current;

      const isCurrent = () =>
        mountedRef.current &&
        operationId ===
          operationIdRef.current &&
        identityVersion ===
          identityVersionRef.current &&
        authRef.current.userId ===
          ownerId;

      operationRef.current = name;

      setOperation(name);

      setError(null);

      // Invalidate older security reads.

      refreshIdRef.current += 1;

      refreshingRef.current = false;

      setRefreshing(false);

      try {
        const result =
          await action();

        if (!isCurrent()) {
          return createFailure(
            "SECURITY_OPERATION_SUPERSEDED",
            "The account session changed during this request.",
            409
          );
        }

        if (!result.success) {
          setError(result.error);

          if (playFeedback) {
            void feedbackRef.current(
              "error"
            );
          }

          return result;
        }

        if (
          typeof afterSuccess === "function"
        ) {
          afterSuccess(
            result.data,
            ownerId
          );
        }

        if (eventType) {
          recordSecurityEvent(eventType);
        }

        let synchronization = null;

        if (synchronize) {
          synchronization =
            await authRef.current
              .synchronizeAuth({
                force: true,
              });
        }

        if (!isCurrent()) {
          return {
            ...result,

            stateRefreshRequired: true,
          };
        }

        let securityRefresh = null;

        if (refresh) {
          securityRefresh =
            await refreshSecurity({
              silent: true,
            });
        }

        if (
          isCurrent() &&
          playFeedback
        ) {
          void feedbackRef.current(
            "success"
          );
        }

        return {
          ...result,

          synchronization,

          securityRefresh,
        };

      } catch {
        const result = createFailure(
          "SECURITY_OPERATION_FAILED",
          "Unable to complete the security operation.",
          503
        );

        if (isCurrent()) {
          setError(result.error);

          if (playFeedback) {
            void feedbackRef.current(
              "error"
            );
          }
        }

        return result;

      } finally {
        if (isCurrent()) {
          operationRef.current = null;

          setOperation(null);
        }
      }
    },
    [
      recordSecurityEvent,
      refreshSecurity,
    ]
  );

  // ========================================
  // 16. START AUTHENTICATOR ENROLLMENT
  // ========================================

  const startMfaEnrollment = useCallback(
    async (input = {}) => {
      if (privacyMode) {
        return createFailure(
          "PRIVACY_MODE_ENABLED",
          "Disable privacy mode before displaying authenticator setup.",
          403
        );
      }

      if (enrollmentRef.current) {
        return createFailure(
          "ENROLLMENT_ALREADY_ACTIVE",
          "Complete or cancel the existing authenticator setup.",
          409
        );
      }

      return runSecurityOperation(
        "enroll_mfa",

        () =>
          securityEngine.enrollTotp(input),

        {
          eventType:
            SECURITY_EVENT_TYPES
              .MFA_ENROLLMENT_STARTED,

          refresh: false,

          afterSuccess: (data, ownerId) => {
            const now = Date.now();

            const pending = {
              ...data,

              ownerId,

              createdAt: now,

              expiresAt:
                now +
                SECURITY_CONTEXT_CONFIG
                  .enrollmentTimeoutMs,
            };

            enrollmentRef.current =
              pending;

            setEnrollment(pending);
          },
        }
      );
    },
    [
      privacyMode,
      runSecurityOperation,
    ]
  );

  // ========================================
  // 17. VERIFY AUTHENTICATOR ENROLLMENT
  // ========================================

  const verifyMfaEnrollment = useCallback(
    ({ code } = {}) => {
      const pending =
        enrollmentRef.current;

      if (
        !pending ||
        pending.ownerId !==
          authRef.current.userId ||
        Date.now() >= pending.expiresAt
      ) {
        clearEnrollment();

        return Promise.resolve(
          createFailure(
            "ENROLLMENT_REQUIRED",
            "Start a valid authenticator setup first."
          )
        );
      }

      return runSecurityOperation(
        "verify_mfa_enrollment",

        () =>
          securityEngine.verifyEnrollment({
            factorId:
              pending.factorId,

            code,
          }),

        {
          eventType:
            SECURITY_EVENT_TYPES
              .MFA_ENABLED,

          synchronize: true,

          afterSuccess: () => {
            clearEnrollment();
          },
        }
      );
    },
    [
      runSecurityOperation,
      clearEnrollment,
    ]
  );

  // ========================================
  // 18. CANCEL AUTHENTICATOR ENROLLMENT
  // ========================================

  const cancelMfaEnrollment = useCallback(
    (factorId = null) => {
      const pending =
        enrollmentRef.current;

      const target =
        factorId ??
        pending?.factorId;

      if (!target) {
        return Promise.resolve(
          createFailure(
            "PENDING_FACTOR_REQUIRED",
            "Select a pending authenticator."
          )
        );
      }

      return runSecurityOperation(
        "cancel_mfa_enrollment",

        () =>
          securityEngine.cancelEnrollment(
            target
          ),

        {
          afterSuccess: () => {
            if (
              enrollmentRef.current
                ?.factorId === target
            ) {
              clearEnrollment();
            }
          },
        }
      );
    },
    [
      runSecurityOperation,
      clearEnrollment,
    ]
  );

  // ========================================
  // 19. REMOVE VERIFIED AUTHENTICATOR
  // ========================================

  const removeMfa = useCallback(
    (input = {}) =>
      runSecurityOperation(
        "remove_mfa",

        () =>
          securityEngine.removeFactor(
            input
          ),

        {
          eventType:
            SECURITY_EVENT_TYPES
              .MFA_DISABLED,

          synchronize: true,

          afterSuccess: () => {
            setSnapshot(null);

            clearChallenge();
          },
        }
      ),
    [
      runSecurityOperation,
      clearChallenge,
    ]
  );

  // ========================================
  // 20. CREATE MFA CHALLENGE
  // ========================================

  const startMfaChallenge = useCallback(
    (factorId) =>
      runSecurityOperation(
        "create_mfa_challenge",

        () =>
          securityEngine.createChallenge(
            factorId
          ),

        {
          refresh: false,

          playFeedback: false,

          afterSuccess: (data, ownerId) => {
            const expiration =
              Number(data.expiresAt);

            const expiresAt =
              Number.isFinite(expiration) &&
              expiration > 0
                ? expiration < 1e12
                  ? expiration * 1000
                  : expiration
                : Date.now() + 300000;

            const nextChallenge = {
              factorId: data.factorId,

              challengeId:
                data.challengeId,

              ownerId,

              createdAt: Date.now(),

              expiresAt,
            };

            challengeRef.current =
              nextChallenge;

            setChallenge(nextChallenge);
          },
        }
      ),
    [runSecurityOperation]
  );

  // ========================================
  // 21. VERIFY MFA CHALLENGE
  // ========================================

  const verifyMfaChallenge = useCallback(
    ({ code } = {}) => {
      const current =
        challengeRef.current;

      if (
        !current ||
        current.ownerId !==
          authRef.current.userId ||
        Date.now() >= current.expiresAt
      ) {
        clearChallenge();

        return Promise.resolve(
          createFailure(
            "MFA_CHALLENGE_REQUIRED",
            "Start a new authentication challenge."
          )
        );
      }

      return runSecurityOperation(
        "verify_mfa_challenge",

        () =>
          securityEngine.verifyChallenge({
            factorId:
              current.factorId,

            challengeId:
              current.challengeId,

            code,
          }),

        {
          eventType:
            SECURITY_EVENT_TYPES
              .MFA_VERIFIED,

          synchronize: true,

          afterSuccess: () => {
            clearChallenge();
          },
        }
      );
    },
    [
      runSecurityOperation,
      clearChallenge,
    ]
  );

  // ========================================
  // 22. REVOKE OTHER SESSIONS
  // ========================================

  const revokeOtherSessions = useCallback(
    (input = {}) =>
      runSecurityOperation(
        "revoke_other_sessions",

        () =>
          securityEngine.revokeOtherSessions(
            input
          ),

        {
          eventType:
            SECURITY_EVENT_TYPES
              .SESSIONS_REVOKED,

          synchronize: true,
        }
      ),
    [runSecurityOperation]
  );

  // ========================================
  // 23. REVOKE ALL SESSIONS
  //
  // AuthContext manages the sign-out event
  // and clears the current user identity.
  // ========================================

  const revokeAllSessions = useCallback(
    async ({
      confirmation,
    } = {}) => {
      if (
        confirmation !==
        "REVOKE_ALL_SESSIONS"
      ) {
        return createFailure(
          "CONFIRMATION_REQUIRED",
          "Confirm all session revocation."
        );
      }

      if (
        operationRef.current ||
        authRef.current.isBusy
      ) {
        return createFailure(
          "SECURITY_OPERATION_BUSY",
          "Another account operation is in progress.",
          409
        );
      }

      const result =
        await authRef.current
          .logoutAllSessions();

      if (
        result.success &&
        result.data?.signedOut &&
        mountedRef.current
      ) {
        clearSecurityState();
      }

      return result;
    },
    [clearSecurityState]
  );

  // ========================================
  // 24. REQUEST REAUTHENTICATION
  // ========================================

  const requestReauthentication =
    useCallback(
      () =>
        runSecurityOperation(
          "request_reauthentication",

          () =>
            securityEngine
              .requestReauthentication(),

          {
            eventType:
              SECURITY_EVENT_TYPES
                .REAUTHENTICATION_REQUIRED,

            refresh: false,
          }
        ),
      [runSecurityOperation]
    );

  // ========================================
  // 25. SECURITY ERROR MANAGEMENT
  // ========================================

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // ========================================
  // 26. SECURITY EVENT FILTER MANAGEMENT
  // ========================================

  const updateEventFilters = useCallback(
    (patch = {}) => {
      setEventFilters((previous) => ({
        ...previous,

        ...(typeof patch.type === "string"
          ? { type: patch.type }
          : {}),

        ...(typeof patch.severity === "string"
          ? { severity: patch.severity }
          : {}),

        ...(Number.isFinite(patch.limit)
          ? {
              limit: Math.max(
                1,
                Math.min(
                  100,
                  Math.trunc(patch.limit)
                )
              ),
            }
          : {}),
      }));
    },
    []
  );

  const resetEventFilters = useCallback(
    () => {
      setEventFilters({
        type: "all",
        severity: "all",
        limit: 100,
      });
    },
    []
  );

  const clearLocalEvents = useCallback(
    (confirmation) => {
      if (
        confirmation !==
        "CLEAR_LOCAL_SECURITY_EVENTS"
      ) {
        return false;
      }

      setEvents([]);

      return true;
    },
    []
  );

  // ========================================
  // 27. ACCOUNT-SCOPED SECURITY SNAPSHOT
  // ========================================

  const activeSnapshot =
    auth.hasVerifiedIdentity &&
    snapshot?.userId === auth.userId
      ? snapshot
      : null;

  const activeEnrollment =
    auth.hasVerifiedIdentity &&
    !privacyMode &&
    enrollment?.ownerId === auth.userId &&
    (
      clock === null ||
      clock < enrollment.expiresAt
    )
      ? enrollment
      : null;

  const activeChallenge =
    auth.hasVerifiedIdentity &&
    !privacyMode &&
    challenge?.ownerId === auth.userId
      ? challenge
      : null;

  // ========================================
  // 28. MFA DERIVED STATE
  // ========================================

  const factors =
    activeSnapshot?.factors?.factors ??
    EMPTY_FACTORS;

  const verifiedFactors =
    activeSnapshot?.factors
      ?.verifiedFactors ??
    EMPTY_FACTORS;

  const pendingFactors =
    activeSnapshot?.factors
      ?.pendingFactors ??
    EMPTY_FACTORS;

  const mfaEnabled =
    activeSnapshot?.factors
      ?.mfaEnabled ?? null;

  const mfaVerified =
    auth.hasVerifiedIdentity &&
    auth.mfaVerified === true;

  const requiresMfa =
    auth.hasVerifiedIdentity &&
    auth.requiresMfa === true;

  const assuranceLevel =
    auth.hasVerifiedIdentity
      ? auth.assuranceLevel
      : null;

  // ========================================
  // 29. SESSION SECURITY ANALYSIS
  // ========================================

  const sessionSecurity = useMemo(
    () =>
      securityEngine.analyzeSession(
        auth.hasVerifiedIdentity
          ? auth.session
          : null,

        clock ?? Date.now()
      ),
    [
      auth.hasVerifiedIdentity,
      auth.session,
      clock,
    ]
  );

  const idleStatus = useMemo(
    () =>
      securityEngine.analyzeIdleTime(
        auth.hasVerifiedIdentity
          ? lastActivityAt
          : null,

        clock ?? Date.now()
      ),
    [
      auth.hasVerifiedIdentity,
      lastActivityAt,
      clock,
    ]
  );

  // ========================================
  // 30. SECURITY ASSESSMENT
  // ========================================

  const assessment = useMemo(
    () =>
      securityEngine.calculateAssessment({
        identityVerified:
          auth.hasVerifiedIdentity,

        emailVerified:
          auth.emailVerified,

        mfaEnabled,

        mfaVerified,

        requiresMfa,

        secureContext:
          device?.available
            ? device.secureContext &&
              device.https
            : null,

        sessionExpired:
          sessionSecurity.expired,
      }),
    [
      auth.hasVerifiedIdentity,
      auth.emailVerified,
      mfaEnabled,
      mfaVerified,
      requiresMfa,
      device,
      sessionSecurity.expired,
    ]
  );

  // ========================================
  // 31. SECURITY POLICY EVALUATION
  //
  // UI policy only. Never use it to
  // authorize backend financial actions.
  // ========================================

  const evaluatePolicy = useCallback(
    (operationName) => {
      const current =
        authRef.current;

      return securityEngine.evaluatePolicy(
        operationName,

        {
          identityVerified:
            current.hasVerifiedIdentity,

          emailVerified:
            current.emailVerified,

          assuranceLevel:
            current.assuranceLevel,

          requiresMfa:
            current.requiresMfa,
        }
      );
    },
    []
  );

  // ========================================
  // 32. PRIVACY-SAFE EVENT DISPLAY
  // ========================================

  const visibleEvents = useMemo(() => {
    if (
      !auth.hasVerifiedIdentity ||
      !auth.userId
    ) {
      return EMPTY_EVENTS;
    }

    const accountEvents =
      events.filter(
        (event) =>
          event.ownerId === auth.userId
      );

    return securityEngine
      .filterEvents(
        accountEvents,
        eventFilters
      )
      .map((event) => ({
        id: event.id,

        type: privacyMode
          ? "hidden"
          : event.type,

        title: privacyMode
          ? "Security activity hidden"
          : event.title,

        severity: privacyMode
          ? "info"
          : event.severity,

        createdAt: privacyMode
          ? null
          : event.createdAt,

        source: "local_client",

        verified: false,

        masked: privacyMode,
      }));
  }, [
    auth.hasVerifiedIdentity,
    auth.userId,
    events,
    eventFilters,
    privacyMode,
  ]);

  // ========================================
  // 33. PRIVACY-SAFE DEVICE INFORMATION
  // ========================================

  const displayDevice = useMemo(() => {
    if (!device) {
      return null;
    }

    if (!privacyMode) {
      return device;
    }

    return {
      available: device.available,

      browser: "Hidden",

      operatingSystem: "Hidden",

      deviceType: "Hidden",

      secureContext:
        device.secureContext,

      https: device.https,

      masked: true,
    };
  }, [
    device,
    privacyMode,
  ]);

  // ========================================
  // 34. ENROLLMENT COUNTDOWN
  // ========================================

  const enrollmentRemainingMs =
    activeEnrollment
      ? Math.max(
          0,
          activeEnrollment.expiresAt -
            (clock ?? Date.now())
        )
      : 0;

  const challengeRemainingMs =
    activeChallenge
      ? Math.max(
          0,
          activeChallenge.expiresAt -
            (clock ?? Date.now())
        )
      : 0;

  // ========================================
  // 35. GLOBAL SECURITY STATUS
  // ========================================

  const status =
    !auth.ready
      ? SECURITY_STATUS.INITIALIZING
      : !auth.configured ||
        auth.status === "unavailable"
        ? SECURITY_STATUS.UNAVAILABLE
        : !auth.hasVerifiedIdentity
          ? SECURITY_STATUS.UNAUTHENTICATED
          : !activeSnapshot?.complete
            ? SECURITY_STATUS.UNAVAILABLE
            : assessment.status;

  const ready =
    auth.ready &&
    (
      !auth.hasVerifiedIdentity ||
      Boolean(activeSnapshot) ||
      Boolean(error)
    );

  const isBusy =
    operation !== null ||
    auth.isBusy;

  // ========================================
  // 36. GLOBAL SECURITY INTERFACE
  // ========================================

  const value = {
    // Application state

    ready,

    loading:
      !ready || refreshing || isBusy,

    refreshing,

    isBusy,

    operation,

    status,

    configured: auth.configured,

    online: auth.online,

    privacyMode,

    error,

    clearError,

    // Security assessment

    assessment,

    securityScore:
      assessment.score,

    securityLevel:
      assessment.level,

    securityChecks:
      assessment.checks,

    recommendations:
      assessment.recommendations,

    actionRequired:
      assessment.actionRequired,

    // Authentication assurance

    identityVerified:
      auth.hasVerifiedIdentity,

    emailVerified:
      auth.emailVerified,

    assuranceLevel,

    requiresMfa,

    mfaVerified,

    mfaEnabled,

    // MFA factors

    factors,

    verifiedFactors,

    pendingFactors,

    factorCount: factors.length,

    verifiedFactorCount:
      verifiedFactors.length,

    // Temporary authenticator setup

    enrollment: activeEnrollment,

    enrollmentActive:
      Boolean(activeEnrollment),

    enrollmentRemainingMs,

    enrollmentRemainingSeconds:
      Math.ceil(
        enrollmentRemainingMs / 1000
      ),

    startMfaEnrollment,

    verifyMfaEnrollment,

    cancelMfaEnrollment,

    clearEnrollment,

    removeMfa,

    // MFA challenge

    challenge: activeChallenge,

    challengeActive:
      Boolean(activeChallenge),

    challengeRemainingMs,

    startMfaChallenge,

    verifyMfaChallenge,

    clearChallenge,

    // Device and session security

    device: displayDevice,

    sessionSecurity,

    idleStatus,

    lastActivityAt:
      privacyMode
        ? null
        : lastActivityAt,

    revokeOtherSessions,

    revokeAllSessions,

    requestReauthentication,

    refreshSession:
      auth.refreshSession,

    // Security events

    events: visibleEvents,

    eventFilters,

    updateEventFilters,

    resetEventFilters,

    recordSecurityEvent,

    clearLocalEvents,

    // Security policies

    policies: SECURITY_POLICIES,

    getPolicy:
      securityEngine.getPolicy,

    evaluatePolicy,

    // Security refresh

    refreshSecurity,

    automaticRefresh,

    setAutomaticRefresh,

    lastRefreshAt,

    // Validation

    validateTotpCode:
      securityEngine.validateTotpCode,

    validateMfaFriendlyName:
      securityEngine
        .validateMfaFriendlyName,

    // Configuration

    config: SECURITY_CONFIG,

    engineStatus:
      securityEngine.getStatus(),

    snapshotComplete:
      activeSnapshot?.complete === true,

    // Explicit development limitations

    provider: "supabase",

    serverAuditEnabled: false,

    verifiedDeviceTracking: false,

    persistentSecurityEvents: false,

    automaticIdleLogout: false,

    serverAuthorizationVerified: false,

    realFinancialOperationsEnabled: false,

    adminAccessEnabled: false,
  };

  return (
    <SecurityContext.Provider value={value}>
      {children}
    </SecurityContext.Provider>
  );
}

// ==========================================
// 37. PRIMARY SECURITY HOOK
// ==========================================

export function useSecurity() {
  const context =
    useContext(SecurityContext);

  if (!context) {
    throw new Error(
      "useSecurity must be used inside SecurityProvider."
    );
  }

  return context;
}

// ==========================================
// 38. SECURITY ASSESSMENT HOOK
// ==========================================

export function useSecurityAssessment() {
  const security = useSecurity();

  return {
    score:
      security.securityScore,

    level:
      security.securityLevel,

    assessment:
      security.assessment,

    checks:
      security.securityChecks,

    recommendations:
      security.recommendations,

    actionRequired:
      security.actionRequired,

    status: security.status,

    ready: security.ready,

    refreshing:
      security.refreshing,

    refresh:
      security.refreshSecurity,
  };
}

// ==========================================
// 39. AUTHENTICATOR MANAGEMENT HOOK
// ==========================================

export function useSecurityMfa() {
  const security = useSecurity();

  return {
    enabled: security.mfaEnabled,

    verified: security.mfaVerified,

    required: security.requiresMfa,

    assuranceLevel:
      security.assuranceLevel,

    factors: security.factors,

    verifiedFactors:
      security.verifiedFactors,

    pendingFactors:
      security.pendingFactors,

    enrollment:
      security.enrollment,

    enrollmentActive:
      security.enrollmentActive,

    remainingSeconds:
      security.enrollmentRemainingSeconds,

    enroll:
      security.startMfaEnrollment,

    verifyEnrollment:
      security.verifyMfaEnrollment,

    cancelEnrollment:
      security.cancelMfaEnrollment,

    clearEnrollment:
      security.clearEnrollment,

    removeFactor:
      security.removeMfa,

    validateCode:
      security.validateTotpCode,

    loading: security.loading,

    error: security.error,

    clearError: security.clearError,
  };
}

// ==========================================
// 40. MFA CHALLENGE HOOK
// ==========================================

export function useSecurityChallenge() {
  const security = useSecurity();

  return {
    challenge: security.challenge,

    active:
      security.challengeActive,

    remainingMs:
      security.challengeRemainingMs,

    create:
      security.startMfaChallenge,

    verify:
      security.verifyMfaChallenge,

    clear:
      security.clearChallenge,

    required:
      security.requiresMfa,

    verified:
      security.mfaVerified,

    loading:
      security.loading,

    error:
      security.error,
  };
}

// ==========================================
// 41. DEVICE INFORMATION HOOK
// ==========================================

export function useSecurityDevice() {
  const security = useSecurity();

  return {
    device: security.device,

    privacyMode:
      security.privacyMode,

    online:
      security.online,

    verifiedDeviceTracking: false,

    refresh:
      security.refreshSecurity,
  };
}

// ==========================================
// 42. SESSION SECURITY HOOK
// ==========================================

export function useSecuritySessions() {
  const security = useSecurity();

  return {
    session:
      security.sessionSecurity,

    idle:
      security.idleStatus,

    lastActivityAt:
      security.lastActivityAt,

    refresh:
      security.refreshSession,

    revokeOthers:
      security.revokeOtherSessions,

    revokeAll:
      security.revokeAllSessions,

    requestReauthentication:
      security.requestReauthentication,

    loading:
      security.loading,

    error:
      security.error,

    automaticIdleLogout: false,

    deviceSessionListAvailable: false,
  };
}

// ==========================================
// 43. SECURITY ACTIVITY HOOK
// ==========================================

export function useSecurityActivity() {
  const security = useSecurity();

  return {
    events: security.events,

    filters:
      security.eventFilters,

    updateFilters:
      security.updateEventFilters,

    resetFilters:
      security.resetEventFilters,

    recordEvent:
      security.recordSecurityEvent,

    clearEvents:
      security.clearLocalEvents,

    privacyMode:
      security.privacyMode,

    persistent: false,

    verifiedAuditLog: false,
  };
}

// ==========================================
// 44. SECURITY POLICY HOOK
// ==========================================

export function useSecurityPolicy(
  operationName
) {
  const security = useSecurity();

  const policy =
    security.getPolicy(
      operationName
    );

  const evaluation =
    security.evaluatePolicy(
      operationName
    );

  return {
    policy,

    evaluation,

    allowed:
      evaluation.allowed === true,

    requirements:
      evaluation.requirements,

    uiOnly: true,

    serverAuthorizationRequired: true,
  };
}

// ==========================================
// 45. SECURITY CONNECTION HOOK
// ==========================================

export function useSecurityConnection() {
  const security = useSecurity();

  return {
    ready: security.ready,

    configured:
      security.configured,

    online: security.online,

    status: security.status,

    provider: security.provider,

    refreshing:
      security.refreshing,

    lastRefreshAt:
      security.lastRefreshAt,

    automaticRefresh:
      security.automaticRefresh,

    setAutomaticRefresh:
      security.setAutomaticRefresh,

    refresh:
      security.refreshSecurity,

    engineStatus:
      security.engineStatus,
  };
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL SECURITY CONTEXT V1
// ==========================================

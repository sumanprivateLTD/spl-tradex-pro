
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL AUTHENTICATION CONTEXT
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
  authEngine,
  AUTH_STATUS,
  AUTH_EVENTS,
} from "@/lib/auth-engine";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. GLOBAL CONFIGURATION
// ==========================================

export const AUTH_CONTEXT_CONFIG =
  Object.freeze({
    version: 1,
    provider: "supabase",
    requireEmailVerification: true,
    verifyOnWindowFocus: true,
    verifyOnReconnect: true,
    verificationCooldownMs: 15000,
    persistCredentials: false,
    exposeSessionTokens: false,
  });

// ==========================================
// 02. AUTHENTICATION CONTEXT
// ==========================================

const AuthContext = createContext(null);

const INITIAL_AUTH_STATE = Object.freeze({
  status: AUTH_STATUS.INITIALIZING,
  user: null,
  session: null,
  assurance: null,
  identityVerified: false,
  recoveryMode: false,
  initialized: false,
  error: null,
  lastVerifiedAt: null,
});

// ==========================================
// 03. STANDARD ERROR RESULT
// ==========================================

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
// 04. AUTHENTICATION STATUS RESOLVER
// ==========================================

function resolveAuthStatus({
  user,
  assurance,
  recoveryMode,
}) {
  if (!user) {
    return AUTH_STATUS.UNAUTHENTICATED;
  }

  if (!assurance) {
    return AUTH_STATUS.UNAVAILABLE;
  }

  if (assurance.requiresMfa) {
    return AUTH_STATUS.MFA_REQUIRED;
  }

  if (recoveryMode) {
    return AUTH_STATUS.PASSWORD_RECOVERY;
  }

  if (!user.emailVerified) {
    return AUTH_STATUS
      .EMAIL_VERIFICATION_REQUIRED;
  }

  return AUTH_STATUS.AUTHENTICATED;
}

// ==========================================
// 05. GLOBAL AUTHENTICATION PROVIDER
// ==========================================

export function AuthProvider({ children }) {
  const { feedback } =
    useAppPreferences();

  const [state, setState] =
    useState(INITIAL_AUTH_STATE);

  const [operation, setOperation] =
    useState(null);

  const [operationError, setOperationError] =
    useState(null);

  const [online, setOnline] =
    useState(true);

  const [configured, setConfigured] =
    useState(false);

  const mountedRef = useRef(false);

  const stateRef =
    useRef(INITIAL_AUTH_STATE);

  const operationRef = useRef(null);

  const verificationIdRef = useRef(0);

  const recoveryRef = useRef(false);

  const lastVerificationRef = useRef(0);

  const feedbackRef = useRef(feedback);

  const operationIdRef = useRef(0);

  useEffect(() => {
    feedbackRef.current = feedback;
  }, [feedback]);

  // ========================================
  // 06. CENTRALIZED STATE MANAGEMENT
  // ========================================

  const commitState = useCallback(
    (patch) => {
      if (!mountedRef.current) {
        return;
      }

      const nextState = {
        ...stateRef.current,
        ...patch,
      };

      stateRef.current = nextState;

      setState(nextState);
    },
    []
  );

  const clearIdentity = useCallback(
    ({
      status = AUTH_STATUS.UNAUTHENTICATED,
      error = null,
    } = {}) => {
      verificationIdRef.current += 1;

      recoveryRef.current = false;

      lastVerificationRef.current = 0;

      commitState({
        status,
        user: null,
        session: null,
        assurance: null,
        identityVerified: false,
        recoveryMode: false,
        initialized: true,
        lastVerifiedAt: null,
        error,
      });
    },
    [commitState]
  );

  // ========================================
  // 07. VERIFIED SESSION SYNCHRONIZATION
  //
  // Local session information alone is
  // never treated as verified identity.
  // ========================================

  const synchronizeAuth = useCallback(
    async ({
      force = false,
    } = {}) => {
      if (!mountedRef.current) {
        return createFailure(
          "AUTH_NOT_READY",
          "Authentication is not ready."
        );
      }

      const config =
        authEngine.getStatus();

      if (!config.configured) {
        setConfigured(false);

        const result = createFailure(
          "SUPABASE_NOT_CONFIGURED",
          "Authentication service is not configured.",
          503
        );

        clearIdentity({
          status: AUTH_STATUS.UNAVAILABLE,
          error: result.error,
        });

        return result;
      }

      setConfigured(true);

      const now = Date.now();

      if (
        !force &&
        stateRef.current.identityVerified &&
        now - lastVerificationRef.current <
          AUTH_CONTEXT_CONFIG
            .verificationCooldownMs
      ) {
        return {
          success: true,
          data: stateRef.current,
          error: null,
        };
      }

      const verificationId =
        ++verificationIdRef.current;

      const isCurrent = () =>
        mountedRef.current &&
        verificationId ===
          verificationIdRef.current;

      const cancelled = () =>
        createFailure(
          "VERIFICATION_CANCELLED",
          "Authentication verification was superseded."
        );

      commitState({
        status: AUTH_STATUS.INITIALIZING,
        identityVerified: false,
        error: null,
      });

      try {
        const sessionResult =
          await authEngine.getSession();

        if (!isCurrent()) {
          return cancelled();
        }

        if (!sessionResult.success) {
          clearIdentity({
            status: AUTH_STATUS.UNAVAILABLE,
            error: sessionResult.error,
          });

          return sessionResult;
        }

        if (!sessionResult.data) {
          clearIdentity();

          return {
            success: true,
            data: stateRef.current,
            error: null,
          };
        }

        // Verify identity with Supabase.

        const userResult =
          await authEngine.getUser();

        if (!isCurrent()) {
          return cancelled();
        }

        if (
          !userResult.success ||
          !userResult.data?.id
        ) {
          const error =
            userResult.error ?? {
              code: "IDENTITY_UNAVAILABLE",
              message:
                "Unable to verify user identity.",
              status: 503,
            };

          clearIdentity({
            status:
              error.status === 401
                ? AUTH_STATUS.UNAUTHENTICATED
                : AUTH_STATUS.UNAVAILABLE,
            error,
          });

          return {
            success: false,
            data: null,
            error,
          };
        }

        // Prevent mixing different accounts
        // during concurrent session changes.

        if (
          sessionResult.data.user?.id !==
          userResult.data.id
        ) {
          const result = createFailure(
            "SESSION_IDENTITY_MISMATCH",
            "Session identity changed. Please retry.",
            401
          );

          clearIdentity({
            error: result.error,
          });

          return result;
        }

        const assuranceResult =
          await authEngine.getAssuranceLevel();

        if (!isCurrent()) {
          return cancelled();
        }

        if (!assuranceResult.success) {
          commitState({
            status: AUTH_STATUS.UNAVAILABLE,
            user: userResult.data,
            session: sessionResult.data,
            assurance: null,
            identityVerified: true,
            initialized: true,
            recoveryMode: recoveryRef.current,
            error: assuranceResult.error,
          });

          return assuranceResult;
        }

        const verifiedAt = Date.now();

        lastVerificationRef.current =
          verifiedAt;

        const nextStatus =
          resolveAuthStatus({
            user: userResult.data,
            assurance: assuranceResult.data,
            recoveryMode: recoveryRef.current,
          });

        commitState({
          status: nextStatus,
          user: userResult.data,
          session: sessionResult.data,
          assurance: assuranceResult.data,
          identityVerified: true,
          initialized: true,
          recoveryMode: recoveryRef.current,
          lastVerifiedAt: verifiedAt,
          error: null,
        });

        return {
          success: true,
          data: stateRef.current,
          error: null,
        };

      } catch {
        if (!isCurrent()) {
          return cancelled();
        }

        const result = createFailure(
          "AUTH_SYNC_FAILED",
          "Unable to synchronize authentication.",
          503
        );

        clearIdentity({
          status: AUTH_STATUS.UNAVAILABLE,
          error: result.error,
        });

        return result;
      }
    },
    [commitState, clearIdentity]
  );

  // ========================================
  // 08. AUTHENTICATION INITIALIZATION
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    let active = true;

    let unsubscribe = null;

    let synchronizationTimer = null;

    const config =
      authEngine.getStatus();

    setConfigured(config.configured);

    const scheduleSynchronization = () => {
      if (!active) {
        return;
      }

      if (synchronizationTimer !== null) {
        clearTimeout(synchronizationTimer);
      }

      // Supabase auth callbacks must remain
      // synchronous. Network requests run
      // outside the callback.

      synchronizationTimer =
        setTimeout(() => {
          synchronizationTimer = null;

          if (active) {
            void synchronizeAuth({
              force: true,
            });
          }
        }, 0);
    };

    if (!config.configured) {
      clearIdentity({
        status: AUTH_STATUS.UNAVAILABLE,
        error: {
          code: "SUPABASE_NOT_CONFIGURED",
          message:
            "Authentication service is not configured.",
          status: 503,
        },
      });
    } else {
      try {
        unsubscribe =
          authEngine.subscribe(
            ({ event, user, recovery }) => {
              if (!active) {
                return;
              }

              if (
                event === AUTH_EVENTS.SIGNED_OUT
              ) {
                if (
                  synchronizationTimer !== null
                ) {
                  clearTimeout(
                    synchronizationTimer
                  );

                  synchronizationTimer = null;
                }

                clearIdentity();

                return;
              }

              if (
                user?.id &&
                stateRef.current.user?.id &&
                user.id !==
                  stateRef.current.user.id
              ) {
                clearIdentity({
                  status:
                    AUTH_STATUS.INITIALIZING,
                });
              }

              if (
                recovery ||
                event ===
                  AUTH_EVENTS.PASSWORD_RECOVERY
              ) {
                recoveryRef.current = true;
              }

              // Invalidate earlier verification
              // when authentication changes.

              verificationIdRef.current += 1;

              commitState({
                status:
                  AUTH_STATUS.INITIALIZING,
                identityVerified: false,
                recoveryMode:
                  recoveryRef.current,
              });

              scheduleSynchronization();
            }
          );

        scheduleSynchronization();

      } catch {
        clearIdentity({
          status: AUTH_STATUS.UNAVAILABLE,
          error: {
            code: "AUTH_INITIALIZATION_FAILED",
            message:
              "Unable to initialize authentication.",
            status: 503,
          },
        });
      }
    }

    return () => {
      active = false;

      mountedRef.current = false;

      verificationIdRef.current += 1;

      operationIdRef.current += 1;

      operationRef.current = null;

      if (synchronizationTimer !== null) {
        clearTimeout(synchronizationTimer);
      }

      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, [
    clearIdentity,
    commitState,
    synchronizeAuth,
  ]);

  // ========================================
  // 09. NETWORK AND WINDOW MONITORING
  // ========================================

  useEffect(() => {
    const updateOnlineStatus = () => {
      setOnline(navigator.onLine);
    };

    const handleOnline = () => {
      setOnline(true);

      if (
        AUTH_CONTEXT_CONFIG.verifyOnReconnect
      ) {
        void synchronizeAuth({
          force: true,
        });
      }
    };

    const handleFocus = () => {
      if (
        AUTH_CONTEXT_CONFIG.verifyOnWindowFocus &&
        document.visibilityState === "visible" &&
        navigator.onLine
      ) {
        void synchronizeAuth();
      }
    };

    updateOnlineStatus();

    window.addEventListener(
      "online",
      handleOnline
    );

    window.addEventListener(
      "offline",
      updateOnlineStatus
    );

    window.addEventListener(
      "focus",
      handleFocus
    );

    document.addEventListener(
      "visibilitychange",
      handleFocus
    );

    return () => {
      window.removeEventListener(
        "online",
        handleOnline
      );

      window.removeEventListener(
        "offline",
        updateOnlineStatus
      );

      window.removeEventListener(
        "focus",
        handleFocus
      );

      document.removeEventListener(
        "visibilitychange",
        handleFocus
      );
    };
  }, [synchronizeAuth]);

  // ========================================
  // 10. CENTRALIZED AUTH OPERATION RUNNER
  //
  // Prevent overlapping form submissions.
  // Passwords are never stored in context.
  // ========================================

  const runOperation = useCallback(
    async (
      name,
      action,
      {
        synchronize = false,
        successFeedback = true,
        afterSuccess = null,
      } = {}
    ) => {
      if (!mountedRef.current) {
        return createFailure(
          "AUTH_NOT_READY",
          "Authentication is not ready."
        );
      }

      if (operationRef.current) {
        return createFailure(
          "AUTH_OPERATION_BUSY",
          "Another authentication request is in progress.",
          409
        );
      }

      if (
        !authEngine.getStatus().configured
      ) {
        const result = createFailure(
          "SUPABASE_NOT_CONFIGURED",
          "Authentication service is not configured.",
          503
        );

        setOperationError(result.error);

        return result;
      }

      const operationId =
        ++operationIdRef.current;

      const isCurrent = () =>
        mountedRef.current &&
        operationId === operationIdRef.current;

      operationRef.current = name;

      setOperation(name);

      setOperationError(null);

      try {
        const result = await action();

        if (!isCurrent()) {
          return createFailure(
            "AUTH_OPERATION_CANCELLED",
            "Authentication operation was superseded."
          );
        }

        if (!result.success) {
          setOperationError(result.error);

          void feedbackRef.current("error");

          return result;
        }

        if (
          typeof afterSuccess === "function"
        ) {
          afterSuccess(result.data);
        }

        let verification = null;

        if (synchronize) {
          verification =
            await synchronizeAuth({
              force: true,
            });
        }

        if (!isCurrent()) {
          return createFailure(
            "AUTH_OPERATION_CANCELLED",
            "Authentication operation was superseded."
          );
        }

        if (
          verification &&
          !verification.success
        ) {
          setOperationError(
            verification.error
          );

          return {
            ...result,
            verification,
            identityVerified: false,
          };
        }

        if (successFeedback) {
          void feedbackRef.current("success");
        }

        return {
          ...result,
          ...(verification
            ? {
                verification,
                identityVerified:
                  verification.data
                    ?.identityVerified === true,
              }
            : {}),
        };

      } catch {
        const result = createFailure(
          "AUTH_OPERATION_FAILED",
          "Unable to complete the authentication request.",
          503
        );

        if (isCurrent()) {
          setOperationError(result.error);

          void feedbackRef.current("error");
        }

        return result;

      } finally {
        if (isCurrent()) {
          operationRef.current = null;

          setOperation(null);
        }
      }
    },
    [synchronizeAuth]
  );

  // ========================================
  // 11. USER REGISTRATION
  // ========================================

  const register = useCallback(
    (input) =>
      runOperation(
        "register",
        () => authEngine.register(input),
        {
          synchronize: true,
        }
      ),
    [runOperation]
  );

  // ========================================
  // 12. USER LOGIN
  // ========================================

  const login = useCallback(
    (input) =>
      runOperation(
        "login",
        () => authEngine.login(input),
        {
          synchronize: true,
          afterSuccess: () => {
            recoveryRef.current = false;
          },
        }
      ),
    [runOperation]
  );

  // ========================================
  // 13. USER LOGOUT
  // ========================================

  const logout = useCallback(
    ({ scope = "local" } = {}) =>
      runOperation(
        "logout",
        () => authEngine.logout({ scope }),
        {
          afterSuccess: (data) => {
            if (data?.signedOut) {
              clearIdentity();
            }
          },
          synchronize: scope === "others",
        }
      ),
    [runOperation, clearIdentity]
  );

  const logoutAllSessions = useCallback(
    () => logout({ scope: "global" }),
    [logout]
  );

  const logoutOtherSessions = useCallback(
    () => logout({ scope: "others" }),
    [logout]
  );

  // ========================================
  // 14. MANUAL SESSION REFRESH
  // ========================================

  const refreshSession = useCallback(
    () =>
      runOperation(
        "refresh_session",
        () => authEngine.refreshSession(),
        {
          synchronize: true,
          successFeedback: false,
        }
      ),
    [runOperation]
  );

  // ========================================
  // 15. EMAIL VERIFICATION
  // ========================================

  const resendVerification = useCallback(
    (input) =>
      runOperation(
        "resend_verification",
        () =>
          authEngine.resendVerification(
            input
          )
      ),
    [runOperation]
  );

  const verifyEmail = useCallback(
    (input) =>
      runOperation(
        "verify_email",
        () =>
          authEngine.verifyEmailCode(input),
        {
          synchronize: true,
        }
      ),
    [runOperation]
  );

  // ========================================
  // 16. PASSWORD RECOVERY
  // ========================================

  const forgotPassword = useCallback(
    (input) =>
      runOperation(
        "forgot_password",
        () =>
          authEngine.requestPasswordReset(
            input
          )
      ),
    [runOperation]
  );

  const resetPassword = useCallback(
    (input) => {
      const current = stateRef.current;

      if (
        !current.identityVerified ||
        !current.assurance ||
        current.assurance.requiresMfa
      ) {
        return Promise.resolve(
          createFailure(
            "VERIFIED_SESSION_REQUIRED",
            "A verified authentication session is required.",
            401
          )
        );
      }

      return runOperation(
        "reset_password",
        () => authEngine.updatePassword(input),
        {
          synchronize: true,
          afterSuccess: () => {
            recoveryRef.current = false;
          },
        }
      );
    },
    [runOperation]
  );

  // ========================================
  // 17. ACCOUNT MANAGEMENT GUARD
  //
  // This is a UI guard, not server-side
  // authorization.
  // ========================================

  const requireAccountAccess =
    useCallback(() => {
      const current = stateRef.current;

      if (
        !current.identityVerified ||
        current.status !==
          AUTH_STATUS.AUTHENTICATED ||
        !current.user?.id
      ) {
        return createFailure(
          "ACCOUNT_ACCESS_REQUIRED",
          "Complete authentication before continuing.",
          403
        );
      }

      return null;
    }, []);

  // ========================================
  // 18. REAUTHENTICATION
  // ========================================

  const requestReauthentication =
    useCallback(() => {
      const denied = requireAccountAccess();

      if (denied) {
        return Promise.resolve(denied);
      }

      return runOperation(
        "reauthentication",
        () =>
          authEngine.requestReauthentication()
      );
    }, [runOperation, requireAccountAccess]);

  // ========================================
  // 19. CHANGE ACCOUNT PASSWORD
  // ========================================

  const changePassword = useCallback(
    (input) => {
      const denied = requireAccountAccess();

      if (denied) {
        return Promise.resolve(denied);
      }

      return runOperation(
        "change_password",
        () => authEngine.updatePassword(input),
        {
          synchronize: true,
        }
      );
    },
    [runOperation, requireAccountAccess]
  );

  // ========================================
  // 20. UPDATE USER PROFILE
  // ========================================

  const updateFullName = useCallback(
    (fullName) => {
      const denied = requireAccountAccess();

      if (denied) {
        return Promise.resolve(denied);
      }

      return runOperation(
        "update_profile",
        () => authEngine.updateFullName(fullName),
        {
          synchronize: true,
        }
      );
    },
    [runOperation, requireAccountAccess]
  );

  // ========================================
  // 21. CHANGE EMAIL ADDRESS
  // ========================================

  const changeEmail = useCallback(
    (email) => {
      const denied = requireAccountAccess();

      if (denied) {
        return Promise.resolve(denied);
      }

      return runOperation(
        "change_email",
        () =>
          authEngine.requestEmailChange(email),
        {
          synchronize: true,
        }
      );
    },
    [runOperation, requireAccountAccess]
  );

  // ========================================
  // 22. MFA FACTOR MANAGEMENT
  // ========================================

  const listMfaFactors = useCallback(
    () =>
      runOperation(
        "list_mfa_factors",
        () => authEngine.listMfaFactors(),
        {
          successFeedback: false,
        }
      ),
    [runOperation]
  );

  const createMfaChallenge = useCallback(
    (factorId) =>
      runOperation(
        "mfa_challenge",
        () =>
          authEngine.createMfaChallenge(
            factorId
          ),
        {
          successFeedback: false,
        }
      ),
    [runOperation]
  );

  const verifyMfa = useCallback(
    (input) =>
      runOperation(
        "verify_mfa",
        () =>
          authEngine.verifyMfaChallenge(
            input
          ),
        {
          synchronize: true,
        }
      ),
    [runOperation]
  );

  // ========================================
  // 23. ERROR MANAGEMENT
  // ========================================

  const clearError = useCallback(() => {
    setOperationError(null);

    commitState({
      error: null,
    });
  }, [commitState]);

  // ========================================
  // 24. DERIVED AUTHENTICATION STATUS
  // ========================================

  const isAuthenticated =
    state.identityVerified &&
    state.status === AUTH_STATUS.AUTHENTICATED;

  const hasVerifiedIdentity =
    state.identityVerified &&
    Boolean(state.user?.id);

  const emailVerified =
    hasVerifiedIdentity &&
    state.user?.emailVerified === true;

  const requiresEmailVerification =
    hasVerifiedIdentity &&
    !emailVerified;

  const requiresMfa =
    hasVerifiedIdentity &&
    state.assurance?.requiresMfa === true;

  const mfaVerified =
    hasVerifiedIdentity &&
    state.assurance?.mfaVerified === true;

  const isInitializing =
    !state.initialized;

  const isVerifying =
    state.status === AUTH_STATUS.INITIALIZING;

  const isBusy =
    operation !== null;

  const loading =
    isInitializing ||
    isVerifying ||
    isBusy;

  // ========================================
  // 25. SAFE ACCOUNT DISPLAY
  // ========================================

  const displayName =
    state.user?.fullName ||
    state.user?.email?.split("@")[0] ||
    "Guest";

  const initials = useMemo(() => {
    const parts =
      displayName
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    return (
      parts
        .slice(0, 2)
        .map((part) => part.charAt(0))
        .join("")
        .toUpperCase() || "G"
    );
  }, [displayName]);

  // ========================================
  // 26. GLOBAL CONNECTION STATUS
  // ========================================

  const connectionStatus =
    !configured
      ? "not_configured"
      : !online
        ? "offline"
        : state.status === AUTH_STATUS.UNAVAILABLE
          ? "unavailable"
          : isVerifying
            ? "verifying"
            : hasVerifiedIdentity
              ? "verified"
              : "unverified";

  // ========================================
  // 27. GLOBAL AUTHENTICATION INTERFACE
  // ========================================

  const value = useMemo(
    () => ({
      // Application state

      ready: state.initialized,

      initialized: state.initialized,

      configured,

      online,

      loading,

      isInitializing,

      isVerifying,

      isBusy,

      operation,

      status: state.status,

      connectionStatus,

      // User identity

      user: state.user,

      userId: state.user?.id ?? null,

      session: state.session,

      displayName,

      initials,

      isAuthenticated,

      hasVerifiedIdentity,

      isGuest: !hasVerifiedIdentity,

      canAccessAccount: isAuthenticated,

      // Email verification

      emailVerified,

      requiresEmailVerification,

      // MFA security

      assurance: state.assurance,

      requiresMfa,

      mfaVerified,

      assuranceLevel:
        state.assurance?.currentLevel ?? null,

      // Recovery state

      recoveryMode: state.recoveryMode,

      lastVerifiedAt: state.lastVerifiedAt,

      // Error management

      error: operationError ?? state.error,

      operationError,

      verificationError: state.error,

      clearError,

      // Authentication operations

      register,

      login,

      logout,

      logoutAllSessions,

      logoutOtherSessions,

      refreshSession,

      synchronizeAuth,

      // Email verification

      resendVerification,

      verifyEmail,

      // Password management

      forgotPassword,

      resetPassword,

      changePassword,

      requestReauthentication,

      // Profile management

      updateFullName,

      changeEmail,

      // MFA management

      listMfaFactors,

      createMfaChallenge,

      verifyMfa,

      // Form validation

      validateEmail:
        authEngine.validateEmail,

      validateFullName:
        authEngine.validateFullName,

      validatePassword:
        authEngine.validatePassword,

      analyzePassword:
        authEngine.analyzePassword,

      validatePasswordConfirmation:
        authEngine.validatePasswordConfirmation,

      validateRegistrationForm:
        authEngine.validateRegistrationForm,

      validateLoginForm:
        authEngine.validateLoginForm,

      normalizeRedirect:
        authEngine.normalizeRedirect,

      // Security limitations

      provider: "supabase",

      realTradingEnabled: false,

      realWalletEnabled: false,

      adminAccessEnabled: false,

      serverAuthorizationVerified: false,

      engineStatus: authEngine.getStatus(),
    }),
    [
      state,
      configured,
      online,
      loading,
      isInitializing,
      isVerifying,
      isBusy,
      operation,
      connectionStatus,
      displayName,
      initials,
      isAuthenticated,
      hasVerifiedIdentity,
      emailVerified,
      requiresEmailVerification,
      requiresMfa,
      mfaVerified,
      operationError,
      clearError,
      register,
      login,
      logout,
      logoutAllSessions,
      logoutOtherSessions,
      refreshSession,
      synchronizeAuth,
      resendVerification,
      verifyEmail,
      forgotPassword,
      resetPassword,
      changePassword,
      requestReauthentication,
      updateFullName,
      changeEmail,
      listMfaFactors,
      createMfaChallenge,
      verifyMfa,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// ==========================================
// 28. PRIMARY AUTHENTICATION HOOK
// ==========================================

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider."
    );
  }

  return context;
}

// ==========================================
// 29. USER IDENTITY HOOK
// ==========================================

export function useAuthUser() {
  const auth = useAuth();

  return {
    user: auth.user,
    userId: auth.userId,
    displayName: auth.displayName,
    initials: auth.initials,
    isAuthenticated: auth.isAuthenticated,
    hasVerifiedIdentity:
      auth.hasVerifiedIdentity,
    emailVerified: auth.emailVerified,
    isGuest: auth.isGuest,
    loading: auth.loading,
    updateFullName: auth.updateFullName,
    changeEmail: auth.changeEmail,
  };
}

// ==========================================
// 30. AUTHENTICATION ACTIONS HOOK
// ==========================================

export function useAuthActions() {
  const auth = useAuth();

  return {
    register: auth.register,
    login: auth.login,
    logout: auth.logout,
    logoutAllSessions:
      auth.logoutAllSessions,
    logoutOtherSessions:
      auth.logoutOtherSessions,
    loading: auth.loading,
    isBusy: auth.isBusy,
    operation: auth.operation,
    error: auth.error,
    clearError: auth.clearError,
  };
}

// ==========================================
// 31. SESSION MANAGEMENT HOOK
// ==========================================

export function useAuthSession() {
  const auth = useAuth();

  return {
    session: auth.session,
    status: auth.status,
    ready: auth.ready,
    configured: auth.configured,
    online: auth.online,
    connectionStatus: auth.connectionStatus,
    lastVerifiedAt: auth.lastVerifiedAt,
    refreshSession: auth.refreshSession,
    synchronizeAuth: auth.synchronizeAuth,
    isAuthenticated: auth.isAuthenticated,
    isVerifying: auth.isVerifying,
  };
}

// ==========================================
// 32. EMAIL VERIFICATION HOOK
// ==========================================

export function useEmailVerification() {
  const auth = useAuth();

  return {
    email: auth.user?.email ?? null,
    emailVerified: auth.emailVerified,
    requiresVerification:
      auth.requiresEmailVerification,
    resendVerification:
      auth.resendVerification,
    verifyEmail: auth.verifyEmail,
    loading: auth.loading,
    error: auth.error,
    clearError: auth.clearError,
  };
}

// ==========================================
// 33. PASSWORD MANAGEMENT HOOK
// ==========================================

export function usePasswordManagement() {
  const auth = useAuth();

  return {
    forgotPassword: auth.forgotPassword,
    resetPassword: auth.resetPassword,
    changePassword: auth.changePassword,
    requestReauthentication:
      auth.requestReauthentication,
    recoveryMode: auth.recoveryMode,
    analyzePassword: auth.analyzePassword,
    validatePassword: auth.validatePassword,
    validatePasswordConfirmation:
      auth.validatePasswordConfirmation,
    loading: auth.loading,
    error: auth.error,
    clearError: auth.clearError,
  };
}

// ==========================================
// 34. MULTI-FACTOR AUTHENTICATION HOOK
// ==========================================

export function useAuthMfa() {
  const auth = useAuth();

  return {
    assurance: auth.assurance,
    assuranceLevel: auth.assuranceLevel,
    requiresMfa: auth.requiresMfa,
    mfaVerified: auth.mfaVerified,
    listFactors: auth.listMfaFactors,
    createChallenge: auth.createMfaChallenge,
    verifyChallenge: auth.verifyMfa,
    loading: auth.loading,
    error: auth.error,
    clearError: auth.clearError,
  };
}

// ==========================================
// 35. AUTHENTICATION CONNECTION HOOK
// ==========================================

export function useAuthConnection() {
  const auth = useAuth();

  return {
    configured: auth.configured,
    online: auth.online,
    ready: auth.ready,
    status: auth.connectionStatus,
    provider: auth.provider,
    lastVerifiedAt: auth.lastVerifiedAt,
    synchronize: auth.synchronizeAuth,
    engineStatus: auth.engineStatus,
  };
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL AUTHENTICATION CONTEXT V1
// ==========================================

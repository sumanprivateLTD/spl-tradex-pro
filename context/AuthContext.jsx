
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL AUTHENTICATION CONTEXT
// VERSION 2.0
// MANDATORY TOTP AUTHENTICATION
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

export const AUTH_CONTEXT_CONFIG = Object.freeze({
  version: 2,
  provider: "supabase",

  requireEmailVerification: true,
  mandatoryMfa: true,
  authenticatorType: "totp",

  verifyOnWindowFocus: true,
  verifyOnReconnect: true,
  verificationCooldownMs: 15000,

  persistCredentials: false,
  exposeSessionTokens: false,

  serverMfaEnforcementImplemented: false,
  sessionMfaExpirationImplemented: false,
});

// ==========================================
// 02. GLOBAL AUTHENTICATION CONTEXT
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
// 03. STANDARD AUTHENTICATION RESULTS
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

function createSuccess(data = null) {
  return {
    success: true,
    data,
    error: null,
  };
}

// ==========================================
// 04. MANDATORY MFA VALIDATION
// ==========================================

function isValidAssurance(assurance) {
  return Boolean(
    assurance &&
    assurance.mandatoryMfa === true &&
    ["aal1", "aal2"].includes(
      assurance.currentLevel
    ) &&
    typeof assurance.authenticatorEnabled ===
      "boolean" &&
    typeof assurance.requiresMfaEnrollment ===
      "boolean" &&
    typeof assurance.requiresMfaChallenge ===
      "boolean" &&
    typeof assurance.mfaVerified === "boolean"
  );
}

function hasVerifiedMfa(assurance) {
  return Boolean(
    isValidAssurance(assurance) &&
    assurance.authenticatorEnabled === true &&
    assurance.currentLevel === "aal2" &&
    assurance.mfaVerified === true &&
    assurance.requiresMfa === false &&
    assurance.requiresMfaEnrollment === false &&
    assurance.requiresMfaChallenge === false &&
    assurance.verifiedFactorCount > 0
  );
}

// ==========================================
// 05. AUTHENTICATION STATUS RESOLVER
// ==========================================

function resolveAuthStatus({
  user,
  assurance,
  recoveryMode,
}) {
  if (!user?.id) {
    return AUTH_STATUS.UNAUTHENTICATED;
  }

  if (user.isAnonymous === true) {
    return AUTH_STATUS.UNAUTHENTICATED;
  }

  if (recoveryMode) {
    return AUTH_STATUS.PASSWORD_RECOVERY;
  }

  if (!user.emailVerified) {
    return AUTH_STATUS.EMAIL_VERIFICATION_REQUIRED;
  }

  if (!isValidAssurance(assurance)) {
    return AUTH_STATUS.UNAVAILABLE;
  }

  if (!hasVerifiedMfa(assurance)) {
    return AUTH_STATUS.MFA_REQUIRED;
  }

  return AUTH_STATUS.AUTHENTICATED;
}

// ==========================================
// 06. GLOBAL AUTHENTICATION PROVIDER
// ==========================================

export function AuthProvider({ children }) {
  const { feedback } = useAppPreferences();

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

  const operationIdRef = useRef(0);

  const verificationIdRef = useRef(0);

  const recoveryRef = useRef(false);

  const lastVerificationRef = useRef(0);

  const feedbackRef = useRef(feedback);

  useEffect(() => {
    feedbackRef.current = feedback;
  }, [feedback]);

  // ========================================
  // 07. CENTRALIZED STATE MANAGEMENT
  // ========================================

  const commitState = useCallback((patch) => {
    if (!mountedRef.current) return;

    const nextState = {
      ...stateRef.current,
      ...patch,
    };

    stateRef.current = nextState;

    setState(nextState);
  }, []);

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
  // 08. VERIFIED SESSION SYNCHRONIZATION
  // ========================================

  const synchronizeAuth = useCallback(
    async ({ force = false } = {}) => {
      if (!mountedRef.current) {
        return createFailure(
          "AUTH_NOT_READY",
          "Authentication is not ready."
        );
      }

      const config = authEngine.getStatus();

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

      if (
        !force &&
        stateRef.current.identityVerified &&
        isValidAssurance(
          stateRef.current.assurance
        ) &&
        Date.now() -
          lastVerificationRef.current <
          AUTH_CONTEXT_CONFIG.verificationCooldownMs
      ) {
        return createSuccess(stateRef.current);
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
          "Authentication verification was superseded.",
          409
        );

      commitState({
        status: AUTH_STATUS.INITIALIZING,

        identityVerified: false,

        assurance: null,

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

          return createSuccess(
            stateRef.current
          );
        }

        // Verify identity through Supabase.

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

        const user = userResult.data;

        const session = sessionResult.data;

        // Prevent cross-account state mixing.

        if (
          session.user?.id !== user.id ||
          user.isAnonymous === true
        ) {
          const result = createFailure(
            "SESSION_IDENTITY_MISMATCH",
            "A valid account session is required.",
            401
          );

          clearIdentity({
            error: result.error,
          });

          return result;
        }

        // Email verification comes before MFA.

        if (!user.emailVerified) {
          commitState({
            status:
              AUTH_STATUS.EMAIL_VERIFICATION_REQUIRED,

            user,
            session,

            assurance: null,

            identityVerified: true,

            initialized: true,

            recoveryMode: recoveryRef.current,

            lastVerifiedAt: Date.now(),

            error: null,
          });

          return createSuccess(
            stateRef.current
          );
        }

        // Mandatory authenticator assurance.

        const assuranceResult =
          await authEngine.getAssuranceLevel();

        if (!isCurrent()) {
          return cancelled();
        }

        if (
          !assuranceResult.success ||
          !isValidAssurance(
            assuranceResult.data
          )
        ) {
          const error =
            assuranceResult.error ?? {
              code: "MFA_STATUS_UNAVAILABLE",
              message:
                "Authenticator status could not be confirmed.",
              status: 503,
            };

          lastVerificationRef.current = 0;

          commitState({
            status: AUTH_STATUS.UNAVAILABLE,

            user,
            session,

            assurance: null,

            identityVerified: true,

            initialized: true,

            recoveryMode: recoveryRef.current,

            lastVerifiedAt: null,

            error,
          });

          return {
            success: false,
            data: null,
            error,
          };
        }

        // Confirm that the verified account
        // still matches the active session.

        const latestSession =
          await authEngine.getSession();

        if (!isCurrent()) {
          return cancelled();
        }

        if (
          !latestSession.success ||
          latestSession.data?.user?.id !== user.id
        ) {
          const result = createFailure(
            "SESSION_CHANGED",
            "Account session changed. Please retry.",
            401
          );

          clearIdentity({
            error: result.error,
          });

          return result;
        }

        const verifiedAt = Date.now();

        lastVerificationRef.current =
          verifiedAt;

        const assurance =
          assuranceResult.data;

        const nextStatus = resolveAuthStatus({
          user,
          assurance,
          recoveryMode: recoveryRef.current,
        });

        commitState({
          status: nextStatus,

          user,

          session: latestSession.data,

          assurance,

          identityVerified: true,

          initialized: true,

          recoveryMode: recoveryRef.current,

          lastVerifiedAt: verifiedAt,

          error: null,
        });

        return createSuccess(
          stateRef.current
        );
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
  // 09. AUTHENTICATION INITIALIZATION
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    let active = true;

    let unsubscribe = null;

    let synchronizationTimer = null;

    const config = authEngine.getStatus();

    setConfigured(config.configured);

    function cancelScheduledSync() {
      if (synchronizationTimer !== null) {
        clearTimeout(synchronizationTimer);

        synchronizationTimer = null;
      }
    }

    function scheduleSynchronization() {
      if (!active) return;

      cancelScheduledSync();

      synchronizationTimer = setTimeout(() => {
        synchronizationTimer = null;

        if (!active) return;

        // The operation runner performs
        // synchronization after auth actions.

        if (operationRef.current) return;

        void synchronizeAuth({
          force: true,
        });
      }, 0);
    }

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
        unsubscribe = authEngine.subscribe(
          ({ event, user, recovery }) => {
            if (!active) return;

            if (
              event === AUTH_EVENTS.SIGNED_OUT
            ) {
              cancelScheduledSync();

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
                status: AUTH_STATUS.INITIALIZING,
              });
            }

            if (
              recovery ||
              event === AUTH_EVENTS.PASSWORD_RECOVERY
            ) {
              recoveryRef.current = true;
            }

            // Never perform asynchronous
            // Supabase requests in this callback.

            verificationIdRef.current += 1;

            lastVerificationRef.current = 0;

            commitState({
              status: AUTH_STATUS.INITIALIZING,

              identityVerified: false,

              assurance: null,

              recoveryMode: recoveryRef.current,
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

      cancelScheduledSync();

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
  // 10. NETWORK AND WINDOW MONITORING
  // ========================================

  useEffect(() => {
    function updateOnlineStatus() {
      setOnline(navigator.onLine);
    }

    function handleOnline() {
      setOnline(true);

      if (
        AUTH_CONTEXT_CONFIG.verifyOnReconnect &&
        !operationRef.current
      ) {
        void synchronizeAuth({
          force: true,
        });
      }
    }

    function handleFocus() {
      if (
        AUTH_CONTEXT_CONFIG.verifyOnWindowFocus &&
        document.visibilityState === "visible" &&
        navigator.onLine &&
        !operationRef.current
      ) {
        void synchronizeAuth();
      }
    }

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
  // 11. CENTRALIZED OPERATION RUNNER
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

      if (!authEngine.getStatus().configured) {
        const result = createFailure(
          "SUPABASE_NOT_CONFIGURED",
          "Authentication service is not configured.",
          503
        );

        setOperationError(result.error);

        return result;
      }

      if (
        typeof navigator !== "undefined" &&
        !navigator.onLine
      ) {
        const result = createFailure(
          "NETWORK_UNAVAILABLE",
          "Please reconnect to the internet.",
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
            "Authentication operation was superseded.",
            409
          );
        }

        if (!result?.success) {
          const failure =
            result ??
            createFailure(
              "AUTH_OPERATION_FAILED",
              "Authentication request failed.",
              503
            );

          setOperationError(failure.error);

          void feedbackRef.current("error");

          return failure;
        }

        if (typeof afterSuccess === "function") {
          afterSuccess(result.data);
        }

        let verification = null;

        if (synchronize) {
          verification = await synchronizeAuth({
            force: true,
          });
        }

        if (!isCurrent()) {
          return createFailure(
            "AUTH_OPERATION_CANCELLED",
            "Authentication operation was superseded.",
            409
          );
        }

        if (
          verification &&
          !verification.success
        ) {
          setOperationError(
            verification.error
          );

          // The original action may already
          // have succeeded. Do not encourage
          // duplicate signup or OTP requests.

          return {
            ...result,

            verification,

            identityVerified: false,

            accountAccessConfirmed: false,

            requiresSecurityRefresh: true,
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

                accountAccessConfirmed:
                  verification.data?.status ===
                    AUTH_STATUS.AUTHENTICATED &&
                  hasVerifiedMfa(
                    verification.data?.assurance
                  ),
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

          // Recover auth events that occurred
          // while an operation was running.

          if (
            stateRef.current.status ===
            AUTH_STATUS.INITIALIZING
          ) {
            void synchronizeAuth({
              force: true,
            });
          }
        }
      }
    },
    [synchronizeAuth]
  );

  // ========================================
  // 12. USER REGISTRATION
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
  // 13. USER LOGIN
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
  // 14. USER LOGOUT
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
  // 15. SESSION REFRESH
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
  // 16. EMAIL VERIFICATION
  // ========================================

  const resendVerification = useCallback(
    (input) =>
      runOperation(
        "resend_verification",
        () =>
          authEngine.resendVerification(input)
      ),
    [runOperation]
  );

  const verifyEmail = useCallback(
    (input) =>
      runOperation(
        "verify_email",
        () => authEngine.verifyEmailCode(input),
        {
          synchronize: true,
        }
      ),
    [runOperation]
  );

  // ========================================
  // 17. PASSWORD RECOVERY
  // ========================================

  const forgotPassword = useCallback(
    (input) =>
      runOperation(
        "forgot_password",
        () =>
          authEngine.requestPasswordReset(input)
      ),
    [runOperation]
  );

  const resetPassword = useCallback(
    (input) => {
      const current = stateRef.current;

      if (
        !current.identityVerified ||
        !current.user?.emailVerified ||
        !current.recoveryMode ||
        !hasVerifiedMfa(current.assurance)
      ) {
        return Promise.resolve(
          createFailure(
            "VERIFIED_RECOVERY_REQUIRED",
            "Complete secure recovery verification before resetting your password.",
            403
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
  // 18. ACCOUNT ACCESS GUARD
  //
  // UI guard only.
  // Server and database guards are required.
  // ========================================

  const requireAccountAccess = useCallback(() => {
    const current = stateRef.current;

    if (
      !current.identityVerified ||
      !current.user?.id ||
      !current.user?.emailVerified ||
      current.recoveryMode ||
      current.status !== AUTH_STATUS.AUTHENTICATED ||
      !hasVerifiedMfa(current.assurance)
    ) {
      return createFailure(
        "ACCOUNT_ACCESS_REQUIRED",
        "Complete email and authenticator verification before continuing.",
        403
      );
    }

    return null;
  }, []);

  // ========================================
  // 19. MFA ACCESS GUARD
  // ========================================

  const requireMfaAccess = useCallback(() => {
    const current = stateRef.current;

    if (
      !current.identityVerified ||
      !current.user?.id ||
      !current.user?.emailVerified ||
      !current.session
    ) {
      return createFailure(
        "VERIFIED_IDENTITY_REQUIRED",
        "A verified email and account session are required.",
        403
      );
    }

    return null;
  }, []);

  // ========================================
  // 20. REAUTHENTICATION
  // ========================================

  const requestReauthentication = useCallback(
    () => {
      const denied = requireAccountAccess();

      if (denied) {
        return Promise.resolve(denied);
      }

      return runOperation(
        "reauthentication",
        () =>
          authEngine.requestReauthentication()
      );
    },
    [runOperation, requireAccountAccess]
  );

  // ========================================
  // 21. CHANGE ACCOUNT PASSWORD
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
  // 22. UPDATE USER PROFILE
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
  // 23. CHANGE EMAIL ADDRESS
  // ========================================

  const changeEmail = useCallback(
    (email) => {
      const denied = requireAccountAccess();

      if (denied) {
        return Promise.resolve(denied);
      }

      return runOperation(
        "change_email",
        () => authEngine.requestEmailChange(email),
        {
          synchronize: true,
        }
      );
    },
    [runOperation, requireAccountAccess]
  );

  // ========================================
  // 24. MFA FACTOR MANAGEMENT
  // ========================================

  const listMfaFactors = useCallback(
    () => {
      const denied = requireMfaAccess();

      if (denied) {
        return Promise.resolve(denied);
      }

      return runOperation(
        "list_mfa_factors",
        () => authEngine.listMfaFactors(),
        {
          successFeedback: false,
        }
      );
    },
    [runOperation, requireMfaAccess]
  );

  // ========================================
  // 25. CREATE MFA CHALLENGE
  // ========================================

  const createMfaChallenge = useCallback(
    (factorId) => {
      const denied = requireMfaAccess();

      if (denied) {
        return Promise.resolve(denied);
      }

      return runOperation(
        "mfa_challenge",
        () =>
          authEngine.createMfaChallenge(factorId),
        {
          successFeedback: false,
        }
      );
    },
    [runOperation, requireMfaAccess]
  );

  // ========================================
  // 26. VERIFY AUTHENTICATOR CODE
  // ========================================

  const verifyMfa = useCallback(
    (input) => {
      const denied = requireMfaAccess();

      if (denied) {
        return Promise.resolve(denied);
      }

      return runOperation(
        "verify_mfa",
        () => authEngine.verifyMfaChallenge(input),
        {
          synchronize: true,
        }
      );
    },
    [runOperation, requireMfaAccess]
  );

  // ========================================
  // 27. ERROR MANAGEMENT
  // ========================================

  const clearError = useCallback(() => {
    setOperationError(null);

    commitState({
      error: null,
    });
  }, [commitState]);

  // ========================================
  // 28. VERIFIED IDENTITY STATUS
  // ========================================

  const hasVerifiedIdentity = Boolean(
    state.identityVerified &&
    state.user?.id &&
    state.user?.isAnonymous !== true
  );

  // Authentication means a verified identity.
  // Account access additionally requires MFA.

  const isAuthenticated = Boolean(
    hasVerifiedIdentity &&
    state.session
  );

  const emailVerified = Boolean(
    hasVerifiedIdentity &&
    state.user?.emailVerified === true
  );

  const requiresEmailVerification = Boolean(
    hasVerifiedIdentity &&
    !emailVerified
  );

  // ========================================
  // 29. MANDATORY MFA STATUS
  // ========================================

  const assuranceAvailable = Boolean(
    hasVerifiedIdentity &&
    isValidAssurance(state.assurance)
  );

  const authenticatorEnabled = Boolean(
    assuranceAvailable &&
    state.assurance.authenticatorEnabled
  );

  const mfaVerified = Boolean(
    emailVerified &&
    hasVerifiedMfa(state.assurance)
  );

  const requiresMfaEnrollment = Boolean(
    emailVerified &&
    assuranceAvailable &&
    state.assurance.requiresMfaEnrollment === true
  );

  const requiresMfaChallenge = Boolean(
    emailVerified &&
    assuranceAvailable &&
    state.assurance.requiresMfaChallenge === true
  );

  // Fail closed when MFA status is unknown.

  const requiresMfa = Boolean(
    emailVerified &&
    !mfaVerified
  );

  const mfaStatusUnavailable = Boolean(
    emailVerified &&
    !assuranceAvailable
  );

  // ========================================
  // 30. SECURE ACCOUNT ACCESS
  // ========================================

  const canAccessAccount = Boolean(
    configured &&
    online &&
    isAuthenticated &&
    emailVerified &&
    mfaVerified &&
    !state.recoveryMode &&
    state.status === AUTH_STATUS.AUTHENTICATED
  );

  const isInitializing =
    !state.initialized;

  const isVerifying =
    state.status === AUTH_STATUS.INITIALIZING;

  const isBusy =
    operation !== null;

  const loading = Boolean(
    isInitializing ||
    isVerifying ||
    isBusy
  );

  // ========================================
  // 31. SECURITY ROUTING INFORMATION
  // ========================================

  let securityStatus = "unauthenticated";

  let requiredAction = "login";

  let requiredPath = "/login";

  if (isInitializing || isVerifying) {
    securityStatus = "checking";

    requiredAction = "wait";

    requiredPath = null;
  } else if (
    state.status === AUTH_STATUS.UNAVAILABLE &&
    !hasVerifiedIdentity
  ) {
    securityStatus = "unavailable";

    requiredAction = "refresh";

    requiredPath = null;
  } else if (hasVerifiedIdentity) {
    if (requiresEmailVerification) {
      securityStatus = "email_required";

      requiredAction = "verify_email";

      requiredPath = "/verify-email";
    } else if (mfaStatusUnavailable) {
      securityStatus = "mfa_unavailable";

      requiredAction = "refresh_security";

      requiredPath = "/auth/mfa";
    } else if (requiresMfaEnrollment) {
      securityStatus = "enrollment_required";

      requiredAction = "enroll_authenticator";

      requiredPath = "/auth/mfa";
    } else if (requiresMfaChallenge) {
      securityStatus = "challenge_required";

      requiredAction = "verify_authenticator";

      requiredPath = "/auth/mfa";
    } else if (requiresMfa) {
      securityStatus = "mfa_required";

      requiredAction = "verify_authenticator";

      requiredPath = "/auth/mfa";
    } else if (state.recoveryMode) {
      securityStatus = "password_recovery";

      requiredAction = "reset_password";

      requiredPath = "/reset-password";
    } else if (canAccessAccount) {
      securityStatus = "verified";

      requiredAction = "none";

      requiredPath = "/";
    } else {
      securityStatus = "access_unavailable";

      requiredAction = "refresh";

      requiredPath = null;
    }
  }

  // ========================================
  // 32. SAFE ACCOUNT DISPLAY
  // ========================================

  const displayName =
    state.user?.fullName ||
    state.user?.email?.split("@")[0] ||
    "Guest";

  const initials = useMemo(() => {
    const parts = displayName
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
  // 33. GLOBAL CONNECTION STATUS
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
  // 34. GLOBAL AUTHENTICATION INTERFACE
  // ========================================

  const value = useMemo(
    () => ({
      version: AUTH_CONTEXT_CONFIG.version,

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

      // Verified user identity

      user: state.user,

      userId: state.user?.id ?? null,

      session: state.session,

      displayName,

      initials,

      isAuthenticated,

      hasVerifiedIdentity,

      isGuest: !hasVerifiedIdentity,

      canAccessAccount,

      accountAccessConfirmed:
        canAccessAccount,

      // Email security

      emailVerified,

      requiresEmailVerification,

      // Mandatory authenticator security

      mandatoryMfa: true,

      authenticatorType: "totp",

      authenticatorEnabled,

      mfaEnabled: authenticatorEnabled,

      assurance: state.assurance,

      assuranceAvailable,

      assuranceLevel:
        state.assurance?.currentLevel ?? null,

      nextAssuranceLevel:
        state.assurance?.nextLevel ?? null,

      requiresMfa,

      requiresMfaEnrollment,

      requiresMfaChallenge,

      mfaStatusUnavailable,

      mfaVerified,

      verifiedFactorCount:
        state.assurance?.verifiedFactorCount ?? 0,

      pendingFactorCount:
        state.assurance?.pendingFactorCount ?? 0,

      verifiedFactorIds:
        state.assurance?.verifiedFactorIds ?? [],

      // Security routing

      securityStatus,

      requiredAction,

      requiredPath,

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

      mandatoryMfaServerEnforced: false,

      sessionMfaExpirationEnforced: false,

      withdrawalMfaEnforced: false,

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
      canAccessAccount,
      emailVerified,
      requiresEmailVerification,
      authenticatorEnabled,
      assuranceAvailable,
      requiresMfa,
      requiresMfaEnrollment,
      requiresMfaChallenge,
      mfaStatusUnavailable,
      mfaVerified,
      securityStatus,
      requiredAction,
      requiredPath,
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
// 35. PRIMARY AUTHENTICATION HOOK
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
// 36. USER IDENTITY HOOK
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

    canAccessAccount:
      auth.canAccessAccount,

    emailVerified: auth.emailVerified,

    mfaVerified: auth.mfaVerified,

    isGuest: auth.isGuest,

    loading: auth.loading,

    updateFullName: auth.updateFullName,

    changeEmail: auth.changeEmail,
  };
}

// ==========================================
// 37. AUTHENTICATION ACTIONS HOOK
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
// 38. SESSION MANAGEMENT HOOK
// ==========================================

export function useAuthSession() {
  const auth = useAuth();

  return {
    session: auth.session,

    status: auth.status,

    ready: auth.ready,

    configured: auth.configured,

    online: auth.online,

    connectionStatus:
      auth.connectionStatus,

    lastVerifiedAt:
      auth.lastVerifiedAt,

    refreshSession:
      auth.refreshSession,

    synchronizeAuth:
      auth.synchronizeAuth,

    isAuthenticated:
      auth.isAuthenticated,

    canAccessAccount:
      auth.canAccessAccount,

    isVerifying:
      auth.isVerifying,

    assuranceLevel:
      auth.assuranceLevel,

    mfaVerified:
      auth.mfaVerified,
  };
}

// ==========================================
// 39. EMAIL VERIFICATION HOOK
// ==========================================

export function useEmailVerification() {
  const auth = useAuth();

  return {
    email: auth.user?.email ?? null,

    emailVerified:
      auth.emailVerified,

    requiresVerification:
      auth.requiresEmailVerification,

    resendVerification:
      auth.resendVerification,

    verifyEmail:
      auth.verifyEmail,

    requiresMfa:
      auth.requiresMfa,

    requiredPath:
      auth.requiredPath,

    loading: auth.loading,

    error: auth.error,

    clearError: auth.clearError,
  };
}

// ==========================================
// 40. PASSWORD MANAGEMENT HOOK
// ==========================================

export function usePasswordManagement() {
  const auth = useAuth();

  return {
    forgotPassword:
      auth.forgotPassword,

    resetPassword:
      auth.resetPassword,

    changePassword:
      auth.changePassword,

    requestReauthentication:
      auth.requestReauthentication,

    recoveryMode:
      auth.recoveryMode,

    analyzePassword:
      auth.analyzePassword,

    validatePassword:
      auth.validatePassword,

    validatePasswordConfirmation:
      auth.validatePasswordConfirmation,

    mfaVerified:
      auth.mfaVerified,

    loading: auth.loading,

    error: auth.error,

    clearError: auth.clearError,
  };
}

// ==========================================
// 41. MULTI-FACTOR AUTHENTICATION HOOK
// ==========================================

export function useAuthMfa() {
  const auth = useAuth();

  return {
    mandatoryMfa:
      auth.mandatoryMfa,

    authenticatorType:
      auth.authenticatorType,

    authenticatorEnabled:
      auth.authenticatorEnabled,

    assurance:
      auth.assurance,

    assuranceAvailable:
      auth.assuranceAvailable,

    assuranceLevel:
      auth.assuranceLevel,

    requiresMfa:
      auth.requiresMfa,

    requiresMfaEnrollment:
      auth.requiresMfaEnrollment,

    requiresMfaChallenge:
      auth.requiresMfaChallenge,

    mfaStatusUnavailable:
      auth.mfaStatusUnavailable,

    mfaVerified:
      auth.mfaVerified,

    verifiedFactorCount:
      auth.verifiedFactorCount,

    pendingFactorCount:
      auth.pendingFactorCount,

    verifiedFactorIds:
      auth.verifiedFactorIds,

    securityStatus:
      auth.securityStatus,

    requiredAction:
      auth.requiredAction,

    requiredPath:
      auth.requiredPath,

    listFactors:
      auth.listMfaFactors,

    createChallenge:
      auth.createMfaChallenge,

    verifyChallenge:
      auth.verifyMfa,

    synchronize:
      auth.synchronizeAuth,

    loading:
      auth.loading,

    error:
      auth.error,

    clearError:
      auth.clearError,
  };
}

// ==========================================
// 42. AUTHENTICATION CONNECTION HOOK
// ==========================================

export function useAuthConnection() {
  const auth = useAuth();

  return {
    configured:
      auth.configured,

    online:
      auth.online,

    ready:
      auth.ready,

    status:
      auth.connectionStatus,

    provider:
      auth.provider,

    lastVerifiedAt:
      auth.lastVerifiedAt,

    synchronize:
      auth.synchronizeAuth,

    engineStatus:
      auth.engineStatus,
  };
}

// ==========================================
// 43. ACCOUNT SECURITY HOOK
// ==========================================

export function useAccountSecurity() {
  const auth = useAuth();

  return {
    hasVerifiedIdentity:
      auth.hasVerifiedIdentity,

    emailVerified:
      auth.emailVerified,

    mandatoryMfa:
      auth.mandatoryMfa,

    authenticatorEnabled:
      auth.authenticatorEnabled,

    requiresMfa:
      auth.requiresMfa,

    requiresMfaEnrollment:
      auth.requiresMfaEnrollment,

    requiresMfaChallenge:
      auth.requiresMfaChallenge,

    mfaVerified:
      auth.mfaVerified,

    assuranceLevel:
      auth.assuranceLevel,

    securityStatus:
      auth.securityStatus,

    requiredAction:
      auth.requiredAction,

    requiredPath:
      auth.requiredPath,

    canAccessAccount:
      auth.canAccessAccount,

    recoveryMode:
      auth.recoveryMode,

    serverAuthorizationVerified:
      auth.serverAuthorizationVerified,

    mandatoryMfaServerEnforced:
      auth.mandatoryMfaServerEnforced,

    sessionMfaExpirationEnforced:
      auth.sessionMfaExpirationEnforced,

    withdrawalMfaEnforced:
      auth.withdrawalMfaEnforced,

    refreshSecurity:
      auth.synchronizeAuth,

    loading:
      auth.loading,

    error:
      auth.error,
  };
}

// ==========================================
// END — SPL TRADEX PRO
// GLOBAL AUTHENTICATION CONTEXT V2.0
// ==========================================

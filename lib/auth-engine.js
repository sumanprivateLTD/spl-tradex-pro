
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED AUTHENTICATION ENGINE
// VERSION 1.0
// ==========================================

import {
  getSupabaseBrowserClient,
  getSupabaseConfigStatus,
} from "@/lib/supabase/client";

// ==========================================
// 01. AUTHENTICATION CONFIGURATION
// ==========================================

export const AUTH_CONFIG = Object.freeze({
  version: 1,

  applicationName: "SPL Tradex Pro",

  minimumPasswordLength: 12,

  maximumPasswordLength: 72,

  maximumEmailLength: 254,

  minimumNameLength: 2,

  maximumNameLength: 80,

  requireEmailVerification: true,

  passwordRecoveryEnabled: true,

  mfaSupported: true,

  defaultRedirect: "/",

  callbackPath: "/auth/callback",

  recoveryPath: "/reset-password",

  verificationPath: "/verify-email",
});

// ==========================================
// 02. AUTHENTICATION STATUS
// ==========================================

export const AUTH_STATUS = Object.freeze({
  INITIALIZING: "initializing",

  AUTHENTICATED: "authenticated",

  UNAUTHENTICATED: "unauthenticated",

  EMAIL_VERIFICATION_REQUIRED:
    "email_verification_required",

  MFA_REQUIRED: "mfa_required",

  PASSWORD_RECOVERY: "password_recovery",

  UNAVAILABLE: "unavailable",
});

// ==========================================
// 03. AUTHENTICATION EVENTS
// ==========================================

export const AUTH_EVENTS = Object.freeze({
  INITIAL_SESSION: "INITIAL_SESSION",

  SIGNED_IN: "SIGNED_IN",

  SIGNED_OUT: "SIGNED_OUT",

  TOKEN_REFRESHED: "TOKEN_REFRESHED",

  USER_UPDATED: "USER_UPDATED",

  PASSWORD_RECOVERY: "PASSWORD_RECOVERY",

  MFA_CHALLENGE_VERIFIED:
    "MFA_CHALLENGE_VERIFIED",
});

// ==========================================
// 04. STANDARD AUTHENTICATION ERROR
// ==========================================

export class AuthenticationError extends Error {
  constructor(code, message, status = 400) {
    super(message);

    this.name = "AuthenticationError";

    this.code = code;

    this.status = status;
  }
}

// ==========================================
// 05. SAFE ERROR MESSAGES
// ==========================================

const AUTH_ERROR_MESSAGES = Object.freeze({
  invalid_credentials:
    "Incorrect email or password.",

  email_not_confirmed:
    "Please verify your email address.",

  user_already_exists:
    "Unable to complete registration. Check your email or try signing in.",

  email_exists:
    "Unable to complete registration. Check your email or try signing in.",

  weak_password:
    "Choose a stronger password.",

  same_password:
    "Choose a different password.",

  over_email_send_rate_limit:
    "Too many email requests. Please try again later.",

  over_request_rate_limit:
    "Too many requests. Please try again later.",

  session_not_found:
    "Your session has expired. Please sign in again.",

  session_expired:
    "Your session has expired. Please sign in again.",

  refresh_token_not_found:
    "Please sign in again.",

  otp_expired:
    "This verification code has expired.",

  otp_disabled:
    "This verification method is unavailable.",

  mfa_verification_failed:
    "Incorrect authentication code.",

  mfa_challenge_expired:
    "Authentication challenge expired. Please try again.",

  reauthentication_needed:
    "Please authenticate again before continuing.",

  signup_disabled:
    "Registration is currently unavailable.",
});

// ==========================================
// 06. ERROR NORMALIZATION
// ==========================================

export function normalizeAuthError(error) {
  if (error instanceof AuthenticationError) {
    return {
      code: error.code,

      message: error.message,

      status: error.status,
    };
  }

  const code =
    typeof error?.code === "string"
      ? error.code
      : "AUTHENTICATION_ERROR";

  const status =
    Number(error?.status) || 400;

  if (status === 429) {
    return {
      code: "RATE_LIMITED",

      message:
        "Too many requests. Please try again later.",

      status: 429,
    };
  }

  if (
    code === "SUPABASE_NOT_CONFIGURED"
  ) {
    return {
      code,

      message:
        "Authentication service is not configured.",

      status: 503,
    };
  }

  if (
    status >= 500 ||
    error?.name === "AuthRetryableFetchError"
  ) {
    return {
      code: "AUTH_SERVICE_UNAVAILABLE",

      message:
        "Authentication service is temporarily unavailable.",

      status: 503,
    };
  }

  return {
    code,

    message:
      AUTH_ERROR_MESSAGES[code] ??
      "Unable to complete authentication. Please try again.",

    status,
  };
}

// ==========================================
// 07. STANDARD OPERATION RESULTS
// ==========================================

function success(data = null) {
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

    error: normalizeAuthError(error),
  };
}

async function executeAuth(operation) {
  try {
    const client =
      getSupabaseBrowserClient();

    const result =
      await operation(client);

    return success(result);

  } catch (error) {
    return failure(error);
  }
}

function throwIfError(error) {
  if (error) {
    throw error;
  }
}

// ==========================================
// 08. EMAIL VALIDATION
// ==========================================

export function normalizeEmail(value) {
  return typeof value === "string"
    ? value.trim().toLowerCase()
    : "";
}

export function validateEmail(value) {
  const email =
    normalizeEmail(value);

  const valid =
    email.length > 0 &&
    email.length <=
      AUTH_CONFIG.maximumEmailLength &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      .test(email);

  return {
    valid,

    value: email,

    error: valid
      ? null
      : "Enter a valid email address.",
  };
}

// ==========================================
// 09. USER NAME VALIDATION
// ==========================================

export function validateFullName(value) {
  const name =
    typeof value === "string"
      ? value.trim().replace(/\s+/g, " ")
      : "";

  const valid =
    name.length >=
      AUTH_CONFIG.minimumNameLength &&
    name.length <=
      AUTH_CONFIG.maximumNameLength &&
    !/[\u0000-\u001f\u007f]/.test(name);

  return {
    valid,

    value: name,

    error: valid
      ? null
      : "Enter a valid full name.",
  };
}

// ==========================================
// 10. PASSWORD STRENGTH ANALYSIS
//
// Local guidance only.
// Not a breached-password database.
// ==========================================

const COMMON_PASSWORDS = new Set([
  "password123",
  "password1234",
  "123456789012",
  "qwerty123456",
  "administrator",
  "iloveyou1234",
  "spltradexpro",
]);

export function analyzePassword(value) {
  const password =
    typeof value === "string"
      ? value
      : "";

  const byteLength =
    new TextEncoder()
      .encode(password)
      .length;

  const checks = {
    minimumLength:
      password.length >=
      AUTH_CONFIG.minimumPasswordLength,

    maximumLength:
      byteLength <=
      AUTH_CONFIG.maximumPasswordLength,

    uppercase:
      /[A-Z]/.test(password),

    lowercase:
      /[a-z]/.test(password),

    number:
      /[0-9]/.test(password),

    specialCharacter:
      /[^A-Za-z0-9\s]/.test(password),

    notCommon:
      !COMMON_PASSWORDS.has(
        password.toLowerCase()
      ),

    noControlCharacters:
      !/[\u0000-\u001f\u007f]/
        .test(password),
  };

  const score =
    [
      checks.minimumLength,

      checks.uppercase,

      checks.lowercase,

      checks.number,

      checks.specialCharacter,
    ].filter(Boolean).length;

  let strength = "weak";

  if (
    checks.minimumLength &&
    score >= 3
  ) {
    strength = "fair";
  }

  if (
    checks.minimumLength &&
    score >= 4
  ) {
    strength = "strong";
  }

  if (
    password.length >= 16 &&
    score === 5
  ) {
    strength = "very_strong";
  }

  const valid =
    checks.minimumLength &&
    checks.maximumLength &&
    checks.notCommon &&
    checks.noControlCharacters;

  if (!valid) {
    strength = "weak";
  }

  return {
    valid,

    score: valid ? score : 0,

    strength,

    checks,

    length: password.length,

    byteLength,
  };
}

// ==========================================
// 11. PASSWORD VALIDATION
// ==========================================

export function validatePassword(value) {
  const analysis =
    analyzePassword(value);

  const errors = [];

  if (!analysis.checks.minimumLength) {
    errors.push(
      `Use at least ${AUTH_CONFIG.minimumPasswordLength} characters.`
    );
  }

  if (!analysis.checks.maximumLength) {
    errors.push(
      "Password exceeds the maximum supported length."
    );
  }

  if (!analysis.checks.notCommon) {
    errors.push(
      "Choose a less common password."
    );
  }

  if (!analysis.checks.noControlCharacters) {
    errors.push(
      "Password contains unsupported characters."
    );
  }

  return {
    valid: errors.length === 0,

    analysis,

    errors,
  };
}

// ==========================================
// 12. PASSWORD CONFIRMATION
// ==========================================

export function validatePasswordConfirmation(
  password,

  confirmation
) {
  const valid =
    typeof password === "string" &&
    password.length > 0 &&
    password === confirmation;

  return {
    valid,

    error: valid
      ? null
      : "Passwords do not match.",
  };
}

// ==========================================
// 13. REGISTRATION FORM VALIDATION
// ==========================================

export function validateRegistrationForm(
  input = {}
) {
  const name =
    validateFullName(input.fullName);

  const email =
    validateEmail(input.email);

  const password =
    validatePassword(input.password);

  const confirmation =
    validatePasswordConfirmation(
      input.password,

      input.confirmPassword
    );

  const errors = {};

  if (!name.valid) {
    errors.fullName = name.error;
  }

  if (!email.valid) {
    errors.email = email.error;
  }

  if (!password.valid) {
    errors.password =
      password.errors.join(" ");
  }

  if (!confirmation.valid) {
    errors.confirmPassword =
      confirmation.error;
  }

  if (input.acceptTerms !== true) {
    errors.acceptTerms =
      "You must accept the terms and privacy policy.";
  }

  return {
    valid:
      Object.keys(errors).length === 0,

    errors,

    normalized: {
      fullName: name.value,

      email: email.value,
    },

    passwordAnalysis:
      password.analysis,
  };
}

// ==========================================
// 14. LOGIN FORM VALIDATION
//
// Existing users may have older passwords.
// Do not enforce new registration password
// rules when signing in.
// ==========================================

export function validateLoginForm(
  input = {}
) {
  const email =
    validateEmail(input.email);

  const errors = {};

  if (!email.valid) {
    errors.email = email.error;
  }

  if (
    typeof input.password !== "string" ||
    input.password.length === 0 ||
    input.password.length > 4096
  ) {
    errors.password =
      "Enter your password.";
  }

  return {
    valid:
      Object.keys(errors).length === 0,

    errors,

    email: email.value,
  };
}

// ==========================================
// 15. SAFE INTERNAL REDIRECT
// ==========================================

export function normalizeAuthRedirect(
  value,

  fallback = "/"
) {
  function validate(input) {
    if (
      typeof input !== "string" ||
      input.length > 2048 ||
      !input.startsWith("/") ||
      input.startsWith("//") ||
      /[\u0000-\u001f\u007f\\]/
        .test(input)
    ) {
      return null;
    }

    try {
      const decoded =
        decodeURIComponent(input);

      if (
        decoded.startsWith("//") ||
        /[\u0000-\u001f\u007f\\]/
          .test(decoded)
      ) {
        return null;
      }

      const origin =
        "https://spl-tradex.invalid";

      const url =
        new URL(input, origin);

      if (url.origin !== origin) {
        return null;
      }

      return (
        url.pathname +
        url.search +
        url.hash
      );

    } catch {
      return null;
    }
  }

  return (
    validate(value) ??
    validate(fallback) ??
    "/"
  );
}

// ==========================================
// 16. TRUSTED APPLICATION ORIGIN
// ==========================================

export function getAuthApplicationOrigin() {
  if (
    typeof window === "undefined"
  ) {
    throw new AuthenticationError(
      "BROWSER_REQUIRED",

      "Browser authentication is required."
    );
  }

  const origin =
    window.location.origin;

  const url = new URL(origin);

  const localDevelopment =
    process.env.NODE_ENV !== "production" &&
    [
      "localhost",
      "127.0.0.1",
      "[::1]",
    ].includes(url.hostname);

  if (
    url.protocol !== "https:" &&
    !localDevelopment
  ) {
    throw new AuthenticationError(
      "INSECURE_ORIGIN",

      "A secure HTTPS connection is required."
    );
  }

  return origin;
}

// ==========================================
// 17. AUTHENTICATION CALLBACK URL
//
// Supabase redirect allowlist must include
// this application's callback URL.
// ==========================================

export function createAuthCallbackUrl({
  next = "/",
} = {}) {
  const url = new URL(
    AUTH_CONFIG.callbackPath,

    getAuthApplicationOrigin()
  );

  url.searchParams.set(
    "next",

    normalizeAuthRedirect(next)
  );

  return url.toString();
}

// ==========================================
// 18. SAFE USER SUMMARY
//
// Do not expose tokens or complete metadata.
// User metadata is not authorization.
// ==========================================

export function createAuthUserSummary(user) {
  if (!user?.id) {
    return null;
  }

  const metadata =
    user.user_metadata ?? {};

  return {
    id: user.id,

    email:
      user.email ?? null,

    fullName:
      typeof metadata.full_name === "string"
        ? metadata.full_name.slice(0, 80)
        : "",

    emailVerified:
      Boolean(
        user.email &&
        user.email_confirmed_at
      ),

    createdAt:
      user.created_at ?? null,

    lastSignInAt:
      user.last_sign_in_at ?? null,

    isAnonymous:
      user.is_anonymous === true,
  };
}

// ==========================================
// 19. SAFE SESSION SUMMARY
//
// This is UI information only.
// Server authorization remains mandatory.
// ==========================================

export function createAuthSessionSummary(
  session
) {
  if (!session?.user?.id) {
    return null;
  }

  return {
    user:
      createAuthUserSummary(
        session.user
      ),

    expiresAt:
      session.expires_at ?? null,

    expiresIn:
      session.expires_in ?? null,

    tokenType:
      session.token_type ?? null,
  };
}

// ==========================================
// 20. USER REGISTRATION
// ==========================================

export async function registerUser(
  input = {}
) {
  const validation =
    validateRegistrationForm(input);

  if (!validation.valid) {
    return {
      ...failure(
        new AuthenticationError(
          "INVALID_REGISTRATION",

          "Please correct the registration form."
        )
      ),

      fieldErrors:
        validation.errors,
    };
  }

  return executeAuth(
    async (client) => {
      const {
        data,
        error,
      } = await client.auth.signUp({
        email:
          validation.normalized.email,

        password:
          input.password,

        options: {
          emailRedirectTo:
            createAuthCallbackUrl({
              next: "/",
            }),

          data: {
            full_name:
              validation.normalized.fullName,
          },

          ...(input.captchaToken
            ? {
                captchaToken:
                  input.captchaToken,
              }
            : {}),
        },
      });

      throwIfError(error);

      return {
        user:
          data.session
            ? createAuthUserSummary(
                data.user
              )
            : null,

        session:
          createAuthSessionSummary(
            data.session
          ),

        requiresEmailVerification:
          !data.session ||
          !data.user?.email_confirmed_at,

        message:
          data.session
            ? "Registration completed."
            : "Check your email for verification instructions.",
      };
    }
  );
}

// ==========================================
// 21. EMAIL AND PASSWORD LOGIN
// ==========================================

export async function loginUser(
  input = {}
) {
  const validation =
    validateLoginForm(input);

  if (!validation.valid) {
    return {
      ...failure(
        new AuthenticationError(
          "INVALID_LOGIN",

          "Please check your login details."
        )
      ),

      fieldErrors:
        validation.errors,
    };
  }

  return executeAuth(
    async (client) => {
      const {
        data,
        error,
      } =
        await client.auth.signInWithPassword({
          email:
            validation.email,

          password:
            input.password,

          ...(input.captchaToken
            ? {
                options: {
                  captchaToken:
                    input.captchaToken,
                },
              }
            : {}),
        });

      throwIfError(error);

      const assurance =
        await getAuthAssuranceLevel();

      return {
        user:
          createAuthUserSummary(
            data.user
          ),

        session:
          createAuthSessionSummary(
            data.session
          ),

        requiresEmailVerification:
          !data.user?.email_confirmed_at,

        assuranceVerified:
          assurance.success,

        requiresMfa:
          assurance.success
            ? assurance.data.requiresMfa
            : null,

        assurance:
          assurance.data,

        message:
          "Authentication request completed.",
      };
    }
  );
}

// ==========================================
// 22. USER LOGOUT
//
// local: current session
// global: all refresh sessions
// others: other refresh sessions
// ==========================================

export async function logoutUser({
  scope = "local",
} = {}) {
  if (
    !["local", "global", "others"]
      .includes(scope)
  ) {
    return failure(
      new AuthenticationError(
        "INVALID_LOGOUT_SCOPE",

        "Invalid logout option."
      )
    );
  }

  return executeAuth(
    async (client) => {
      const { error } =
        await client.auth.signOut({
          scope,
        });

      throwIfError(error);

      return {
        scope,

        signedOut:
          scope !== "others",

        message:
          scope === "others"
            ? "Other refresh sessions have been revoked."
            : "Signed out successfully.",
      };
    }
  );
}

// ==========================================
// 23. VERIFIED CURRENT USER
// ==========================================

export async function getCurrentAuthUser() {
  return executeAuth(
    async (client) => {
      const {
        data,
        error,
      } =
        await client.auth.getUser();

      throwIfError(error);

      if (!data?.user?.id) {
        throw new AuthenticationError(
          "UNAUTHENTICATED",

          "Please sign in to continue.",

          401
        );
      }

      return createAuthUserSummary(
        data.user
      );
    }
  );
}

// ==========================================
// 24. LOCAL SESSION INFORMATION
//
// Never use this function as proof
// of server-side authorization.
// ==========================================

export async function getCurrentAuthSession() {
  return executeAuth(
    async (client) => {
      const {
        data,
        error,
      } =
        await client.auth.getSession();

      throwIfError(error);

      return createAuthSessionSummary(
        data.session
      );
    }
  );
}

// ==========================================
// 25. MANUAL SESSION REFRESH
// ==========================================

export async function refreshAuthSession() {
  return executeAuth(
    async (client) => {
      const {
        data,
        error,
      } =
        await client.auth.refreshSession();

      throwIfError(error);

      return {
        user:
          createAuthUserSummary(
            data.user
          ),

        session:
          createAuthSessionSummary(
            data.session
          ),
      };
    }
  );
}

// ==========================================
// 26. RESEND EMAIL VERIFICATION
// ==========================================

export async function resendVerificationEmail({
  email,

  captchaToken,
} = {}) {
  const validation =
    validateEmail(email);

  if (!validation.valid) {
    return failure(
      new AuthenticationError(
        "INVALID_EMAIL",

        validation.error
      )
    );
  }

  return executeAuth(
    async (client) => {
      const { error } =
        await client.auth.resend({
          type: "signup",

          email:
            validation.value,

          options: {
            emailRedirectTo:
              createAuthCallbackUrl({
                next: "/",
              }),

            ...(captchaToken
              ? { captchaToken }
              : {}),
          },
        });

      throwIfError(error);

      return {
        message:
          "If eligible, verification instructions will be sent to your email.",
      };
    }
  );
}

// ==========================================
// 27. FORGOT PASSWORD
// ==========================================

export async function requestPasswordReset({
  email,

  captchaToken,
} = {}) {
  const validation =
    validateEmail(email);

  if (!validation.valid) {
    return failure(
      new AuthenticationError(
        "INVALID_EMAIL",

        validation.error
      )
    );
  }

  return executeAuth(
    async (client) => {
      const { error } =
        await client.auth.resetPasswordForEmail(
          validation.value,

          {
            redirectTo:
              createAuthCallbackUrl({
                next:
                  AUTH_CONFIG.recoveryPath,
              }),

            ...(captchaToken
              ? { captchaToken }
              : {}),
          }
        );

      throwIfError(error);

      return {
        message:
          "If an eligible account exists, password recovery instructions will be sent.",
      };
    }
  );
}

// ==========================================
// 28. EMAIL VERIFICATION CODE
//
// Email templates must be configured
// to support OTP verification.
// ==========================================

export async function verifyEmailCode({
  email,

  token,
} = {}) {
  const validation =
    validateEmail(email);

  const code =
    String(token ?? "").trim();

  if (
    !validation.valid ||
    !/^\d{6,10}$/.test(code)
  ) {
    return failure(
      new AuthenticationError(
        "INVALID_VERIFICATION_CODE",

        "Enter a valid email and verification code."
      )
    );
  }

  return executeAuth(
    async (client) => {
      const {
        data,
        error,
      } =
        await client.auth.verifyOtp({
          email:
            validation.value,

          token: code,

          type: "signup",
        });

      throwIfError(error);

      return {
        user:
          createAuthUserSummary(
            data.user
          ),

        session:
          createAuthSessionSummary(
            data.session
          ),
      };
    }
  );
}

// ==========================================
// 29. AUTHENTICATED PASSWORD UPDATE
//
// Recovery page must establish a valid
// recovery session through the callback.
//
// A browser flag is not proof of recovery.
// Supabase enforces the actual session.
// ==========================================

export async function updateAuthPassword({
  password,

  confirmPassword,

  nonce,
} = {}) {
  const validation =
    validatePassword(password);

  const confirmation =
    validatePasswordConfirmation(
      password,

      confirmPassword
    );

  if (
    !validation.valid ||
    !confirmation.valid
  ) {
    return failure(
      new AuthenticationError(
        "INVALID_PASSWORD",

        [
          ...validation.errors,

          ...(confirmation.valid
            ? []
            : [confirmation.error]),
        ].join(" ")
      )
    );
  }

  return executeAuth(
    async (client) => {
      const identity =
        await client.auth.getUser();

      throwIfError(identity.error);

      if (!identity.data?.user?.id) {
        throw new AuthenticationError(
          "UNAUTHENTICATED",

          "A valid authenticated session is required.",

          401
        );
      }

      const {
        data,
        error,
      } =
        await client.auth.updateUser({
          password,

          ...(nonce
            ? { nonce }
            : {}),
        });

      throwIfError(error);

      return {
        user:
          createAuthUserSummary(
            data.user
          ),

        message:
          "Password updated successfully.",
      };
    }
  );
}

// ==========================================
// 30. REQUEST REAUTHENTICATION
// ==========================================

export async function requestReauthentication() {
  return executeAuth(
    async (client) => {
      const { error } =
        await client.auth.reauthenticate();

      throwIfError(error);

      return {
        message:
          "Check your email for reauthentication instructions.",
      };
    }
  );
}

// ==========================================
// 31. UPDATE USER DISPLAY NAME
//
// Never allow arbitrary metadata updates
// for roles, balances or permissions.
// ==========================================

export async function updateAuthFullName(
  fullName
) {
  const validation =
    validateFullName(fullName);

  if (!validation.valid) {
    return failure(
      new AuthenticationError(
        "INVALID_FULL_NAME",

        validation.error
      )
    );
  }

  return executeAuth(
    async (client) => {
      const {
        data,
        error,
      } =
        await client.auth.updateUser({
          data: {
            full_name:
              validation.value,
          },
        });

      throwIfError(error);

      return createAuthUserSummary(
        data.user
      );
    }
  );
}

// ==========================================
// 32. REQUEST EMAIL ADDRESS CHANGE
// ==========================================

export async function requestEmailChange(
  email
) {
  const validation =
    validateEmail(email);

  if (!validation.valid) {
    return failure(
      new AuthenticationError(
        "INVALID_EMAIL",

        validation.error
      )
    );
  }

  return executeAuth(
    async (client) => {
      const { error } =
        await client.auth.updateUser(
          {
            email:
              validation.value,
          },

          {
            emailRedirectTo:
              createAuthCallbackUrl({
                next: "/",
              }),
          }
        );

      throwIfError(error);

      return {
        message:
          "Follow the email confirmation instructions to complete the change.",
      };
    }
  );
}

// ==========================================
// 33. MFA ASSURANCE LEVEL
//
// Client-side information for UI.
// Server-side AAL enforcement is required.
// ==========================================

export async function getAuthAssuranceLevel() {
  return executeAuth(
    async (client) => {
      const {
        data,
        error,
      } =
        await client.auth.mfa
          .getAuthenticatorAssuranceLevel();

      throwIfError(error);

      if (!data) {
        throw new AuthenticationError(
          "MFA_STATUS_UNAVAILABLE",

          "Authentication assurance is unavailable.",

          503
        );
      }

      return {
        currentLevel:
          data.currentLevel ?? null,

        nextLevel:
          data.nextLevel ?? null,

        requiresMfa:
          data.currentLevel !== "aal2" &&
          data.nextLevel === "aal2",

        mfaVerified:
          data.currentLevel === "aal2",
      };
    }
  );
}

// ==========================================
// 34. LIST MFA FACTORS
// ==========================================

export async function listAuthMfaFactors() {
  return executeAuth(
    async (client) => {
      const {
        data,
        error,
      } =
        await client.auth.mfa.listFactors();

      throwIfError(error);

      const factors =
        Array.isArray(data?.all)
          ? data.all
          : [];

      return factors.map((factor) => ({
        id: factor.id,

        friendlyName:
          factor.friendly_name ??
          "Authenticator",

        factorType:
          factor.factor_type,

        status:
          factor.status,

        createdAt:
          factor.created_at ?? null,
      }));
    }
  );
}

// ==========================================
// 35. CREATE MFA CHALLENGE
// ==========================================

export async function createMfaChallenge(
  factorId
) {
  if (
    typeof factorId !== "string" ||
    !factorId.trim()
  ) {
    return failure(
      new AuthenticationError(
        "INVALID_MFA_FACTOR",

        "Select an authentication factor."
      )
    );
  }

  return executeAuth(
    async (client) => {
      const {
        data,
        error,
      } =
        await client.auth.mfa.challenge({
          factorId,
        });

      throwIfError(error);

      return {
        factorId,

        challengeId:
          data.id,

        expiresAt:
          data.expires_at ?? null,
      };
    }
  );
}

// ==========================================
// 36. VERIFY TOTP MFA CHALLENGE
// ==========================================

export async function verifyMfaChallenge({
  factorId,

  challengeId,

  code,
} = {}) {
  const token =
    String(code ?? "").trim();

  if (
    typeof factorId !== "string" ||
    !factorId.trim() ||
    typeof challengeId !== "string" ||
    !challengeId.trim() ||
    !/^\d{6}$/.test(token)
  ) {
    return failure(
      new AuthenticationError(
        "INVALID_MFA_CODE",

        "Enter a valid six-digit authentication code."
      )
    );
  }

  return executeAuth(
    async (client) => {
      const { error } =
        await client.auth.mfa.verify({
          factorId,

          challengeId,

          code: token,
        });

      throwIfError(error);

      const {
        data,
        error: assuranceError,
      } =
        await client.auth.mfa
          .getAuthenticatorAssuranceLevel();

      throwIfError(assuranceError);

      if (
        data?.currentLevel !== "aal2"
      ) {
        throw new AuthenticationError(
          "MFA_ASSURANCE_REQUIRED",

          "Additional authentication could not be confirmed.",

          403
        );
      }

      return {
        verified: true,

        currentLevel: "aal2",

        message:
          "Additional authentication completed.",
      };
    }
  );
}

// ==========================================
// 37. AUTHENTICATION EVENT SUBSCRIPTION
//
// Keep callbacks synchronous.
// Schedule additional Supabase requests
// outside the auth event callback.
// ==========================================

export function subscribeToAuthEvents(
  listener
) {
  if (
    typeof listener !== "function"
  ) {
    throw new AuthenticationError(
      "INVALID_AUTH_LISTENER",

      "A valid authentication listener is required."
    );
  }

  const client =
    getSupabaseBrowserClient();

  const { data } =
    client.auth.onAuthStateChange(
      (event, session) => {
        listener({
          event,

          user:
            createAuthUserSummary(
              session?.user
            ),

          session:
            createAuthSessionSummary(
              session
            ),

          recovery:
            event ===
            AUTH_EVENTS.PASSWORD_RECOVERY,
        });
      }
    );

  return () => {
    data.subscription.unsubscribe();
  };
}

// ==========================================
// 38. AUTHENTICATION ENGINE STATUS
// ==========================================

export function getAuthEngineStatus() {
  const config =
    getSupabaseConfigStatus();

  return {
    version:
      AUTH_CONFIG.version,

    configured:
      config.configured,

    provider: "supabase",

    passwordAuthentication: true,

    registrationSupported: true,

    emailVerificationSupported: true,

    passwordRecoverySupported: true,

    sessionRefreshSupported: true,

    mfaChallengeSupported: true,

    mfaEnrollmentImplemented: false,

    callbackRouteVerified: false,

    backendConnectionVerified: false,

    serverAuthorizationVerified: false,

    databaseAuthorizationVerified: false,

    errors:
      config.errors,
  };
}

// ==========================================
// 39. GLOBAL AUTHENTICATION INTERFACE
// ==========================================

export const authEngine =
  Object.freeze({
    register: registerUser,

    login: loginUser,

    logout: logoutUser,

    getUser: getCurrentAuthUser,

    getSession: getCurrentAuthSession,

    refreshSession: refreshAuthSession,

    resendVerification:
      resendVerificationEmail,

    verifyEmailCode,

    requestPasswordReset,

    updatePassword:
      updateAuthPassword,

    requestReauthentication,

    updateFullName:
      updateAuthFullName,

    requestEmailChange,

    getAssuranceLevel:
      getAuthAssuranceLevel,

    listMfaFactors:
      listAuthMfaFactors,

    createMfaChallenge,

    verifyMfaChallenge,

    subscribe:
      subscribeToAuthEvents,

    validateEmail,

    validateFullName,

    validatePassword,

    analyzePassword,

    validatePasswordConfirmation,

    validateRegistrationForm,

    validateLoginForm,

    normalizeRedirect:
      normalizeAuthRedirect,

    getStatus:
      getAuthEngineStatus,
  });

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED AUTHENTICATION ENGINE V1
// ==========================================

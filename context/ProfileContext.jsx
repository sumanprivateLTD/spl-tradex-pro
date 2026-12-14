
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL PROFILE CONTEXT
// VERSION 1.0
// ==========================================

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

import {
  profileEngine,
  PROFILE_CONFIG,
  PROFILE_STATUS,
  ACCOUNT_STATUS,
  KYC_STATUS,
  normalizeProfileError,
} from "@/lib/profile-engine";

// ==========================================
// 01. GLOBAL PROFILE CONFIGURATION
// ==========================================

export const PROFILE_CONTEXT_CONFIG =
  Object.freeze({
    version: 1,

    provider: "supabase",

    automaticProfileLoading: true,

    clearDraftsOnAccountChange: true,

    clearAvatarOnPrivacyMode: true,

    persistPersonalDrafts: false,

    persistAvatarPreview: false,

    accountPreferenceSyncEnabled: false,

    databaseIntegrationEnabled: false,

    avatarStorageEnabled: false,

    kycIntegrationEnabled: false,

    accountDeletionEnabled: false,

    realFinancialOperationsEnabled: false,
  });

// ==========================================
// 02. GLOBAL PROFILE CONTEXT
// ==========================================

const ProfileContext =
  createContext(null);

// ==========================================
// 03. DEFAULT PERSONAL INFORMATION FORM
// ==========================================

const EMPTY_PERSONAL_FORM =
  Object.freeze({
    fullName: "",

    username: "",

    bio: "",

    phone: "",

    country: "",

    timezone: "UTC",
  });

// ==========================================
// 04. STANDARD PROFILE RESPONSES
// ==========================================

function success(data) {
  return {
    success: true,

    data,

    error: null,
  };
}

function failure(
  code,
  message,
  status = 400,
  fields = null
) {
  return {
    success: false,

    data: null,

    error: {
      code,

      message,

      status,

      ...(fields
        ? { fields }
        : {}),
    },
  };
}

// ==========================================
// 05. PERSONAL INFORMATION FORM BUILDER
// ==========================================

function createPersonalForm(profile) {
  if (!profile) {
    return {
      ...EMPTY_PERSONAL_FORM,
    };
  }

  return {
    fullName:
      profile.fullName ?? "",

    username:
      profile.username ?? "",

    bio:
      profile.bio ?? "",

    phone:
      profile.phone ?? "",

    country:
      profile.country ?? "",

    timezone:
      profile.timezone ?? "UTC",
  };
}

// ==========================================
// 06. PERSONAL FORM CHANGE DETECTION
// ==========================================

function getChangedFields(
  current,
  original
) {
  const changed = {};

  for (
    const field of
    Object.keys(EMPTY_PERSONAL_FORM)
  ) {
    if (
      current[field] !==
      original[field]
    ) {
      changed[field] =
        current[field];
    }
  }

  return changed;
}

// ==========================================
// 07. ACCOUNT PREFERENCE BUILDER
// ==========================================

function createPreferenceForm(
  preferences,
  timezone = "UTC"
) {
  return {
    currency:
      preferences.currency ??
      PROFILE_CONFIG.defaultCurrency,

    language:
      preferences.language ??
      PROFILE_CONFIG.defaultLanguage,

    theme:
      preferences.theme ??
      PROFILE_CONFIG.defaultTheme,

    timezone,
  };
}

// ==========================================
// 08. GLOBAL PROFILE PROVIDER
// ==========================================

export function ProfileProvider({
  children,
}) {
  const auth = useAuth();

  const app =
    useAppPreferences();

  const privacyMode =
    app.preferences.privacyMode === true;

  const ownerId =
    auth.canAccessAccount &&
    auth.hasVerifiedIdentity
      ? auth.userId
      : null;

  // ========================================
  // 09. PROFILE STATE
  // ========================================

  const [profileState, setProfileState] =
    useState(null);

  const [loading, setLoading] =
    useState(false);

  const [refreshing, setRefreshing] =
    useState(false);

  const [operation, setOperation] =
    useState(null);

  const [errorState, setErrorState] =
    useState(null);

  const [lastLoadedAt, setLastLoadedAt] =
    useState(null);

  // ========================================
  // 10. PERSONAL INFORMATION STATE
  // ========================================

  const [personalFormState, setPersonalFormState] =
    useState(null);

  const [fieldErrors, setFieldErrors] =
    useState({});

  const [editingPersonal, setEditingPersonal] =
    useState(false);

  // ========================================
  // 11. PREFERENCE STATE
  // ========================================

  const [timezoneState, setTimezoneState] =
    useState(null);

  // ========================================
  // 12. AVATAR MANAGEMENT STATE
  // ========================================

  const [avatarState, setAvatarState] =
    useState(null);

  const [avatarLoading, setAvatarLoading] =
    useState(false);

  const [avatarError, setAvatarError] =
    useState(null);

  // ========================================
  // 13. INTERNAL REFERENCES
  // ========================================

  const mountedRef =
    useRef(false);

  const authRef =
    useRef(auth);

  const appRef =
    useRef(app);

  const ownerRef =
    useRef(ownerId);

  const privacyRef =
    useRef(privacyMode);

  const generationRef =
    useRef(0);

  const refreshSequenceRef =
    useRef(0);

  const avatarSequenceRef =
    useRef(0);

  const operationRef =
    useRef(null);

  const avatarRef =
    useRef(null);

  // ========================================
  // 14. AVATAR RESOURCE CLEANUP
  // ========================================

  const releaseAvatar =
    useCallback(() => {
      avatarSequenceRef.current += 1;

      avatarRef.current?.revoke?.();

      avatarRef.current = null;
    }, []);

  // ========================================
  // 15. PROVIDER LIFECYCLE
  // ========================================

  useLayoutEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      generationRef.current += 1;

      refreshSequenceRef.current += 1;

      operationRef.current = null;

      releaseAvatar();
    };
  }, [releaseAvatar]);

  // ========================================
  // 16. AUTHENTICATION SYNCHRONIZATION
  // ========================================

  useLayoutEffect(() => {
    authRef.current = auth;

    appRef.current = app;

    privacyRef.current = privacyMode;

  }, [
    auth,
    app,
    privacyMode,
  ]);

  // ========================================
  // 17. ACCOUNT ISOLATION
  //
  // Prevent previous account drafts and
  // asynchronous results from appearing
  // in another user's profile.
  // ========================================

  useLayoutEffect(() => {
    ownerRef.current = ownerId;

    generationRef.current += 1;

    refreshSequenceRef.current += 1;

    releaseAvatar();

    operationRef.current = null;

    setProfileState(null);

    setPersonalFormState(null);

    setTimezoneState(null);

    setAvatarState(null);

    setAvatarLoading(false);

    setAvatarError(null);

    setFieldErrors({});

    setEditingPersonal(false);

    setLoading(false);

    setRefreshing(false);

    setOperation(null);

    setErrorState(null);

    setLastLoadedAt(null);

  }, [
    ownerId,
    releaseAvatar,
  ]);

  // ========================================
  // 18. PRIVACY MODE PROTECTION
  //
  // Remove temporary personal drafts
  // and avatar previews when enabled.
  // ========================================

  useLayoutEffect(() => {
    if (!privacyMode) {
      return;
    }

    releaseAvatar();

    setAvatarState(null);

    setAvatarLoading(false);

    setAvatarError(null);

    setPersonalFormState(null);

    setFieldErrors({});

    setEditingPersonal(false);

    setErrorState(null);

  }, [
    privacyMode,
    releaseAvatar,
  ]);

  // ========================================
  // 19. CURRENT ACCOUNT VALIDATION
  // ========================================

  const isCurrentAccount =
    useCallback(
      (owner, generation) =>
        mountedRef.current &&
        Boolean(owner) &&
        ownerRef.current === owner &&
        generationRef.current ===
          generation &&
        authRef.current
          .canAccessAccount === true &&
        authRef.current.userId === owner,
      []
    );

  // ========================================
  // 20. GLOBAL ERROR MANAGEMENT
  // ========================================

  const clearError =
    useCallback(() => {
      setErrorState(null);

      setFieldErrors({});

      setAvatarError(null);
    }, []);

  const recordError =
    useCallback((error) => {
      if (
        !mountedRef.current ||
        !ownerRef.current ||
        privacyRef.current
      ) {
        return;
      }

      setErrorState({
        ownerId:
          ownerRef.current,

        error,
      });
    }, []);

  // ========================================
  // 21. PROFILE REFRESH ENGINE
  // ========================================

  const refreshProfile =
    useCallback(
      async ({
        silent = false,
      } = {}) => {
        const owner =
          ownerRef.current;

        const generation =
          generationRef.current;

        if (
          !isCurrentAccount(
            owner,
            generation
          )
        ) {
          return failure(
            "PROFILE_ACCESS_REQUIRED",

            "Sign in and complete account verification.",

            401
          );
        }

        const sequence =
          ++refreshSequenceRef.current;

        if (!silent) {
          setLoading(true);
        }

        setRefreshing(true);

        const isCurrent = () =>
          isCurrentAccount(
            owner,
            generation
          ) &&
          sequence ===
            refreshSequenceRef.current;

        try {
          const result =
            await profileEngine
              .getProfile();

          if (!isCurrent()) {
            return failure(
              "PROFILE_REQUEST_CANCELLED",

              "The profile request is no longer active.",

              409
            );
          }

          if (!result.success) {
            setProfileState(null);

            recordError(result.error);

            return result;
          }

          if (
            result.data?.id !== owner
          ) {
            setProfileState(null);

            const response =
              failure(
                "PROFILE_IDENTITY_MISMATCH",

                "Profile identity could not be confirmed.",

                403
              );

            recordError(
              response.error
            );

            return response;
          }

          setProfileState({
            ownerId: owner,

            data: result.data,
          });

          setLastLoadedAt(
            Date.now()
          );

          setErrorState(null);

          return success({
            profile:
              profileEngine.getDisplay(
                result.data,
                {
                  privacyMode:
                    privacyRef.current,
                }
              ),

            databaseSynced: false,
          });

        } catch (profileError) {
          if (!isCurrent()) {
            return failure(
              "PROFILE_REQUEST_CANCELLED",

              "Profile loading was cancelled.",

              409
            );
          }

          const error =
            normalizeProfileError(
              profileError
            );

          setProfileState(null);

          recordError(error);

          return {
            success: false,

            data: null,

            error,
          };

        } finally {
          if (isCurrent()) {
            setLoading(false);

            setRefreshing(false);
          }
        }
      },
      [
        isCurrentAccount,
        recordError,
      ]
    );

  // ========================================
  // 22. AUTOMATIC PROFILE LOADING
  // ========================================

  useEffect(() => {
    if (
      !auth.ready ||
      !ownerId
    ) {
      return;
    }

    void refreshProfile({
      silent: true,
    });

  }, [
    auth.ready,
    ownerId,
    auth.user?.fullName,
    auth.user?.email,
    auth.user?.emailVerified,
    refreshProfile,
  ]);

  // ========================================
  // 23. VERIFIED PROFILE DERIVATION
  // ========================================

  const profile = useMemo(() => {
    if (
      !ownerId ||
      profileState?.ownerId !==
        ownerId
    ) {
      return null;
    }

    return {
      ...profileState.data,

      currency:
        app.preferences.currency,

      language:
        app.preferences.language,

      theme:
        app.preferences.theme,

      timezone:
        timezoneState?.ownerId ===
          ownerId
          ? timezoneState.value
          : profileState.data.timezone,
    };

  }, [
    ownerId,
    profileState,
    app.preferences.currency,
    app.preferences.language,
    app.preferences.theme,
    timezoneState,
  ]);

  // ========================================
  // 24. PRIVACY-SAFE PROFILE DISPLAY
  // ========================================

  const displayProfile =
    useMemo(
      () =>
        profileEngine.getDisplay(
          profile,
          { privacyMode }
        ),
      [
        profile,
        privacyMode,
      ]
    );

  // ========================================
  // 25. PERSONAL FORM DERIVATION
  // ========================================

  const originalPersonalForm =
    useMemo(
      () => createPersonalForm(profile),
      [profile]
    );

  const personalForm =
    privacyMode || !ownerId
      ? {
          ...EMPTY_PERSONAL_FORM,
        }
      : personalFormState?.ownerId ===
          ownerId
        ? personalFormState.data
        : originalPersonalForm;

  const changedFields =
    useMemo(
      () =>
        privacyMode || !profile
          ? {}
          : getChangedFields(
              personalForm,
              originalPersonalForm
            ),
      [
        privacyMode,
        profile,
        personalForm,
        originalPersonalForm,
      ]
    );

  const hasPersonalChanges =
    Object.keys(changedFields)
      .length > 0;

  // ========================================
  // 26. START PERSONAL INFORMATION EDIT
  // ========================================

  const startPersonalEdit =
    useCallback(() => {
      if (
        !ownerId ||
        !profile ||
        privacyMode ||
        operationRef.current
      ) {
        return false;
      }

      setPersonalFormState({
        ownerId,

        data:
          createPersonalForm(profile),
      });

      setFieldErrors({});

      setEditingPersonal(true);

      return true;

    }, [
      ownerId,
      profile,
      privacyMode,
    ]);

  // ========================================
  // 27. UPDATE PERSONAL INFORMATION FORM
  // ========================================

  const updatePersonalForm =
    useCallback(
      (patch = {}) => {
        if (
          !ownerId ||
          !profile ||
          privacyMode ||
          operationRef.current ||
          !patch ||
          typeof patch !== "object"
        ) {
          return false;
        }

        const safePatch = {};

        for (
          const field of
          Object.keys(
            EMPTY_PERSONAL_FORM
          )
        ) {
          if (
            typeof patch[field] ===
            "string"
          ) {
            safePatch[field] =
              patch[field].slice(
                0,
                1000
              );
          }
        }

        setPersonalFormState(
          (previous) => ({
            ownerId,

            data: {
              ...(
                previous?.ownerId ===
                  ownerId
                  ? previous.data
                  : createPersonalForm(
                      profile
                    )
              ),

              ...safePatch,
            },
          })
        );

        setFieldErrors(
          (previous) => {
            const next = {
              ...previous,
            };

            for (
              const field of
              Object.keys(safePatch)
            ) {
              delete next[field];
            }

            return next;
          }
        );

        return true;

      }, [
        ownerId,
        profile,
        privacyMode,
      ]);

  // ========================================
  // 28. INDIVIDUAL FIELD SETTER
  // ========================================

  const setPersonalField =
    useCallback(
      (field, value) => {
        if (
          !Object.prototype
            .hasOwnProperty.call(
              EMPTY_PERSONAL_FORM,
              field
            )
        ) {
          return false;
        }

        return updatePersonalForm({
          [field]: value,
        });
      },
      [updatePersonalForm]
    );

  // ========================================
  // 29. RESET PERSONAL INFORMATION FORM
  // ========================================

  const resetPersonalForm =
    useCallback(() => {
      if (operationRef.current) {
        return false;
      }

      setPersonalFormState(null);

      setFieldErrors({});

      setEditingPersonal(false);

      return true;
    }, []);

  // ========================================
  // 30. PERSONAL INFORMATION VALIDATION
  // ========================================

  const validatePersonalForm =
    useCallback(() => {
      if (
        !ownerId ||
        !profile ||
        privacyMode
      ) {
        return {
          valid: false,

          data: {},

          errors: {
            profile:
              "Profile editing is unavailable.",
          },
        };
      }

      const result =
        profileEngine
          .validatePersonalInformation(
            changedFields
          );

      setFieldErrors(
        result.errors
      );

      return result;

    }, [
      ownerId,
      profile,
      privacyMode,
      changedFields,
    ]);

  // ========================================
  // 31. PREPARE PERSONAL UPDATE
  //
  // Draft validation only.
  // Unsupported database fields are
  // never silently reported as saved.
  // ========================================

  const preparePersonalUpdate =
    useCallback(() => {
      if (
        !ownerId ||
        !profile ||
        privacyMode
      ) {
        return failure(
          "PROFILE_EDIT_UNAVAILABLE",

          "Profile editing is unavailable.",

          403
        );
      }

      const result =
        profileEngine.prepareUpdate(
          changedFields
        );

      if (!result.success) {
        setFieldErrors(
          result.error?.fields ??
          {}
        );

        recordError(
          result.error
        );
      }

      return result;

    }, [
      ownerId,
      profile,
      privacyMode,
      changedFields,
      recordError,
    ]);

  // ========================================
  // 32. SAVE PERSONAL INFORMATION
  //
  // Only display name can currently be
  // persisted through Supabase Auth.
  //
  // Other personal information fields
  // require the upcoming profile table.
  // ========================================

  const savePersonalInformation =
    useCallback(async () => {
      const owner =
        ownerRef.current;

      const generation =
        generationRef.current;

      if (
        !isCurrentAccount(
          owner,
          generation
        ) ||
        privacyRef.current
      ) {
        return failure(
          "PROFILE_ACCESS_REQUIRED",

          "Profile editing is unavailable.",

          403
        );
      }

      if (operationRef.current) {
        return failure(
          "PROFILE_OPERATION_BUSY",

          "Another profile operation is running.",

          409
        );
      }

      if (!profile) {
        return failure(
          "PROFILE_NOT_LOADED",

          "Load your profile before saving.",

          409
        );
      }

      const validation =
        profileEngine.prepareUpdate(
          changedFields
        );

      if (!validation.success) {
        setFieldErrors(
          validation.error?.fields ??
          {}
        );

        recordError(
          validation.error
        );

        return validation;
      }

      const fields =
        validation.data.fields;

      const fieldNames =
        Object.keys(fields);

      if (!fieldNames.length) {
        return success({
          changed: false,

          persisted: false,

          message:
            "No changes to save.",
        });
      }

      const unsupported =
        fieldNames.filter(
          (field) =>
            field !== "fullName"
        );

      if (unsupported.length) {
        const errors =
          Object.fromEntries(
            unsupported.map(
              (field) => [
                field,

                "Database storage is not available yet.",
              ]
            )
          );

        setFieldErrors(errors);

        const result =
          failure(
            "PROFILE_DATABASE_NOT_READY",

            "Only your display name can currently be saved.",

            503,

            errors
          );

        recordError(result.error);

        return result;
      }

      const token = {};

      operationRef.current = token;

      setOperation("save_profile");

      setErrorState(null);

      try {
        // Reuse the existing authentication
        // context operation and its guards.
        // Do not duplicate success feedback.

        const result =
          await authRef.current
            .updateFullName({
              fullName:
                fields.fullName,
            });

        if (
          !isCurrentAccount(
            owner,
            generation
          )
        ) {
          return failure(
            "PROFILE_ACCOUNT_CHANGED",

            "Account changed during the update. Refresh your profile to confirm the result.",

            409
          );
        }

        if (!result.success) {
          recordError(result.error);

          return result;
        }

        const refreshed =
          await refreshProfile({
            silent: true,
          });

        if (
          !isCurrentAccount(
            owner,
            generation
          )
        ) {
          return failure(
            "PROFILE_ACCOUNT_CHANGED",

            "Account changed during profile refresh.",

            409
          );
        }

        if (!refreshed.success) {
          const response =
            failure(
              "PROFILE_REFRESH_REQUIRED",

              "The update was submitted. Refresh your profile to confirm the saved name.",

              409
            );

          recordError(
            response.error
          );

          return response;
        }

        // Independently confirm the saved
        // display name from the refreshed
        // authenticated profile.

        const confirmed =
          await profileEngine
            .getProfile();

        if (
          !isCurrentAccount(
            owner,
            generation
          ) ||
          !confirmed.success ||
          confirmed.data?.id !== owner ||
          confirmed.data.fullName !==
            fields.fullName
        ) {
          const response =
            failure(
              "PROFILE_UPDATE_UNCONFIRMED",

              "Unable to confirm the saved display name. Please refresh.",

              409
            );

          recordError(
            response.error
          );

          return response;
        }

        setPersonalFormState(null);

        setFieldErrors({});

        setEditingPersonal(false);

        return success({
          changed: true,

          persisted: true,

          savedFields: [
            "fullName",
          ],

          source:
            "supabase_auth",

          databaseSynced: false,
        });

      } catch (profileError) {
        const error =
          normalizeProfileError(
            profileError
          );

        if (
          isCurrentAccount(
            owner,
            generation
          )
        ) {
          recordError(error);
        }

        return {
          success: false,

          data: null,

          error,
        };

      } finally {
        if (
          operationRef.current ===
          token
        ) {
          operationRef.current = null;

          if (mountedRef.current) {
            setOperation(null);
          }
        }
      }
    }, [
      profile,
      changedFields,
      isCurrentAccount,
      recordError,
      refreshProfile,
    ]);

  // ========================================
  // 33. DIRECT DISPLAY NAME UPDATE
  // ========================================

  const updateFullName =
    useCallback(
      async (fullName) => {
        const owner =
          ownerRef.current;

        const generation =
          generationRef.current;

        if (
          !isCurrentAccount(
            owner,
            generation
          ) ||
          privacyRef.current
        ) {
          return failure(
            "PROFILE_ACCESS_REQUIRED",

            "Profile editing is unavailable.",

            403
          );
        }

        if (operationRef.current) {
          return failure(
            "PROFILE_OPERATION_BUSY",

            "Another profile operation is running.",

            409
          );
        }

        const validation =
          profileEngine.validateName(
            fullName
          );

        if (!validation.valid) {
          return failure(
            "INVALID_PROFILE_NAME",

            validation.error ??
            validation.message ??
            "Enter a valid name."
          );
        }

        const token = {};

        operationRef.current = token;

        setOperation("update_name");

        try {
          const result =
            await authRef.current
              .updateFullName({
                fullName:
                  validation.value ??
                  fullName,
              });

          if (
            !isCurrentAccount(
              owner,
              generation
            )
          ) {
            return failure(
              "PROFILE_ACCOUNT_CHANGED",

              "Account changed during the update.",

              409
            );
          }

          if (!result.success) {
            recordError(result.error);

            return result;
          }

          return await refreshProfile({
            silent: true,
          });

        } catch (profileError) {
          const error =
            normalizeProfileError(
              profileError
            );

          if (
            isCurrentAccount(
              owner,
              generation
            )
          ) {
            recordError(error);
          }

          return {
            success: false,

            data: null,

            error,
          };

        } finally {
          if (
            operationRef.current ===
            token
          ) {
            operationRef.current = null;

            if (mountedRef.current) {
              setOperation(null);
            }
          }
        }
      },
      [
        isCurrentAccount,
        recordError,
        refreshProfile,
      ]
    );

  // ========================================
  // 34. GLOBAL ACCOUNT PREFERENCES
  //
  // Theme, currency and language remain
  // device-level AppPreferences settings.
  //
  // Timezone is account-scoped memory.
  // No server preference synchronization.
  // ========================================

  const preferenceForm =
    useMemo(
      () =>
        createPreferenceForm(
          app.preferences,

          profile?.timezone ??
          "UTC"
        ),
      [
        app.preferences,
        profile?.timezone,
      ]
    );

  const updateProfilePreferences =
    useCallback(
      (patch = {}) => {
        const owner =
          ownerRef.current;

        const generation =
          generationRef.current;

        if (
          !isCurrentAccount(
            owner,
            generation
          )
        ) {
          return failure(
            "PROFILE_ACCESS_REQUIRED",

            "Sign in to manage account preferences.",

            401
          );
        }

        const result =
          profileEngine
            .preparePreferenceUpdate(
              patch
            );

        if (!result.success) {
          recordError(result.error);

          return result;
        }

        const {
          timezone,
          ...devicePreferences
        } = result.data.preferences;

        if (
          Object.keys(
            devicePreferences
          ).length
        ) {
          appRef.current
            .updatePreferences(
              devicePreferences
            );
        }

        if (timezone) {
          setTimezoneState({
            ownerId: owner,

            value: timezone,
          });
        }

        return success({
          preferences:
            result.data.preferences,

          appliedLocally: true,

          accountSynced: false,

          timezonePersistent: false,
        });
      },
      [
        isCurrentAccount,
        recordError,
      ]
    );

  // ========================================
  // 35. INDIVIDUAL PREFERENCE SETTERS
  // ========================================

  const setProfileCurrency =
    useCallback(
      (currency) =>
        updateProfilePreferences({
          currency,
        }),
      [updateProfilePreferences]
    );

  const setProfileLanguage =
    useCallback(
      (language) =>
        updateProfilePreferences({
          language,
        }),
      [updateProfilePreferences]
    );

  const setProfileTheme =
    useCallback(
      (theme) =>
        updateProfilePreferences({
          theme,
        }),
      [updateProfilePreferences]
    );

  const setProfileTimezone =
    useCallback(
      (timezone) =>
        updateProfilePreferences({
          timezone,
        }),
      [updateProfilePreferences]
    );

  const useBrowserTimezone =
    useCallback(
      () =>
        setProfileTimezone(
          profileEngine
            .getBrowserTimezone()
        ),
      [setProfileTimezone]
    );

  // ========================================
  // 36. AVATAR PREVIEW MANAGEMENT
  //
  // Local temporary preview only.
  // No upload or permanent storage.
  // ========================================

  const clearAvatarPreview =
    useCallback(() => {
      releaseAvatar();

      setAvatarState(null);

      setAvatarLoading(false);

      setAvatarError(null);
    }, [releaseAvatar]);

  const selectAvatar =
    useCallback(
      async (file) => {
        const owner =
          ownerRef.current;

        const generation =
          generationRef.current;

        if (
          !isCurrentAccount(
            owner,
            generation
          ) ||
          privacyRef.current
        ) {
          return failure(
            "AVATAR_ACCESS_REQUIRED",

            "Avatar editing is unavailable.",

            403
          );
        }

        clearAvatarPreview();

        const sequence =
          ++avatarSequenceRef.current;

        setAvatarLoading(true);

        const isCurrent = () =>
          isCurrentAccount(
            owner,
            generation
          ) &&
          sequence ===
            avatarSequenceRef.current &&
          !privacyRef.current;

        try {
          const result =
            await profileEngine
              .createAvatarPreview(
                file
              );

          if (!isCurrent()) {
            result.data?.revoke?.();

            return failure(
              "AVATAR_PREVIEW_CANCELLED",

              "Avatar preview was cancelled.",

              409
            );
          }

          if (!result.success) {
            setAvatarError(
              result.error
            );

            return result;
          }

          avatarRef.current =
            result.data;

          const preview = {
            ownerId: owner,

            url:
              result.data.url,

            width:
              result.data.width,

            height:
              result.data.height,

            size:
              result.data.size,

            type:
              result.data.type,

            temporary: true,

            uploaded: false,
          };

          setAvatarState(preview);

          return success({
            previewReady: true,

            width: preview.width,

            height: preview.height,

            size: preview.size,

            uploaded: false,
          });

        } catch (profileError) {
          if (!isCurrent()) {
            return failure(
              "AVATAR_PREVIEW_CANCELLED",

              "Avatar preview was cancelled.",

              409
            );
          }

          const error =
            normalizeProfileError(
              profileError
            );

          setAvatarError(error);

          return {
            success: false,

            data: null,

            error,
          };

        } finally {
          if (isCurrent()) {
            setAvatarLoading(false);
          }
        }
      },
      [
        isCurrentAccount,
        clearAvatarPreview,
      ]
    );

  // ========================================
  // 37. PAGE EXIT RESOURCE CLEANUP
  // ========================================

  useEffect(() => {
    const handlePageHide = () => {
      clearAvatarPreview();

      setPersonalFormState(null);

      setFieldErrors({});

      setEditingPersonal(false);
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
  }, [clearAvatarPreview]);

  // ========================================
  // 38. PRIVACY-SAFE AVATAR DISPLAY
  // ========================================

  const avatarPreview =
    !privacyMode &&
    ownerId &&
    avatarState?.ownerId === ownerId
      ? {
          url: avatarState.url,

          width: avatarState.width,

          height: avatarState.height,

          size: avatarState.size,

          type: avatarState.type,

          temporary: true,

          uploaded: false,
        }
      : null;

  const avatarUrl =
    privacyMode
      ? null
      : avatarPreview?.url ??
        displayProfile?.avatarUrl ??
        null;

  // ========================================
  // 39. FUTURE DATABASE OPERATIONS
  //
  // Explicitly unavailable until database
  // migrations and RLS are implemented.
  // ========================================

  const synchronizeProfile =
    useCallback(
      () =>
        profileEngine.synchronize(),
      []
    );

  const saveDatabaseProfile =
    useCallback(
      () =>
        profileEngine
          .updateDatabaseProfile(),
      []
    );

  const checkUsernameAvailability =
    useCallback(
      async (username) => {
        const validation =
          profileEngine
            .validateUsername(
              username
            );

        if (!validation.valid) {
          return failure(
            "INVALID_USERNAME",

            validation.error
          );
        }

        return profileEngine
          .checkUsernameAvailability();
      },
      []
    );

  // ========================================
  // 40. FUTURE AVATAR STORAGE OPERATIONS
  // ========================================

  const uploadAvatar =
    useCallback(
      async () =>
        failure(
          "AVATAR_STORAGE_NOT_READY",

          "Secure avatar storage is not available yet.",

          503
        ),
      []
    );

  const removeAvatar =
    useCallback(
      () =>
        profileEngine.removeAvatar(),
      []
    );

  // ========================================
  // 41. KYC VERIFICATION FOUNDATION
  //
  // Do not accept identity documents
  // until secure KYC services are ready.
  // ========================================

  const kyc = useMemo(
    () => ({
      status:
        KYC_STATUS.NOT_AVAILABLE,

      verified: false,

      providerConnected: false,

      verificationAvailable: false,

      documentUploadEnabled: false,

      details:
        profileEngine
          .getKycStatusDetails(
            KYC_STATUS.NOT_AVAILABLE
          ),
    }),
    []
  );

  const refreshKycStatus =
    useCallback(
      () =>
        profileEngine.getKycStatus(),
      []
    );

  const startKycVerification =
    useCallback(
      () =>
        profileEngine.startKyc(),
      []
    );

  // ========================================
  // 42. ACCOUNT DELETION FOUNDATION
  // ========================================

  const requestAccountDeletion =
    useCallback(
      () =>
        profileEngine
          .requestAccountDeletion(),
      []
    );

  // ========================================
  // 43. PROFILE COMPLETION ANALYTICS
  //
  // Unsaved fields and temporary avatar
  // previews do not increase completion.
  // ========================================

  const completion =
    useMemo(
      () =>
        profileEngine
          .calculateCompletion(
            privacyMode
              ? null
              : profile
          ),
      [
        profile,
        privacyMode,
      ]
    );

  // ========================================
  // 44. ACCOUNT AGE AND INFORMATION
  // ========================================

  const accountAge =
    useMemo(
      () =>
        privacyMode
          ? null
          : profileEngine
              .calculateAccountAge(
                profile?.createdAt
              ),
      [
        profile?.createdAt,
        privacyMode,
      ]
    );

  const accountInformation =
    useMemo(
      () => ({
        id:
          displayProfile?.id ??
          null,

        createdAt:
          displayProfile?.createdAt ??
          null,

        lastSignInAt:
          displayProfile?.lastSignInAt ??
          null,

        accountAge,

        emailVerified:
          auth.emailVerified === true,

        accountStatus:
          ACCOUNT_STATUS.UNKNOWN,

        accountStatusVerified: false,

        accountStatusDetails:
          profileEngine
            .getAccountStatusDetails(
              ACCOUNT_STATUS.UNKNOWN
            ),

        kycStatus:
          KYC_STATUS.NOT_AVAILABLE,

        kycVerified: false,

        tradingEligibilityVerified:
          false,

        provider: "supabase",
      }),
      [
        displayProfile,
        accountAge,
        auth.emailVerified,
      ]
    );

  // ========================================
  // 45. COUNTRY AND TIMEZONE OPTIONS
  // ========================================

  const countries =
    useMemo(
      () =>
        profileEngine.getCountries(
          app.preferences.language
        ),
      [app.preferences.language]
    );

  const timezones =
    useMemo(
      () =>
        profileEngine.getTimezones(),
      []
    );

  // ========================================
  // 46. PROFILE DATE FORMATTER
  // ========================================

  const formatDate =
    useCallback(
      (
        value,
        options = {}
      ) => {
        if (privacyMode) {
          return "Hidden";
        }

        return profileEngine.formatDate(
          value,

          {
            locale:
              app.preferences.language,

            timezone:
              profile?.timezone ??
              "UTC",

            ...options,
          }
        );
      },
      [
        privacyMode,
        app.preferences.language,
        profile?.timezone,
      ]
    );

  // ========================================
  // 47. PROFILE STATUS
  // ========================================

  const status =
    !auth.ready
      ? PROFILE_STATUS.INITIALIZING
      : !auth.configured ||
        auth.status === "unavailable"
        ? PROFILE_STATUS.UNAVAILABLE
        : !ownerId
          ? PROFILE_STATUS.GUEST
          : loading ||
            (
              refreshing &&
              !profile
            )
            ? PROFILE_STATUS.INITIALIZING
            : !profile
              ? PROFILE_STATUS.UNAVAILABLE
              : privacyMode
                ? PROFILE_STATUS.AVAILABLE
                : completion.complete
                  ? PROFILE_STATUS.AVAILABLE
                  : PROFILE_STATUS.INCOMPLETE;

  // ========================================
  // 48. PROFILE OPERATION AVAILABILITY
  // ========================================

  const canEditProfile =
    Boolean(ownerId) &&
    Boolean(profile) &&
    !privacyMode &&
    !operation &&
    !auth.isBusy;

  const canSavePersonal =
    canEditProfile &&
    hasPersonalChanges;

  // ========================================
  // 49. PROFILE ENGINE STATUS
  // ========================================

  const engineStatus = {
    ...profileEngine.getStatus(),

    profileLoaded:
      Boolean(profile),

    profileSource:
      profile?.source ??
      null,

    databaseSynced: false,

    accountPreferencesSynced: false,

    temporaryAvatarAvailable:
      Boolean(avatarPreview),

    serverAuthorizationVerified:
      false,
  };

  // ========================================
  // 50. GLOBAL PROFILE CONTEXT INTERFACE
  // ========================================

  const value = {
    // Application state

    ready: auth.ready,

    configured: auth.configured,

    online: auth.online,

    loading,

    refreshing,

    isBusy:
      Boolean(operation) ||
      auth.isBusy,

    operation,

    status,

    // Privacy

    privacyMode,

    setPrivacyMode:
      app.setPrivacyMode,

    togglePrivacyMode:
      app.togglePrivacyMode,

    // Profile information

    profile: displayProfile,

    displayProfile,

    profileId:
      displayProfile?.id ??
      null,

    displayName:
      displayProfile?.displayName ??
      "Guest",

    initials:
      displayProfile?.initials ??
      "SP",

    email:
      displayProfile?.email ??
      null,

    emailVerified:
      auth.emailVerified === true,

    identityVerified:
      Boolean(ownerId),

    hasProfile:
      Boolean(profile),

    canEditProfile,

    refreshProfile,

    lastLoadedAt,

    // Error management

    error:
      !privacyMode &&
      errorState?.ownerId === ownerId
        ? errorState.error
        : null,

    clearError,

    // Personal information form

    personalForm,

    editingPersonal:
      !privacyMode &&
      Boolean(ownerId) &&
      editingPersonal,

    fieldErrors:
      privacyMode || !ownerId
        ? {}
        : fieldErrors,

    changedFields,

    hasPersonalChanges,

    canSavePersonal,

    startPersonalEdit,

    updatePersonalForm,

    setPersonalField,

    resetPersonalForm,

    cancelPersonalEdit:
      resetPersonalForm,

    validatePersonalForm,

    preparePersonalUpdate,

    savePersonalInformation,

    updateFullName,

    // Profile completion

    completion,

    completionPercentage:
      completion.percentage,

    profileComplete:
      completion.complete,

    missingProfileFields:
      completion.missing,

    // Preferences

    preferenceForm,

    currency:
      app.preferences.currency,

    language:
      app.preferences.language,

    theme:
      app.preferences.theme,

    timezone:
      profile?.timezone ??
      "UTC",

    updateProfilePreferences,

    setProfileCurrency,

    setProfileLanguage,

    setProfileTheme,

    setProfileTimezone,

    useBrowserTimezone,

    countries,

    timezones,

    // Avatar

    avatarUrl,

    avatarColor:
      displayProfile?.avatarColor ??
      "#b99543",

    avatarPreview,

    avatarLoading,

    avatarError:
      privacyMode || !ownerId
        ? null
        : avatarError,

    selectAvatar,

    clearAvatarPreview,

    uploadAvatar,

    removeAvatar,

    avatarStorageEnabled: false,

    // Account information

    accountInformation,

    accountAge,

    formatDate,

    // Authentication actions

    changeEmail:
      auth.changeEmail,

    changePassword:
      auth.changePassword,

    logout:
      auth.logout,

    // KYC foundation

    kyc,

    kycStatus: kyc.status,

    kycVerified: false,

    refreshKycStatus,

    startKycVerification,

    // Database foundation

    synchronizeProfile,

    saveDatabaseProfile,

    checkUsernameAvailability,

    // Account deletion

    requestAccountDeletion,

    // Validation helpers

    validateName:
      profileEngine.validateName,

    validateUsername:
      profileEngine.validateUsername,

    validateBio:
      profileEngine.validateBio,

    validatePhone:
      profileEngine.validatePhone,

    validateCountry:
      profileEngine.validateCountry,

    validateTimezone:
      profileEngine.validateTimezone,

    validateAvatar:
      profileEngine.validateAvatar,

    // Configuration

    config: PROFILE_CONFIG,

    contextConfig:
      PROFILE_CONTEXT_CONFIG,

    engineStatus,

    // Explicit service limitations

    databaseIntegrationEnabled: false,

    databaseSynced: false,

    accountPreferenceSyncEnabled: false,

    usernameAvailabilityEnabled: false,

    phoneVerificationEnabled: false,

    kycIntegrationEnabled: false,

    accountDeletionEnabled: false,

    realFinancialOperationsEnabled: false,

    serverAuthorizationVerified: false,
  };

  return (
    <ProfileContext.Provider
      value={value}
    >
      {children}
    </ProfileContext.Provider>
  );
}

// ==========================================
// 51. PRIMARY PROFILE HOOK
// ==========================================

export function useProfile() {
  const context =
    useContext(ProfileContext);

  if (!context) {
    throw new Error(
      "useProfile must be used inside ProfileProvider."
    );
  }

  return context;
}

// ==========================================
// 52. PROFILE IDENTITY HOOK
// ==========================================

export function useProfileIdentity() {
  const profile = useProfile();

  return {
    profile: profile.displayProfile,

    id: profile.profileId,

    displayName:
      profile.displayName,

    initials:
      profile.initials,

    email:
      profile.email,

    emailVerified:
      profile.emailVerified,

    identityVerified:
      profile.identityVerified,

    avatarUrl:
      profile.avatarUrl,

    avatarColor:
      profile.avatarColor,

    privacyMode:
      profile.privacyMode,

    loading:
      profile.loading,

    refresh:
      profile.refreshProfile,
  };
}

// ==========================================
// 53. PERSONAL INFORMATION HOOK
// ==========================================

export function usePersonalInformation() {
  const profile = useProfile();

  return {
    form:
      profile.personalForm,

    editing:
      profile.editingPersonal,

    errors:
      profile.fieldErrors,

    changedFields:
      profile.changedFields,

    hasChanges:
      profile.hasPersonalChanges,

    canEdit:
      profile.canEditProfile,

    canSave:
      profile.canSavePersonal,

    loading:
      profile.isBusy,

    error:
      profile.error,

    startEditing:
      profile.startPersonalEdit,

    updateForm:
      profile.updatePersonalForm,

    setField:
      profile.setPersonalField,

    validate:
      profile.validatePersonalForm,

    prepare:
      profile.preparePersonalUpdate,

    save:
      profile.savePersonalInformation,

    reset:
      profile.resetPersonalForm,

    cancel:
      profile.cancelPersonalEdit,

    updateFullName:
      profile.updateFullName,
  };
}

// ==========================================
// 54. PROFILE AVATAR HOOK
// ==========================================

export function useProfileAvatar() {
  const profile = useProfile();

  return {
    url:
      profile.avatarUrl,

    initials:
      profile.initials,

    color:
      profile.avatarColor,

    preview:
      profile.avatarPreview,

    loading:
      profile.avatarLoading,

    error:
      profile.avatarError,

    privacyMode:
      profile.privacyMode,

    select:
      profile.selectAvatar,

    clear:
      profile.clearAvatarPreview,

    upload:
      profile.uploadAvatar,

    remove:
      profile.removeAvatar,

    validate:
      profile.validateAvatar,

    storageEnabled: false,

    temporaryPreviewOnly: true,
  };
}

// ==========================================
// 55. PROFILE COMPLETION HOOK
// ==========================================

export function useProfileCompletion() {
  const profile = useProfile();

  return {
    percentage:
      profile.completionPercentage,

    complete:
      profile.profileComplete,

    checks:
      profile.completion.checks,

    missing:
      profile.missingProfileFields,

    completed:
      profile.completion.completed,

    total:
      profile.completion.total,

    privacyMode:
      profile.privacyMode,

    identityVerificationAssessment:
      false,
  };
}

// ==========================================
// 56. PROFILE PREFERENCES HOOK
// ==========================================

export function useProfilePreferences() {
  const profile = useProfile();

  return {
    preferences:
      profile.preferenceForm,

    currency:
      profile.currency,

    language:
      profile.language,

    theme:
      profile.theme,

    timezone:
      profile.timezone,

    countries:
      profile.countries,

    timezones:
      profile.timezones,

    update:
      profile.updateProfilePreferences,

    setCurrency:
      profile.setProfileCurrency,

    setLanguage:
      profile.setProfileLanguage,

    setTheme:
      profile.setProfileTheme,

    setTimezone:
      profile.setProfileTimezone,

    useBrowserTimezone:
      profile.useBrowserTimezone,

    accountSynced: false,
  };
}

// ==========================================
// 57. ACCOUNT INFORMATION HOOK
// ==========================================

export function useAccountInformation() {
  const profile = useProfile();

  return {
    information:
      profile.accountInformation,

    age:
      profile.accountAge,

    formatDate:
      profile.formatDate,

    emailVerified:
      profile.emailVerified,

    identityVerified:
      profile.identityVerified,

    changeEmail:
      profile.changeEmail,

    changePassword:
      profile.changePassword,

    logout:
      profile.logout,

    requestDeletion:
      profile.requestAccountDeletion,

    deletionEnabled: false,
  };
}

// ==========================================
// 58. KYC VERIFICATION HOOK
// ==========================================

export function useProfileKyc() {
  const profile = useProfile();

  return {
    information:
      profile.kyc,

    status:
      profile.kycStatus,

    verified:
      profile.kycVerified,

    refresh:
      profile.refreshKycStatus,

    start:
      profile.startKycVerification,

    enabled: false,

    documentUploadEnabled: false,
  };
}

// ==========================================
// 59. PROFILE CONNECTION HOOK
// ==========================================

export function useProfileConnection() {
  const profile = useProfile();

  return {
    ready:
      profile.ready,

    configured:
      profile.configured,

    online:
      profile.online,

    status:
      profile.status,

    loading:
      profile.loading,

    refreshing:
      profile.refreshing,

    lastLoadedAt:
      profile.lastLoadedAt,

    error:
      profile.error,

    refresh:
      profile.refreshProfile,

    engineStatus:
      profile.engineStatus,

    databaseSynced: false,
  };
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL PROFILE CONTEXT V1
// ==========================================

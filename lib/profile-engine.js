
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED USER PROFILE ENGINE
// VERSION 1.0
// ==========================================

import {
  getSupabaseBrowserClient,
  getSupabaseConfigStatus,
} from "@/lib/supabase/client";

import {
  getCurrentAuthUser,
  validateFullName,
  updateAuthFullName,
} from "@/lib/auth-engine";

import {
  CURRENCIES,
  LANGUAGES,
  THEMES,
} from "@/lib/app-config";

// ==========================================
// 01. GLOBAL PROFILE CONFIGURATION
// ==========================================

export const PROFILE_CONFIG = Object.freeze({
  version: 1,

  applicationName: "SPL Tradex Pro",

  profileTable: "profiles",

  avatarBucket: "avatars",

  minimumNameLength: 2,

  maximumNameLength: 80,

  minimumUsernameLength: 3,

  maximumUsernameLength: 24,

  maximumBioLength: 250,

  maximumAvatarBytes: 5 * 1024 * 1024,

  maximumAvatarWidth: 2048,

  maximumAvatarHeight: 2048,

  defaultCurrency: "USD",

  defaultLanguage: "en",

  defaultTheme: "dark",

  defaultTimezone: "UTC",

  allowedAvatarTypes: Object.freeze([
    "image/jpeg",
    "image/png",
    "image/webp",
  ]),

  databaseIntegrationEnabled: false,

  avatarStorageEnabled: false,

  kycIntegrationEnabled: false,

  accountDeletionEnabled: false,

  realFinancialOperationsEnabled: false,
});

// ==========================================
// 02. PROFILE STATUS
// ==========================================

export const PROFILE_STATUS = Object.freeze({
  INITIALIZING: "initializing",

  GUEST: "guest",

  AVAILABLE: "available",

  INCOMPLETE: "incomplete",

  UNAVAILABLE: "unavailable",
});

// ==========================================
// 03. ACCOUNT STATUS
//
// These are display definitions only.
// Actual restrictions must be verified
// and enforced by the backend.
// ==========================================

export const ACCOUNT_STATUS = Object.freeze({
  UNKNOWN: "unknown",

  ACTIVE: "active",

  PENDING: "pending",

  RESTRICTED: "restricted",

  SUSPENDED: "suspended",

  CLOSED: "closed",
});

// ==========================================
// 04. KYC STATUS
// ==========================================

export const KYC_STATUS = Object.freeze({
  NOT_AVAILABLE: "not_available",

  NOT_STARTED: "not_started",

  PENDING: "pending",

  UNDER_REVIEW: "under_review",

  VERIFIED: "verified",

  REJECTED: "rejected",

  EXPIRED: "expired",
});

// ==========================================
// 05. PROFILE ERROR CLASS
// ==========================================

export class ProfileError extends Error {
  constructor(
    code,
    message,
    status = 400
  ) {
    super(message);

    this.name = "ProfileError";

    this.code = code;

    this.status = status;
  }
}

// ==========================================
// 06. STANDARD RESPONSE MANAGEMENT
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

export function normalizeProfileError(
  error
) {
  if (error instanceof ProfileError) {
    return {
      code: error.code,

      message: error.message,

      status: error.status,
    };
  }

  return {
    code: "PROFILE_OPERATION_FAILED",

    message:
      "Unable to complete the profile operation.",

    status: 503,
  };
}

// ==========================================
// 07. SAFE TEXT NORMALIZATION
// ==========================================

function normalizeText(
  value,
  maximumLength = 250
) {
  if (typeof value !== "string") {
    return "";
  }

  return value
    .normalize("NFC")
    .replace(
      /[\u0000-\u001F\u007F]/g,
      ""
    )
    .trim()
    .slice(0, maximumLength);
}

function normalizeDate(value) {
  if (
    typeof value !== "string" ||
    !value
  ) {
    return null;
  }

  const timestamp = Date.parse(value);

  return Number.isFinite(timestamp)
    ? new Date(timestamp).toISOString()
    : null;
}

// ==========================================
// 08. PROFILE IDENTIFIER VALIDATION
// ==========================================

export function validateProfileId(value) {
  const valid =
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      .test(value);

  return {
    valid,

    value: valid
      ? value.toLowerCase()
      : null,

    error: valid
      ? null
      : "Invalid profile identifier.",
  };
}

// ==========================================
// 09. FULL NAME VALIDATION
// ==========================================

export function validateProfileName(
  value
) {
  return validateFullName(value);
}

// ==========================================
// 10. USERNAME VALIDATION
//
// Username availability requires a
// database uniqueness constraint.
// ==========================================

export function normalizeUsername(value) {
  return typeof value === "string"
    ? value.trim().toLowerCase()
    : "";
}

export function validateUsername(value) {
  const username =
    normalizeUsername(value);

  const reserved = [
    "admin",
    "administrator",
    "root",
    "system",
    "support",
    "security",
    "moderator",
    "official",
    "spltradex",
    "spltradexpro",
  ];

  if (
    username.length <
      PROFILE_CONFIG.minimumUsernameLength ||
    username.length >
      PROFILE_CONFIG.maximumUsernameLength
  ) {
    return {
      valid: false,

      value: username,

      error:
        "Username must contain 3–24 characters.",
    };
  }

  if (
    !/^[a-z][a-z0-9_]*$/
      .test(username)
  ) {
    return {
      valid: false,

      value: username,

      error:
        "Use lowercase letters, numbers and underscores. Start with a letter.",
    };
  }

  if (reserved.includes(username)) {
    return {
      valid: false,

      value: username,

      error:
        "This username is reserved.",
    };
  }

  return {
    valid: true,

    value: username,

    error: null,

    availabilityVerified: false,
  };
}

// ==========================================
// 11. BIO VALIDATION
// ==========================================

export function validateProfileBio(value) {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return {
      valid: true,

      value: "",

      error: null,
    };
  }

  if (
    typeof value !== "string" ||
    value.length >
      PROFILE_CONFIG.maximumBioLength
  ) {
    return {
      valid: false,

      value: null,

      error:
        "Bio must not exceed 250 characters.",
    };
  }

  return {
    valid: true,

    value: normalizeText(
      value,
      PROFILE_CONFIG.maximumBioLength
    ),

    error: null,
  };
}

// ==========================================
// 12. COUNTRY CONFIGURATION
//
// ISO country codes are display preferences.
// They do not establish legal residency,
// nationality or trading eligibility.
// ==========================================

export function getCountryOptions(
  locale = "en"
) {
  if (
    typeof Intl.DisplayNames !==
    "function"
  ) {
    return [];
  }

  let displayNames;

  try {
    displayNames =
      new Intl.DisplayNames(
        [locale],
        {
          type: "region",

          fallback: "none",
        }
      );

  } catch {
    displayNames =
      new Intl.DisplayNames(
        ["en"],
        {
          type: "region",

          fallback: "none",
        }
      );
  }

  const codes = (
    "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ " +
    "BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ " +
    "CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ " +
    "DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR " +
    "GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY " +
    "HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT " +
    "JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ " +
    "LA LB LC LI LK LR LS LT LU LV LY " +
    "MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ " +
    "NA NC NE NF NG NI NL NO NP NR NU NZ OM " +
    "PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA " +
    "RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ " +
    "TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ " +
    "UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW"
  ).split(/\s+/);

  return codes
    .map((code) => ({
      code,

      name:
        displayNames.of(code) ??
        code,
    }))
    .sort(
      (a, b) =>
        a.name.localeCompare(b.name)
    );
}

export function validateCountry(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return {
      valid: true,

      value: null,

      error: null,
    };
  }

  const code =
    typeof value === "string"
      ? value.trim().toUpperCase()
      : "";

  const valid =
    getCountryOptions().some(
      (country) =>
        country.code === code
    );

  return {
    valid,

    value: valid ? code : null,

    error: valid
      ? null
      : "Select a valid country.",
  };
}

// ==========================================
// 13. TIMEZONE MANAGEMENT
// ==========================================

export function getTimezoneOptions() {
  try {
    const zones =
      typeof Intl.supportedValuesOf ===
        "function"
        ? Intl.supportedValuesOf(
            "timeZone"
          )
        : [
            "Asia/Kolkata",
            "Asia/Singapore",
            "Asia/Tokyo",
            "Asia/Dubai",
            "Europe/London",
            "Europe/Paris",
            "America/New_York",
            "America/Los_Angeles",
            "Australia/Sydney",
          ];

    return [
      "UTC",
      ...new Set(zones),
    ].filter(
      (zone, index, list) =>
        list.indexOf(zone) === index
    );

  } catch {
    return ["UTC"];
  }
}

export function getBrowserTimezone() {
  try {
    return (
      Intl.DateTimeFormat()
        .resolvedOptions()
        .timeZone ??
      "UTC"
    );

  } catch {
    return "UTC";
  }
}

export function validateTimezone(value) {
  if (
    typeof value !== "string" ||
    !value ||
    value.length > 100
  ) {
    return {
      valid: false,

      value: null,

      error: "Invalid timezone.",
    };
  }

  try {
    const formatter =
      new Intl.DateTimeFormat(
        "en-US",
        {
          timeZone: value,
        }
      );

    return {
      valid: true,

      value:
        formatter
          .resolvedOptions()
          .timeZone,

      error: null,
    };

  } catch {
    return {
      valid: false,

      value: null,

      error:
        "Select a valid timezone.",
    };
  }
}

// ==========================================
// 14. CURRENCY VALIDATION
// ==========================================

export function validateProfileCurrency(
  value
) {
  const currency =
    typeof value === "string"
      ? value.trim().toUpperCase()
      : "";

  const valid =
    CURRENCIES.includes(currency);

  return {
    valid,

    value: valid
      ? currency
      : null,

    error: valid
      ? null
      : "Unsupported display currency.",
  };
}

// ==========================================
// 15. LANGUAGE VALIDATION
// ==========================================

export function validateProfileLanguage(
  value
) {
  const valid =
    LANGUAGES.includes(value);

  return {
    valid,

    value: valid
      ? value
      : null,

    error: valid
      ? null
      : "Unsupported language.",
  };
}

// ==========================================
// 16. THEME VALIDATION
// ==========================================

export function validateProfileTheme(
  value
) {
  const valid =
    THEMES.some(
      (theme) =>
        theme.id === value
    );

  return {
    valid,

    value: valid
      ? value
      : null,

    error: valid
      ? null
      : "Unsupported application theme.",
  };
}

// ==========================================
// 17. PHONE NUMBER VALIDATION
//
// Format validation is not ownership
// verification.
// ==========================================

export function validatePhoneNumber(
  value
) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return {
      valid: true,

      value: null,

      verified: false,

      error: null,
    };
  }

  const phone =
    typeof value === "string"
      ? value
          .trim()
          .replace(/[\s()-]/g, "")
      : "";

  const valid =
    /^\+[1-9]\d{7,14}$/
      .test(phone);

  return {
    valid,

    value: valid
      ? phone
      : null,

    verified: false,

    error: valid
      ? null
      : "Enter an international phone number with country code.",
  };
}

// ==========================================
// 18. PERSONAL INFORMATION FORM
// ==========================================

export function validatePersonalInformation(
  input = {}
) {
  const errors = {};

  const data = {};

  const validators = {
    fullName:
      validateProfileName,

    username:
      validateUsername,

    bio:
      validateProfileBio,

    country:
      validateCountry,

    phone:
      validatePhoneNumber,

    timezone:
      validateTimezone,
  };

  for (
    const [field, validator] of
    Object.entries(validators)
  ) {
    if (
      !Object.prototype
        .hasOwnProperty.call(
          input,
          field
        )
    ) {
      continue;
    }

    const result =
      validator(input[field]);

    if (!result.valid) {
      errors[field] =
        result.error ??
        result.message ??
        "Invalid value.";

    } else {
      data[field] =
        result.value ??
        (
          field === "fullName"
            ? normalizeText(
                input[field],
                80
              )
            : null
        );
    }
  }

  return {
    valid:
      Object.keys(errors).length === 0,

    data,

    errors,
  };
}

// ==========================================
// 19. PROFILE PREFERENCES VALIDATION
// ==========================================

export function validateProfilePreferences(
  input = {}
) {
  const validators = {
    currency:
      validateProfileCurrency,

    language:
      validateProfileLanguage,

    theme:
      validateProfileTheme,

    timezone:
      validateTimezone,
  };

  const data = {};

  const errors = {};

  for (
    const [field, validator] of
    Object.entries(validators)
  ) {
    if (
      !Object.prototype
        .hasOwnProperty.call(
          input,
          field
        )
    ) {
      continue;
    }

    const result =
      validator(input[field]);

    if (result.valid) {
      data[field] =
        result.value;

    } else {
      errors[field] =
        result.error;
    }
  }

  return {
    valid:
      Object.keys(errors).length === 0,

    data,

    errors,
  };
}

// ==========================================
// 20. PROFILE AVATAR INITIALS
// ==========================================

export function getProfileInitials(
  name,
  fallback = "SP"
) {
  const parts =
    normalizeText(name, 80)
      .split(/\s+/)
      .filter(Boolean);

  if (!parts.length) {
    return fallback;
  }

  const first =
    Array.from(parts[0])[0] ??
    "";

  const last =
    parts.length > 1
      ? Array.from(
          parts[parts.length - 1]
        )[0] ?? ""
      : Array.from(parts[0])[1] ??
        "";

  return `${first}${last}`
    .toUpperCase();
}

// ==========================================
// 21. AVATAR COLOR MANAGEMENT
//
// Decorative color only.
// No identity or personal traits inferred.
// ==========================================

const AVATAR_COLORS = Object.freeze([
  "#b99543",
  "#94651d",
  "#6d7485",
  "#527a78",
  "#76658c",
  "#8a6758",
]);

export function getAvatarColor(
  identifier = ""
) {
  let hash = 0;

  for (
    const character of
    String(identifier)
  ) {
    hash =
      (
        hash * 31 +
        character.codePointAt(0)
      ) >>> 0;
  }

  return AVATAR_COLORS[
    hash % AVATAR_COLORS.length
  ];
}

// ==========================================
// 22. AVATAR FILE VALIDATION
// ==========================================

export function validateAvatarFile(file) {
  if (
    typeof File === "undefined" ||
    !(file instanceof File)
  ) {
    return {
      valid: false,

      error:
        "Select a valid image file.",
    };
  }

  if (
    !PROFILE_CONFIG
      .allowedAvatarTypes
      .includes(file.type)
  ) {
    return {
      valid: false,

      error:
        "Only JPEG, PNG and WebP images are supported.",
    };
  }

  if (
    file.size <= 0 ||
    file.size >
      PROFILE_CONFIG.maximumAvatarBytes
  ) {
    return {
      valid: false,

      error:
        "Image size must not exceed 5 MB.",
    };
  }

  return {
    valid: true,

    error: null,

    size: file.size,

    type: file.type,
  };
}

// ==========================================
// 23. IMAGE SIGNATURE VALIDATION
// ==========================================

async function validateImageSignature(
  file
) {
  const bytes =
    new Uint8Array(
      await file
        .slice(0, 12)
        .arrayBuffer()
    );

  const jpeg =
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff;

  const png =
    [
      137, 80, 78, 71,
      13, 10, 26, 10,
    ].every(
      (value, index) =>
        bytes[index] === value
    );

  const webp =
    String.fromCharCode(
      ...bytes.slice(0, 4)
    ) === "RIFF" &&
    String.fromCharCode(
      ...bytes.slice(8, 12)
    ) === "WEBP";

  return (
    (
      file.type === "image/jpeg" &&
      jpeg
    ) ||
    (
      file.type === "image/png" &&
      png
    ) ||
    (
      file.type === "image/webp" &&
      webp
    )
  );
}

// ==========================================
// 24. AVATAR IMAGE INSPECTION
//
// Browser-side validation only.
// Server must independently validate,
// decode and sanitize uploaded images.
// ==========================================

export async function inspectAvatarFile(
  file
) {
  const validation =
    validateAvatarFile(file);

  if (!validation.valid) {
    return failure(
      "INVALID_AVATAR_FILE",
      validation.error
    );
  }

  try {
    if (
      !await validateImageSignature(file)
    ) {
      return failure(
        "INVALID_IMAGE_SIGNATURE",

        "Image contents do not match the file type."
      );
    }

    if (
      typeof createImageBitmap !==
      "function"
    ) {
      return failure(
        "IMAGE_INSPECTION_UNAVAILABLE",

        "Image inspection is unavailable in this browser."
      );
    }

    const image =
      await createImageBitmap(file);

    try {
      const width = image.width;

      const height = image.height;

      if (
        width < 1 ||
        height < 1 ||
        width >
          PROFILE_CONFIG.maximumAvatarWidth ||
        height >
          PROFILE_CONFIG.maximumAvatarHeight
      ) {
        return failure(
          "INVALID_IMAGE_DIMENSIONS",

          "Image dimensions must not exceed 2048 × 2048 pixels."
        );
      }

      return success({
        width,

        height,

        size: file.size,

        type: file.type,
      });

    } finally {
      image.close();
    }

  } catch {
    return failure(
      "IMAGE_DECODE_FAILED",

      "Unable to read the selected image."
    );
  }
}

// ==========================================
// 25. TEMPORARY AVATAR PREVIEW
//
// Preview URL must be revoked when the
// image changes or the component unmounts.
// Never store preview URLs permanently.
// ==========================================

export async function createAvatarPreview(
  file
) {
  const inspection =
    await inspectAvatarFile(file);

  if (!inspection.success) {
    return inspection;
  }

  try {
    const url =
      URL.createObjectURL(file);

    let revoked = false;

    return success({
      url,

      ...inspection.data,

      temporary: true,

      uploaded: false,

      revoke() {
        if (!revoked) {
          URL.revokeObjectURL(url);

          revoked = true;
        }
      },
    });

  } catch {
    return failure(
      "AVATAR_PREVIEW_FAILED",

      "Unable to create the image preview."
    );
  }
}

// ==========================================
// 26. PROFILE SUMMARY CREATION
//
// Identity fields originate from the
// verified Supabase authentication user.
//
// Do not derive account permissions,
// KYC or financial authorization from
// editable user metadata.
// ==========================================

export function createProfileSummary(
  user
) {
  if (
    !user ||
    !validateProfileId(user.id).valid
  ) {
    return null;
  }

  const fullName =
    normalizeText(
      user.fullName,
      PROFILE_CONFIG.maximumNameLength
    );

  const email =
    typeof user.email === "string"
      ? user.email
      : null;

  return {
    id: user.id,

    fullName,

    displayName:
      fullName ||
      "SPL Tradex User",

    email,

    emailVerified:
      user.emailVerified === true,

    initials:
      getProfileInitials(fullName),

    avatarColor:
      getAvatarColor(user.id),

    avatarUrl: null,

    username: null,

    bio: "",

    phone: null,

    phoneVerified: false,

    country: null,

    timezone:
      PROFILE_CONFIG.defaultTimezone,

    currency:
      PROFILE_CONFIG.defaultCurrency,

    language:
      PROFILE_CONFIG.defaultLanguage,

    theme:
      PROFILE_CONFIG.defaultTheme,

    createdAt:
      normalizeDate(user.createdAt),

    lastSignInAt:
      normalizeDate(user.lastSignInAt),

    accountStatus:
      ACCOUNT_STATUS.UNKNOWN,

    accountStatusVerified: false,

    kycStatus:
      KYC_STATUS.NOT_AVAILABLE,

    kycVerified: false,

    tradingEligibilityVerified: false,

    source: "supabase_auth",

    databaseSynced: false,

    realFinancialOperationsEnabled: false,
  };
}

// ==========================================
// 27. PROFILE COMPLETION ASSESSMENT
//
// Completion percentage measures entered
// profile fields, not security or KYC.
// ==========================================

export function calculateProfileCompletion(
  profile
) {
  if (!profile) {
    return {
      percentage: 0,

      completed: 0,

      total: 0,

      checks: [],

      missing: [],

      complete: false,

      identityVerified: false,
    };
  }

  const checks = [
    {
      id: "fullName",

      label: "Full name",

      completed:
        Boolean(profile.fullName),
    },

    {
      id: "email",

      label: "Email address",

      completed:
        Boolean(profile.email),
    },

    {
      id: "emailVerified",

      label: "Email verification",

      completed:
        profile.emailVerified === true,
    },

    {
      id: "username",

      label: "Username",

      completed:
        Boolean(profile.username),
    },

    {
      id: "country",

      label: "Country preference",

      completed:
        Boolean(profile.country),
    },

    {
      id: "avatar",

      label: "Profile photo",

      completed:
        Boolean(profile.avatarUrl),
    },
  ];

  const completed =
    checks.filter(
      (check) => check.completed
    ).length;

  return {
    percentage:
      Math.round(
        completed /
        checks.length *
        100
      ),

    completed,

    total: checks.length,

    checks,

    missing:
      checks.filter(
        (check) =>
          !check.completed
      ),

    complete:
      completed === checks.length,

    identityVerified: false,

    assessmentType:
      "profile_field_completion",
  };
}

// ==========================================
// 28. ACCOUNT AGE
// ==========================================

export function calculateAccountAge(
  createdAt,
  now = Date.now()
) {
  const timestamp =
    Date.parse(createdAt);

  if (
    !Number.isFinite(timestamp) ||
    !Number.isFinite(now) ||
    timestamp > now
  ) {
    return null;
  }

  const days =
    Math.floor(
      (now - timestamp) /
      86400000
    );

  return {
    days,

    weeks:
      Math.floor(days / 7),

    approximateMonths:
      Math.floor(days / 30.4375),

    approximateYears:
      Math.floor(days / 365.25),
  };
}

// ==========================================
// 29. PROFILE DATE FORMATTING
// ==========================================

export function formatProfileDate(
  value,
  {
    locale = "en-US",

    timezone = "UTC",

    includeTime = false,
  } = {}
) {
  const timestamp =
    Date.parse(value);

  if (!Number.isFinite(timestamp)) {
    return "Not available";
  }

  try {
    return new Intl.DateTimeFormat(
      locale,

      {
        timeZone: timezone,

        year: "numeric",

        month: "short",

        day: "numeric",

        ...(includeTime
          ? {
              hour: "2-digit",

              minute: "2-digit",
            }
          : {}),
      }
    ).format(timestamp);

  } catch {
    return "Not available";
  }
}

// ==========================================
// 30. EMAIL PRIVACY MASKING
// ==========================================

export function maskProfileEmail(
  value
) {
  if (
    typeof value !== "string" ||
    !value.includes("@")
  ) {
    return "Hidden";
  }

  const [name, domain] =
    value.split("@");

  if (!name || !domain) {
    return "Hidden";
  }

  return `${name[0]}***@***`;
}

// ==========================================
// 31. PHONE PRIVACY MASKING
// ==========================================

export function maskProfilePhone(
  value
) {
  if (
    typeof value !== "string" ||
    value.length < 4
  ) {
    return "Hidden";
  }

  return `•••• ${value.slice(-4)}`;
}

// ==========================================
// 32. PRIVACY-SAFE PROFILE DISPLAY
//
// Masking is a display feature.
// It does not encrypt underlying data.
// ==========================================

export function getProfileDisplay(
  profile,
  {
    privacyMode = false,
  } = {}
) {
  if (!profile) {
    return null;
  }

  if (!privacyMode) {
    return {
      ...profile,

      masked: false,
    };
  }

  return {
    id: null,

    fullName: "Hidden",

    displayName: "Private account",

    email:
      maskProfileEmail(profile.email),

    emailVerified:
      profile.emailVerified,

    initials: "SP",

    avatarColor: "#b99543",

    avatarUrl: null,

    username: null,

    bio: "",

    phone: profile.phone
      ? maskProfilePhone(profile.phone)
      : null,

    phoneVerified:
      profile.phoneVerified,

    country: null,

    timezone: null,

    currency: profile.currency,

    language: profile.language,

    theme: profile.theme,

    createdAt: null,

    lastSignInAt: null,

    accountStatus:
      profile.accountStatus,

    accountStatusVerified:
      profile.accountStatusVerified,

    kycStatus:
      profile.kycStatus,

    kycVerified:
      profile.kycVerified,

    databaseSynced:
      profile.databaseSynced,

    masked: true,
  };
}

// ==========================================
// 33. ACCOUNT STATUS DISPLAY
// ==========================================

export function getAccountStatusDetails(
  status
) {
  const definitions = {
    unknown: {
      label: "Not verified",

      variant: "neutral",
    },

    active: {
      label: "Active",

      variant: "success",
    },

    pending: {
      label: "Pending",

      variant: "warning",
    },

    restricted: {
      label: "Restricted",

      variant: "warning",
    },

    suspended: {
      label: "Suspended",

      variant: "danger",
    },

    closed: {
      label: "Closed",

      variant: "neutral",
    },
  };

  return (
    definitions[status] ??
    definitions.unknown
  );
}

// ==========================================
// 34. KYC STATUS DISPLAY
// ==========================================

export function getKycStatusDetails(
  status
) {
  const definitions = {
    not_available: {
      label: "Not available",

      variant: "neutral",
    },

    not_started: {
      label: "Not started",

      variant: "neutral",
    },

    pending: {
      label: "Pending",

      variant: "warning",
    },

    under_review: {
      label: "Under review",

      variant: "warning",
    },

    verified: {
      label: "Verified",

      variant: "success",
    },

    rejected: {
      label: "Rejected",

      variant: "danger",
    },

    expired: {
      label: "Expired",

      variant: "warning",
    },
  };

  return (
    definitions[status] ??
    definitions.not_available
  );
}

// ==========================================
// 35. FETCH VERIFIED USER PROFILE
//
// Uses the existing authentication engine.
// No database profile table is assumed.
// ==========================================

export async function getCurrentProfile() {
  try {
    const result =
      await getCurrentAuthUser();

    if (!result.success) {
      return result;
    }

    const user =
      result.data?.user ??
      result.data;

    const profile =
      createProfileSummary(user);

    if (!profile) {
      return failure(
        "PROFILE_UNAVAILABLE",

        "A verified user profile is required.",

        401
      );
    }

    return success(profile);

  } catch (error) {
    return {
      success: false,

      data: null,

      error:
        normalizeProfileError(error),
    };
  }
}

// ==========================================
// 36. UPDATE AUTHENTICATION DISPLAY NAME
//
// Only the full name is currently writable
// through the existing authentication engine.
// This is not a verified legal identity.
// ==========================================

export async function updateProfileName({
  fullName,
} = {}) {
  const validation =
    validateProfileName(fullName);

  if (!validation.valid) {
    return failure(
      "INVALID_PROFILE_NAME",

      validation.error ??
      validation.message ??
      "Enter a valid full name."
    );
  }

  try {
    const current =
      await getCurrentProfile();

    if (!current.success) {
      return current;
    }

    const client =
      getSupabaseBrowserClient();

    const assurance =
      await client.auth.mfa
        .getAuthenticatorAssuranceLevel();

    if (
      assurance.error ||
      !assurance.data?.currentLevel
    ) {
      return failure(
        "ASSURANCE_UNAVAILABLE",

        "Unable to verify session security.",

        503
      );
    }

    if (
      assurance.data.nextLevel ===
        "aal2" &&
      assurance.data.currentLevel !==
        "aal2"
    ) {
      return failure(
        "MFA_REQUIRED",

        "Complete two-factor authentication first.",

        403
      );
    }

    const result =
      await updateAuthFullName({
        fullName:
          validation.value ??
          normalizeText(fullName, 80),
      });

    if (!result.success) {
      return result;
    }

    const refreshed =
      await getCurrentProfile();

    if (
      !refreshed.success ||
      refreshed.data.id !==
        current.data.id
    ) {
      return failure(
        "PROFILE_REFRESH_REQUIRED",

        "The update was submitted, but the current profile could not be confirmed.",

        409
      );
    }

    return refreshed;

  } catch (error) {
    return {
      success: false,

      data: null,

      error:
        normalizeProfileError(error),
    };
  }
}

// ==========================================
// 37. PREPARE PERSONAL INFORMATION UPDATE
//
// Draft preparation only.
// No unsupported database writes.
// ==========================================

export function prepareProfileUpdate(
  input = {}
) {
  const validation =
    validatePersonalInformation(input);

  if (!validation.valid) {
    return {
      success: false,

      data: null,

      error: {
        code: "INVALID_PROFILE_DATA",

        message:
          "Review the personal information fields.",

        status: 400,

        fields: validation.errors,
      },
    };
  }

  return success({
    fields: validation.data,

    draft: true,

    persisted: false,

    databaseSynced: false,
  });
}

// ==========================================
// 38. PREPARE PREFERENCE UPDATE
//
// AppPreferencesContext remains the
// authoritative local preference manager.
// ==========================================

export function preparePreferenceUpdate(
  input = {}
) {
  const validation =
    validateProfilePreferences(input);

  if (!validation.valid) {
    return {
      success: false,

      data: null,

      error: {
        code: "INVALID_PREFERENCES",

        message:
          "Review the selected preferences.",

        status: 400,

        fields: validation.errors,
      },
    };
  }

  return success({
    preferences:
      validation.data,

    draft: true,

    persisted: false,

    accountSynced: false,
  });
}

// ==========================================
// 39. DATABASE PROFILE SYNCHRONIZATION
//
// Enable only after migrations, RLS,
// authorization and integration testing.
// ==========================================

export async function synchronizeProfile() {
  return failure(
    "PROFILE_DATABASE_NOT_READY",

    "Profile database synchronization is not available yet.",

    503
  );
}

export async function updateDatabaseProfile() {
  return failure(
    "PROFILE_DATABASE_NOT_READY",

    "Personal information storage is not available yet.",

    503
  );
}

export async function checkUsernameAvailability() {
  return failure(
    "USERNAME_SERVICE_NOT_READY",

    "Username availability checking requires the profile database.",

    503
  );
}

// ==========================================
// 40. AVATAR STORAGE OPERATIONS
// ==========================================

export async function uploadProfileAvatar(
  file
) {
  const inspection =
    await inspectAvatarFile(file);

  if (!inspection.success) {
    return inspection;
  }

  return failure(
    "AVATAR_STORAGE_NOT_READY",

    "Secure avatar storage is not available yet.",

    503
  );
}

export async function removeProfileAvatar() {
  return failure(
    "AVATAR_STORAGE_NOT_READY",

    "Avatar removal requires secure storage integration.",

    503
  );
}

// ==========================================
// 41. KYC INTEGRATION FOUNDATION
//
// Never collect identity documents before
// secure storage and compliant processing
// have been implemented.
// ==========================================

export async function getProfileKycStatus() {
  return success({
    status:
      KYC_STATUS.NOT_AVAILABLE,

    verified: false,

    providerConnected: false,

    verificationAvailable: false,

    documentUploadEnabled: false,
  });
}

export async function startKycVerification() {
  return failure(
    "KYC_SERVICE_NOT_READY",

    "Identity verification is not available yet.",

    503
  );
}

// ==========================================
// 42. ACCOUNT DELETION FOUNDATION
//
// Account deletion requires a protected
// backend workflow, reauthentication and
// applicable financial retention rules.
// ==========================================

export async function requestAccountDeletion() {
  return failure(
    "ACCOUNT_DELETION_NOT_READY",

    "Account deletion requires the secure account management service.",

    503
  );
}

// ==========================================
// 43. PROFILE ENGINE STATUS
// ==========================================

export function getProfileEngineStatus() {
  const config =
    getSupabaseConfigStatus();

  return {
    version:
      PROFILE_CONFIG.version,

    authenticationConfigured:
      config.configured === true,

    authenticationProfileSupported:
      true,

    fullNameUpdateSupported:
      true,

    personalInformationValidation:
      true,

    avatarPreviewSupported:
      true,

    avatarStorageEnabled:
      false,

    databaseIntegrationEnabled:
      false,

    usernameAvailabilityEnabled:
      false,

    accountPreferenceSyncEnabled:
      false,

    phoneVerificationEnabled:
      false,

    kycIntegrationEnabled:
      false,

    accountDeletionEnabled:
      false,

    serverAuthorizationVerified:
      false,

    realFinancialOperationsEnabled:
      false,
  };
}

// ==========================================
// 44. GLOBAL PROFILE ENGINE INTERFACE
// ==========================================

export const profileEngine =
  Object.freeze({
    getProfile:
      getCurrentProfile,

    createSummary:
      createProfileSummary,

    getDisplay:
      getProfileDisplay,

    updateName:
      updateProfileName,

    validateId:
      validateProfileId,

    validateName:
      validateProfileName,

    validateUsername,

    normalizeUsername,

    validateBio:
      validateProfileBio,

    validateCountry,

    validatePhone:
      validatePhoneNumber,

    validateTimezone,

    validateCurrency:
      validateProfileCurrency,

    validateLanguage:
      validateProfileLanguage,

    validateTheme:
      validateProfileTheme,

    validatePersonalInformation,

    validatePreferences:
      validateProfilePreferences,

    getCountries:
      getCountryOptions,

    getTimezones:
      getTimezoneOptions,

    getBrowserTimezone,

    getInitials:
      getProfileInitials,

    getAvatarColor,

    validateAvatar:
      validateAvatarFile,

    inspectAvatar:
      inspectAvatarFile,

    createAvatarPreview,

    calculateCompletion:
      calculateProfileCompletion,

    calculateAccountAge,

    formatDate:
      formatProfileDate,

    maskEmail:
      maskProfileEmail,

    maskPhone:
      maskProfilePhone,

    getAccountStatusDetails,

    getKycStatusDetails,

    prepareUpdate:
      prepareProfileUpdate,

    preparePreferenceUpdate,

    synchronize:
      synchronizeProfile,

    updateDatabaseProfile,

    checkUsernameAvailability,

    uploadAvatar:
      uploadProfileAvatar,

    removeAvatar:
      removeProfileAvatar,

    getKycStatus:
      getProfileKycStatus,

    startKyc:
      startKycVerification,

    requestAccountDeletion,

    getStatus:
      getProfileEngineStatus,
  });

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED USER PROFILE ENGINE V1
// ==========================================

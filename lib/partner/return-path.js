
/**
 * SPL TRADEX PRO
 * SECURE RETURN PATH ENGINE
 * VERSION 1.0
 */

export const PARTNER_RETURN_CONFIG = Object.freeze({
  version: "1.0",
  fallback: "/partner/dashboard",
  maxLength: 512,
});

const EXCLUDED_ROUTES = Object.freeze([
  "/partner/login",
  "/partner/access-denied",
  "/partner/unavailable",
]);

export function isValidPartnerReturnPath(value) {
  if (
    typeof value !== "string" ||
    value.length > PARTNER_RETURN_CONFIG.maxLength ||
    !value.startsWith("/partner/") ||
    /[\u0000-\u001f\u007f\\%?#]/.test(value) ||
    value.includes("//")
  ) {
    return false;
  }

  if (!/^\/partner\/[a-zA-Z0-9/_-]+$/.test(value)) {
    return false;
  }

  if (value.endsWith("/")) {
    return false;
  }

  return !EXCLUDED_ROUTES.some(
    (route) =>
      value === route ||
      value.startsWith(`${route}/`)
  );
}

export function normalizePartnerReturnPath(value) {
  return isValidPartnerReturnPath(value)
    ? value
    : PARTNER_RETURN_CONFIG.fallback;
}

export function readPartnerReturnPath(search) {
  const params = new URLSearchParams(search);
  const values = params.getAll("next");

  if (values.length !== 1) {
    return null;
  }

  return isValidPartnerReturnPath(values[0])
    ? values[0]
    : null;
}

export function getPartnerReturnPath(search, fallback) {
  return readPartnerReturnPath(search) ?? fallback;
}

export function partnerVerificationPath(path, search) {
  const allowedPaths = [
    "/partner/login",
    "/verify-email",
    "/auth/mfa",
  ];

  if (!allowedPaths.includes(path)) {
    return PARTNER_RETURN_CONFIG.fallback;
  }

  const next = readPartnerReturnPath(search);

  if (!next) {
    return path;
  }

  const query = new URLSearchParams({ next });

  return `${path}?${query.toString()}`;
}

// END — SECURE RETURN PATH ENGINE V1.0

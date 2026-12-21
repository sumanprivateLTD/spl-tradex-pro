import "server-only";

import { NextResponse } from "next/server";

import {
  getAccountIdentity,
  isValidPublicAccountId,
} from "@/lib/account/identity";

// ============================================
// SPL TRADEX PRO
// SECURE PUBLIC ACCOUNT IDENTITY API
// VERSION 1.0
// ============================================

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export const revalidate = 0;

// ============================================
// 01. API CONFIGURATION
// ============================================

const CONFIG = Object.freeze({
  version: "1.0",

  endpoint: "/api/account/identity",

  allowedMethod: "GET",

  mandatoryMfa: true,

  requiredAssuranceLevel: "aal2",

  readOnly: true,

  cacheEnabled: false,
});

// ============================================
// 02. SECURITY RESPONSE HEADERS
// ============================================

function secureResponse(
  body,
  status = 200
) {
  return NextResponse.json(
    body,
    {
      status,

      headers: {
        "Cache-Control":
          "private, no-store, no-cache, max-age=0, must-revalidate",

        "CDN-Cache-Control":
          "no-store",

        "Vercel-CDN-Cache-Control":
          "no-store",

        "Pragma":
          "no-cache",

        "Expires":
          "0",

        "Vary":
          "Cookie, Authorization",

        "X-Content-Type-Options":
          "nosniff",

        "X-Frame-Options":
          "DENY",

        "Referrer-Policy":
          "no-referrer",

        "X-Robots-Tag":
          "noindex, nofollow, noarchive",

        "Cross-Origin-Resource-Policy":
          "same-origin",
      },
    }
  );
}

// ============================================
// 03. STANDARD ERROR RESPONSE
// ============================================

function errorResponse(
  code,
  message,
  status = 403
) {
  return secureResponse(
    {
      success: false,

      identity: null,

      error: {
        code,
        message,
      },
    },
    status
  );
}

// ============================================
// 04. REQUEST SECURITY VALIDATION
// ============================================

function validateRequest(request) {
  if (
    request.method !==
    CONFIG.allowedMethod
  ) {
    return errorResponse(
      "METHOD_NOT_ALLOWED",

      "This endpoint is read-only.",

      405
    );
  }

  const fetchSite =
    request.headers.get(
      "sec-fetch-site"
    );

  if (
    fetchSite === "cross-site" ||
    fetchSite === "same-site"
  ) {
    return errorResponse(
      "CROSS_ORIGIN_REQUEST_DENIED",

      "Cross-origin requests are not allowed.",

      403
    );
  }

  const requestUrl =
    new URL(request.url);

  const origin =
    request.headers.get("origin");

  if (
    origin &&
    origin !== requestUrl.origin
  ) {
    return errorResponse(
      "INVALID_REQUEST_ORIGIN",

      "Request origin is not allowed.",

      403
    );
  }

  // Never accept a client-supplied
  // user ID or account identifier.

  if (requestUrl.search) {
    return errorResponse(
      "INVALID_REQUEST_PARAMETERS",

      "This endpoint does not accept query parameters.",

      400
    );
  }

  return null;
}

// ============================================
// 05. SAFE ERROR MAPPING
// ============================================

function mapIdentityError(error) {
  const status =
    Number(error?.status);

  switch (status) {
    case 401:
      return errorResponse(
        "UNAUTHENTICATED",

        "Please sign in to continue.",

        401
      );

    case 403:
      return errorResponse(
        "SECURE_ACCOUNT_REQUIRED",

        "A secure active account session is required.",

        403
      );

    case 409:
      return errorResponse(
        "SECURITY_SESSION_CHANGED",

        "Your security session changed. Please retry.",

        409
      );

    default:
      return errorResponse(
        "ACCOUNT_IDENTITY_UNAVAILABLE",

        "Account identity is temporarily unavailable.",

        503
      );
  }
}

// ============================================
// 06. SECURE GET ENDPOINT
// ============================================

export async function GET(request) {
  try {
    const requestError =
      validateRequest(request);

    if (requestError) {
      return requestError;
    }

    // Identity is derived exclusively
    // from the verified server session.
    //
    // Existing Supabase RLS remains active.

    const result =
      await getAccountIdentity();

    if (
      result?.success !== true ||

      result?.allowed !== true ||

      !result.identity
    ) {
      return mapIdentityError(
        result?.error
      );
    }

    const publicId =
      result.identity.publicId;

    if (
      !isValidPublicAccountId(
        publicId
      )
    ) {
      return errorResponse(
        "INVALID_ACCOUNT_IDENTITY",

        "Account identity is unavailable.",

        503
      );
    }

    // Return only the public account ID.
    // Never return the internal UUID,
    // session token or private credentials.

    return secureResponse({
      success: true,

      identity: {
        publicId,
      },

      error: null,
    });
  } catch {
    return errorResponse(
      "ACCOUNT_IDENTITY_UNAVAILABLE",

      "Account identity is temporarily unavailable.",

      503
    );
  }
}

// ============================================
// 07. BLOCK UNSUPPORTED METHODS
// ============================================

function methodNotAllowed() {
  const response =
    errorResponse(
      "METHOD_NOT_ALLOWED",

      "Only GET requests are supported.",

      405
    );

  response.headers.set(
    "Allow",
    "GET"
  );

  return response;
}

export async function POST() {
  return methodNotAllowed();
}

export async function PUT() {
  return methodNotAllowed();
}

export async function PATCH() {
  return methodNotAllowed();
}

export async function DELETE() {
  return methodNotAllowed();
}

export async function OPTIONS() {
  return methodNotAllowed();
}

export async function HEAD() {
  return new Response(
    null,
    {
      status: 405,

      headers: {
        "Allow": "GET",

        "Cache-Control":
          "private, no-store",

        "X-Content-Type-Options":
          "nosniff",
      },
    }
  );
}

// ============================================
// END — SPL TRADEX PRO
// SECURE PUBLIC ACCOUNT IDENTITY API
// VERSION 1.0
// ============================================

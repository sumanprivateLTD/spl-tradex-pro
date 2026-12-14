import type { NextConfig } from "next";

// ==========================================
// SPL TRADEX PRO
// Next.js Application Configuration
// ==========================================

const securityHeaders = [
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), geolocation=()",
  },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self';",
  },
];

const nextConfig: NextConfig = {
  // React development checks
  reactStrictMode: true,

  // Hide framework identification header
  poweredByHeader: false,

  // Hide Next.js development indicator
  devIndicators: false,

  // Enable response compression
  compress: true,

  // Keep application URLs consistent
  trailingSlash: false,

  // Image optimization
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85, 90],
    dangerouslyAllowSVG: false,
  },

  // Enforce TypeScript build validation
  typescript: {
    ignoreBuildErrors: false,
  },

  // Disable public production source maps
  productionBrowserSourceMaps: false,

  // Application security headers
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },

      // PWA service worker update policy
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
};

export default nextConfig;

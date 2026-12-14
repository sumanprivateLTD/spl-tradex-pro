// ==========================================
// SPL TRADEX PRO
// Next.js Application Configuration
// JavaScript Edition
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

// ==========================================
// NEXT.JS CONFIGURATION
// ==========================================

const nextConfig = {

  // React Configuration

  reactStrictMode: true,

  // Application Security

  poweredByHeader: false,

  // Development Configuration

  devIndicators: false,

  // Performance Optimization

  compress: true,

  trailingSlash: false,

  // Image Optimization

  images: {
    formats: [
      "image/avif",
      "image/webp"
    ],

    qualities: [
      75,
      85,
      90
    ],

    dangerouslyAllowSVG: false,
  },

  // Production Configuration

  productionBrowserSourceMaps: false,

  // ==========================================
  // GLOBAL SECURITY HEADERS
  // ==========================================

  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },

      {
        source: "/sw.js",

        headers: [
          {
            key: "Cache-Control",

            value:
              "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
};

export default nextConfig;

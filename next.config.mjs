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

const nextConfig = {
  reactStrictMode: true,

  poweredByHeader: false,

  devIndicators: false,

  compress: true,

  trailingSlash: false,

  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85, 90],
    dangerouslyAllowSVG: false,
  },

  typescript: {
    ignoreBuildErrors: false,
  },

  productionBrowserSourceMaps: false,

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
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
};

export default nextConfig;

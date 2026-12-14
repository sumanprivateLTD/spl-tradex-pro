
// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL APPLICATION LAYOUT
// VERSION 3.0
// ==========================================

import AppShell from "@/components/AppShell";

import {
  AppPreferencesProvider,
} from "@/context/AppPreferencesContext";

import {
  MarketProvider,
} from "@/context/MarketContext";

import "./globals.css";

// ==========================================
// 01. APPLICATION METADATA
// ==========================================

export const metadata = {
  title: {
    default: "SPL Tradex Pro",

    template: "%s | SPL Tradex Pro",
  },

  description:
    "Premium crypto and forex market platform with advanced analytics, personalized market experiences and trading tools.",

  applicationName: "SPL Tradex Pro",

  manifest: "/manifest.webmanifest",

  keywords: [
    "SPL Tradex Pro",
    "Crypto",
    "Forex",
    "Market Analytics",
    "Trading",
    "Portfolio",
  ],

  appleWebApp: {
    capable: true,

    title: "SPL Tradex Pro",

    statusBarStyle: "default",
  },

  formatDetection: {
    telephone: false,

    email: false,

    address: false,
  },

  // Keep development pages out
  // of search engine indexing.

  robots: {
    index: false,

    follow: false,
  },
};

// ==========================================
// 02. ADVANCED VIEWPORT CONFIGURATION
// ==========================================

export const viewport = {
  width: "device-width",

  initialScale: 1,

  viewportFit: "cover",

  themeColor: "#08090b",

  colorScheme: "dark light",
};

// ==========================================
// 03. GLOBAL APPLICATION PROVIDERS
// ==========================================

function GlobalProviders({
  children,
}) {
  return (
    <AppPreferencesProvider>
      <MarketProvider>
        {children}
      </MarketProvider>
    </AppPreferencesProvider>
  );
}

// ==========================================
// 04. GLOBAL APPLICATION ROOT
// ==========================================

export default function RootLayout({
  children,
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
    >
      <body>
        <GlobalProviders>
          <AppShell>
            {children}
          </AppShell>
        </GlobalProviders>
      </body>
    </html>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED ROOT LAYOUT V3
// ==========================================

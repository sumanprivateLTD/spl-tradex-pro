
// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL APPLICATION LAYOUT
// VERSION 8.0
// ==========================================

import AppShell from "@/components/AppShell";

import {
  AppPreferencesProvider,
} from "@/context/AppPreferencesContext";

import {
  AuthProvider,
} from "@/context/AuthContext";

import {
  CurrencyProvider,
} from "@/context/CurrencyContext";

import {
  MarketProvider,
} from "@/context/MarketContext";

import {
  WalletProvider,
} from "@/context/WalletContext";

import {
  TradingProvider,
} from "@/context/TradingContext";

import {
  PortfolioProvider,
} from "@/context/PortfolioContext";

import {
  NotificationProvider,
} from "@/context/NotificationContext";

import {
  SecurityProvider,
} from "@/context/SecurityContext";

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
    "Premium crypto and forex market platform with advanced analytics, personalized market experiences, portfolio management, paper trading tools and account security features.",

  applicationName: "SPL Tradex Pro",

  manifest: "/manifest.webmanifest",

  keywords: [
    "SPL Tradex Pro",
    "Crypto",
    "Forex",
    "Market Analytics",
    "Trading",
    "Portfolio",
    "Wallet",
    "Financial Analytics",
    "Paper Trading",
    "Risk Management",
    "Technical Analysis",
    "Price Alerts",
    "Notification Center",
    "Account Security",
    "Two-Factor Authentication",
    "Multi-Currency Platform",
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

  // Development environment.
  // Prevent search engine indexing.
  // This is not an access-control mechanism.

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
//
// Provider hierarchy:
//
// AppPreferencesProvider
//   AuthProvider
//     CurrencyProvider
//       MarketProvider
//         WalletProvider
//           TradingProvider
//             PortfolioProvider
//               NotificationProvider
//                 SecurityProvider
//
// Provider order is dependency-sensitive.
//
// Authentication uses Supabase.
//
// Financial operations remain demo/paper.
//
// Notification monitoring is foreground-only.
//
// Security policies require backend
// enforcement before production use.
//
// Provider integration does not authorize
// real financial transactions.
// ==========================================

function GlobalProviders({
  children,
}) {
  return (
    <AppPreferencesProvider>
      <AuthProvider>
        <CurrencyProvider>
          <MarketProvider>
            <WalletProvider>
              <TradingProvider>
                <PortfolioProvider>
                  <NotificationProvider>
                    <SecurityProvider>
                      {children}
                    </SecurityProvider>
                  </NotificationProvider>
                </PortfolioProvider>
              </TradingProvider>
            </WalletProvider>
          </MarketProvider>
        </CurrencyProvider>
      </AuthProvider>
    </AppPreferencesProvider>
  );
}

// ==========================================
// 04. GLOBAL APPLICATION ROOT
//
// Keep this file as a Server Component.
//
// Client-side state is managed by the
// individual global providers.
//
// Metadata and viewport remain server-side.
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
// ADVANCED GLOBAL FINANCIAL LAYOUT V8
// ==========================================

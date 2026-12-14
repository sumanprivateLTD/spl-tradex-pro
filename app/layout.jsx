
// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL APPLICATION LAYOUT
// VERSION 10.0
// ==========================================

import AppShell from "@/components/AppShell";

import {
  AppPreferencesProvider,
} from "@/context/AppPreferencesContext";

import {
  AuthProvider,
} from "@/context/AuthContext";

import {
  ApiProvider,
} from "@/context/ApiContext";

import {
  ProfileProvider,
} from "@/context/ProfileContext";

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
// 01. GLOBAL APPLICATION METADATA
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
    "User Profile",
    "Account Management",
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
  // Search engine indexing is disabled.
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
// Provider dependency hierarchy:
//
// AppPreferencesProvider
//   AuthProvider
//     ApiProvider
//       ProfileProvider
//         CurrencyProvider
//           MarketProvider
//             WalletProvider
//               TradingProvider
//                 PortfolioProvider
//                   NotificationProvider
//                     SecurityProvider
//
// Application preferences:
// Theme, currency, sound and animations.
//
// Authentication:
// Supabase identity and session management.
//
// API communication:
// Centralized requests, cancellation,
// health monitoring and latency diagnostics.
//
// Profile management:
// Verified authentication profile,
// personal information forms,
// temporary avatar previews,
// privacy and account preferences.
//
// Currency:
// Global display currency conversion.
//
// Market data:
// Sample crypto and forex data.
//
// Financial operations:
// Demo wallet and paper trading only.
//
// Portfolio:
// Paper account financial analytics.
//
// Notifications:
// Foreground-only local monitoring.
//
// Security:
// MFA and account security management.
//
// Database profile synchronization,
// permanent avatar storage, KYC,
// real financial operations and admin
// authorization remain disabled.
//
// Provider integration does not activate
// real financial transactions.
// ==========================================

function GlobalProviders({
  children,
}) {
  return (
    <AppPreferencesProvider>
      <AuthProvider>
        <ApiProvider>
          <ProfileProvider>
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
          </ProfileProvider>
        </ApiProvider>
      </AuthProvider>
    </AppPreferencesProvider>
  );
}

// ==========================================
// 04. GLOBAL APPLICATION ROOT
//
// Keep this file as a Server Component.
//
// Individual client providers manage
// browser-side application state.
//
// Metadata and viewport remain server-side.
//
// AppShell receives access to every
// global provider through React Context.
//
// All future individual application
// pages inherit the global providers.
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
// ADVANCED GLOBAL FINANCIAL LAYOUT V10
// ==========================================

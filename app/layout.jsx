
// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL APPLICATION LAYOUT
// CUSTOMER & PARTNER INTEGRATION
// VERSION 11.0
// ==========================================

import RootShell from "@/components/RootShell";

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

// GLOBAL APPLICATION METADATA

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

  robots: {
    index: false,
    follow: false,
  },
};

// GLOBAL VIEWPORT CONFIGURATION

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#08090b",
  colorScheme: "dark light",
};

// GLOBAL APPLICATION PROVIDERS
//
// Preserve existing provider dependency order.
// Customer and Partner interfaces share
// authentication and application preferences.
//
// Administrative authorization remains
// independently enforced on the server.

function GlobalProviders({ children }) {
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

// GLOBAL APPLICATION ROOT
//
// RootShell selects the appropriate interface:
//
// Customer routes:
// Existing AppShell V5.
//
// Partner routes:
// Independent Partner RootShell.
//
// This layout does not grant administrative
// privileges or enable financial operations.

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
          <RootShell>
            {children}
          </RootShell>
        </GlobalProviders>
      </body>
    </html>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL APPLICATION LAYOUT V11.0
// ==========================================

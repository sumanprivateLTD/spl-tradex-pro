
// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL APPLICATION LAYOUT
// VERSION 6.0
// ==========================================

import AppShell from "@/components/AppShell";

import {
  AppPreferencesProvider,
} from "@/context/AppPreferencesContext";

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
    "Premium crypto and forex market platform with advanced analytics, personalized market experiences, portfolio management and trading tools.",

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
//   CurrencyProvider
//     MarketProvider
//       WalletProvider
//         TradingProvider
//           PortfolioProvider
//
// Portfolio analytics uses paper trading
// data and excludes actual wallet funds.
//
// Provider order is dependency-sensitive.
// ==========================================

function GlobalProviders({
  children,
}) {
  return (
    <AppPreferencesProvider>
      <CurrencyProvider>
        <MarketProvider>
          <WalletProvider>
            <TradingProvider>
              <PortfolioProvider>
                {children}
              </PortfolioProvider>
            </TradingProvider>
          </WalletProvider>
        </MarketProvider>
      </CurrencyProvider>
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
// ADVANCED GLOBAL FINANCIAL LAYOUT V6
// ==========================================

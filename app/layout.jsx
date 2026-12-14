// ==========================================
// SPL TRADEX PRO
// GLOBAL APPLICATION LAYOUT
// ==========================================

import AppShell from "@/components/AppShell";

import "./globals.css";

// ==========================================
// APPLICATION METADATA
// ==========================================

export const metadata = {
  title: {
    default: "SPL Tradex Pro",
    template: "%s | SPL Tradex Pro",
  },

  description:
    "Explore crypto and forex markets with sample prices.",

  applicationName: "SPL Tradex Pro",

  manifest: "/manifest.webmanifest",

  appleWebApp: {
    capable: true,
    title: "SPL Tradex Pro",
  },
};

// ==========================================
// VIEWPORT CONFIGURATION
// ==========================================

export const viewport = {
  themeColor: "#08090b",

  colorScheme: "dark",

  width: "device-width",

  initialScale: 1,
};

// ==========================================
// ROOT APPLICATION LAYOUT
// ==========================================

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AppShell>
          {children}
        </AppShell>
      </body>
    </html>
  );
}

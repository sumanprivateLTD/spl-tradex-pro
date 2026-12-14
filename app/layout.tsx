import type {
  Metadata,
  Viewport,
} from "next";

import type { ReactNode } from "react";

import AppShell from "@/components/AppShell";

import "./globals.css";

// ==========================================
// SPL TRADEX PRO
// GLOBAL APPLICATION LAYOUT
// ==========================================

export const metadata: Metadata = {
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

export const viewport: Viewport = {
  themeColor: "#08090b",

  colorScheme: "dark",

  width: "device-width",

  initialScale: 1,
};

// ==========================================
// ROOT LAYOUT
// ==========================================

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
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

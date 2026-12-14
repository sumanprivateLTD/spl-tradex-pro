import type { ReactNode } from "react";

import BottomNavigation from "./BottomNavigation";

import SplashScreen from "./SplashScreen";

// ==========================================
// SPL TRADEX PRO
// GLOBAL APPLICATION SHELL
// ==========================================

export default function AppShell({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div
      id="home"
      className="pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-0 lg:pl-28"
    >

      {/* Application Splash Screen */}

      <SplashScreen />

      {/* Premium Navigation */}

      <BottomNavigation />

      {/* Application Content */}

      {children}

    </div>
  );
}

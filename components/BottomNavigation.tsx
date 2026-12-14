"use client";

import { useSyncExternalStore } from "react";

import {
  House,
  TrendingUp,
  ArrowLeftRight,
  Wallet,
  User,
} from "lucide-react";

// ==========================================
// SPL TRADEX PRO
// PREMIUM NAVIGATION
// ==========================================

const tabs = [
  {
    label: "Home",
    icon: House,
    href: "#home",
  },

  {
    label: "Markets",
    icon: TrendingUp,
    href: "#markets",
  },

  {
    label: "Trade",
    icon: ArrowLeftRight,
    href: null,
  },

  {
    label: "Wallet",
    icon: Wallet,
    href: null,
  },

  {
    label: "Profile",
    icon: User,
    href: null,
  },
];

// ==========================================
// NAVIGATION STATE
// ==========================================

function subscribe(update: () => void) {
  window.addEventListener(
    "hashchange",
    update
  );

  return () => {
    window.removeEventListener(
      "hashchange",
      update
    );
  };
}

function currentTab() {
  return window.location.hash === "#markets"
    ? "#markets"
    : "#home";
}

// ==========================================
// NAVIGATION COMPONENT
// ==========================================

export default function BottomNavigation() {

  const active = useSyncExternalStore(
    subscribe,
    currentTab,
    () => "#home"
  );

  const item =
    "flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl text-xs font-medium";

  return (
    <nav
      aria-label="Main navigation"
      className="fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-1/2 z-40 grid w-[94%] max-w-md -translate-x-1/2 grid-cols-5 rounded-3xl border border-gold/20 bg-[#131416]/95 p-1.5 shadow-2xl backdrop-blur-xl lg:bottom-auto lg:left-4 lg:top-1/2 lg:w-24 lg:translate-x-0 lg:-translate-y-1/2 lg:grid-cols-1 lg:gap-2"
    >

      {tabs.map(
        ({ label, icon: Icon, href }) => {

          // Upcoming Features

          if (!href) {
            return (
              <span
                key={label}
                className={
                  item + " text-zinc-400"
                }
              >

                <Icon
                  size={18}
                  aria-hidden="true"
                />

                {label}

                <small className="text-[10px] leading-none">
                  Soon
                </small>

              </span>
            );
          }

          // Active Navigation

          const selected = active === href;

          return (
            <a
              key={label}
              href={href}

              aria-current={
                selected
                  ? "location"
                  : undefined
              }

              className={
                item +
                " focus-visible:outline-2 focus-visible:outline-gold " +
                (
                  selected
                    ? "bg-gold/10 text-gold ring-1 ring-gold/20"
                    : "text-zinc-300 hover:bg-white/5"
                )
              }
            >

              <Icon
                size={21}
                aria-hidden="true"
              />

              {label}

            </a>
          );
        }
      )}

    </nav>
  );
}

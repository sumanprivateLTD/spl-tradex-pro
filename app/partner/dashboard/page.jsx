
import "server-only";

import Link from "next/link";

import {
  ShieldCheck,
  Shield,
  Fingerprint,
  LockKeyhole,
  KeyRound,
  Users,
  Landmark,
  Activity,
  FileCheck2,
  Headphones,
  Settings,
  ArrowUpRight,
  CircleCheck,
} from "lucide-react";

import {
  requirePartnerPage,
} from "@/lib/partner/guards";

// SPL TRADEX PRO
// SECURE PARTNER DASHBOARD FOUNDATION
// VERSION 1.0

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

export const metadata = {
  title: "Partner Dashboard",
  description: "Authorized administrative workspace.",
  robots: {
    index: false,
    follow: false,
  },
};

const MODULES = [
  {
    title: "User Management",
    description: "Registered account administration",
    icon: Users,
  },
  {
    title: "Partner Management",
    description: "Administrative roles and permissions",
    icon: KeyRound,
  },
  {
    title: "Finance Center",
    description: "Financial operations and reconciliation",
    icon: Landmark,
  },
  {
    title: "Compliance Center",
    description: "Identity and compliance reviews",
    icon: FileCheck2,
  },
  {
    title: "Security Center",
    description: "Account security and access controls",
    icon: ShieldCheck,
  },
  {
    title: "Audit Center",
    description: "Administrative activity records",
    icon: Activity,
  },
  {
    title: "Support Center",
    description: "Customer support administration",
    icon: Headphones,
  },
  {
    title: "Platform Settings",
    description: "Application configuration",
    icon: Settings,
  },
];

function SecurityCard({
  icon: Icon,
  title,
  value,
  description,
}) {
  return (
    <div className="premium-card rounded-2xl border p-5">
      <div className="flex items-center justify-between">
        <div
          className="flex size-11 items-center justify-center rounded-xl"
          style={{
            color: "var(--app-accent)",
            background: "rgba(212,175,55,.10)",
          }}
        >
          <Icon size={22} />
        </div>

        <CircleCheck
          size={18}
          style={{ color: "var(--app-rise)" }}
        />
      </div>

      <p className="app-muted mt-5 text-xs">
        {title}
      </p>

      <p className="mt-2 text-xl font-bold">
        {value}
      </p>

      <p className="app-muted mt-2 text-xs leading-5">
        {description}
      </p>
    </div>
  );
}

export default async function PartnerDashboardPage() {
  // Mandatory server-side authorization.
  // Never render protected account data
  // before this guard succeeds.

  const partner = await requirePartnerPage({
    returnTo: "/partner/dashboard",
  });

  const gold = "var(--app-accent)";

  return (
    <main
      className="min-h-dvh"
      style={{
        background: "var(--app-background)",
        color: "var(--app-text)",
      }}
    >
      <div className="mx-auto max-w-[1500px] px-5 py-6 sm:px-10">

        {/* EXECUTIVE HEADER */}

        <header className="flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-3">
            <div
              className="flex size-14 items-center justify-center rounded-2xl border"
              style={{ color: gold }}
            >
              <ShieldCheck size={30} />
            </div>

            <div>
              <p className="text-sm font-bold tracking-wider">
                SPL TRADEX PRO
              </p>

              <p
                className="text-[10px] tracking-[.2em]"
                style={{ color: gold }}
              >
                PARTNER CONTROL CENTER
              </p>
            </div>
          </div>

          <Link
            href="/partner/login"
            className="glass-button flex items-center gap-2 rounded-xl px-4 py-3 text-xs"
          >
            Account session
            <ArrowUpRight size={15} />
          </Link>

        </header>

        {/* VERIFIED PARTNER CARD */}

        <section
          className="relative mt-8 overflow-hidden rounded-[28px] border p-6 sm:p-9"
          style={{
            background:
              "linear-gradient(135deg,#111214,#24211a,#101113)",
            borderColor: "rgba(239,200,114,.25)",
            color: "#f6f4ef",
            boxShadow: "0 20px 50px rgba(0,0,0,.15)",
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full blur-3xl"
            style={{
              background: "rgba(212,175,55,.13)",
            }}
          />

          <div className="relative">
            <div
              className="inline-flex items-center gap-2 rounded-full border border-amber-300/25 bg-amber-300/10 px-3 py-2 text-[10px] tracking-wider"
              style={{ color: "#efc872" }}
            >
              <Shield size={13} />
              DATABASE AUTHORIZED
            </div>

            <p className="mt-6 text-xs uppercase tracking-widest text-white/50">
              Executive workspace
            </p>

            <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">
              Welcome, {partner.fullName || "Partner"}
            </h1>

            <p
              className="mt-3 text-lg font-medium"
              style={{ color: "#efc872" }}
            >
              {partner.roleLabel}
            </p>

            <div className="mt-8 grid gap-5 border-t border-white/10 pt-6 sm:grid-cols-3">

              <div>
                <p className="text-[10px] tracking-widest text-white/50">
                  PARTNER ACCOUNT ID
                </p>

                <p className="mt-2 break-all font-mono text-sm">
                  {partner.publicId}
                </p>
              </div>

              <div>
                <p className="text-[10px] tracking-widest text-white/50">
                  ACCOUNT STATUS
                </p>

                <p className="mt-2 text-sm font-medium text-emerald-400">
                  Active
                </p>
              </div>

              <div>
                <p className="text-[10px] tracking-widest text-white/50">
                  ACCESS LEVEL
                </p>

                <p className="mt-2 text-sm">
                  {partner.isSuperAdmin
                    ? "Super Admin"
                    : partner.roleLabel}
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* ACTUAL AUTHORIZATION METRICS */}

        <section className="mt-8">
          <h2 className="text-lg font-semibold">
            Authorization overview
          </h2>

          <p className="app-muted mt-2 text-xs">
            Verified by the server for this request.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">

            <SecurityCard
              icon={Fingerprint}
              title="Identity"
              value="Verified"
              description="Authenticated account"
            />

            <SecurityCard
              icon={LockKeyhole}
              title="MFA assurance"
              value="AAL2"
              description="Authenticator verified"
            />

            <SecurityCard
              icon={KeyRound}
              title="Permissions"
              value={partner.permissionCount}
              description="Enabled database permissions"
            />

            <SecurityCard
              icon={ShieldCheck}
              title="Partner roles"
              value={partner.roles.length}
              description="Assigned administrative roles"
            />

          </div>
        </section>

        {/* ADMINISTRATIVE MODULE DIRECTORY */}

        <section className="mt-10">
          <h2 className="text-lg font-semibold">
            Administration modules
          </h2>

          <p className="app-muted mt-2 text-xs">
            Modules will become available after
            individual security integration.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {MODULES.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="premium-card rounded-2xl border p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between">
                    <Icon
                      size={25}
                      style={{ color: gold }}
                    />

                    <LockKeyhole
                      size={14}
                      className="app-muted"
                    />
                  </div>

                  <h3 className="mt-5 text-sm font-semibold">
                    {item.title}
                  </h3>

                  <p className="app-muted mt-2 text-xs leading-5">
                    {item.description}
                  </p>

                  <div className="app-muted mt-4 text-[10px] uppercase tracking-wider">
                    Not enabled
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECURITY STATUS */}

        <section className="premium-card mt-8 rounded-2xl border p-5">
          <div className="flex items-center gap-3">
            <ShieldCheck
              size={23}
              style={{ color: gold }}
            />

            <h2 className="font-semibold">
              Session security
            </h2>
          </div>

          <div className="mt-5 space-y-4 text-sm">
            {[
              ["Email verification", "Verified"],
              ["Authenticator", "Verified"],
              ["Database authorization", "Granted"],
              [
                "24-hour MFA expiry",
                partner.mfaExpiryEnforced
                  ? "Enforced"
                  : "Not enabled",
              ],
              ["Financial operations", "Disabled"],
              ["Real trading", "Disabled"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3"
              >
                <span className="app-muted">
                  {label}
                </span>

                <span className="text-right font-medium">
                  {value}
                </span>
              </div>
            ))}
          </div>
        </section>

        <footer className="app-muted mt-10 border-t py-6 text-center text-[11px]">
          SPL Tradex Pro · Partner Dashboard V1.0
        </footer>

      </div>
    </main>
  );
}

// END — SECURE PARTNER DASHBOARD V1.0

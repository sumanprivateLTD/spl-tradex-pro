
import Link from "next/link";

import {
  ArrowLeft,
  FileText,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";

export const metadata = {
  title: "Terms & Conditions | SPL Tradex Pro",
  description:
    "Terms of use for SPL Tradex Pro.",
};

const sections = [
  {
    title: "1. Acceptance of Terms",
    content:
      "By accessing SPL Tradex Pro, you agree to these terms. If you do not agree, please discontinue use of the application.",
  },
  {
    title: "2. Account Eligibility",
    content:
      "You must be at least 18 years old and legally eligible to use the application in your jurisdiction.",
  },
  {
    title: "3. Account Security",
    content:
      "You are responsible for protecting your password, verification codes and account credentials. Never share your OTP or authentication details.",
  },
  {
    title: "4. Platform Services",
    content:
      "SPL Tradex Pro provides cryptocurrency and forex market interfaces, analytical tools and simulated trading features.",
  },
  {
    title: "5. Demo and Paper Trading",
    content:
      "Sample market prices, simulated balances and paper trading results do not represent actual financial assets. Real-money trading, deposits and withdrawals are currently disabled.",
  },
  {
    title: "6. Financial Risk",
    content:
      "Cryptocurrency and forex trading involve significant financial risk. Market information is provided for informational purposes and does not constitute investment advice.",
  },
  {
    title: "7. Prohibited Activities",
    content:
      "Users must not engage in fraud, unauthorized access, identity misuse, malicious activity or unlawful use of the platform.",
  },
  {
    title: "8. Market Data",
    content:
      "Market information may be simulated, delayed, incomplete or inaccurate. The application does not guarantee market prices or trading outcomes.",
  },
  {
    title: "9. Service Availability",
    content:
      "Features may be updated, suspended or unavailable due to maintenance, security requirements or technical limitations.",
  },
  {
    title: "10. Privacy",
    content:
      "Personal information is handled in accordance with the applicable Privacy Policy and legal requirements.",
  },
  {
    title: "11. Limitation of Liability",
    content:
      "To the extent permitted by applicable law, the platform is not responsible for losses arising from reliance on simulated data or unauthorized account use. Nothing in these terms limits rights that cannot legally be excluded.",
  },
  {
    title: "12. Changes to Terms",
    content:
      "These terms may be updated as the application develops. Material changes should be communicated before they take effect.",
  },
];

export default function TermsPage() {
  return (
    <main className="app-page mx-auto min-h-screen w-full max-w-3xl px-4 py-8 sm:px-8">

      <Link
        href="/register"
        className="glass-button mb-6 inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm"
      >
        <ArrowLeft size={17} />
        Back to registration
      </Link>

      <header className="premium-card mb-6 space-y-4 rounded-3xl p-6 sm:p-8">

        <div
          className="flex size-16 items-center justify-center rounded-2xl"
          style={{
            background:
              "linear-gradient(145deg,#fff0ae,#d4af37,#94651d)",
            color: "#17130b",
          }}
        >
          <FileText size={30} />
        </div>

        <p className="text-gold text-xs font-semibold tracking-widest">
          SPL TRADEX PRO
        </p>

        <h1 className="text-3xl font-bold tracking-tight">
          Terms & Conditions
        </h1>

        <p className="app-muted text-sm leading-relaxed">
          Please read these terms carefully before
          creating your account.
        </p>

        <div className="flex items-center gap-2 text-xs text-gold">
          <ShieldCheck size={16} />
          Legal Information Center
        </div>

      </header>

      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4">

        <AlertTriangle
          size={21}
          className="shrink-0 text-amber-500"
        />

        <div>
          <p className="text-sm font-semibold">
            Demo platform notice
          </p>

          <p className="app-muted mt-2 text-xs leading-relaxed">
            Real-money trading and financial
            transactions are not currently available.
          </p>
        </div>

      </div>

      <article className="premium-card divide-y divide-current/10 rounded-3xl px-6 sm:px-8">

        {sections.map((section) => (
          <section
            key={section.title}
            className="space-y-3 py-6"
          >
            <h2 className="text-base font-semibold text-gold">
              {section.title}
            </h2>

            <p className="app-muted text-sm leading-relaxed">
              {section.content}
            </p>
          </section>
        ))}

      </article>

      <footer className="mt-8 space-y-5 text-center">

        <Link
          href="/register"
          className="gold-button flex min-h-14 w-full items-center justify-center rounded-2xl font-semibold"
        >
          Return to registration
        </Link>

        <p className="text-xs font-semibold tracking-widest text-gold">
          SPL TRADEX PRO
        </p>

        <p className="app-muted text-xs">
          © {new Date().getFullYear()} SPL Tradex Pro
        </p>

      </footer>

    </main>
  );
}

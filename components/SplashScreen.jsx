import BrandLogo from "./BrandLogo";

// ==========================================
// SPL TRADEX PRO
// PREMIUM SPLASH SCREEN
// ==========================================

export default function SplashScreen() {
  return (
    <>
      <style>{`

        .spl-intro {
          display: none;
        }

        @media (prefers-reduced-motion: no-preference) {

          .spl-intro {
            display: grid;
            animation: splExit 1.1s ease-in forwards;
          }

        }

        body:focus-within .spl-intro {
          display: none;
        }

        @keyframes splExit {

          0%, 72% {
            opacity: 1;
          }

          100% {
            opacity: 0;
            visibility: hidden;
          }

        }

      `}</style>

      {/* Premium Opening Screen */}

      <div
        aria-hidden="true"
        className="spl-intro pointer-events-none fixed inset-0 z-50 place-items-center bg-[#08090b]"
      >

        <BrandLogo />

      </div>
    </>
  );
}

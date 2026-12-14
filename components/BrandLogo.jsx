// ==========================================
// SPL TRADEX PRO
// PREMIUM BRAND LOGO
// ==========================================

export default function BrandLogo() {
  return (
    <div className="flex flex-col items-center gap-5 motion-safe:animate-[enter_450ms_ease-out_both]">

      {/* Golden Logo Container */}

      <div className="rounded-[24px] border border-gold/30 p-2 shadow-[0_0_60px_#efc87224]">

        <svg
          className="mark size-20"
          viewBox="0 0 40 40"
          aria-hidden="true"
        >
          <path
            fill="#08090b"
            d="M13 7H35L30 13H15L12 17H31L35 22L27 33H5L10 27H25L28 23H9L5 18Z"
          />
        </svg>

      </div>

      {/* Application Name */}

      <p className="text-3xl font-semibold tracking-tight">

        SPL Tradex{" "}

        <span className="text-gold">
          Pro
        </span>

      </p>

      {/* Market Categories */}

      <p className="text-xs tracking-[0.32em] text-gold/85">
        CRYPTO · FOREX
      </p>

    </div>
  );
}

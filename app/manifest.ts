import type { MetadataRoute } from "next";

// ==========================================
// SPL TRADEX PRO
// WEB APPLICATION MANIFEST
// ==========================================

export default function manifest():
  MetadataRoute.Manifest {

  const icon = `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="512"
      height="512"
      viewBox="0 0 40 40"
    >
      <rect
        width="40"
        height="40"
        rx="10"
        fill="#efc872"
      />

      <path
        fill="#08090b"
        d="M13 7H35L30 13H15L12 17H31L35 22L27 33H5L10 27H25L28 23H9L5 18Z"
      />
    </svg>
  `;

  return {
    id: "/",

    name: "SPL Tradex Pro",

    short_name: "SPL Tradex",

    description:
      "Crypto and forex market preview",

    lang: "en",

    start_url: "/",

    scope: "/",

    display: "standalone",

    background_color: "#08090b",

    theme_color: "#08090b",

    icons: [
      {
        src:
          "data:image/svg+xml," +
          encodeURIComponent(icon),

        sizes: "any",

        type: "image/svg+xml",
      },
    ],
  };
}

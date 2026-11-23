import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontWeight: {
        bold: "400",
      },
      colors: {
        acs: {
          emerald: {
            50: "#F2F9F5",
            100: "#D1E7DD",
            600: "#1B975B",
            700: "#127947",
            800: "#0A5C36", // Primary Brand Emerald
            900: "#04381C",
            950: "#022312",
          },
          gold: {
            50: "#FCF9EE",
            100: "#FDF3D6",
            400: "#F3CA4E",
            500: "#E5B42C", // Taka Coin Gold (৳)
            600: "#C4981D", // Heritage Metallic Gold
            700: "#9B7310",
            800: "#735307",
          },
          paper: "#FBFBF9",
          card: "#FFFFFF",
          slate: {
            800: "#1E293B",
            900: "#0F172A",
          },
        },
      },
      fontFamily: {
        heading: ["var(--font-inter)", "var(--font-shohid)", "'Shohid Shafkat Samir'", "serif"],
        body: ["var(--font-inter)", "var(--font-kalpurush)", "'Kalpurush'", "sans-serif"],
        english: ["var(--font-inter)", "system-ui", "-apple-system", "sans-serif"],
        bengali: ["var(--font-kalpurush)", "'Kalpurush'", "sans-serif"],
        sans: ["var(--font-inter)", "var(--font-kalpurush)", "'Kalpurush'", "sans-serif"],
        mono: ["var(--font-inter)", "sans-serif"], // strictly replaced by Inter, no monospace font (R-46)
      },
      fontSize: {
        xs: ["1rem", { lineHeight: "1.5" }],
        sm: ["1rem", { lineHeight: "1.6" }],
        "heading-h2": ["var(--heading-h2, 2.5rem)", { lineHeight: "var(--heading-line-height, 1.3)" }],
      },
    },
  },
  plugins: [],
};

export default config;

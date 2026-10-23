/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      screens: {
        xs: "480px",
      },
      colors: {
        bakery: {
          chocolate: "#3D2314",
          "chocolate-dark": "#2B1810",
          "chocolate-light": "#5A3825",
          cream: "#FAF6F0",
          "cream-light": "#FFFDF9",
          paper: "#FAF8F5",
          ivory: "#F7F5F0",
          beige: "#F5EBE1",
          sand: "#D4A373",
          pink: "#D9777F",
          "pink-light": "#F7E6E8",
          "pink-dark": "#B85B63",
          rose: "#D48C84",
          "rose-light": "#F7E6E3",
          "rose-dark": "#9E5850",
          gold: "#C99A45",
          "gold-light": "#F3E3B6",
          charcoal: "#231F20",
          muted: "#6B5E57",
        },
      },
      fontFamily: {
        serif: ["var(--font-playfair)", "Playfair Display", "Merriweather", "serif"],
        sans: ["var(--font-jakarta)", "Plus Jakarta Sans", "Inter", "sans-serif"],
      },
      boxShadow: {
        "2xs": "0 1px 1px 0 rgba(61, 35, 20, 0.04)",
        xs: "0 1px 2px 0 rgba(61, 35, 20, 0.05)",
        soft: "0 4px 20px -2px rgba(61, 35, 20, 0.06)",
        warm: "0 10px 30px -4px rgba(61, 35, 20, 0.12)",
        luxury: "0 12px 32px -8px rgba(61, 35, 20, 0.10)",
        "luxury-lg": "0 20px 44px -12px rgba(61, 35, 20, 0.16)",
        glow: "0 0 25px rgba(217, 119, 127, 0.25)",
      },
      backdropBlur: {
        "2xs": "1px",
        xs: "2px",
      },
      borderRadius: {
        xs: "0.125rem",
      },
      spacing: {
        "0.2": "0.05rem",
      },
    },
  },
  plugins: [],
};

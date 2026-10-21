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
          beige: "#F5EBE1",
          pink: "#D9777F",
          "pink-light": "#F7E6E8",
          "pink-dark": "#B85B63",
          gold: "#C99A45",
          "gold-light": "#F3E3B6",
          charcoal: "#231F20",
          muted: "#6B5E57",
        },
      },
      fontFamily: {
        serif: ["Playfair Display", "Merriweather", "serif"],
        sans: ["Plus Jakarta Sans", "Inter", "sans-serif"],
      },
      boxShadow: {
        soft: "0 4px 20px -2px rgba(61, 35, 20, 0.06)",
        warm: "0 10px 30px -4px rgba(61, 35, 20, 0.12)",
        glow: "0 0 25px rgba(217, 119, 127, 0.25)",
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Familjen Grotesk", "system-ui", "sans-serif"],
        mono: ["Familjen Grotesk", "system-ui", "sans-serif"],
        grotesk: ["Familjen Grotesk", "system-ui", "sans-serif"],
        notation: ["Familjen Grotesk", "system-ui", "sans-serif"],
      },
      // Values live in src/index.css so they change in one place
      colors: {
        brand: { DEFAULT: "#0957d0", hover: "#0747ab" },
        ink: "rgb(var(--ink) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        card: "rgb(var(--card) / <alpha-value>)",
        accent: "rgb(var(--accent) / <alpha-value>)",
        soft: { DEFAULT: "rgb(var(--soft) / <alpha-value>)", hover: "rgb(var(--soft-hover) / <alpha-value>)" },
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: "#e25e26"
        }
      },
      boxShadow: {
        tile: "0 0 0 1px rgba(255,255,255,0.06) inset"
      }
    }
  },
  darkMode: "class",
  plugins: []
};

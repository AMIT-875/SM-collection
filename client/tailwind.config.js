/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        black: "#000000",
        white: "#FFFFFF",
        softGray: "#F5F5F5",
        gold: "#C9A96E",
        darkText: "#111111",
        mutedText: "#6B7280"
      },
      fontFamily: {
        poppins: ["Poppins", "sans-serif"],
        playfair: ["Playfair Display", "serif"]
      }
    }
  },
  plugins: []
};

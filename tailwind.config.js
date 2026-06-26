/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#090907",
        porcelain: "#F6F3EA",
        bone: "#E3DFD4",
        teal: "#2CB7A6",
        volt: "#E9FF5B",
        ember: "#FF5A1F",
        steel: "#AEB6BA",
      },
      fontFamily: {
        display: ["Bebas Neue", "Impact", "sans-serif"],
        body: ["Manrope", "Inter", "system-ui", "sans-serif"],
        mono: ["IBM Plex Mono", "ui-monospace", "monospace"],
      },
      boxShadow: {
        hard: "8px 8px 0 rgba(9, 9, 7, 0.92)",
        glow: "0 24px 80px rgba(44, 183, 166, 0.28)",
      },
      backgroundImage: {
        "noise-lines":
          "linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};

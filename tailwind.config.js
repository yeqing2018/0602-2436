/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,vue}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        flight: {
          primary: "#00ff88",
          primaryDark: "#00cc6a",
          secondary: "#3b82f6",
          warning: "#ffcc00",
          danger: "#ff3355",
          bgDark: "#0a1628",
          bgDarker: "#050d1a",
          panel: "rgba(10, 22, 40, 0.9)",
          textPrimary: "#e0f2fe",
          textSecondary: "#94a3b8",
          glass: "rgba(15, 23, 42, 0.75)",
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "Consolas", "Monaco", "monospace"],
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        blink: "blink 1s step-end infinite",
      },
      keyframes: {
        blink: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0" },
        },
      },
    },
  },
  plugins: [],
};

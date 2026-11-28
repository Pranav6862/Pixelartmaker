import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: ["class", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        background: "rgb(var(--pf-bg-rgb) / <alpha-value>)",
        foreground: "rgb(var(--pf-text-rgb) / <alpha-value>)",
        charcoal: {
          900: "rgb(var(--pf-bg-rgb) / <alpha-value>)",
          800: "rgb(var(--pf-panel-rgb) / <alpha-value>)",
          700: "rgb(var(--pf-raised-rgb) / <alpha-value>)",
        },
        accent: {
          cyan: "rgb(var(--pf-cyan-rgb) / <alpha-value>)",
          emerald: "rgb(var(--pf-emerald-rgb) / <alpha-value>)",
          orange: "rgb(var(--pf-orange-rgb) / <alpha-value>)",
          ivory: "rgb(var(--pf-text-rgb) / <alpha-value>)",
        },
        muted: {
          DEFAULT: "rgb(var(--pf-muted-bg-rgb) / <alpha-value>)",
          foreground: "rgb(var(--pf-muted-rgb) / <alpha-value>)",
        },
        border: "rgb(var(--pf-border-rgb) / <alpha-value>)",
        input: "rgb(var(--pf-border-rgb) / <alpha-value>)",
        ring: "rgb(var(--pf-cyan-rgb) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Space Grotesk", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        pixel: ["Silkscreen", "ui-monospace", "monospace"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        soft: "0 16px 48px rgba(0, 0, 0, 0.18)",
      },
      backgroundImage: {
        "pixel-grid": "linear-gradient(to right, var(--pf-grid) 1px, transparent 1px), linear-gradient(to bottom, var(--pf-grid) 1px, transparent 1px)",
      },
      animation: {
        "pixel-fade": "pixelFade 0.3s ease-in-out",
      },
      keyframes: {
        pixelFade: {
          "0%": { opacity: "0", transform: "scale(0.98)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
      },
    },
  },
  plugins: [animate],
};

export default config;

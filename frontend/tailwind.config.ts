import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      colors: {
        bg: {
          DEFAULT: "#ffffff",
          elev: "#f7f8f9",
          card: "#ffffff",
        },
        line: "#e5e7eb",
        ink: {
          DEFAULT: "#0e0f12",
          dim: "#5b616e",
          mute: "#9097a3",
        },
        accent: {
          DEFAULT: "#3b5bdb",
          hover: "#2f4ac0",
        },
        status: {
          todo: "#9097a3",
          progress: "#3b5bdb",
          review: "#7c5cd6",
          done: "#1a9c6f",
        },
        priority: {
          low: "#9097a3",
          medium: "#5b616e",
          high: "#d97706",
          urgent: "#dc2626",
        },
      },
      boxShadow: {
        card: "0 1px 2px 0 rgb(15 23 42 / 0.04)",
        "card-hover": "0 1px 2px 0 rgb(15 23 42 / 0.06), 0 0 0 1px rgb(59 91 219 / 0.15)",
      },
    },
  },
  plugins: [],
} satisfies Config;

import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#10131a",
        mist: "#f4f6fa",
        line: "#e3e7ef",
        brand: "#2557ff",
        signal: "#00a878",
        warning: "#f59e0b",
        coral: "#ff6b4a",
        graphite: "#202633",
      },
      boxShadow: {
        soft: "0 18px 60px rgba(22, 28, 45, 0.08)",
        studio: "0 24px 80px rgba(16, 19, 26, 0.14)",
      },
      backgroundImage: {
        "studio-grid":
          "linear-gradient(rgba(16,19,26,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(16,19,26,0.055) 1px, transparent 1px)",
        "ink-grid":
          "linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};

export default config;

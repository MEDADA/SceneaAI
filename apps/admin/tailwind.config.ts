import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#172033",
        brand: "#7c3aed",
        line: "#e8e5f5",
      },
      boxShadow: {
        soft: "0 24px 70px rgba(91, 71, 188, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;

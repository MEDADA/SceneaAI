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
        ink: "#13151f",
        mist: "#f7f8fb",
        line: "#e6e8ef",
        brand: "#4457ff",
        signal: "#00a878",
        warning: "#f59e0b",
      },
      boxShadow: {
        soft: "0 18px 60px rgba(22, 28, 45, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;

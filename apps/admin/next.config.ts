import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  distDir: process.env.ADMIN_NEXT_DIST_DIR || ".next",
  transpilePackages: ["@ai-generation-hub/database"],
};

export default nextConfig;

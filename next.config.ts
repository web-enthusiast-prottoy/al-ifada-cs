import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [],
  },
  outputFileTracingIncludes: {
    "/api/v1/mobile-updates/**/*": ["./ota-bundles/**/*"],
  },
};

export default nextConfig;

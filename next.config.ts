import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Support standalone output when NEXT_STANDALONE=true is set.
  // This provides flexibility between cPanel Phusion Passenger running a custom server.js
  // vs. copying .next/standalone to cPanel document root.
  output: process.env.NEXT_STANDALONE === "true" ? "standalone" : undefined,
  reactStrictMode: true,
  poweredByHeader: false,
};

export default nextConfig;

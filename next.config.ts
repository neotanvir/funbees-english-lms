import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Support standalone output when NEXT_STANDALONE=true is set.
  // This provides flexibility between cPanel Phusion Passenger running a custom server.js
  // vs. copying .next/standalone to cPanel document root.
  output: process.env.NEXT_STANDALONE === "true" ? "standalone" : undefined,
  reactStrictMode: true,
  poweredByHeader: false,

  // The database TLS connection names its CA inside DATABASE_URL
  // (`sslcert=aiven-ca.pem`). A path that only ever appears in a connection
  // string is invisible to Next's file tracer, so the certificate is left out
  // of the serverless bundle and every query fails at runtime — silently,
  // because src/lib/courses.ts falls back to demo data on error. Trace it in
  // explicitly.
  outputFileTracingIncludes: {
    "/**": ["./prisma/aiven-ca.pem"],
  },
};

export default nextConfig;

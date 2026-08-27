import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Silences a Turbopack warning: without this, it walks up looking for a
  // workspace root and stops at /Users/caden's package-lock.json, one
  // level above this project — pin it explicitly instead.
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;

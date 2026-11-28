import type { NextConfig } from "next";

// Every page in this CRM is private and per-user, so pages are always rendered fresh
// (Cache Components / Partial Prefetching from the starter template are turned off).
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

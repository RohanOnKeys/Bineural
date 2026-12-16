import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // the pictures stay in the browser: for an hour as they are, after that shown at once and
  // refreshed behind the scenes, so a changed picture arrives without anyone waiting for it
  async headers() {
    if (process.env.NODE_ENV !== "production") return [];
    const value = "public, max-age=3600, stale-while-revalidate=31536000";
    return ["/plates/:file*", "/logos/:file*"].map((source) => ({ source, headers: [{ key: "Cache-Control", value }] }));
  },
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

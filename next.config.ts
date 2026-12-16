import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  turbopack: {
    resolveAlias: {
      // harfbuzzjs (custom necklace builder) imports Node's "module" only when running in Node.js
      module: { browser: "./src/features/custom-necklace/geometry/node-module-stub.ts" },
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      // Photos uploaded from the dashboard: Cloudflare R2 (the store's public bucket URL, and any other r2.dev bucket)
      {
        protocol: "https",
        hostname: "pub-dbbbbb1b2f3c424cac1018f8003391a4.r2.dev",
        pathname: "/uploads/**",
      },
      {
        protocol: "https",
        hostname: "*.r2.dev",
        pathname: "/uploads/**",
      },
      // Older uploads still linked on Vercel Blob
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
        pathname: "/uploads/**",
      },
    ],
    // Uploaded photos get a new random name when replaced, so resized copies can stay cached for a month
    // instead of the default 4 hours; this keeps reads from the photo storage to a minimum
    minimumCacheTTL: 2678400,
  },
};

export default nextConfig;

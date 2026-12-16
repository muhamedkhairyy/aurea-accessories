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
      // Photos uploaded from the dashboard (Vercel Blob)
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
        pathname: "/uploads/**",
      },
    ],
    // Uploaded photos get a new random name when replaced, so resized copies can stay cached for a month
    // instead of the default 4 hours; this keeps reads from the Blob store to a minimum
    minimumCacheTTL: 2678400,
  },
};

export default nextConfig;

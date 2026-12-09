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
    ],
  },
};

export default nextConfig;

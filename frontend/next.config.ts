import type { NextConfig } from "next";

const backendInternalUrl = process.env.INTERNAL_API_URL || "http://127.0.0.1:4000";

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: ["@alamine/shared"],
  images: {
    // Backend already optimizes uploaded images to WebP via sharp;
    // disabling Next's server-side image proxy prevents cross-container rewrite loops in standalone mode.
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendInternalUrl}/api/:path*`,
      },
      {
        source: "/uploads/:path*",
        destination: `${backendInternalUrl}/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;

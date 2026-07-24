import type { NextConfig } from "next";

const API_PROXY =
  process.env.LUMEN_API_PROXY ?? "http://127.0.0.1:8080";

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API_PROXY}/:path*`,
      },
    ];
  },
};

export default nextConfig;

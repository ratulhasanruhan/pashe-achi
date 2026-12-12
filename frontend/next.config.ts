import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  async rewrites() {
    const rawBase = process.env.BACKEND_INTERNAL_URL || "http://127.0.0.1:8000";
    const apiBase = /^https?:\/\//i.test(rawBase) ? rawBase : `http://${rawBase}`;
    return [
      {
        source: "/api/:path*",
        destination: `${apiBase}/api/:path*`,
      },
      {
        source: "/.well-known/:path*",
        destination: `${apiBase}/.well-known/:path*`,
      },
    ];
  },
};

export default nextConfig;

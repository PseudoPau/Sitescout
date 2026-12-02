import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: ["127.0.0.1"],
  rewrites() {
    return [
      { source: "/_AMapService/:path*", destination: "/api/amap-proxy/:path*" },
    ];
  },
};

export default nextConfig;

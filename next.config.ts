import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // The record moved onto the You page, behind the reader's avatar.
      { source: "/stats", destination: "/you", permanent: true },
    ];
  },
};

export default nextConfig;

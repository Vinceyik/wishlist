import type { NextConfig } from "next";

const config: NextConfig = {
  images: { unoptimized: true },
  experimental: { serverActions: { bodySizeLimit: "8mb" } },
};

export default config;

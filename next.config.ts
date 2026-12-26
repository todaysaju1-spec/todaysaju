import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: { "/api/saju/artwork": ["./assets/saju-art/**/*.webp"] },
};

export default nextConfig;

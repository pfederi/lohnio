import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dropbox/CloudStorage: Polling statt inotify für stabiles File-Watching
  webpack: (config, { dev }) => {
    if (dev) {
      config.watchOptions = { poll: 1000, aggregateTimeout: 300 };
    }
    return config;
  },
  // Required to silence Turbopack error in Next.js 16 (Turbopack is now default for builds)
  turbopack: {},
};

export default nextConfig;

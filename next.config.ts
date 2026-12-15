import type { NextConfig } from "next";

// Every page shows the owner's own data behind a password, so nothing is
// prerendered: Cache Components and Partial Prefetching are off.
const nextConfig: NextConfig = {
  cacheComponents: false,
  partialPrefetching: false,
};

export default nextConfig;

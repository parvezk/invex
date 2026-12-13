import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Not bundled: LangSmith's evaluate() lazily imports LangChain, which this app does not install.
  serverExternalPackages: ["langsmith"],
};

export default nextConfig;

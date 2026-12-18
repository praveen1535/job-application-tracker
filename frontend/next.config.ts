import type { NextConfig } from "next";

// Local dev / `next start` stay unchanged. For the single-service Render
// deployment, NEXT_OUTPUT_EXPORT=1 produces a static export in `out/`
// which the Express backend serves alongside the API.
const nextConfig: NextConfig =
  process.env.NEXT_OUTPUT_EXPORT === "1" ? { output: "export" } : {};

export default nextConfig;

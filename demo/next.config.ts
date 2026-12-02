import type { NextConfig } from "next";
const config: NextConfig = {
  output: "export", trailingSlash: true,
  basePath: process.env.PAGES_BASE_PATH || "",
  env: { NEXT_PUBLIC_DEMO_BASE: process.env.PAGES_BASE_PATH || "", NEXT_PUBLIC_APP_URL: process.env.SITESCOUT_APP_URL || "" },
  images: { unoptimized: true },
};
export default config;

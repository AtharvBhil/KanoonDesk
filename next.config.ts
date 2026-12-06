import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdfkit", "unpdf"],
  outputFileTracingIncludes: {
    "/api/pdf": ["./fonts/**/*"],
  },
};

export default nextConfig;

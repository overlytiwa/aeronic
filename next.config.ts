import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Vercel builds the Next.js application, not the optional Sites/Vite tooling.
  typescript: {
    tsconfigPath: "tsconfig.vercel.json",
  },
};

export default nextConfig;

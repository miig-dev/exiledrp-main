import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.discordapp.com",
        pathname: "/**",
      },
    ],
  },
  // Configuration pour Prisma avec Turbopack
  serverExternalPackages: ["@prisma/client", "prisma"],
};

export default nextConfig;

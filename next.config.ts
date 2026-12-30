import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  poweredByHeader: false,
  redirects: async () => [
    { source: "/", destination: "/musee", permanent: false },
    { source: "/mentions-legales", destination: "/musee/mentions-legales", permanent: false },
  ],
};

export default nextConfig;

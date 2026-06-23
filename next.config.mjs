/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Allow an isolated dist dir (e.g. a preview `next dev`) so it never contends
  // with the prod `.next` the launchd server serves. Defaults to `.next`.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Served publicly via the `campfire` Cloudflare tunnel at crossing.kevinzhang.fun.
  // Allow that host for dev asset requests and Server Action origin checks.
  allowedDevOrigins: ["crossing.kevinzhang.fun"],
  experimental: {
    serverActions: {
      allowedOrigins: ["crossing.kevinzhang.fun", "localhost:3000"],
    },
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Lets the dev server accept requests when opened via the machine's LAN IP
  // (e.g. testing on a phone/tablet on the same network) instead of only localhost.
  allowedDevOrigins: ["10.10.28.44"],
  // Old second addresses of one page each (query strings are carried over).
  async redirects() {
    return [
      { source: "/signup", destination: "/register", permanent: false },
      { source: "/billing", destination: "/invoices", permanent: false },
    ];
  },
};

export default nextConfig;

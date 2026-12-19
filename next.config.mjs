/** @type {import('next').NextConfig} */
const nextConfig = {
  // stop `next dev` from writing AGENTS.md into the project
  agentRules: false,
  experimental: { agentUpgrade: false },
};


export default nextConfig;

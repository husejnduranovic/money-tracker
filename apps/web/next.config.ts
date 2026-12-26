import { existsSync } from 'node:fs';
import path from 'node:path';
import type { NextConfig } from 'next';

const repoRoot = path.resolve(process.cwd(), '../..');
const envFile = path.join(repoRoot, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const apiUrl = process.env.API_URL ?? 'http://127.0.0.1:4000';

const nextConfig: NextConfig = {
  turbopack: { root: repoRoot },
  devIndicators: { position: 'top-right' }, // at the bottom it covers the navigation on a phone
  // The browser only talks to this app, which forwards /api to NestJS. One domain, no CORS.
  // Note: "next build" saves API_URL into the build.
  rewrites: async () => [{ source: '/api/:path*', destination: `${apiUrl}/api/:path*` }],
};

export default nextConfig;

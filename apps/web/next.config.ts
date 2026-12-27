import { existsSync } from 'node:fs';
import path from 'node:path';
import type { NextConfig } from 'next';

const repoRoot = path.resolve(process.cwd(), '../..');
const envFile = path.join(repoRoot, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const apiUrl = process.env.API_URL ?? 'http://127.0.0.1:4000';

const nextConfig: NextConfig = {
  turbopack: { root: repoRoot },
  devIndicators: { position: 'top-left' }, // on a phone the other corners have navigation or the menu
  // The browser only talks to this app, which forwards /api to NestJS. One domain, no CORS.
  // Note: "next build" saves API_URL into the build.
  rewrites: async () => [{ source: '/api/:path*', destination: `${apiUrl}/api/:path*` }],
  // The API sends people back to "/?prijava=..." when a login doesn't work. The login page explains why.
  redirects: async () => [
    { source: '/', has: [{ type: 'query', key: 'prijava' }], destination: '/prijava', permanent: false },
  ],
};

export default nextConfig;

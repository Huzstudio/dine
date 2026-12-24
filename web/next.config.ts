import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const nextConfig = (phase: string): NextConfig => ({
  output: 'standalone',
  // Keep the RSC cache key when Proxy redirects /dine links to the dedicated host's paths.
  // Otherwise Next replays the prefetch and leaves the first response stream unread.
  skipProxyUrlNormalize: true,
  experimental: {
    serverActions: { bodySizeLimit: '3mb' },
    // Avoid merging unrelated dashboard CSS into the lightweight public routes.
    cssChunking: { type: 'graph', requestCost: 10000 },
  },
  // Production builds must never clean the running development server's files.
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
  // Only bundled public artwork may enter Next's shared image cache.
  images: { localPatterns: [{ pathname: '/images/**', search: '' }] },
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
});

export default nextConfig;

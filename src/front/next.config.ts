import type { NextConfig } from 'next';
import path from 'node:path';
import { loadEnvConfig } from '@next/env';

// The repo keeps one .env at its root (see .env.example); load it for local dev too.
loadEnvConfig(path.resolve(__dirname, '../..'), process.env.NODE_ENV !== 'production', { info: () => {}, error: console.error }, true);

const nextConfig: NextConfig = {
  output: 'standalone',
  // The shared contract ships as TypeScript source.
  transpilePackages: ['@atlapse/contract'],
};

export default nextConfig;

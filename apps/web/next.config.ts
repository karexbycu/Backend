import type {NextConfig} from 'next';

const apiPort = process.env.API_PORT ?? '4000';
const config:NextConfig={
  async rewrites() {
    return [{ source: '/api/:path*', destination: `http://localhost:${apiPort}/api/:path*` }];
  },
};

export default config;

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@labo/shared'],

  // Expose runtime env vars to the browser
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001',
    NEXT_PUBLIC_WS_URL: process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001',
  },

  webpack: (config, { dev }) => {
    if (dev) {
      // Sử dụng memory cache trong chế độ dev để tránh lỗi ENOENT .pack.gz trên Windows
      config.cache = {
        type: 'memory',
      };
    }
    return config;
  },
};
export default nextConfig;

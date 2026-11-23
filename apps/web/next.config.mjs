/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@labo/shared'],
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

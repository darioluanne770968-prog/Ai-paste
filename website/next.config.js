/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export', // Static export for easy hosting
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The link preview of a shared map reads its fonts and drawing from disk; ship them with that route
  outputFileTracingIncludes: {
    '/m/**': ['./assets/fonts/*.otf', './public/haritaly-mark.png', './public/map-texture.svg'],
  },
};

module.exports = nextConfig;

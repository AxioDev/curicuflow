const createNextIntlPlugin = require('next-intl/plugin');

const withNextIntl = createNextIntlPlugin('./src/i18n.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable React strict mode for better development experience
  reactStrictMode: true,

  // Transpile workspace packages
  transpilePackages: ['@curicuflow/i18n'],

  // Enable standalone output for Docker
  output: 'standalone',
};

module.exports = withNextIntl(nextConfig);

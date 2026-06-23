/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@emiteos/db', '@emiteos/validators', '@emiteos/email', '@emiteos/storage'],
};

export default nextConfig;

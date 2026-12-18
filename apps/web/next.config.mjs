/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Build standalone para producción (docker-compose.prod.yml): copia solo
  // lo necesario para `node server.js`, sin arrastrar node_modules completo.
  output: "standalone",
};

export default nextConfig;

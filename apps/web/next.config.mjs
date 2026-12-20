/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Build standalone para producción (docker-compose.prod.yml): copia solo
  // lo necesario para `node server.js`, sin arrastrar node_modules completo.
  output: "standalone",
  async redirects() {
    return [
      // El producto "Llavero NFC" tenía un slug con un error de tipeo
      // (llavero-lfc). Se corrigió en la migración 0024; este redirect
      // mantiene vivos los enlaces/favoritos antiguos a /producto/llavero-lfc.
      {
        source: "/producto/llavero-lfc",
        destination: "/producto/llavero-nfc",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

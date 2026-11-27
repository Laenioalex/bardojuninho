import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

// Política de conteúdo: só carrega coisas do próprio site (+ o mapa do Google).
// 'unsafe-inline' em scripts é exigido pelo Next sem nonce; 'unsafe-eval' e ws: só no desenvolvimento.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${dev ? " ws: wss:" : ""}`,
  "frame-src https://www.google.com https://maps.google.com",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone", // formato que a Hostinger usa para rodar o app Node.js
  poweredByHeader: false, // não anuncia "X-Powered-By: Next.js"
  // hospedagem compartilhada limita processos/threads: build com um único trabalhador (ver scripts/build.mjs)
  experimental: { serverActions: { bodySizeLimit: "5mb" }, cpus: 1, workerThreads: false, webpackBuildWorker: false },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
      {
        // painel: nunca indexar nem guardar em cache compartilhado
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
    ];
  },
  // o site do time foi para /time: links antigos continuam funcionando
  async redirects() {
    return [
      { source: "/eventos", destination: "/reservas", permanent: true },
      ...["jogos", "elenco", "estatisticas", "adversarios", "estatuto"].flatMap((p) => [
        { source: `/${p}`, destination: `/time/${p}`, permanent: true },
        { source: `/${p}/:resto*`, destination: `/time/${p}/:resto*`, permanent: true },
      ]),
    ];
  },
};

export default nextConfig;

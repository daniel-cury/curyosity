import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Site 100% estático (Cloudflare Pages / GitHub Pages): `next build` gera a pasta `out/`.
  output: "export",
  // No GitHub Pages o site mora em /curyosity. O workflow de deploy define a
  // variável; localmente fica vazia e o site roda na raiz.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  // /brasil -> /brasil/index.html: funciona em qualquer hospedagem estática.
  trailingSlash: true,
  // Libera o `npm run dev` para ser aberto pelo IP da rede local
  // (ex.: http://192.168.15.10:3000, ou pelo celular na mesma Wi-Fi).
  // Sem isso o Next bloqueia o JavaScript e a página fica sem o globo.
  allowedDevOrigins: ["192.168.*.*"],
  // O ícone flutuante do Next cobria os textos do canto inferior esquerdo.
  // Erros continuam aparecendo no overlay normalmente.
  devIndicators: false,
  images: {
    // Sem servidor não há otimização automática do next/image.
    // As fotos serão pré-otimizadas por script (fase 6).
    unoptimized: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

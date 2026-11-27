/**
 * Prefixo do site quando ele é publicado num subcaminho
 * (GitHub Pages: daniel-cury.github.io/curyosity -> "/curyosity").
 * Definido no build pela variável NEXT_PUBLIC_BASE_PATH; vazio no `npm run dev`.
 *
 * Links do Next (<Link>, router.push) já recebem o prefixo sozinhos. Isto é
 * para o resto: fotos em <img>, o arquivo do mapa, imagens de compartilhamento.
 */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function comBase(src: string): string {
  return src.startsWith("/") && !src.startsWith("//") ? `${BASE}${src}` : src;
}

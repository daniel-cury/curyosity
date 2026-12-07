/**
 * Domínios tratados como links de afiliado (Travelpayouts e marcas parceiras).
 * Links para eles ganham rel="sponsored" e fazem o post mostrar o aviso de
 * afiliado no fim. Use links gerados no painel da Travelpayouts (tp.media/…
 * ou o link curto da marca): eles já levam o seu código de afiliado.
 * Não usamos o script Drive da Travelpayouts: ele abre anúncios (popunder).
 *
 * Usa uma marca que não está aqui? Adicione o domínio (sem "www.").
 */
export const DOMINIOS_AFILIADOS = [
  // Links gerados no painel da Travelpayouts
  "tp.media",
  "tp.st",
  "tpk.lv",
  "tpm.lv",
  "tpm.li",
  // Hospedagem
  "trip.com",
  "agoda.com",
  "booking.com",
  "hotellook.com",
  "vrbo.com",
  // Voos, trem e ônibus
  "aviasales.com",
  "kiwi.com",
  "12go.asia",
  "omio.com",
  // Passeios e ingressos
  "getyourguide.com",
  "klook.com",
  "tiqets.com",
  "viator.com",
  "civitatis.com",
  "kkday.com",
  "wegotrip.com",
  // Chip / eSIM, carro, seguro
  "airalo.com",
  "yesim.app",
  "discovercars.com",
  "localrent.com",
  "ektatraveling.com",
  "safetywing.com",
];

/** true se o link aponta para um domínio de afiliado (ou subdomínio dele). */
export function ehAfiliado(href: string | undefined): boolean {
  if (!href || !/^https?:\/\//i.test(href)) return false;
  let host: string;
  try {
    host = new URL(href).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return false;
  }
  return DOMINIOS_AFILIADOS.some((d) => host === d || host.endsWith(`.${d}`));
}

/** true se o texto MDX tem algum link de afiliado (markdown, <a> ou <Reserva>). */
export function temAfiliado(mdx: string): boolean {
  for (const m of mdx.matchAll(/https?:\/\/[^\s)"'<>]+/g)) {
    if (ehAfiliado(m[0])) return true;
  }
  return /<Reserva[\s>]/.test(mdx);
}

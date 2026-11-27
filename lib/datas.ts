const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

/** "2023-06" ou "2023-06-14" -> "junho de 2023" */
export function mesAno(data: string): string {
  const [ano, mes] = data.split("-").map(Number);
  return mes ? `${MESES[mes - 1]} de ${ano}` : String(ano);
}

/** "2026-03-02" -> "2 de março de 2026" */
export function dataCompleta(data: string): string {
  const [ano, mes, dia] = data.split("-").map(Number);
  if (!dia) return mesAno(data);
  return `${dia} de ${MESES[mes - 1]} de ${ano}`;
}

/** Intervalo curto: "jun 2023", "jun – ago 2023", "set 2022 – jun 2023". */
export function periodo(inicio: string, fim: string): string {
  const curto = (d: string) => {
    const [ano, mes] = d.split("-").map(Number);
    return { ano, mes: mes ? MESES[mes - 1].slice(0, 3) : "" };
  };
  const a = curto(inicio);
  const b = curto(fim);
  if (a.ano === b.ano && a.mes === b.mes) return `${a.mes} ${a.ano}`.trim();
  if (a.ano === b.ano) return `${a.mes} – ${b.mes} ${a.ano}`;
  return `${a.mes} ${a.ano} – ${b.mes} ${b.ano}`.replace(/\s+/g, " ").trim();
}

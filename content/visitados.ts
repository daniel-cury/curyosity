/**
 * Países que já visitei mas que ainda NÃO têm pasta em content/paises/.
 * Eles aparecem coloridos no globo (num tom mais fraco) e a página deles
 * mostra "Histórias em breve".
 *
 * `codigo` é o ADM0_A3 do Natural Earth (ex.: BRA, PRT, ARG, USA, ENG, JPN).
 * `preposicao` (opcional, padrão "em"): "na", "no", "nos"… para os textos
 * ficarem certos ("no Uruguai", "na Argentina", "em Portugal").
 *
 * Quando você criar a pasta do país em content/paises/, pode remover daqui
 * (se esquecer, não tem problema: a pasta tem prioridade).
 */
export const visitadosSemPosts: { codigo: string; nome: string; preposicao?: string }[] = [
  // Américas
  { codigo: "ARG", nome: "Argentina", preposicao: "na" },
  { codigo: "URY", nome: "Uruguai", preposicao: "no" },
  { codigo: "CHL", nome: "Chile", preposicao: "no" },
  { codigo: "COL", nome: "Colômbia", preposicao: "na" },
  // Ásia e Oriente Médio
  { codigo: "SGP", nome: "Singapura" },
  { codigo: "ARE", nome: "Emirados Árabes Unidos", preposicao: "nos" },
  { codigo: "TUR", nome: "Turquia", preposicao: "na" },
  // Europa
  { codigo: "ALB", nome: "Albânia", preposicao: "na" },
  { codigo: "GRC", nome: "Grécia", preposicao: "na" },
  // Reino Unido aparece dividido: ENG (Inglaterra), SCT (Escócia),
  // WLS (País de Gales) e NIR (Irlanda do Norte).
  { codigo: "ENG", nome: "Inglaterra", preposicao: "na" },
  { codigo: "HUN", nome: "Hungria", preposicao: "na" },
  { codigo: "MLT", nome: "Malta" },
  { codigo: "ITA", nome: "Itália", preposicao: "na" },
  { codigo: "VAT", nome: "Vaticano", preposicao: "no" },
  { codigo: "CHE", nome: "Suíça", preposicao: "na" },
  { codigo: "DEU", nome: "Alemanha", preposicao: "na" },
  { codigo: "PRT", nome: "Portugal" },
  { codigo: "ESP", nome: "Espanha", preposicao: "na" },
  { codigo: "CZE", nome: "República Tcheca", preposicao: "na" },
  { codigo: "SVK", nome: "Eslováquia", preposicao: "na" },
  { codigo: "BEL", nome: "Bélgica", preposicao: "na" },
  { codigo: "NLD", nome: "Holanda", preposicao: "na" },
  { codigo: "MCO", nome: "Mônaco" },
  // África
  { codigo: "TUN", nome: "Tunísia", preposicao: "na" },
];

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
  // Todos os países visitados já têm pasta em content/paises/.
  // Ex.: { codigo: "JPN", nome: "Japão", preposicao: "no" },
];

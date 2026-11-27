/**
 * Continente de cada país do mapa (ADM0_A3 do Natural Earth), para a barra de
 * continentes da home. A ordem do objeto é a ordem em que aparecem na barra.
 *
 * Países transcontinentais seguem a convenção mais comum no Brasil: Rússia na
 * Europa, Turquia na Ásia, Egito na África. Para mudar, é só mover o código
 * de lista.
 */
export const CONTINENTES = {
  "América do Sul":
    "ARG BOL BRA CHL COL ECU FLK GUF GUY PER PRY SGS SUR URY VEN",
  "América do Norte":
    "ABW AIA ATG BHS BLM BLZ BMU BRB CAN CRI CUB CUW CYM DMA DOM GLP GRD GRL GTM HND HTI JAM KNA LCA MAF MEX MSR MTQ NIC PAN PRI SLV SPM SXM TCA TTO USA VCT VGB VIR",
  Europa:
    "ALB ALD AND AUT BEL BGR BIH BLR CHE CYN CYP CZE DEU DNK ESP EST FIN FRA ENG FRO GGY GRC HRV HUN IMN IRL ISL ITA JEY KOS LIE LTU LUX LVA MCO MDA MKD MLT MNE NIR NLD NOR POL PRT ROU RUS SCT SMR SRB SVK SVN SWE UKR VAT WLS",
  África:
    "AGO BDI BEN BFA BWA CAF CIV CMR COD COG COM CPV DJI DZA EGY ERI ETH GAB GHA GIN GMB GNB GNQ KEN LBR LBY LSO MAR MDG MLI MOZ MRT MUS MWI MYT NAM NER NGA REU RWA SAH SDN SDS SEN SHN SLE SOL SOM STP SWZ SYC TCD TGO TUN TZA UGA ZAF ZMB ZWE",
  Ásia:
    "AFG ARE ARM AZE BGD BHR BRN BTN CHN GEO HKG IDN IND IOT IRN IRQ ISR JOR JPN KAS KAZ KGZ KHM KOR KWT LAO LBN LKA MAC MDV MMR MNG MYS NPL OMN PAK PHL PRK PSX QAT SAU SGP SYR THA TJK TKM TLS TUR TWN UZB VNM YEM",
  Oceania:
    "ASM ATC AUS COK FJI FSM GUM KIR MHL MNP NCL NFK NIU NRU NZL PCN PLW PNG PYF SLB TON VUT WLF WSM",
  Antártida: "ATA ATF HMD IOA",
} as const;

export type Continente = keyof typeof CONTINENTES;

export const ORDEM_CONTINENTES = Object.keys(CONTINENTES) as Continente[];

const PORCODIGO = new Map<string, Continente>(
  ORDEM_CONTINENTES.flatMap((c) => CONTINENTES[c].split(" ").map((a3) => [a3, c] as const)),
);

export function continenteDe(codigo: string): Continente | undefined {
  return PORCODIGO.get(codigo.toUpperCase());
}

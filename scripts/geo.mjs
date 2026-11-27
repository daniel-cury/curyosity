// Gera public/data/mundo.json: fronteiras dos países (Natural Earth admin-0, 50m)
// em TopoJSON + os pontos do halftone já calculados por país.
//
// Rodar uma vez (ou quando quiser regenerar):  npm run geo
// Uso offline: node scripts/geo.mjs ne_50m_admin_0_countries.json ne_50m_admin_0_map_units.json
import { readFile, writeFile } from "node:fs/promises";
import { geoArea, geoBounds, geoCentroid, geoContains } from "d3-geo";
import { topology } from "topojson-server";
import { presimplify, simplify, quantile } from "topojson-simplify";
import { feature, quantize } from "topojson-client";

const FONTE =
  "https://raw.githubusercontent.com/martynafford/natural-earth-geojson/master/50m/cultural/ne_50m_admin_0_countries.json";
const FONTE_UNIDADES =
  "https://raw.githubusercontent.com/martynafford/natural-earth-geojson/master/50m/cultural/ne_50m_admin_0_map_units.json";
const SAIDA = new URL("../public/data/mundo.json", import.meta.url);

/** Espaçamento dos pontos, em graus de latitude. */
const PASSO = 1.0;
/** Fração dos vértices mantidos (0–1). Mais baixo = arquivo menor, fronteiras mais grosseiras. */
const SIMPLIFICACAO = 0.25;

// Natural Earth não tem ISO_A2 para alguns (França e Noruega incluídas).
const ISO2_EXTRA = { FRA: "FR", NOR: "NO" };
const NOME_EXTRA = {
  CYN: "Chipre do Norte",
  SOL: "Somalilândia",
  KAS: "Glaciar de Siachen",
  ATC: "Ilhas Ashmore e Cartier",
  IOA: "Territórios do Oceano Índico",
};
const nomesPt = new Intl.DisplayNames(["pt-BR"], { type: "region" });

/**
 * Territórios que o Natural Earth agrupa dentro do país "mãe", mas que aqui
 * viram entes à parte (não são pintados quando o país é visitado).
 * Cada polígono cujo centro cai na `caixa` [[lngMin, latMin], [lngMax, latMax]]
 * sai do país e vira o território. O resto continua no país.
 */
const SEPARAR = {
  FRA: [
    { a3: "GUF", iso2: "GF", caixa: [[-55, 1], [-51, 6.5]] }, // Guiana Francesa
    { a3: "GLP", iso2: "GP", caixa: [[-62, 15.7], [-60.9, 16.6]] }, // Guadalupe
    { a3: "MTQ", iso2: "MQ", caixa: [[-61.4, 14.3], [-60.7, 15]] }, // Martinica
    { a3: "REU", iso2: "RE", caixa: [[55, -21.6], [56, -20.8]] }, // Reunião
    { a3: "MYT", iso2: "YT", caixa: [[44.9, -13.1], [45.4, -12.5]] }, // Mayotte
  ],
};

/**
 * Países que o mapa mostra subdivididos, com as "map units" do Natural Earth
 * (mesma base, mesma escala). Código GU_A3 → nome em português.
 */
const SUBDIVIDIR = {
  GBR: { ENG: "Inglaterra", SCT: "Escócia", WLS: "País de Gales", NIR: "Irlanda do Norte" },
};

async function carregar(arquivo, url) {
  if (arquivo) return JSON.parse(await readFile(arquivo, "utf8"));
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Falha ao baixar ${url}: ${res.status}`);
  return res.json();
}

/** d3 espera anéis externos no sentido horário (esférico). Um polígono com
    área > meia esfera está invertido: inverte os anéis. */
function rebobinar(geometry) {
  const corrigir = (rings) => {
    const area = geoArea({ type: "Polygon", coordinates: rings });
    return area > 2 * Math.PI ? rings.map((r) => [...r].reverse()) : rings;
  };
  if (geometry.type === "Polygon") geometry.coordinates = corrigir(geometry.coordinates);
  else if (geometry.type === "MultiPolygon")
    geometry.coordinates = geometry.coordinates.map(corrigir);
  return geometry;
}

function nomePt(p) {
  if (NOME_EXTRA[p.ADM0_A3]) return NOME_EXTRA[p.ADM0_A3];
  const iso2 = ISO2_EXTRA[p.ADM0_A3] ?? p.ISO_A2;
  if (iso2 && iso2 !== "-99") {
    try {
      const n = nomesPt.of(iso2);
      if (n && n !== iso2) return n;
    } catch {}
  }
  return p.NAME;
}

function separarTerritorios(f) {
  const regras = SEPARAR[f.properties.a3];
  if (!regras || f.geometry.type !== "MultiPolygon") return [f];
  const resto = [];
  const partes = new Map(regras.map((r) => [r, []]));
  for (const poligono of f.geometry.coordinates) {
    const [lng, lat] = geoCentroid({ type: "Polygon", coordinates: poligono });
    const regra = regras.find(
      ({ caixa: [[x0, y0], [x1, y1]] }) => lng >= x0 && lng <= x1 && lat >= y0 && lat <= y1,
    );
    (regra ? partes.get(regra) : resto).push(poligono);
  }
  const multi = (coordinates) => ({ type: "MultiPolygon", coordinates });
  return [
    { ...f, geometry: multi(resto) },
    ...regras
      .filter((r) => partes.get(r).length)
      .map((r) => ({
        type: "Feature",
        properties: { a3: r.a3, nome: nomesPt.of(r.iso2) },
        geometry: multi(partes.get(r)),
      })),
  ];
}

const bruto = await carregar(process.argv[2], FONTE);
const unidades = await carregar(process.argv[3], FONTE_UNIDADES);

/** Troca o país pelas suas partes (ex.: Reino Unido → Inglaterra, Escócia…). */
function subdividir(f) {
  const partes = SUBDIVIDIR[f.properties.ADM0_A3];
  if (!partes) return null;
  const achadas = unidades.features.filter((u) => partes[u.properties.GU_A3]);
  if (achadas.length !== Object.keys(partes).length) {
    throw new Error(`map units de ${f.properties.ADM0_A3} incompletas`);
  }
  return achadas.map((u) => ({
    type: "Feature",
    properties: { a3: u.properties.GU_A3, nome: partes[u.properties.GU_A3] },
    geometry: rebobinar(u.geometry),
  }));
}

const paises = {
  type: "FeatureCollection",
  features: bruto.features.flatMap((f) =>
    subdividir(f) ?? separarTerritorios({
      type: "Feature",
      properties: { a3: f.properties.ADM0_A3, nome: nomePt(f.properties) },
      geometry: rebobinar(f.geometry),
    }),
  ),
};

// TopoJSON simplificado e quantizado (fronteiras compartilhadas = arquivo menor).
let topo = topology({ paises });
topo = presimplify(topo);
topo = simplify(topo, quantile(topo, SIMPLIFICACAO));
// simplify() mantém o peso de cada vértice como 3ª coordenada: descarta e
// remove os vértices eliminados antes de quantizar (delta-encoding).
topo.arcs = topo.arcs.map((arc) =>
  arc.filter((pt, i) => i === 0 || i === arc.length - 1 || pt[2] !== 0).map(([x, y]) => [x, y]),
);
topo = quantize(topo, 1e5);

// Pontos: calculados sobre a mesma geometria simplificada que o navegador vai ver.
const simplificados = feature(topo, topo.objects.paises).features;
const caixas = simplificados.map((f) => geoBounds(f));
const dentroDaCaixa = ([lng, lat], [[x0, y0], [x1, y1]]) =>
  lat >= y0 && lat <= y1 && (x0 <= x1 ? lng >= x0 && lng <= x1 : lng >= x0 || lng <= x1);

const pontos = {};
let total = 0;
for (let lat = -89.5; lat <= 89.5; lat += PASSO) {
  // Passo de longitude corrigido pela latitude: densidade parecida no mundo todo.
  const passoLng = PASSO / Math.max(Math.cos((lat * Math.PI) / 180), 0.05);
  const n = Math.floor(360 / passoLng);
  const desloc = (lat * 7.3) % passoLng; // quebra o alinhamento vertical em colunas
  for (let k = 0; k < n; k++) {
    const lng = -180 + desloc + k * passoLng;
    const p = [lng, lat];
    for (let i = 0; i < simplificados.length; i++) {
      if (!dentroDaCaixa(p, caixas[i])) continue;
      if (geoContains(simplificados[i], p)) {
        const a3 = simplificados[i].properties.a3;
        (pontos[a3] ??= []).push(+lng.toFixed(2), +lat.toFixed(2));
        total++;
        break;
      }
    }
  }
}

const json = JSON.stringify({ topology: topo, passo: PASSO, pontos });
await writeFile(SAIDA, json);
console.log(
  `mundo.json: ${simplificados.length} países, ${total} pontos, ${(json.length / 1024).toFixed(0)} KB`,
);

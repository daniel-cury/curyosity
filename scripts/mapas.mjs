// Gera, para cada país visitado:
//   data/mapas/<CÓDIGO>.json   contorno + divisões internas (estados, departamentos…)
//                              em TopoJSON simplificado, desenhado no centro da roda;
//   public/bandeiras/<CÓDIGO>.svg  a bandeira (pacote flag-icons, MIT).
//
// Rodar quando adicionar um país novo:  npm run mapas
// Uso offline: node scripts/mapas.mjs caminho/para/ne_10m_admin_1_states_provinces.json
import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { geoArea, geoCentroid } from "d3-geo";
import matter from "gray-matter";
import { topology } from "topojson-server";
import { presimplify, quantile, simplify } from "topojson-simplify";
import { quantize } from "topojson-client";

const FONTE =
  "https://raw.githubusercontent.com/martynafford/natural-earth-geojson/master/10m/cultural/ne_10m_admin_1_states_provinces.json";
const RAIZ = new URL("../", import.meta.url);
const SAIDA_MAPAS = new URL("data/mapas/", RAIZ);
const SAIDA_BANDEIRAS = new URL("public/bandeiras/", RAIZ);
const FLAGS = new URL("node_modules/flag-icons/flags/4x3/", RAIZ);

/** Fração dos vértices mantidos. */
const SIMPLIFICACAO = 0.12;

/** Unidade do Natural Earth que representa o país "de verdade" (sem ultramar). */
const UNIDADE = { FRA: "FXX", NOR: "NOW" };

/** Divisões inteiras que ficam fora do desenho (longe demais do resto). */
const EXCLUIR = { USA: ["Alaska", "Hawaii"] };

/** Ilhas distantes: só fica o polígono cujo centro cai na caixa [[lngMin, latMin], [lngMax, latMax]]. */
const CAIXA = {
  PRT: [[-10, 36.5], [-6, 42.5]], // sem Açores e Madeira
  ESP: [[-10, 35.5], [5, 44.5]], // sem Canárias
  CHL: [[-76, -56.5], [-66, -17]], // sem Ilha de Páscoa e Juan Fernández
  COL: [[-80, -4.5], [-66.5, 12.6]], // sem San Andrés
  ECU: [[-82, -5.5], [-75, 2]], // sem Galápagos
};

/** Código da bandeira no flag-icons, quando não dá para tirar do Natural Earth. */
const BANDEIRA = { ENG: "gb-eng", SCT: "gb-sct", WLS: "gb-wls", NIR: "gb-nir", FRA: "fr", NOR: "no" };

async function visitados() {
  const pasta = new URL("content/paises/", RAIZ);
  const codigos = new Set();
  for (const dir of await readdir(pasta, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const arq = new URL(`${dir.name}/_pais.mdx`, pasta);
    if (!existsSync(arq)) continue;
    codigos.add(String(matter(await readFile(arq, "utf8")).data.codigo).toUpperCase());
  }
  const { visitadosSemPosts } = await import(new URL("content/visitados.ts", RAIZ));
  for (const v of visitadosSemPosts) codigos.add(v.codigo.toUpperCase());
  return [...codigos].sort();
}

async function carregar() {
  const arquivo = process.argv[2];
  if (arquivo) return JSON.parse(await readFile(arquivo, "utf8"));
  const res = await fetch(FONTE);
  if (!res.ok) throw new Error(`Falha ao baixar ${FONTE}: ${res.status}`);
  return res.json();
}

/** d3 espera anéis no sentido horário (esférico): inverte os que vieram ao contrário. */
function rebobinar(geometry) {
  const corrigir = (rings) =>
    geoArea({ type: "Polygon", coordinates: rings }) > 2 * Math.PI
      ? rings.map((r) => [...r].reverse())
      : rings;
  if (geometry.type === "Polygon") return { ...geometry, coordinates: corrigir(geometry.coordinates) };
  return { ...geometry, coordinates: geometry.coordinates.map(corrigir) };
}

function recortar(geometry, caixa) {
  if (!caixa) return geometry;
  const [[x0, y0], [x1, y1]] = caixa;
  const poligonos = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  const ficam = poligonos.filter((p) => {
    const [lng, lat] = geoCentroid({ type: "Polygon", coordinates: p });
    return lng >= x0 && lng <= x1 && lat >= y0 && lat <= y1;
  });
  return ficam.length ? { type: "MultiPolygon", coordinates: ficam } : null;
}

const todos = (await carregar()).features;
const codigos = await visitados();
await mkdir(SAIDA_MAPAS, { recursive: true });
await mkdir(SAIDA_BANDEIRAS, { recursive: true });

for (const codigo of codigos) {
  const unidade = UNIDADE[codigo] ?? codigo;
  let fs = todos.filter((f) => f.properties.gu_a3 === unidade);
  if (!fs.length) fs = todos.filter((f) => f.properties.adm0_a3 === codigo);
  if (!fs.length) {
    console.warn(`! ${codigo}: sem divisões no Natural Earth, mapa não gerado`);
    continue;
  }
  const iso2 = (BANDEIRA[codigo] ?? fs[0].properties.iso_a2 ?? "").toLowerCase();

  const divisoes = {
    type: "FeatureCollection",
    features: fs
      .filter((f) => !(EXCLUIR[codigo] ?? []).includes(f.properties.name))
      .map((f) => {
        const geometry = recortar(rebobinar(f.geometry), CAIXA[codigo]);
        return geometry && { type: "Feature", properties: { nome: f.properties.name }, geometry };
      })
      .filter(Boolean),
  };

  let topo = topology({ divisoes });
  topo = presimplify(topo);
  topo = simplify(topo, quantile(topo, SIMPLIFICACAO));
  topo.arcs = topo.arcs.map((arc) =>
    arc.filter((pt, i) => i === 0 || i === arc.length - 1 || pt[2] !== 0).map(([x, y]) => [x, y]),
  );
  topo = quantize(topo, 1e4);
  const json = JSON.stringify(topo);
  await writeFile(new URL(`${codigo}.json`, SAIDA_MAPAS), json);

  const svg = new URL(`${iso2}.svg`, FLAGS);
  if (iso2 && existsSync(svg)) await copyFile(svg, new URL(`${codigo}.svg`, SAIDA_BANDEIRAS));
  else console.warn(`! ${codigo}: bandeira "${iso2}" não encontrada`);

  console.log(
    `${codigo}: ${divisoes.features.length} divisões, ${(json.length / 1024).toFixed(0)} KB, bandeira ${iso2}`,
  );
}

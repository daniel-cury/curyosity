import "server-only";

import fs from "node:fs";
import path from "node:path";
import type { Topology } from "topojson-specification";

/** Gerados por `npm run mapas` (scripts/mapas.mjs). */
const MAPAS = path.join(process.cwd(), "data", "mapas");
const BANDEIRAS = path.join(process.cwd(), "public", "bandeiras");

/** Contorno + divisões internas do país, ou undefined se ainda não foi gerado. */
export function mapaDe(codigo: string): Topology | undefined {
  const arq = path.join(MAPAS, `${codigo}.json`);
  if (!fs.existsSync(arq)) return undefined;
  return JSON.parse(fs.readFileSync(arq, "utf8"));
}

/** Caminho público da bandeira (sem basePath), ou undefined. */
export function bandeiraDe(codigo: string): string | undefined {
  return fs.existsSync(path.join(BANDEIRAS, `${codigo}.svg`)) ? `/bandeiras/${codigo}.svg` : undefined;
}

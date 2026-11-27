import { geoAzimuthalEqualArea, geoCentroid, geoPath } from "d3";
import type { FeatureCollection, MultiPolygon, Polygon } from "geojson";
import { feature, mesh } from "topojson-client";
import type { GeometryCollection } from "topojson-specification";

import { mapaDe } from "@/lib/mapas";
import { cn } from "@/lib/utils";

/** Lado do viewBox. O SVG escala para o tamanho do container. */
const LADO = 1000;
const MARGEM = 24;

/**
 * Desenho do país com as divisões internas (estados, departamentos…) e um
 * ponto vermelho em cada lugar visitado. Renderizado no build: vira SVG
 * estático, sem JavaScript no navegador.
 */
export function MapaPais({
  codigo,
  pontos = [],
  className,
}: {
  codigo: string;
  /** [lng, lat] de cada cidade, com o nome (tooltip nativo). */
  pontos?: { nome: string; coordenadas: [number, number] }[];
  className?: string;
}) {
  const topo = mapaDe(codigo);
  if (!topo) return null;
  const objeto = topo.objects.divisoes as GeometryCollection;
  const divisoes = feature(topo, objeto) as FeatureCollection<
    Polygon | MultiPolygon
  >;

  // Azimutal centrada no próprio país: pouca distorção em qualquer latitude.
  const [lng, lat] = geoCentroid(divisoes);
  const projecao = geoAzimuthalEqualArea()
    .rotate([-lng, -lat])
    .fitExtent(
      [
        [MARGEM, MARGEM],
        [LADO - MARGEM, LADO - MARGEM],
      ],
      divisoes,
    );
  const caminho = geoPath(projecao);

  const internas = caminho(mesh(topo, objeto, (a, b) => a !== b)) ?? "";
  const contorno = caminho(mesh(topo, objeto, (a, b) => a === b)) ?? "";

  // Cada ponto é um traço de comprimento zero com ponta redonda: com
  // vector-effect, a espessura é em pixels de tela, então o ponto tem o mesmo
  // tamanho com o mapa grande (desktop) ou pequeno (celular).
  const cidades = pontos
    .map((p) => ({ nome: p.nome, xy: projecao(p.coordenadas) }))
    .filter((p): p is { nome: string; xy: [number, number] } => p.xy !== null);
  const ponto = (xy: [number, number]) =>
    `M${xy[0].toFixed(1)} ${xy[1].toFixed(1)}h0`;

  return (
    <svg
      viewBox={`0 0 ${LADO} ${LADO}`}
      className={cn("overflow-visible", className)}
      role="img"
      aria-label={`Mapa com ${cidades.length} ${cidades.length === 1 ? "lugar visitado" : "lugares visitados"}`}
    >
      <g className="fill-visited/10">
        {divisoes.features.map((f, i) => (
          <path key={i} d={caminho(f) ?? ""} />
        ))}
      </g>
      <path
        d={internas}
        fill="none"
        className="stroke-foreground/25"
        strokeWidth={0.75}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={contorno}
        fill="none"
        className="stroke-visited"
        strokeWidth={1.5}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {/* Pontos em neon: núcleo quase branco-rosado, corpo vermelho e um
          brilho em duas camadas (drop-shadow), como os contornos do globo. */}
      <g
        strokeLinecap="round"
        fill="none"
        className="[filter:drop-shadow(0_0_2px_var(--cidade))_drop-shadow(0_0_6px_var(--cidade))]"
      >
        {/* TAMANHO DOS PONTOS (em pixels de tela):
              stroke-[6]        = diâmetro do ponto no computador
              max-sm:stroke-[5] = diâmetro no celular
            O segundo path é o miolo claro (brilho): mantenha-o menor que o ponto.
            O neon em volta é o drop-shadow do <g> acima (2px e 6px de raio). */}
        {cidades.map((c, i) => (
          <g key={i}>
            <title>{c.nome}</title>
            <path
              d={ponto(c.xy)}
              className="stroke-cidade stroke-[6] max-sm:stroke-[5]"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={ponto(c.xy)}
              className="stroke-cidade-brilho stroke-[2] max-sm:stroke-[1.5]"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        ))}
      </g>
    </svg>
  );
}

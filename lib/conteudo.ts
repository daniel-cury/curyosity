import "server-only";

import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

import { visitadosSemPosts } from "@/content/visitados";
import { continenteDe, type Continente } from "@/lib/continentes";
import { slugify } from "@/lib/slug";

const RAIZ = path.join(process.cwd(), "content", "paises");
const MUNDO = path.join(process.cwd(), "public", "data", "mundo.json");

export type Destaque = { rotulo: string; valor: string };

export type Lugar = {
  slug: string;
  /** slug do país (nome da pasta) */
  pais: string;
  titulo: string;
  regiao?: string;
  capa: string;
  legendaCapa?: string;
  creditoCapa?: string;
  /** Quando fui: "2023-06" ou "2023-06-14" (opcional em rascunhos) */
  data?: string;
  publicadoEm?: string;
  /** Vazio em rascunhos que ainda não têm resumo */
  resumo: string;
  /**
   * Rascunho: aparece na roda do país (com a capa), mas a página mostra
   * "História em breve". No `npm run dev` o texto aparece inteiro, com aviso.
   */
  rascunho: boolean;
  destaques: Destaque[];
  tags: string[];
  /** Pontos no mapa do país, como [lng, lat] (no frontmatter: `coordenadas: [lat, lng]` ou uma lista). */
  pontos: [number, number][];
  ordem?: number;
  /** Corpo MDX, sem o frontmatter */
  corpo: string;
  tempoLeitura: number;
  secoes: { id: string; titulo: string }[];
};

export type Pais = {
  slug: string;
  nome: string;
  /** ADM0_A3 do Natural Earth */
  codigo: string;
  ordem?: number;
  /** "na Noruega", "no Brasil", "em Portugal" (campo `preposicao` do _pais.mdx) */
  emNome: string;
  lugares: Lugar[];
  temPosts: boolean;
};

/** O mínimo que o globo precisa saber de cada país visitado. */
export type PaisNoGlobo = {
  codigo: string;
  slug: string;
  nome: string;
  lugares: number;
  continente: Continente;
};

class ErroConteudo extends Error {
  constructor(arquivo: string, msg: string) {
    super(`[conteúdo] ${path.relative(process.cwd(), arquivo)}: ${msg}`);
  }
}

/** YAML transforma 2023-06-14 em Date; normaliza tudo para string. */
function dataTexto(v: unknown, arquivo: string, campo: string): string {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "string" && /^\d{4}(-\d{2}){0,2}$/.test(v)) return v;
  if (typeof v === "number") return String(v);
  throw new ErroConteudo(arquivo, `"${campo}" deve ser uma data como 2023-06 ou 2023-06-14`);
}

function texto(v: unknown, arquivo: string, campo: string): string {
  if (typeof v === "string" && v.trim()) return v.trim();
  throw new ErroConteudo(arquivo, `campo obrigatório "${campo}" ausente ou vazio`);
}

function opcional(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

function lerSecoes(corpo: string) {
  const secoes: { id: string; titulo: string }[] = [];
  let emCodigo = false;
  for (const linha of corpo.split("\n")) {
    if (linha.trimStart().startsWith("```")) emCodigo = !emCodigo;
    const m = !emCodigo && /^##\s+(.+?)\s*#*\s*$/.exec(linha);
    if (m) secoes.push({ id: slugify(m[1]), titulo: m[1] });
  }
  return secoes;
}

function tempoDeLeitura(corpo: string) {
  const textoPuro = corpo
    .replace(/<[^>]+>/g, " ")
    .replace(/[#*_>`\[\]()]/g, " ");
  const palavras = textoPuro.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(palavras / 200));
}

/** `coordenadas: [-12.97, -38.5]` ou `[[30.66, 104.07], [29.55, 103.77]]` (lat, lng). */
function lerCoordenadas(v: unknown, arquivo: string): [number, number][] {
  if (v == null) return [];
  const lista = Array.isArray(v) && typeof v[0] === "number" ? [v] : v;
  if (!Array.isArray(lista)) throw new ErroConteudo(arquivo, `"coordenadas" deve ser [lat, lng]`);
  return lista.map((c) => {
    const [lat, lng] = Array.isArray(c) ? c : [];
    if (typeof lat !== "number" || typeof lng !== "number" || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      throw new ErroConteudo(arquivo, `"coordenadas" deve ser [lat, lng], ex.: [-12.97, -38.5]`);
    }
    return [lng, lat] as [number, number];
  });
}

function lerLugar(arquivo: string, pais: string): Lugar {
  const { data: fm, content } = matter(fs.readFileSync(arquivo, "utf8"));
  const rascunho = fm.rascunho === true;
  // Em rascunhos, data/publicadoEm/resumo podem ficar para depois.
  const dataOpcional = (campo: string) =>
    rascunho && fm[campo] == null ? undefined : dataTexto(fm[campo], arquivo, campo);
  const destaques = Array.isArray(fm.destaques)
    ? fm.destaques.map((d: unknown, i: number) => {
        if (d && typeof d === "object" && "rotulo" in d && "valor" in d) {
          return { rotulo: String(d.rotulo), valor: String(d.valor) };
        }
        throw new ErroConteudo(arquivo, `destaques[${i}] precisa de "rotulo" e "valor"`);
      })
    : [];
  return {
    slug: opcional(fm.slug) ?? path.basename(arquivo, ".mdx"),
    pais,
    titulo: texto(fm.titulo, arquivo, "titulo"),
    regiao: opcional(fm.regiao),
    capa: texto(fm.capa, arquivo, "capa"),
    legendaCapa: opcional(fm.legendaCapa),
    creditoCapa: opcional(fm.creditoCapa),
    data: dataOpcional("data"),
    publicadoEm: dataOpcional("publicadoEm"),
    resumo: rascunho ? (opcional(fm.resumo) ?? "") : texto(fm.resumo, arquivo, "resumo"),
    rascunho,
    destaques,
    tags: Array.isArray(fm.tags) ? fm.tags.map(String) : [],
    pontos: lerCoordenadas(fm.coordenadas, arquivo),
    ordem: typeof fm.ordem === "number" ? fm.ordem : undefined,
    corpo: content,
    tempoLeitura: tempoDeLeitura(content),
    secoes: lerSecoes(content),
  };
}

let codigosValidos: Set<string> | null = null;
function validarCodigo(codigo: string, arquivo: string) {
  codigosValidos ??= new Set(
    JSON.parse(fs.readFileSync(MUNDO, "utf8")).topology.objects.paises.geometries.map(
      (g: { properties: { a3: string } }) => g.properties.a3,
    ),
  );
  if (!codigosValidos.has(codigo)) {
    throw new ErroConteudo(
      arquivo,
      `código "${codigo}" não existe no mapa. Use o ADM0_A3 do Natural Earth (ex.: NOR, FRA, CHN, BRA).`,
    );
  }
}

/** Ordem: campo `ordem`, depois a data da viagem, depois o título. */
const porData = (a: Lugar, b: Lugar) =>
  (a.ordem ?? Infinity) - (b.ordem ?? Infinity) ||
  (a.data ?? "9999").localeCompare(b.data ?? "9999") ||
  a.titulo.localeCompare(b.titulo, "pt-BR");

let cache: Pais[] | null = null;

/** Todos os países visitados: os com pasta + os de content/visitados.ts. */
export function todosOsPaises(): Pais[] {
  if (cache && process.env.NODE_ENV === "production") return cache;

  const comPasta: Pais[] = fs
    .readdirSync(RAIZ, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((dir) => {
      const pasta = path.join(RAIZ, dir.name);
      const arqPais = path.join(pasta, "_pais.mdx");
      if (!fs.existsSync(arqPais)) {
        throw new ErroConteudo(pasta, "falta o arquivo _pais.mdx (com nome e codigo)");
      }
      const { data: fm } = matter(fs.readFileSync(arqPais, "utf8"));
      const codigo = texto(fm.codigo, arqPais, "codigo").toUpperCase();
      validarCodigo(codigo, arqPais);
      const lugares = fs
        .readdirSync(pasta)
        .filter((f) => f.endsWith(".mdx") && !f.startsWith("_"))
        .map((f) => lerLugar(path.join(pasta, f), dir.name))
        .sort(porData);
      const slugs = new Set<string>();
      for (const l of lugares) {
        if (slugs.has(l.slug)) throw new ErroConteudo(pasta, `slug repetido: "${l.slug}"`);
        slugs.add(l.slug);
      }
      const nome = texto(fm.nome, arqPais, "nome");
      return {
        slug: dir.name,
        nome,
        emNome: `${opcional(fm.preposicao) ?? "em"} ${nome}`,
        codigo,
        ordem: typeof fm.ordem === "number" ? fm.ordem : undefined,
        lugares,
        temPosts: lugares.length > 0,
      };
    });

  const usados = new Set(comPasta.map((p) => p.codigo));
  const semPasta: Pais[] = visitadosSemPosts
    .filter((v) => !usados.has(v.codigo.toUpperCase()))
    .map((v) => {
      const codigo = v.codigo.toUpperCase();
      validarCodigo(codigo, path.join(process.cwd(), "content", "visitados.ts"));
      return {
        slug: slugify(v.nome),
        nome: v.nome,
        emNome: `${v.preposicao ?? "em"} ${v.nome}`,
        codigo,
        lugares: [],
        temPosts: false,
      };
    });

  cache = [...comPasta, ...semPasta].sort(
    (a, b) =>
      (a.ordem ?? Infinity) - (b.ordem ?? Infinity) || a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return cache;
}

export function getPais(slug: string): Pais | undefined {
  return todosOsPaises().find((p) => p.slug === slug);
}

export function getLugar(pais: string, lugar: string): Lugar | undefined {
  return getPais(pais)?.lugares.find((l) => l.slug === lugar);
}

export function paisesNoGlobo(): PaisNoGlobo[] {
  return todosOsPaises().map(({ codigo, slug, nome, lugares }) => {
    const continente = continenteDe(codigo);
    if (!continente) {
      throw new Error(`[conteúdo] país ${codigo} sem continente: adicione em lib/continentes.ts`);
    }
    return { codigo, slug, nome, lugares: lugares.length, continente };
  });
}

export function totalDeLugares(): number {
  return todosOsPaises().reduce((n, p) => n + p.lugares.length, 0);
}

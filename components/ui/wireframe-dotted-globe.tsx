"use client"

// Globo em canvas (d3, projeção ortográfica) adaptado do RotatingEarth original.
//
// O que mudou em relação ao original:
// - países (Natural Earth admin-0 50m, TopoJSON local) em vez de "land";
//   os pontos do halftone vêm pré-calculados de scripts/geo.mjs;
// - países visitados coloridos com --visited, hover com tooltip, clique que
//   centraliza o país e só então chama `onSelect`;
// - Pointer Events (mouse, toque, caneta), clique ≠ arrasto, pinça para zoom;
// - ocupa o container (ResizeObserver) e lê as cores das variáveis CSS;
// - respeita prefers-reduced-motion e lembra a rotação no sessionStorage.

import { useEffect, useRef, useState } from "react"
import * as d3 from "d3"
import { feature, mesh } from "topojson-client"
import type { GeometryCollection, Topology } from "topojson-specification"

import { comBase } from "@/lib/caminho"
import { cn } from "@/lib/utils"

export interface GlobeCountry {
  /** ADM0_A3 do Natural Earth */
  codigo: string
  slug: string
  nome: string
  /** Número de posts; 0 = visitado, mas ainda sem histórias */
  lugares: number
}

interface RotatingEarthProps {
  visitados?: GlobeCountry[]
  /** Chamado depois que o globo termina de centralizar o país clicado. */
  onSelect?: (pais: GlobeCountry) => void
  /** Arquivo gerado por scripts/geo.mjs */
  dataUrl?: string
  className?: string
  /** Texto de ajuda no canto. `null` esconde. */
  hint?: string | null
  /** Chave do sessionStorage para lembrar a rotação entre visitas. */
  storageKey?: string
}

type PaisProps = { a3: string; nome: string }
type PaisFeature = GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon, PaisProps>
type Caixa = [[number, number], [number, number]]

interface Mundo {
  paises: PaisFeature[]
  caixas: Caixa[]
  costas: GeoJSON.MultiLineString
  fronteiras: GeoJSON.MultiLineString
  /** Pontos do halftone: lng/lat em graus e índice do país de cada um. */
  lng: Float32Array
  lat: Float32Array
  sinLat: Float32Array
  cosLat: Float32Array
  lngRad: Float32Array
  paisDoPonto: Uint16Array
}

interface ArquivoMundo {
  topology: Topology<{ paises: GeometryCollection<PaisProps> }>
  pontos: Record<string, number[]>
}

// Baixado e processado uma única vez por sessão, mesmo que o globo remonte.
const mundos = new Map<string, Promise<Mundo>>()

function carregarMundo(url: string): Promise<Mundo> {
  let p = mundos.get(url)
  if (!p) {
    p = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<ArquivoMundo>
      })
      .then(({ topology, pontos }) => {
        const obj = topology.objects.paises
        const paises = (feature(topology, obj) as GeoJSON.FeatureCollection).features.filter(
          (f): f is PaisFeature => f.geometry != null,
        )
        const indice = new Map(paises.map((f, i) => [f.properties.a3, i]))
        const total = Object.values(pontos).reduce((n, arr) => n + arr.length / 2, 0)
        const lng = new Float32Array(total)
        const lat = new Float32Array(total)
        const paisDoPonto = new Uint16Array(total)
        let k = 0
        for (const [a3, arr] of Object.entries(pontos)) {
          const i = indice.get(a3) ?? 0
          for (let j = 0; j < arr.length; j += 2) {
            lng[k] = arr[j]
            lat[k] = arr[j + 1]
            paisDoPonto[k] = i
            k++
          }
        }
        const rad = Math.PI / 180
        return {
          paises,
          caixas: paises.map((f) => d3.geoBounds(f) as Caixa),
          costas: mesh(topology, obj, (a, b) => a === b),
          fronteiras: mesh(topology, obj, (a, b) => a !== b),
          lng,
          lat,
          sinLat: lat.map((v) => Math.sin(v * rad)),
          cosLat: lat.map((v) => Math.cos(v * rad)),
          lngRad: lng.map((v) => v * rad),
          paisDoPonto,
        }
      })
    p.catch(() => mundos.delete(url))
    mundos.set(url, p)
  }
  return p
}

const dentroDaCaixa = ([lng, lat]: [number, number], [[x0, y0], [x1, y1]]: Caixa) =>
  lat >= y0 && lat <= y1 && (x0 <= x1 ? lng >= x0 && lng <= x1 : lng >= x0 || lng <= x1)

/** Centro visual: centróide do maior polígono (a França não vai parar na Guiana). */
function centroDoPais(f: PaisFeature): [number, number] {
  if (f.geometry.type === "Polygon") return d3.geoCentroid(f)
  let maior: GeoJSON.Polygon | null = null
  let area = -1
  for (const coords of f.geometry.coordinates) {
    const poly: GeoJSON.Polygon = { type: "Polygon", coordinates: coords }
    const a = d3.geoArea(poly)
    if (a > area) {
      area = a
      maior = poly
    }
  }
  return d3.geoCentroid(maior!)
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Limiar de movimento (px) que separa clique de arrasto. */
const LIMIAR_ARRASTO = 6
/** Graus por milissegundo da rotação automática (≈ 1 volta a cada 36 s). */
const VELOCIDADE = 0.01
/** Duração do pulso que marca o clique num país visitado. */
const PULSO_MS = 700
const ZOOM_MIN = 0.6
const ZOOM_MAX = 4
/** Fração do menor lado do container ocupada pelo raio do globo. */
const RAIO = 0.42
const RAIO_ESTREITO = 0.47
/** Espera depois de soltar o globo até voltar a girar sozinho. */
const RETOMAR_MS = 300
/** Tempo (ms) para a rotação automática ganhar velocidade / frear. */
const ACELERAR_MS = 600
const FREAR_MS = 120

export default function RotatingEarth({
  visitados = [],
  onSelect,
  dataUrl = comBase("/data/mundo.json"),
  className = "",
  hint = "Arraste para girar • Role para dar zoom",
  storageKey = "curyosity:globo",
}: RotatingEarthProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const tooltipRef = useRef<HTMLDivElement>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Props que mudam sem precisar reconstruir o globo.
  const onSelectRef = useRef(onSelect)
  const visitadosRef = useRef(visitados)
  const marcarSujoRef = useRef<() => void>(() => {})
  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])
  useEffect(() => {
    visitadosRef.current = visitados
    marcarSujoRef.current()
  }, [visitados])

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    const tooltip = tooltipRef.current
    if (!container || !canvas || !tooltip) return
    const context = canvas.getContext("2d")
    if (!context) return

    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    let w = 0
    let h = 0
    let raioBase = 1
    let zoom = 1
    let mundo: Mundo | null = null
    let sujo = true
    let cancelado = false
    marcarSujoRef.current = () => {
      sujo = true
    }

    const projection = d3.geoOrthographic().clipAngle(90)
    const path = d3.geoPath().projection(projection).context(context)
    const graticule = d3.geoGraticule10()

    // Rotação inicial: a última vista (voltando de um país) ou um ângulo neutro.
    const rotation: [number, number] = [-10, -20]
    try {
      const salvo = JSON.parse(sessionStorage.getItem(storageKey) ?? "null")
      if (Array.isArray(salvo) && salvo.length === 2 && salvo.every(Number.isFinite)) {
        rotation[0] = salvo[0]
        rotation[1] = salvo[1]
      }
    } catch {}
    projection.rotate(rotation)

    const salvarRotacao = (r: [number, number]) => {
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(r.map((v) => +v.toFixed(2))))
      } catch {}
    }

    // ---- Cores do tema -------------------------------------------------
    const cores = {
      fundo: "#000",
      frente: "#fff",
      ponto: "#999",
      visitado: "#a78bfa",
      visitadoClaro: "#c4b5fd",
    }
    const lerCores = () => {
      const css = getComputedStyle(canvas)
      const v = (nome: string, padrao: string) => css.getPropertyValue(nome).trim() || padrao
      cores.fundo = v("--background", "#000")
      cores.frente = v("--foreground", "#fff")
      cores.ponto = v("--muted-foreground", "#999")
      cores.visitado = v("--visited", "#a78bfa")
      cores.visitadoClaro = v("--visited-bright", "#c4b5fd")
    }
    lerCores()

    // ---- Visitados ------------------------------------------------------
    // Índice do país no mundo -> dados do visitado.
    let visitadoPorIndice = new Map<number, GlobeCountry>()
    let ultimoVisitados: GlobeCountry[] | null = null
    const sincronizarVisitados = () => {
      if (!mundo || ultimoVisitados === visitadosRef.current) return
      ultimoVisitados = visitadosRef.current
      const porCodigo = new Map(ultimoVisitados.map((v) => [v.codigo, v]))
      visitadoPorIndice = new Map()
      mundo.paises.forEach((f, i) => {
        const v = porCodigo.get(f.properties.a3)
        if (v) visitadoPorIndice.set(i, v)
      })
    }

    // ---- Estado de interação ---------------------------------------------
    const ativos = new Map<number, { x: number; y: number }>()
    let ponteiroTipo = "mouse"
    let arrasto = false
    let inicio: { x: number; y: number; rot: [number, number] } | null = null
    let pinca: { dist: number; zoom: number } | null = null
    let hover: number | null = null
    let ponteiro: { x: number; y: number } | null = null
    let piscar: { i: number; t0: number } | null = null
    /** País visitado que foi clicado: fica destacado enquanto o globo o centraliza. */
    let selecionado: { i: number; t0: number } | null = null
    let autoRotate = !reduzido
    let retomarEm = 0
    /** Velocidade atual da rotação automática: sobe e desce suave até VELOCIDADE ou 0. */
    let velocidade = 0
    let ultimoQuadro = 0
    let animacao: {
      t0: number
      de: [number, number]
      para: [number, number]
      zoomDe: number
      zoomPara: number
      ms: number
      fim: () => void
    } | null = null

    const centro = () => [w / 2, h / 2] as const

    const paisEm = (x: number, y: number): number | null => {
      if (!mundo) return null
      const [cx, cy] = centro()
      if (Math.hypot(x - cx, y - cy) > projection.scale()) return null
      const p = projection.invert?.([x, y])
      if (!p) return null
      for (let i = 0; i < mundo.paises.length; i++) {
        if (dentroDaCaixa(p, mundo.caixas[i]) && d3.geoContains(mundo.paises[i], p)) return i
      }
      return null
    }

    const atualizarTooltip = () => {
      if (!mundo || hover === null || !ponteiro) {
        tooltip.style.opacity = "0"
        canvas.style.cursor = arrasto ? "grabbing" : "grab"
        return
      }
      const v = visitadoPorIndice.get(hover)
      const nome = v?.nome ?? mundo.paises[hover].properties.nome
      const detalhe = !v
        ? ""
        : v.lugares === 0
          ? " · em breve"
          : ` · ${v.lugares} ${v.lugares === 1 ? "lugar" : "lugares"}`
      tooltip.textContent = nome + detalhe
      tooltip.dataset.visitado = v ? "sim" : "nao"
      tooltip.style.opacity = "1"
      // Fica acima do dedo/cursor e não vaza da tela.
      const tw = tooltip.offsetWidth
      const x = clamp(ponteiro.x - tw / 2, 8, w - tw - 8)
      const y = Math.max(8, ponteiro.y - 44)
      tooltip.style.transform = `translate(${x}px, ${y}px)`
      canvas.style.cursor = arrasto ? "grabbing" : v ? "pointer" : "grab"
    }

    const definirHover = (i: number | null) => {
      if (i !== hover) {
        hover = i
        sujo = true
      }
      atualizarTooltip()
    }

    // ---- Desenho ----------------------------------------------------------
    const render = () => {
      const dpr = window.devicePixelRatio || 1
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.clearRect(0, 0, w, h)

      const [cx, cy] = centro()
      const R = projection.scale()
      const k = clamp(R / 300, 0.6, 2.5)

      // Oceano
      context.beginPath()
      context.arc(cx, cy, R, 0, 2 * Math.PI)
      context.fillStyle = cores.fundo
      context.fill()

      if (mundo) {
        // Graticule
        context.beginPath()
        path(graticule)
        context.strokeStyle = cores.frente
        context.lineWidth = 0.5
        context.globalAlpha = 0.1
        context.stroke()

        // Preenchimento dos visitados
        context.fillStyle = cores.visitado
        for (const [i, v] of visitadoPorIndice) {
          context.beginPath()
          path(mundo.paises[i])
          context.globalAlpha = v.lugares > 0 ? 0.5 : 0.28
          context.fill()
        }

        // Fronteiras internas e litoral
        context.strokeStyle = cores.frente
        context.beginPath()
        path(mundo.fronteiras)
        context.globalAlpha = 0.3
        context.lineWidth = 0.6 * k
        context.stroke()
        context.beginPath()
        path(mundo.costas)
        context.globalAlpha = 0.5
        context.lineWidth = 0.8 * k
        context.stroke()

        // Pontos (halftone), agrupados por cor: um fill por grupo.
        const [rotL, rotP] = projection.rotate()
        const l0 = (-rotL * Math.PI) / 180
        const p0 = (-rotP * Math.PI) / 180
        const sin0 = Math.sin(p0)
        const cos0 = Math.cos(p0)
        const r = 1.1 * k
        const comPosts = new Path2D()
        const semPosts = new Path2D()
        const outros = new Path2D()
        const temPontos = new Set<number>()
        const { lng, lat, sinLat, cosLat, lngRad, paisDoPonto } = mundo
        for (let j = 0; j < lng.length; j++) {
          // Só o hemisfério visível
          if (sin0 * sinLat[j] + cos0 * cosLat[j] * Math.cos(lngRad[j] - l0) <= 0.02) continue
          const xy = projection([lng[j], lat[j]])
          if (!xy) continue
          const v = visitadoPorIndice.get(paisDoPonto[j])
          const alvo = !v ? outros : v.lugares > 0 ? comPosts : semPosts
          const raio = v ? r * 1.45 : r
          alvo.moveTo(xy[0] + raio, xy[1])
          alvo.arc(xy[0], xy[1], raio, 0, 2 * Math.PI)
          if (v) temPontos.add(paisDoPonto[j])
        }
        // Não visitados recuam; visitados num violeta mais claro, por cima.
        context.globalAlpha = 0.45
        context.fillStyle = cores.ponto
        context.fill(outros)
        context.fillStyle = cores.visitadoClaro
        context.globalAlpha = 0.7
        context.fill(semPosts)
        context.globalAlpha = 1
        context.fill(comPosts)

        // Contorno violeta dos visitados, com um leve brilho, por cima de tudo.
        context.strokeStyle = cores.visitadoClaro
        context.shadowColor = cores.visitado
        context.shadowBlur = 10 * k
        context.lineWidth = 1.4 * k
        for (const [i, v] of visitadoPorIndice) {
          context.beginPath()
          path(mundo.paises[i])
          context.globalAlpha = v.lugares > 0 ? 1 : 0.6
          context.stroke()
        }
        context.shadowBlur = 0
        context.shadowColor = "transparent"
        context.fillStyle = cores.visitadoClaro

        // Visitados pequenos demais para ter pontos (Singapura, Malta…): um marcador.
        for (const [i, v] of visitadoPorIndice) {
          if (temPontos.has(i)) continue
          const c = centroDoPais(mundo.paises[i])
          if (d3.geoDistance(c, [-rotL, -rotP]) > Math.PI / 2 - 0.02) continue
          const xy = projection(c)
          if (!xy) continue
          context.beginPath()
          context.arc(xy[0], xy[1], 3 * k, 0, 2 * Math.PI)
          context.globalAlpha = v.lugares > 0 ? 1 : 0.6
          context.fill()
        }

        // Contorno do país sob o ponteiro
        if (hover !== null) {
          const v = visitadoPorIndice.get(hover)
          context.beginPath()
          path(mundo.paises[hover])
          context.strokeStyle = v ? cores.visitado : cores.frente
          context.globalAlpha = v ? 1 : 0.8
          context.lineWidth = (v ? 1.8 : 1.2) * k
          context.stroke()
        }

        // País clicado: halo largo e difuso + contorno grosso no violeta claro,
        // com um pulso que se expande e some logo após o clique.
        if (selecionado) {
          const forma = mundo.paises[selecionado.i]
          const t = clamp((performance.now() - selecionado.t0) / PULSO_MS, 0, 1)
          if (t < 1) sujo = true

          context.beginPath()
          path(forma)
          context.fillStyle = cores.visitado
          context.globalAlpha = 0.25
          context.fill()

          context.lineJoin = "round"
          context.shadowColor = cores.visitado
          context.shadowBlur = 24 * k
          context.strokeStyle = cores.visitado
          context.globalAlpha = 0.45
          context.lineWidth = 7 * k
          context.stroke()

          if (t < 1) {
            const e = d3.easeCubicOut(t)
            context.globalAlpha = 0.6 * (1 - e)
            context.lineWidth = (3 + 16 * e) * k
            context.stroke()
          }

          context.shadowBlur = 8 * k
          context.strokeStyle = cores.visitadoClaro
          context.globalAlpha = 1
          context.lineWidth = 2.6 * k
          context.stroke()
          context.shadowBlur = 0
          context.shadowColor = "transparent"
        }

        // Feedback de clique num país não visitado
        if (piscar) {
          const t = (performance.now() - piscar.t0) / 450
          if (t >= 1) piscar = null
          else {
            context.beginPath()
            path(mundo.paises[piscar.i])
            context.fillStyle = cores.frente
            context.globalAlpha = 0.18 * (1 - t)
            context.fill()
            sujo = true
          }
        }
      }

      // Borda do globo
      context.globalAlpha = 1
      context.beginPath()
      context.arc(cx, cy, R, 0, 2 * Math.PI)
      context.strokeStyle = cores.frente
      context.lineWidth = 1.5 * k
      context.stroke()
    }

    /** Mouse em cima da esfera (não só do canvas, que ocupa a tela toda). */
    const sobreGlobo = (p: { x: number; y: number }) => {
      const [cx, cy] = centro()
      return Math.hypot(p.x - cx, p.y - cy) <= projection.scale()
    }

    /** Atualiza `velocidade` rumo ao alvo do momento e devolve o novo valor. */
    const velocidadeAlvo = (dt: number) => {
      const girar =
        autoRotate &&
        ativos.size === 0 &&
        !(ponteiro && ponteiroTipo === "mouse" && sobreGlobo(ponteiro)) &&
        performance.now() >= retomarEm
      const alvo = girar ? VELOCIDADE : 0
      velocidade += (alvo - velocidade) * Math.min(1, dt / (girar ? ACELERAR_MS : FREAR_MS))
      if (!girar && velocidade < 0.0002) velocidade = 0
      return velocidade
    }

    // ---- Laço de animação ---------------------------------------------------
    const timer = d3.timer((agora) => {
      const dt = ultimoQuadro ? Math.min(agora - ultimoQuadro, 64) : 16
      ultimoQuadro = agora

      if (animacao) {
        const t = clamp((performance.now() - animacao.t0) / animacao.ms, 0, 1)
        const e = d3.easeCubicInOut(t)
        rotation[0] = animacao.de[0] + (animacao.para[0] - animacao.de[0]) * e
        rotation[1] = animacao.de[1] + (animacao.para[1] - animacao.de[1]) * e
        zoom = animacao.zoomDe + (animacao.zoomPara - animacao.zoomDe) * e
        projection.rotate(rotation).scale(raioBase * zoom)
        sujo = true
        if (t >= 1) {
          const fim = animacao.fim
          animacao = null
          fim()
        }
      } else if (velocidadeAlvo(dt) > 0.00001) {
        rotation[0] += velocidade * dt
        projection.rotate(rotation)
        sujo = true
        // Girando sob um ponteiro parado (toque recente): o país sob ele muda.
        if (ponteiro) definirHover(paisEm(ponteiro.x, ponteiro.y))
      }

      sincronizarVisitados()
      if (ultimoVisitados !== visitadosRef.current) sujo = true
      if (sujo) {
        sujo = false
        render()
      }
    })

    // ---- Tamanho ----------------------------------------------------------------
    const redimensionar = () => {
      const rect = container.getBoundingClientRect()
      w = Math.max(1, rect.width)
      h = Math.max(1, rect.height)
      const dpr = window.devicePixelRatio || 1
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      // Em telas estreitas (celular em pé) o globo pode chegar mais perto das bordas.
      raioBase = Math.min(w, h) * (w < 640 ? RAIO_ESTREITO : RAIO)
      projection.translate([w / 2, h / 2]).scale(raioBase * zoom)
      lerCores()
      sujo = true
    }
    const ro = new ResizeObserver(redimensionar)
    ro.observe(container)
    redimensionar()

    // ---- Seleção de país -----------------------------------------------------------
    const selecionar = (i: number) => {
      if (!mundo || animacao) return
      const v = visitadoPorIndice.get(i)
      if (!v) {
        piscar = { i, t0: performance.now() }
        sujo = true
        return
      }
      autoRotate = false
      velocidade = 0
      selecionado = { i, t0: performance.now() }
      sujo = true
      const [lng, lat] = centroDoPais(mundo.paises[i])
      // Caminho mais curto em longitude
      let alvoL = -lng
      while (alvoL - rotation[0] > 180) alvoL -= 360
      while (alvoL - rotation[0] < -180) alvoL += 360
      const para: [number, number] = [alvoL, clamp(-lat, -90, 90)]
      salvarRotacao(para)
      const ir = () => onSelectRef.current?.(v)
      if (reduzido) {
        rotation[0] = para[0]
        rotation[1] = para[1]
        projection.rotate(rotation)
        sujo = true
        ir()
        return
      }
      const distancia = Math.hypot(para[0] - rotation[0], para[1] - rotation[1])
      animacao = {
        t0: performance.now(),
        de: [rotation[0], rotation[1]],
        para,
        zoomDe: zoom,
        zoomPara: Math.max(zoom, 1.6),
        ms: clamp(500 + distancia * 4, 600, 1200),
        fim: ir,
      }
    }

    // ---- Ponteiro (mouse, toque, caneta) ---------------------------------------------

    const local = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return { x: e.clientX - rect.left, y: e.clientY - rect.top }
    }

    const onPointerDown = (e: PointerEvent) => {
      if (animacao) return
      ponteiroTipo = e.pointerType
      const p = local(e)
      ativos.set(e.pointerId, p)
      canvas.setPointerCapture(e.pointerId)
      if (ativos.size === 1) {
        inicio = { x: p.x, y: p.y, rot: [rotation[0], rotation[1]] }
        arrasto = false
      } else if (ativos.size === 2) {
        const [a, b] = [...ativos.values()]
        pinca = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom }
        inicio = null
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      ponteiroTipo = e.pointerType
      const p = local(e)
      ponteiro = p
      if (ativos.has(e.pointerId)) ativos.set(e.pointerId, p)

      if (pinca && ativos.size === 2) {
        const [a, b] = [...ativos.values()]
        zoom = clamp((pinca.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / pinca.dist, ZOOM_MIN, ZOOM_MAX)
        projection.scale(raioBase * zoom)
        sujo = true
        return
      }

      if (inicio && ativos.has(e.pointerId)) {
        const dx = p.x - inicio.x
        const dy = p.y - inicio.y
        if (!arrasto && Math.hypot(dx, dy) > LIMIAR_ARRASTO) {
          arrasto = true
          definirHover(null)
        }
        if (arrasto) {
          velocidade = 0
          const sensibilidade = 120 / projection.scale()
          rotation[0] = inicio.rot[0] + dx * sensibilidade
          rotation[1] = clamp(inicio.rot[1] - dy * sensibilidade, -90, 90)
          projection.rotate(rotation)
          sujo = true
        }
        return
      }

      if (e.pointerType === "mouse") definirHover(paisEm(p.x, p.y))
    }

    const onPointerUp = (e: PointerEvent) => {
      const p = local(e)
      const eraClique = inicio !== null && !arrasto && ativos.size === 1
      ativos.delete(e.pointerId)
      if (ativos.size < 2) pinca = null
      if (ativos.size > 0) return

      if (eraClique) {
        const i = paisEm(p.x, p.y)
        if (e.pointerType !== "mouse") {
          // Toque = clique: mostra o nome enquanto o globo centraliza o país.
          ponteiro = p
          definirHover(i)
        }
        if (i !== null) selecionar(i)
      }
      if (arrasto) retomarEm = performance.now() + RETOMAR_MS
      arrasto = false
      inicio = null
      atualizarTooltip()
    }

    const onPointerLeave = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || ativos.size) return
      ponteiro = null
      definirHover(null)
    }

    // Zoom com a roda: só segura o scroll da página quando o zoom de fato muda.
    const onWheel = (e: WheelEvent) => {
      if (animacao) return
      const proximo = clamp(zoom * (e.deltaY > 0 ? 0.9 : 1.1), ZOOM_MIN, ZOOM_MAX)
      if (proximo === zoom) return
      e.preventDefault()
      zoom = proximo
      projection.scale(raioBase * zoom)
      if (ponteiro) definirHover(paisEm(ponteiro.x, ponteiro.y))
      sujo = true
    }

    canvas.addEventListener("pointerdown", onPointerDown)
    canvas.addEventListener("pointermove", onPointerMove)
    canvas.addEventListener("pointerup", onPointerUp)
    canvas.addEventListener("pointercancel", onPointerUp)
    canvas.addEventListener("pointerleave", onPointerLeave)
    canvas.addEventListener("wheel", onWheel, { passive: false })

    // ---- Dados ----------------------------------------------------------------
    setIsLoading(true)
    carregarMundo(dataUrl)
      .then((m) => {
        if (cancelado) return
        mundo = m
        sincronizarVisitados()
        sujo = true
        setIsLoading(false)
      })
      .catch(() => {
        if (cancelado) return
        setError("Não foi possível carregar o mapa.")
        setIsLoading(false)
      })

    return () => {
      cancelado = true
      if (!animacao) salvarRotacao(rotation)
      timer.stop()
      ro.disconnect()
      canvas.removeEventListener("pointerdown", onPointerDown)
      canvas.removeEventListener("pointermove", onPointerMove)
      canvas.removeEventListener("pointerup", onPointerUp)
      canvas.removeEventListener("pointercancel", onPointerUp)
      canvas.removeEventListener("pointerleave", onPointerLeave)
      canvas.removeEventListener("wheel", onWheel)
      marcarSujoRef.current = () => {}
    }
  }, [dataUrl, storageKey])

  if (error) {
    return (
      <div className={cn("flex items-center justify-center p-8", className)}>
        <div className="text-center">
          <p className="text-destructive-foreground mb-2 font-semibold">Erro ao carregar o globo</p>
          <p className="text-muted-foreground text-sm">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div ref={containerRef} className={cn("relative overflow-hidden", className)}>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 touch-none select-none"
      />
      <div
        ref={tooltipRef}
        role="presentation"
        className="bg-background/85 text-foreground data-[visitado=sim]:text-visited border-border pointer-events-none absolute top-0 left-0 rounded-md border px-2.5 py-1 font-mono text-xs whitespace-nowrap opacity-0 backdrop-blur-sm transition-opacity duration-150"
      />
      {isLoading ? (
        <div className="text-muted-foreground pointer-events-none absolute inset-0 grid place-items-center font-mono text-xs tracking-widest uppercase">
          carregando o mapa…
        </div>
      ) : null}
      {hint ? (
        <div className="text-muted-foreground pointer-events-none absolute bottom-4 left-4 hidden rounded-md bg-neutral-900/80 px-2 py-1 text-xs sm:block">
          {hint}
        </div>
      ) : null}
    </div>
  )
}

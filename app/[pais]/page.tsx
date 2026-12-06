import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { MapaPais } from "@/components/site/mapa-pais";
import { WorksWheel } from "@/components/ui/works-wheel";
import { comBase } from "@/lib/caminho";
import { getPais, sobreVisivel, todosOsPaises } from "@/lib/conteudo";
import { periodo } from "@/lib/datas";
import { bandeiraDe } from "@/lib/mapas";

export const dynamicParams = false;

export function generateStaticParams() {
  return todosOsPaises().map((p) => ({ pais: p.slug }));
}

export async function generateMetadata(props: PageProps<"/[pais]">): Promise<Metadata> {
  const { pais: slug } = await props.params;
  const pais = getPais(slug);
  if (!pais) return {};
  const capa = pais.lugares[0]?.capa;
  return {
    title: pais.nome,
    description: pais.temPosts
      ? `${pais.lugares.length} ${pais.lugares.length === 1 ? "lugar" : "lugares"} ${pais.emNome}: ${pais.lugares.map((l) => l.titulo).join(", ")}.`
      : `Histórias ${pais.emNome} em breve.`,
    openGraph: capa ? { images: [comBase(capa)] } : undefined,
  };
}

export default async function PaisPage(props: PageProps<"/[pais]">) {
  const { pais: slug } = await props.params;
  const pais = getPais(slug);
  if (!pais) notFound();

  // Período só com o que já foi publicado (rascunhos podem ter datas provisórias).
  const datas = pais.lugares
    .filter((l) => !l.rascunho && l.data)
    .map((l) => l.data!)
    .sort();
  const contexto = [
    `${pais.lugares.length} ${pais.lugares.length === 1 ? "lugar" : "lugares"}`,
    datas.length ? periodo(datas[0], datas[datas.length - 1]) : null,
  ].filter(Boolean);

  const bandeira = bandeiraDe(pais.codigo);
  // "no Brasil" → "do Brasil", "na França" → "da França", "em Portugal" → "de Portugal"
  const deNome = pais.emNome.replace(/^em /, "de ").replace(/^n(as?|os?) /, "d$1 ");
  // O post geral (se houver) vem primeiro na roda; não conta como lugar nem vai ao mapa.
  const cards = [sobreVisivel(pais), ...pais.lugares].filter((l) => l !== undefined);
  const pontos = pais.lugares.flatMap((l) =>
    l.pontos.map((coordenadas) => ({ nome: l.titulo, coordenadas })),
  );

  return (
    <main className="relative h-dvh w-full overflow-hidden">
      {cards.length ? (
        <WorksWheel
          items={cards.map((l) => ({
            slug: l.slug,
            title: l.titulo,
            image: comBase(l.capa),
            href: `/${pais.slug}/${l.slug}`,
          }))}
          label={pais.nome}
          center={<MapaPais codigo={pais.codigo} pontos={pontos} />}
          action="Ler"
          className="absolute inset-0"
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center p-8 text-center">
          <div>
            <MapaPais codigo={pais.codigo} className="mx-auto mb-8 size-48 sm:size-64" />
            <p className="text-5xl font-semibold tracking-tighter sm:text-7xl">{pais.nome}</p>
            <p className="text-visited mt-5 font-mono text-xs tracking-[0.3em] uppercase">
              Histórias em breve
            </p>
            <p className="text-muted-foreground mx-auto mt-3 max-w-sm text-sm">
              Já estive aqui, mas ainda não escrevi sobre a viagem.
            </p>
          </div>
        </div>
      )}

      <header className="pointer-events-none absolute top-0 left-0 z-10 p-5 sm:p-8">
        <Link
          href="/"
          className="border-border bg-background/70 hover:border-foreground/60 focus-visible:outline-foreground pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm backdrop-blur-sm transition-colors focus-visible:outline-2"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Globo
        </Link>
        <h1 className="mt-4 font-mono text-xs tracking-wider uppercase">
          <span className="text-visited">{pais.nome}</span>
          {pais.temPosts ? (
            <span className="text-muted-foreground"> · {contexto.join(" · ")}</span>
          ) : null}
        </h1>
      </header>

      {cards.length > 1 ? (
        <p className="text-muted-foreground pointer-events-none absolute bottom-5 left-5 z-10 text-xs sm:bottom-8 sm:left-8">
          <span className="hidden sm:inline">Role ou arraste para girar · clique num card para ler</span>
          <span className="sm:hidden">Arraste para girar · toque num card para ler</span>
        </p>
      ) : null}

      {bandeira ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={comBase(bandeira)}
          alt={`Bandeira ${deNome}`}
          className="ring-foreground/15 pointer-events-none absolute right-5 bottom-5 z-10 h-7 w-auto rounded-[3px] ring-1 sm:right-8 sm:bottom-8 sm:h-9"
        />
      ) : null}
    </main>
  );
}

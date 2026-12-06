import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { compileMDX } from "next-mdx-remote/rsc";
import { ArrowLeft } from "lucide-react";

import { componentesMdx } from "@/components/post/mdx";
import { temAfiliado } from "@/lib/afiliados";
import { comBase } from "@/lib/caminho";
import { getLugar, getPais, sobreVisivel, todosOsPaises } from "@/lib/conteudo";
import { dataCompleta, mesAno } from "@/lib/datas";

// Versão provisória (fase 4). O layout editorial completo vem na fase 5.

/** Rascunhos mostram o texto só no `npm run dev`; no site publicado, "em breve". */
const MOSTRAR_RASCUNHOS = process.env.NODE_ENV === "development";

export const dynamicParams = false;

export function generateStaticParams() {
  return todosOsPaises().flatMap((p) =>
    [sobreVisivel(p), ...p.lugares]
      .filter((l) => l !== undefined)
      .map((l) => ({ pais: p.slug, lugar: l.slug })),
  );
}

export async function generateMetadata(props: PageProps<"/[pais]/[lugar]">): Promise<Metadata> {
  const { pais, lugar: slug } = await props.params;
  const lugar = getLugar(pais, slug);
  if (!lugar) return {};
  return {
    title: `${lugar.titulo}, ${getPais(pais)?.nome}`,
    description: lugar.resumo || `${lugar.titulo}: história em breve.`,
    openGraph: { type: "article", images: [comBase(lugar.capa)] },
  };
}

export default async function LugarPage(props: PageProps<"/[pais]/[lugar]">) {
  const { pais: paisSlug, lugar: slug } = await props.params;
  const pais = getPais(paisSlug);
  const lugar = getLugar(paisSlug, slug);
  if (!pais || !lugar) notFound();
  if (lugar === pais.sobre && !sobreVisivel(pais)) notFound();

  const emBreve = lugar.rascunho && !MOSTRAR_RASCUNHOS;
  const content = emBreve
    ? null
    : (await compileMDX({ source: lugar.corpo, components: componentesMdx })).content;
  const meta = [
    "Daniel",
    lugar.data ? `fui em ${mesAno(lugar.data)}` : null,
    lugar.publicadoEm && !lugar.rascunho ? `publicado em ${dataCompleta(lugar.publicadoEm)}` : null,
    emBreve ? null : `${lugar.tempoLeitura} min de leitura`,
  ].filter(Boolean);

  return (
    <main className="px-5 pt-8 pb-24 sm:px-8">
      {lugar.rascunho && !emBreve ? (
        <p className="border-visited/40 bg-visited/10 text-visited mx-auto mb-8 max-w-6xl rounded-lg border px-4 py-2.5 font-mono text-xs">
          Rascunho: só você vê este texto (npm run dev). No site publicado aparece
          &quot;História em breve&quot;. Para publicar, apague a linha{" "}
          <code>rascunho: true</code> do arquivo.
        </p>
      ) : null}
      <nav className="mx-auto flex max-w-6xl items-center gap-3 text-sm">
        <Link
          href={`/${pais.slug}`}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          {pais.nome}
        </Link>
      </nav>

      <header className="mx-auto mt-14 max-w-[68ch] sm:mt-20">
        <p className="font-mono text-xs tracking-widest uppercase">
          <Link href={`/${pais.slug}`} className="text-visited hover:underline">
            {pais.nome}
          </Link>
          {lugar.regiao ? <span className="text-muted-foreground"> · {lugar.regiao}</span> : null}
        </p>
        <h1 className="mt-4 text-5xl font-semibold tracking-tighter text-balance sm:text-7xl">
          {lugar.titulo}
        </h1>
        {lugar.resumo ? (
          <p className="text-muted-foreground mt-6 text-lg leading-relaxed text-pretty sm:text-xl">
            {lugar.resumo}
          </p>
        ) : null}
        <p className="text-muted-foreground mt-6 font-mono text-xs">{meta.join(" · ")}</p>
      </header>

      {lugar.destaques.length && !emBreve ? (
        <dl className="border-border mx-auto mt-10 grid max-w-[68ch] grid-cols-2 gap-x-6 gap-y-4 border-y py-5 sm:grid-cols-4">
          {lugar.destaques.map((d) => (
            <div key={d.rotulo}>
              <dt className="text-muted-foreground font-mono text-[0.68rem] tracking-wider uppercase">
                {d.rotulo}
              </dt>
              <dd className="mt-1 font-mono text-sm">{d.valor}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      <figure className="mx-auto mt-12 max-w-6xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={comBase(lugar.capa)}
          alt={lugar.legendaCapa ?? lugar.titulo}
          className="bg-muted max-h-[85vh] w-full rounded-lg object-cover"
        />
        {lugar.legendaCapa || lugar.creditoCapa ? (
          <figcaption className="text-muted-foreground mx-auto mt-3 max-w-[68ch] text-sm">
            {lugar.legendaCapa}
            {lugar.creditoCapa ? (
              <span className="text-muted-foreground/70 ml-2 font-mono text-[0.7rem]">
                Foto: {lugar.creditoCapa}
              </span>
            ) : null}
          </figcaption>
        ) : null}
      </figure>

      {emBreve ? (
        <section className="mx-auto mt-16 max-w-[68ch] text-center">
          <p className="text-visited font-mono text-xs tracking-[0.3em] uppercase">História em breve</p>
          <p className="text-muted-foreground mt-3">
            Estive aqui e estou escrevendo sobre a viagem. Volte daqui a pouco.
          </p>
        </section>
      ) : (
        <article className="mx-auto mt-14 max-w-[68ch] text-[1.075rem] leading-[1.8] text-pretty [&>p]:my-6 [&_em]:italic [&_strong]:font-semibold">
          {content}
        </article>
      )}

      {!emBreve && temAfiliado(lugar.corpo) ? (
        <p className="text-muted-foreground mx-auto mt-16 max-w-[73ch] text-[0.8rem] leading-relaxed">
          Alguns links deste post são de afiliado: se você reservar ou comprar por eles, eu
          ganho uma pequena comissão, sem nenhum custo extra para você. Só indico o que usei
          ou recomendaria a um amigo.
        </p>
      ) : null}

      <footer className="border-border mx-auto mt-20 flex max-w-[68ch] flex-wrap gap-x-6 gap-y-3 border-t pt-8 text-sm">
        <Link href={`/${pais.slug}`} className="hover:text-visited transition-colors">
          ← Todos os lugares {pais.emNome}
        </Link>
        <Link href="/" className="text-muted-foreground hover:text-foreground transition-colors">
          ← Globo
        </Link>
      </footer>
    </main>
  );
}

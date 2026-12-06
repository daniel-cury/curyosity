import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { isValidElement } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { ehAfiliado } from "@/lib/afiliados";
import { comBase } from "@/lib/caminho";
import { slugify } from "@/lib/slug";
import { cn } from "@/lib/utils";

/* Componentes disponíveis dentro dos posts (.mdx). Só aceitam props em texto
   (ex.: legenda="..."), porque o MDX dos posts não executa JavaScript. */

function Legenda({ legenda, credito }: { legenda?: string; credito?: string }) {
  if (!legenda && !credito) return null;
  return (
    <figcaption className="text-muted-foreground mt-3 text-sm leading-relaxed">
      {legenda}
      {credito ? (
        <span className="text-muted-foreground/70 ml-2 font-mono text-[0.7rem] whitespace-nowrap">
          Foto: {credito}
        </span>
      ) : null}
    </figcaption>
  );
}

function Foto({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={comBase(src)}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={cn("bg-muted w-full rounded-lg object-cover", className)}
    />
  );
}

type FotoProps = { src: string; legenda?: string; credito?: string; alt?: string };

/** Foto na largura da coluna de texto. */
export function Figura({ src, legenda, credito, alt }: FotoProps) {
  return (
    <figure className="my-10">
      <Foto src={src} alt={alt ?? legenda ?? ""} />
      <Legenda legenda={legenda} credito={credito} />
    </figure>
  );
}

/** Foto que sangra além da coluna de texto (até 72rem). */
export function FotoLarga({ src, legenda, credito, alt }: FotoProps) {
  return (
    <figure className="relative left-1/2 my-14 w-[min(100vw-2rem,72rem)] -translate-x-1/2">
      <Foto src={src} alt={alt ?? legenda ?? ""} className="max-h-[80vh]" />
      <div className="mx-auto max-w-[68ch] px-0">
        <Legenda legenda={legenda} credito={credito} />
      </div>
    </figure>
  );
}

/** Duas fotos em retrato, lado a lado. */
export function ParDeFotos({
  a,
  b,
  altA,
  altB,
  legenda,
  credito,
}: {
  a: string;
  b: string;
  altA?: string;
  altB?: string;
  legenda?: string;
  credito?: string;
}) {
  return (
    <figure className="relative left-1/2 my-12 w-[min(100vw-2rem,52rem)] -translate-x-1/2">
      <div className="grid grid-cols-2 gap-2 sm:gap-4">
        <Foto src={a} alt={altA ?? legenda ?? ""} className="aspect-[3/4]" />
        <Foto src={b} alt={altB ?? legenda ?? ""} className="aspect-[3/4]" />
      </div>
      <div className="mx-auto max-w-[68ch]">
        <Legenda legenda={legenda} credito={credito} />
      </div>
    </figure>
  );
}

/** Citação em destaque (pull quote). */
export function Citacao({ children, autor }: { children: ReactNode; autor?: string }) {
  return (
    <figure className="my-12 border-l-2 border-visited pl-6 sm:-ml-6">
      <blockquote className="text-2xl leading-snug font-medium tracking-tight text-balance sm:text-3xl [&_p]:m-0">
        {children}
      </blockquote>
      {autor ? <figcaption className="text-muted-foreground mt-3 text-sm">{autor}</figcaption> : null}
    </figure>
  );
}

/** Caixa de destaque: "minha opinião sincera", dicas práticas etc. */
export function Dica({ children, titulo = "Dica" }: { children: ReactNode; titulo?: string }) {
  return (
    <aside className="bg-card border-border my-10 rounded-xl border p-6 sm:p-7">
      <p className="text-visited mb-3 font-mono text-xs tracking-widest uppercase">{titulo}</p>
      <div className="text-[0.975rem] leading-relaxed [&_p]:my-0 [&_p+p]:mt-3">{children}</div>
    </aside>
  );
}

/** Link no texto: interno usa o roteador; externo abre em nova aba;
    afiliado ganha rel="sponsored" (exigência do Google para links pagos). */
function A({ href = "", children, ...props }: ComponentPropsWithoutRef<"a">) {
  const classe =
    "text-foreground decoration-visited/60 hover:decoration-visited underline decoration-1 underline-offset-[0.2em] transition-colors";
  if (href.startsWith("/") && !href.startsWith("//")) {
    return (
      <Link href={href} className={classe}>
        {children}
      </Link>
    );
  }
  if (href.startsWith("#")) {
    return (
      <a href={href} className={classe} {...props}>
        {children}
      </a>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel={ehAfiliado(href) ? "sponsored nofollow noopener" : "noopener"}
      className={classe}
      {...props}
    >
      {children}
    </a>
  );
}

/**
 * Recomendação com botão (hotel, passeio, chip…). Ex.:
 * <Reserva href="https://..." titulo="Hotel X" tipo="Onde fiquei" botao="Ver preços">
 *   Texto curto explicando por que recomendo.
 * </Reserva>
 */
export function Reserva({
  href,
  titulo,
  tipo = "Recomendo",
  botao = "Ver preços",
  children,
}: {
  href: string;
  titulo: string;
  tipo?: string;
  botao?: string;
  children?: ReactNode;
}) {
  return (
    <aside className="border-border bg-card my-10 flex flex-col gap-4 rounded-xl border p-6 sm:flex-row sm:items-center sm:gap-6 sm:p-7">
      <div className="min-w-0 flex-1">
        <p className="text-visited font-mono text-xs tracking-widest uppercase">{tipo}</p>
        <p className="mt-2 text-lg leading-snug font-semibold tracking-tight">{titulo}</p>
        {children ? (
          <div className="text-muted-foreground mt-2 text-[0.95rem] leading-relaxed [&_p]:my-0 [&_p+p]:mt-2">
            {children}
          </div>
        ) : null}
      </div>
      <a
        href={href}
        target="_blank"
        rel="sponsored nofollow noopener"
        className="bg-foreground text-background hover:bg-visited focus-visible:outline-visited inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-full px-5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 sm:self-center"
      >
        {botao}
        <ArrowUpRight className="size-4" aria-hidden="true" />
      </a>
    </aside>
  );
}

function textoDe(no: ReactNode): string {
  if (typeof no === "string" || typeof no === "number") return String(no);
  if (Array.isArray(no)) return no.map(textoDe).join("");
  if (isValidElement<{ children?: ReactNode }>(no)) return textoDe(no.props.children);
  return "";
}

/** H2 com âncora (o índice do post aponta para estes ids). */
function H2({ children, ...props }: ComponentPropsWithoutRef<"h2">) {
  return (
    <h2 id={slugify(textoDe(children))} className="mt-16 mb-5 scroll-mt-24 text-2xl font-semibold tracking-tight sm:text-3xl" {...props}>
      {children}
    </h2>
  );
}

export const componentesMdx = {
  Figura,
  FotoLarga,
  ParDeFotos,
  Citacao,
  Dica,
  Reserva,
  a: A,
  h2: H2,
};

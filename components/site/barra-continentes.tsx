"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

import type { PaisNoGlobo } from "@/lib/conteudo";
import { ORDEM_CONTINENTES, type Continente } from "@/lib/continentes";
import { cn } from "@/lib/utils";

/**
 * Barra de continentes no topo da home: só os continentes com algum país
 * visitado. Cada um desenrola a lista dos seus países. É também a forma
 * acessível (teclado, leitor de tela) de chegar a cada país sem o globo.
 */
export function BarraContinentes({ paises }: { paises: PaisNoGlobo[] }) {
  const [aberto, setAberto] = useState<Continente | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const grupos = ORDEM_CONTINENTES.map((continente) => ({
    continente,
    paises: paises
      .filter((p) => p.continente === continente)
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
  })).filter((g) => g.paises.length > 0);

  useEffect(() => {
    if (!aberto) return;
    const fechar = (e: PointerEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) {
        setAberto(null);
      }
    };
    document.addEventListener("pointerdown", fechar);
    document.addEventListener("keydown", fechar);
    return () => {
      document.removeEventListener("pointerdown", fechar);
      document.removeEventListener("keydown", fechar);
    };
  }, [aberto]);

  return (
    <nav ref={ref} aria-label="Países por continente" className="relative">
      <ul className="border-border bg-background/70 flex flex-wrap justify-center gap-0.5 rounded-3xl border p-1 backdrop-blur-sm">
        {grupos.map(({ continente, paises: lista }) => {
          const ativo = aberto === continente;
          return (
            <li key={continente}>
              <button
                type="button"
                aria-expanded={ativo}
                aria-controls="lista-continente"
                onClick={() => setAberto(ativo ? null : continente)}
                className={cn(
                  "focus-visible:outline-foreground flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm whitespace-nowrap transition-colors focus-visible:outline-2",
                  ativo ? "bg-foreground text-background" : "hover:bg-muted/70",
                )}
              >
                {continente}
                <span
                  className={cn(
                    "font-mono text-[0.7rem]",
                    ativo ? "text-background/70" : "text-visited",
                  )}
                >
                  {lista.length}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn("size-3 opacity-60 transition-transform", ativo && "rotate-180")}
                />
              </button>
            </li>
          );
        })}
      </ul>

      {grupos.map(({ continente, paises: lista }) => (
        <ul
          key={continente}
          id={aberto === continente ? "lista-continente" : undefined}
          aria-label={continente}
          hidden={aberto !== continente}
          className="border-border bg-background/90 animate-in fade-in slide-in-from-top-1 absolute top-full left-1/2 mt-2 max-h-[min(60vh,28rem)] w-64 -translate-x-1/2 overflow-y-auto overscroll-contain rounded-xl border p-1.5 backdrop-blur-md"
        >
          {lista.map((p) => (
            <li key={p.codigo}>
              <Link
                href={`/${p.slug}`}
                className="hover:bg-muted/60 focus-visible:bg-muted/60 flex items-baseline justify-between gap-3 rounded-lg px-3 py-2 text-sm outline-none"
              >
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={cn("bg-visited size-1.5 rounded-full", p.lugares === 0 && "opacity-45")}
                  />
                  {p.nome}
                </span>
                <span className="text-muted-foreground font-mono text-xs">
                  {p.lugares === 0 ? "em breve" : p.lugares}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ))}
    </nav>
  );
}

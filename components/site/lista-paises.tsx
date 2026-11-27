"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

import type { PaisNoGlobo } from "@/lib/conteudo";
import { cn } from "@/lib/utils";

/** Menu "Países": a forma acessível (teclado, leitor de tela) de chegar a cada país. */
export function ListaPaises({ paises }: { paises: PaisNoGlobo[] }) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const fechar = (e: PointerEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) {
        setAberto(false);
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
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls="lista-paises"
        onClick={() => setAberto((v) => !v)}
        className="border-border bg-background/70 hover:border-foreground/60 focus-visible:outline-foreground flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm backdrop-blur-sm transition-colors focus-visible:outline-2"
      >
        Países
        <ChevronDown className={cn("size-3.5 transition-transform", aberto && "rotate-180")} />
      </button>
      <ul
        id="lista-paises"
        hidden={!aberto}
        className="border-border bg-background/90 absolute right-0 bottom-full mb-2 max-h-[60vh] w-56 overflow-y-auto rounded-xl border p-1.5 backdrop-blur-md"
      >
        {paises.map((p) => (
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
    </div>
  );
}

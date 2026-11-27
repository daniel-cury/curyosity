import { GloboHome } from "@/components/site/globo-home";
import { BarraContinentes } from "@/components/site/barra-continentes";
import { paisesNoGlobo, totalDeLugares } from "@/lib/conteudo";

export default function Home() {
  const paises = paisesNoGlobo();
  const lugares = totalDeLugares();

  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <h1 className="sr-only">Curyosity: mapa das minhas viagens</h1>
      <GloboHome visitados={paises} />

      {/* Celular/tablet: título e contagem numa linha, continentes embaixo.
          Desktop: os três numa linha só, com a barra no centro. */}
      <header className="pointer-events-none absolute inset-x-0 top-0 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-4 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <div>
          <p className="text-2xl font-semibold tracking-tighter sm:text-3xl" aria-hidden="true">
            Curyosity
          </p>
          <p className="text-muted-foreground mt-1 text-sm">Diário de viagens de Daniel Cury</p>
        </div>
        <div className="pointer-events-auto col-span-2 row-start-2 justify-self-center lg:col-span-1 lg:col-start-2 lg:row-start-1">
          <BarraContinentes paises={paises} />
        </div>
        <p className="text-muted-foreground justify-self-end text-right font-mono text-xs tracking-wider whitespace-nowrap uppercase">
          <span className="text-visited">{paises.length}</span>{" "}
          {paises.length === 1 ? "país" : "países"} · <span className="text-foreground">{lugares}</span>{" "}
          {lugares === 1 ? "lugar" : "lugares"}
        </p>
      </header>

      <footer className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-8">
        <p className="text-muted-foreground hidden text-xs sm:block">
          Arraste para girar · role para dar zoom · clique num país{" "}
          <span className="text-visited">colorido</span>
        </p>
        <p className="text-muted-foreground text-xs sm:hidden">
          Toque num país <span className="text-visited">colorido</span>
        </p>
      </footer>
    </main>
  );
}

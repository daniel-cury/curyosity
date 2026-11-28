import { GloboHome } from "@/components/site/globo-home";
import { BarraContinentes } from "@/components/site/barra-continentes";
import { paisesNoGlobo, totalDeLugares } from "@/lib/conteudo";

export default function Home() {
  const paises = paisesNoGlobo();
  const lugares = totalDeLugares();

  return (
    // Celular/tablet: o cabeçalho ocupa o topo e o globo fica no espaço que
    // sobra embaixo dele, sem se sobreporem. Desktop: o globo ocupa a tela
    // toda e o cabeçalho flutua por cima.
    <main className="relative flex h-dvh w-full flex-col overflow-hidden">
      <h1 className="sr-only">Curyosity: mapa das minhas viagens</h1>
      <div className="relative mb-12 min-h-0 flex-1 lg:absolute lg:inset-0 lg:mb-0">
        <GloboHome visitados={paises} />
      </div>

      {/* Celular/tablet: título e contagem numa linha, continentes embaixo.
          Desktop: os três numa linha só, com a barra no centro. */}
      <header className="pointer-events-none relative z-10 order-first grid lg:absolute lg:inset-x-0 lg:top-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-4 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <div>
          <p className="text-2xl font-semibold tracking-tighter sm:text-3xl" aria-hidden="true">
            Curyosity
          </p>
          <p className="text-muted-foreground mt-1 text-sm whitespace-nowrap">
            Minhas viagens <span className="text-foreground/70">~Daniel Cury</span>
          </p>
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

      <footer className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 px-5 pt-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-8">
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

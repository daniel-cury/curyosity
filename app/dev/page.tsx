import type { Metadata } from "next";

import GlobeDemo from "./globe-demo";
import WheelDemo from "./wheel-demo";

export const metadata: Metadata = {
  title: "Dev · componentes",
  robots: { index: false },
};

// Página de bancada: os dois demos originais, sem adaptações.
export default function DevPage() {
  return (
    <main className="flex flex-col">
      <section className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
        <h2 className="text-muted-foreground font-mono text-xs tracking-widest uppercase">
          RotatingEarth (original)
        </h2>
        <GlobeDemo />
      </section>
      <section className="flex flex-col gap-6 pt-6">
        <h2 className="text-muted-foreground text-center font-mono text-xs tracking-widest uppercase">
          WorksWheel (original)
        </h2>
        <WheelDemo />
      </section>
    </main>
  );
}

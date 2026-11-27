import Link from "next/link";

export default function NaoEncontrado() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 p-8 text-center">
      <p className="text-visited font-mono text-xs tracking-[0.3em] uppercase">404</p>
      <h1 className="text-4xl font-semibold tracking-tighter sm:text-6xl">Lugar fora do mapa</h1>
      <p className="text-muted-foreground max-w-sm">
        Essa página não existe (ou ainda não escrevi sobre ela).
      </p>
      <Link
        href="/"
        className="border-border hover:border-foreground/60 mt-2 rounded-full border px-5 py-2 text-sm transition-colors"
      >
        ← Voltar ao globo
      </Link>
    </main>
  );
}

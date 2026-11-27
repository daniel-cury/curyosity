// `npm run dev`: roda o `next dev` e vigia a pasta content/.
//
// O Next guarda em cache a lista de páginas geradas (generateStaticParams) e só
// a refaz quando o código da rota muda. Sem isto, um país ou post novo daria 404
// até reiniciar o servidor. Ao salvar qualquer arquivo em content/, "tocamos" as
// rotas: a lista é refeita e a página aberta no navegador recarrega sozinha.
import { spawn } from "node:child_process";
import { utimesSync, watch } from "node:fs";

const ROTAS = ["app/page.tsx", "app/[pais]/page.tsx", "app/[pais]/[lugar]/page.tsx"];

const next = spawn("next", ["dev", ...process.argv.slice(2)], { stdio: "inherit", shell: true });

let espera;
watch("content", { recursive: true }, () => {
  clearTimeout(espera);
  espera = setTimeout(() => {
    const agora = new Date();
    for (const rota of ROTAS) {
      try {
        utimesSync(rota, agora, agora);
      } catch {}
    }
  }, 150);
});

for (const sinal of ["SIGINT", "SIGTERM"]) process.on(sinal, () => next.kill(sinal));
next.on("exit", (codigo) => process.exit(codigo ?? 0));

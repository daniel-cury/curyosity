# Curyosity

Diário de viagens com um globo interativo: os países que visitei aparecem
coloridos; clicando num país, uma roda mostra os lugares; cada lugar é um post.

**Site:** https://daniel-cury.github.io/curyosity/

## Rodar no computador

```bash
npm install
npm run dev        # http://localhost:3000 (recarrega sozinho ao editar content/)
```

## Marcar um país como visitado (sem posts)

Adicione uma linha em `content/visitados.ts`:

```ts
{ codigo: "JPN", nome: "Japão", preposicao: "no" },
```

`codigo` é o código de 3 letras do mapa (ADM0_A3 do Natural Earth: BRA, USA,
ENG, JPN…). O Reino Unido aparece dividido: ENG, SCT, WLS e NIR. Se o código
não existir, o build avisa.

Depois de adicionar um país novo (aqui ou em `content/paises/`), rode
`npm run mapas` para gerar o desenho dele (com as divisões internas) e a
bandeira que aparecem na página do país. O continente da barra da home vem de
`lib/continentes.ts`.

## Criar um país com lugares

1. Crie a pasta `content/paises/<pais>/` (o nome da pasta vira o endereço: `/japao`).
2. Dentro, crie `_pais.mdx`:

   ```mdx
   ---
   nome: Japão
   preposicao: no
   codigo: JPN
   ---
   ```

3. (Opcional) Crie `_sobre.mdx`: o post geral do país (quantas vezes fui, apps,
   visto, moeda…). Ele vira o **primeiro card** da roda, no endereço `/japao/sobre`,
   mas não conta como lugar nem aparece no mapa. Aceita os mesmos campos de um
   lugar; `titulo` (padrão "Sobre o Japão") e `capa` (padrão: a capa do primeiro
   lugar) são opcionais. Com `rascunho: true`, só aparece no `npm run dev`.

## Escrever um lugar (post)

1. Crie `content/paises/<pais>/<lugar>.mdx` (o nome do arquivo vira o endereço:
   `/japao/kyoto`). O jeito mais fácil é copiar um arquivo existente.
2. Coloque as fotos em `public/images/<pais>/<lugar>/` e use `capa: /images/<pais>/<lugar>/capa.jpg`.
   Para o ponto vermelho no mapa do país, use `coordenadas: [lat, lng]`
   (ex.: `[-12.97, -38.50]`) ou uma lista, se o post cobre mais de uma cidade:
   `[[30.66, 104.07], [29.55, 103.77]]`.
3. Enquanto escreve, deixe `rascunho: true`: o lugar aparece na roda, mas a página
   publicada mostra "História em breve". No `npm run dev` você vê o texto completo.
4. Para publicar, apague `rascunho: true` e preencha `data`, `publicadoEm` e `resumo`.

Componentes que você pode usar no texto:

```mdx
<Figura src="/images/japao/kyoto/templo.jpg" legenda="..." />
<FotoLarga src="/images/japao/kyoto/panorama.jpg" legenda="..." />
<ParDeFotos a="/images/.../1.jpg" b="/images/.../2.jpg" legenda="..." />
<Citacao>Uma frase em destaque.</Citacao>
<Dica titulo="Minha opinião sincera">Texto da caixa.</Dica>
<Reserva href="https://..." titulo="Hotel X" tipo="Onde fiquei" botao="Ver preços">
  Por que recomendo, em uma ou duas frases.
</Reserva>
```

### Links de afiliado (Travelpayouts)

- Gere o link no painel da Travelpayouts (Ferramentas → Links, escolha a marca e cole
  a página do hotel/passeio) e use no texto: `[Klook](https://tp.media/r?...)`.
  O link já leva o seu código de afiliado; não precisa de script nenhum.
- Não usamos o script "Drive" da Travelpayouts: além de converter links, ele abre
  páginas de anúncio (popunder) quando o visitante clica.
- `<Reserva>` (acima) é o cartão com botão, para destacar uma recomendação.
- Links para os domínios de `lib/afiliados.ts` ganham `rel="sponsored"` e fazem o post
  mostrar, no fim, o aviso "Alguns links deste post são de afiliado". Se usar uma
  marca que não está na lista, adicione o domínio lá.
- Links externos comuns abrem em nova aba; links internos (`/china/pequim`) não.

## Publicar

Todo `git push` na branch `main` publica o site automaticamente
(GitHub Actions → GitHub Pages).

## Outros comandos

- `npm run build`: gera o site estático em `out/`.
- `npm run geo`: regenera o mapa (`public/data/mundo.json`) a partir do Natural Earth.
- `npm run mapas`: gera o desenho de cada país visitado (`data/mapas/`) e copia as
  bandeiras (`public/bandeiras/`).

As fotos de exemplo vêm do Wikimedia Commons; autores e licenças estão nas
legendas e em `docs/creditos-fotos-exemplo.json`.

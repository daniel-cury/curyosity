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
GBR, JPN…). Se o código não existir, o build avisa.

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

## Escrever um lugar (post)

1. Crie `content/paises/<pais>/<lugar>.mdx` (o nome do arquivo vira o endereço:
   `/japao/kyoto`). O jeito mais fácil é copiar um arquivo existente.
2. Coloque as fotos em `public/images/<pais>/<lugar>/` e use `capa: /images/<pais>/<lugar>/capa.jpg`.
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
```

## Publicar

Todo `git push` na branch `main` publica o site automaticamente
(GitHub Actions → GitHub Pages).

## Outros comandos

- `npm run build`: gera o site estático em `out/`.
- `npm run geo`: regenera o mapa (`public/data/mundo.json`) a partir do Natural Earth.

As fotos de exemplo vêm do Wikimedia Commons; autores e licenças estão nas
legendas e em `docs/creditos-fotos-exemplo.json`.

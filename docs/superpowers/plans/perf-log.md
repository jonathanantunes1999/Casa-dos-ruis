# Registo de desempenho (Lighthouse, telemóvel, servidor local sem compressão nem cache)

Resultado final (`node tools/check.mjs --lighthouse`):

| Página | Desempenho | Acessibilidade | Boas práticas | SEO | LCP | CLS |
|---|---|---|---|---|---|---|
| / | 98 | 100 | 100 | 100 | 2.40 s | 0.000 |
| /quartos/ | 99 | 100 | 100 | 100 | 1.88 s | 0.000 |
| /reservas/ | 99 | 100 | 100 | 100 | 1.58 s | 0.000 |

## Tentativas

| Ideia | Antes → depois | Veredito | Porquê |
|---|---|---|---|
| Favicon em falta (erro 404 na consola de qualquer browser real) | Boas práticas 96 → 100 | mantido | Erro real, corrigido com teste. |
| `<link rel="preload">` da imagem do hero | LCP 2.4–2.55 s → 2.6 s (2 corridas) | revertido | O elemento LCP é o `<h1>`, não a imagem. Não ajuda. |
| Juntar 3 CSS num só (`css/site.css`) | LCP 2.4–2.55 s → 2.4 s (2 corridas) | mantido, com ressalva | Diferença dentro do ruído (~0.07 s). Mantido porque remove 2 pedidos que bloqueiam o arranque (Lighthouse estima 560 ms) e deixa o LCP dentro do orçamento nas corridas feitas. Custo: correr `sh tools/build-css.sh` depois de editar CSS; o `check.mjs` falha se `site.css` estiver desatualizado. |

Em produção (GitHub Pages ou o alojamento final), a compressão e a cache do servidor melhoram estes números.

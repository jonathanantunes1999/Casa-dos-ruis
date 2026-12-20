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

## Início editorial (linha do logo, faixa de quartos)

| Medição | Início | Quartos |
|---|---|---|
| Local (servidor Node, sem HTTP/2 nem cache) | desempenho 96, LCP 2.60–2.70 s | LCP 1.88 s |
| **Site publicado (GitHub Pages)** | **100 em tudo, LCP 1.5 s, CLS 0** | 100 em tudo, LCP 1.5 s |

O Início dava 2.40 s no servidor local antes do redesenho e passou a 2.60–2.70 s. No site publicado, com HTTP/2, compressão e cache, dá 1.5 s. A medição local é pessimista, por isso o orçamento (LCP ≤ 2.5 s) valida-se contra o endereço publicado: `node tools/check.mjs --lighthouse --lighthouse-base https://jonathanantunes1999.github.io/Casa-dos-ruis`.

Tentativas para baixar o LCP local do Início (todas medidas com 2 corridas):

| Ideia | Resultado | Veredito |
|---|---|---|
| Remover a animação de zoom da foto | 2.6–2.7 s (sem mudança) | revertido |
| Título mais pequeno (4.5rem em vez de 6rem) | 2.6 s | revertido |
| Preload da fonte Cormorant 500 | 2.7 → 2.6 s | mantido (barato, e a fonte dos títulos é o elemento LCP) |
| Servidor de teste com gzip (como o Pages) | sem efeito no Início | mantido, mede mais fielmente |

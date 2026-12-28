# Site Casa dos Rui's: plano de implementação

> **Para quem executa:** usar superpowers:subagent-driven-development ou superpowers:executing-plans, tarefa a tarefa. Os passos usam caixas `- [ ]`.

**Objetivo:** site estático de 7 páginas em português e inglês para a Casa dos Rui's, com pedido de reserva por formulário e WhatsApp.

**Arquitetura:** HTML, CSS e JS simples, sem framework nem build. Tokens de design num só ficheiro CSS, cabeçalho e rodapé repetidos em cada página (sem build). Uma pasta `/` para PT e `/en/` para EN. Verificação com um script Playwright (`tools/check.mjs`) que também serve o site.

**Stack:** HTML5, CSS3, JS (ES modules só se preciso), Playwright (já instalado), Python 3 com Pillow para otimizar imagens, Lighthouse via `npx`.

**Spec:** `docs/superpowers/specs/2026-12-19-casa-dos-ruis-site-design.md`

## Restrições globais

- Logo só em branco sobre transparente (`img/logo-branco.webp`, derivado do ficheiro que o Jonathan enviou). Fundos escuros. Logo e redes sociais não se alteram.
- Tokens: `--bg #14110F`, `--surface #1D1915`, `--stone #2A2520`, `--text #F3EEE6`, `--muted #B8AFA2`, `--gold #C9A961`, `--wine #6B1E2B`. Nenhum valor de cor fora de `css/tokens.css`.
- Fontes: Cormorant (títulos) e Montserrat (corpo), alojadas em `fonts/` em `woff2`, total abaixo de 100 KB. Corpo 16 px, altura de linha 1.5.
- Contactos reais, em todo o lado: Rua Abel Barradas n.º 32, 5120-398 Tabuaço; `geral@casadosruis.com`; +351 925 968 305; +351 912 507 828. O texto `123 456 7890` não pode existir em lado nenhum. WhatsApp usa 351925968305 (escolha minha, a confirmar).
- Instagram `https://www.instagram.com/casadosruis/`, Facebook `https://www.facebook.com/casadosruistabuaco/`. Ementa do restaurante: link externo `https://jonathanantunes1999.github.io/Tabua-d-aco/ementa.html`.
- Orçamentos: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1, Lighthouse de desempenho ≥ 90 no telemóvel; CSS abaixo de 50 KB comprimido; imagens acima da dobra abaixo de 200 KB.
- Cada imagem tem `alt`, `width`, `height`. `loading="lazy"` abaixo da dobra; `fetchpriority="high"` só na imagem do hero.
- Um `h1` por página, títulos sem saltos de nível. WCAG 2.1 AA: foco visível, contraste 4.5:1, alvos de toque de 44 px, `prefers-reduced-motion` respeitado.
- Fotos excluídas (spec): paisagem com assinatura manuscrita (`home-slider/04.jpg` e `05.jpg`), fachada com carro (`home-slider/02.jpg`), portas com número.
- URLs PT: `/`, `/a-casa/`, `/quartos/`, `/vinho-e-douro/`, `/galeria/`, `/reservas/`, `/contactos/`. URLs EN: `/en/`, `/en/the-house/`, `/en/rooms/`, `/en/wine-and-douro/`, `/en/gallery/`, `/en/booking/`, `/en/contact/`.

## Review Focus

1. Sem JavaScript ou com JS lento, todo o conteúdo e a navegação funcionam; os efeitos de entrada nunca escondem texto sem JS. (Tarefa 2)
2. Formulário de reserva: saída antes da entrada, 0 pessoas, número enorme de pessoas, contacto em falta e nomes muito longos são recusados com mensagem junto ao campo; falha do servidor mostra erro e o WhatsApp como alternativa. (Tarefa 6)
3. Com `prefers-reduced-motion`, nada se anima e tudo fica visível. (Tarefa 2)
4. O seletor de idioma leva à página equivalente, nunca à Início, e cada página tem `hreflang` para a gémea. (Tarefa 7)
5. A 320 px e com texto a 200%, sem scroll horizontal; a galeria abre e fecha só com teclado, o foco fica preso dentro e `Esc` fecha. (Tarefas 2 e 5)

---

## Estrutura de ficheiros

`index.html`, `a-casa/`, `quartos/`, `vinho-e-douro/`, `galeria/`, `reservas/`, `contactos/` (cada um com `index.html`) e a árvore espelho em `en/`. `404.html`, `robots.txt`, `sitemap.xml`, `README.md` (como editar). `css/tokens.css`, `css/base.css`, `css/components.css`. `js/nav.js`, `js/reveal.js`, `js/gallery.js`, `js/reservas.js`. `fonts/`, `img/`. `tools/optimize-images.py`, `tools/check.mjs`. As imagens originais descarregadas ficam em `source-images/` (fora do git, no `.gitignore`).

---

### Task 1: Base, imagens e ferramenta de verificação

**Ficheiros:**
- Criar: `.gitignore`, `css/tokens.css`, `css/base.css`, `fonts/*.woff2`, `img/logo-branco.webp`, `tools/optimize-images.py`, `tools/check.mjs`, `README.md`
- Testar: `tools/check.mjs`

**Interfaces:**
- Produz: `node tools/check.mjs [--page <caminho>] [--lighthouse]` sai com código 0 só se todas as verificações passam. Exporta nada. Verificações genéricas, aplicadas a todos os `.html` do repositório: `lang` correto (`pt-PT` ou `en`), `<title>` e `meta description` únicos, um `h1`, imagens com `alt`/`width`/`height`, ausência de `123 456 7890`, nenhuma consola com erros, sem scroll horizontal a 320, 768, 1024 e 1440 px.
- Produz: `python3 tools/optimize-images.py <pasta-origem> <pasta-destino> --max-width <n> --quality <n>` grava WebP e uma segunda largura (`-800w`) por imagem.

- [ ] **Passo 1: Escrever `tools/check.mjs`.** Servidor estático embutido na porta 4173, Playwright em Chromium. Teste de arranque: `check.mjs` sem páginas deve falhar com a mensagem "nenhuma página encontrada".
- [ ] **Passo 2: Correr para ver falhar.** `node tools/check.mjs` → FALHA "nenhuma página encontrada".
- [ ] **Passo 3: Descarregar e otimizar imagens.** Descarregar de `https://www.casadosruis.com/img/` para `source-images/` as fotos de `home-slider/` (exceto `02`, `04`, `05`), `1.jpg` a `4.jpg` e `galeria/Casa/img-*.jpg` (exceto as fotos de portas com número, que se identificam à vista). Correr `optimize-images.py` para `img/` com largura máxima 1920 (hero) ou 1200 (resto) e qualidade 78. Criar `img/logo-branco.webp` a partir do logo enviado pelo Jonathan, ou do `img/logo-branco2.png` do site atual se o original não estiver no repositório (nota minha: confirmar qual).
- [ ] **Passo 4: `css/tokens.css`** com os tokens da secção de restrições; `css/base.css` com reset, tipografia (escala em `rem`), `@font-face` com `font-display: swap`, classe `.sr-only`, foco visível, `@media (prefers-reduced-motion: reduce)` que desliga animações e transições.
- [ ] **Passo 5: Descarregar as fontes** Cormorant (400, 500) e Montserrat (400, 600), subconjunto latino, em `woff2`, para `fonts/`. Verificar que a soma fica abaixo de 100 KB (`du -ck fonts/*.woff2`).
- [ ] **Passo 6: `README.md`** com 15 linhas: como correr `node tools/check.mjs`, onde estão os tokens, como trocar uma foto, como mudar o `FORM_ENDPOINT`.
- [ ] **Passo 7: Commit.** `git add -A && git commit -m "Base do site: tokens, fontes, imagens e verificação"`

### Task 2: Componentes partilhados e página Início (PT)

**Ficheiros:**
- Criar: `css/components.css`, `js/nav.js`, `js/reveal.js`, `index.html`
- Testar: `tools/check.mjs`

**Interfaces:**
- Consome: tokens e `base.css` da Tarefa 1.
- Produz: blocos HTML reutilizados com a mesma marcação em todas as páginas: `<header class="site-header">` (logo, navegação, seletor de idioma, botão "Reservar"), `<footer class="site-footer">` (contactos reais, redes, direitos de autor com o ano), classes `.btn`, `.btn--wine`, `.btn--ghost`, `.section`, `.container`, `.reveal`. `js/nav.js` exporta o comportamento do menu móvel (botão com `aria-expanded`). `js/reveal.js` aplica `.is-visible` com `IntersectionObserver` (duração 350 ms, deslocamento 12 px).

- [ ] **Passo 1: Escrever os testes no `check.mjs`** para `/`: `h1` com o texto "Dormir no coração do Douro Vinhateiro"; existe `a[href="/reservas/"]` visível acima da dobra; a imagem do hero tem `fetchpriority="high"` e todas as outras têm `loading="lazy"`; com JavaScript desativado, todo o texto de `.reveal` é visível (contraste e `opacity` não zero); com `prefers-reduced-motion: reduce`, `animation-name` é `none` nos `.reveal`; menu móvel a 375 px abre com Enter e fecha com `Esc`; botão fixo "Reservar" visível a 375 px.
- [ ] **Passo 2: Correr para ver falhar.** `node tools/check.mjs --page /` → FALHA (página não existe).
- [ ] **Passo 3: Implementar `css/components.css`** (cabeçalho sobre o hero, menu móvel, botões, secções) e `index.html` com as secções: hero (foto de paisagem do Douro sem assinatura; se nenhuma servir, usar a vista do Jardim Conde Ferreira de `home-slider/01`), faixa "A casa", três cartões de quartos, bloco "Vinho e Douro", chamada final à reserva. Texto novo, caloroso, usando os factos da spec (3 duplos, 2 suites, Jardim Conde Ferreira, jantares por encomenda). Onde falta foto de vinho, usar imagem marcada `data-placeholder="substituir"` e `alt` descritivo.
- [ ] **Passo 4: Correr para ver passar.** `node tools/check.mjs --page /` → PASSA.
- [ ] **Passo 5: Commit.** `git commit -m "Página Início e componentes partilhados"`

### Task 3: A Casa e Quartos (PT)

**Ficheiros:** Criar `a-casa/index.html`, `quartos/index.html`. Testar `tools/check.mjs`.

**Interfaces:** Consome os componentes da Tarefa 2. Produz `.room` (cartão de quarto com foto, nome, descrição curta, capacidade).

- [ ] **Passo 1: Testes.** `/a-casa/`: `h1` "A Casa"; contém "Jardim Conde Ferreira" e "Rua Abel Barradas". `/quartos/`: `h1` "Quartos"; exatamente 5 elementos `.room` (3 "Duplo" e 2 "Suite"); cada `.room` tem imagem com `alt` e um link para `/reservas/`.
- [ ] **Passo 2: Correr para ver falhar.**
- [ ] **Passo 3: Implementar as duas páginas.** Reescrever o texto antigo (tom de registo de turismo) em linguagem direta. Atribuir fotos de quartos pelas imagens que se veem bem (cama, janela, casa de banho); decidir à vista e registar a escolha num comentário HTML por quarto.
- [ ] **Passo 4: Correr para ver passar. Passo 5: Commit.**

### Task 4: Vinho e Douro (PT)

**Ficheiros:** Criar `vinho-e-douro/index.html`. Testar `tools/check.mjs`.

- [ ] **Passo 1: Testes.** `h1` "Vinho e Douro"; pelo menos uma secção com `data-placeholder="substituir"` onde faltar foto (o teste só confirma que existe `alt`); um link para `/reservas/`.
- [ ] **Passo 2: Correr para ver falhar.**
- [ ] **Passo 3: Implementar.** Conteúdo: o Douro Vinhateiro, vinhos e Vinho do Porto, gastronomia, passeios e trilhos próximos. Só factos que constem do site atual (a região mais antiga do mundo, trilhos para caminhadas, jantares sob pedido); não inventar provas, adegas ou preços; onde faltar informação, escrever uma frase honesta e deixar um comentário `<!-- PEDIR AO DONO: ... -->`.
- [ ] **Passo 4: Correr para ver passar. Passo 5: Commit.**

### Task 5: Galeria com lightbox acessível (PT)

**Ficheiros:** Criar `galeria/index.html`, `js/gallery.js`. Testar `tools/check.mjs`.

**Interfaces:** Produz `js/gallery.js` que liga cada `a.gallery-item[href]` a um `<dialog>`; exporta nada. Setas esquerda e direita mudam de foto, `Esc` fecha.

- [ ] **Passo 1: Testes.** `h1` "Galeria"; entre 12 e 24 `.gallery-item`; carregar em Enter num item abre o `<dialog>` e o foco fica dentro; Tab nunca sai do diálogo; `Esc` fecha e devolve o foco ao item; setas navegam; sem JS, cada item é um link direto para a imagem grande; nenhuma imagem da galeria é de porta numerada nem tem assinatura.
- [ ] **Passo 2: Correr para ver falhar.**
- [ ] **Passo 3: Implementar** com `<dialog>` nativo e `showModal()`, que já prende o foco. Escolher à vista as fotos da galeria; filtros "Casa" e "Região" só se houver mais de 6 fotos de região.
- [ ] **Passo 4: Correr para ver passar. Passo 5: Commit.**

### Task 6: Reservas e Contactos (PT)

**Ficheiros:** Criar `reservas/index.html`, `contactos/index.html`, `js/reservas.js`. Testar `tools/check.mjs`.

**Interfaces:** Produz em `js/reservas.js`: `const FORM_ENDPOINT = ""` (configurável) e `validate(values: {nome, contacto, entrada, saida, pessoas, mensagem}) -> {ok: boolean, errors: Record<string,string>}`. Sem `FORM_ENDPOINT`, o envio abre o cliente de email com `mailto:geral@casadosruis.com` preenchido.

- [ ] **Passo 1: Testes** (com o envio simulado por `page.route`). Entradas inválidas bloqueadas com mensagem junto ao campo (`aria-describedby`): saída anterior ou igual à entrada; entrada no passado; pessoas 0, 11 ou vazio; nome com mais de 80 caracteres; contacto sem email nem telefone válido; mensagem com mais de 1000 caracteres. Entrada válida mostra "A enviar…" e depois sucesso. Resposta 500 mostra erro e destaca o botão de WhatsApp (`https://wa.me/351925968305?text=…` com datas e pessoas já preenchidas). Cada campo tem `<label>` visível. Os erros não têm só a cor como sinal.
- [ ] **Passo 2: Correr para ver falhar.**
- [ ] **Passo 3: Implementar** `reservas/index.html` (h1 "Reservar", formulário curto, botão WhatsApp ao lado, nota "Respondemos em 24 horas" só se o dono confirmar; senão omitir) e `contactos/index.html` (morada, dois telemóveis, email, redes, mapa por link para o Google Maps sem iframe pesado). `validate` é uma função pura, escrita para ser testada diretamente.
- [ ] **Passo 4: Correr para ver passar. Passo 5: Commit.**

### Task 7: Versão em inglês

**Ficheiros:** Criar a árvore `en/` (7 páginas). Modificar o cabeçalho de todas as páginas para o seletor de idioma e `<link rel="alternate" hreflang>`. Testar `tools/check.mjs`.

- [ ] **Passo 1: Testes.** Para cada par PT/EN: ambas têm `hreflang` para a outra e `x-default` para a PT; o seletor de idioma de cada página aponta para a gémea exata (não para a Início); `lang="en"` em `/en/`; o texto EN não contém palavras portuguesas comuns do site ("Reservar", "Quartos"); o formulário EN valida e envia com os mesmos nomes de campo.
- [ ] **Passo 2: Correr para ver falhar.**
- [ ] **Passo 3: Implementar** as 7 páginas EN com tradução natural (não literal). `js/reservas.js` serve as duas línguas lendo mensagens de erro do atributo `data-msg-*` do formulário.
- [ ] **Passo 4: Correr para ver passar. Passo 5: Commit.**

### Task 8: SEO, 404 e verificação final de desempenho

**Ficheiros:** Criar `404.html`, `robots.txt`, `sitemap.xml`. Modificar `<head>` das páginas para dados estruturados `LodgingBusiness` (nome, morada, telefones, email) e `og:` com imagem. Testar `tools/check.mjs --lighthouse`.

- [ ] **Passo 1: Testes.** `sitemap.xml` lista as 14 páginas com `hreflang`; cada página tem `<link rel="canonical">`, `og:title`, `og:image`; o JSON-LD é JSON válido e o telefone coincide com a lista de contactos; Lighthouse (telemóvel) ≥ 90 em desempenho e ≥ 95 em acessibilidade e melhores práticas para `/`, `/quartos/` e `/reservas/`; `CLS ≤ 0.1`.
- [ ] **Passo 2: Correr para ver falhar.**
- [ ] **Passo 3: Implementar** o que falta. Medir antes de otimizar: se uma página falhar o orçamento, identificar a causa no relatório (imagem do hero, fontes, JS) e corrigir só essa; registar cada tentativa e resultado em `docs/superpowers/plans/perf-log.md`, mantendo ou revertendo conforme o número.
- [ ] **Passo 4: Correr tudo.** `node tools/check.mjs --lighthouse` → PASSA. Guardar a pontuação de cada página no `perf-log.md`.
- [ ] **Passo 5: Commit e push.**

---

## Fora deste plano (precisam do dono)

Alojamento e migração do domínio (o email `geral@casadosruis.com` não pode falhar), serviço de envio do formulário, fotografia nova de vinho e adega, autorização da foto de paisagem com assinatura, confirmação do número de WhatsApp.
